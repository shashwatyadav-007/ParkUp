import { fork } from 'node:child_process';
import { once } from 'node:events';
import { connect } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { allowFreePort } from '../support/testAddresses.js';
import { startReplicaSet } from '../support/temporaryDatabase.js';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const HALF_A_REQUEST = 'GET /health/live HTTP/1.1\r\nHost: server.test\r\n';
// Identifies the server's own connections, so that fail points affect nothing else.
const APP_NAME = 'server-under-test';

let database;
let client;
let server;

/** Runs the real entry point, with only the given settings, until it is listening. */
async function startEntryPoint() {
  const port = await allowFreePort();
  const child = fork(path('../../src/server.js'), [], {
    env: {
      CLIENT_ORIGIN: 'http://client.test',
      MONGODB_URI: `${database.uri}&appName=${APP_NAME}`,
      PORT: String(port),
    },
    execArgv: ['--import', new URL('../support/controlServer.js', import.meta.url).href],
    silent: true,
  });
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk));
  const closed = once(child, 'close');
  const lines = () =>
    output
      .split('\n')
      .slice(0, -1)
      .map((line) => JSON.parse(line));
  const messages = () => lines().map((line) => line.msg);

  server = {
    port,
    child,
    lines,
    messages,
    signal(name) {
      if (process.platform === 'win32') child.send(name);
      else child.kill(name);
    },
    async exit() {
      const began = performance.now();
      const [exitCode] = await closed;
      return { exitCode, elapsedMs: performance.now() - began };
    },
  };
  await vi.waitFor(() => expect(messages()).toContain('Server is listening'), { timeout: 10_000 });
  return server;
}

async function openSocket(port, text = '') {
  const socket = connect(port, '127.0.0.1');
  socket.on('error', () => undefined);
  await once(socket, 'connect');
  if (text) socket.write(text);
  // Long enough for the server to have accepted it.
  await delay(200);
  return socket;
}

const failPoint = (options) =>
  client.db('admin').command({ configureFailPoint: 'failCommand', ...options });

/** Makes the server's readiness checks take this long. */
const slowReadiness = (blockTimeMS) =>
  failPoint({
    mode: 'alwaysOn',
    data: { failCommands: ['hello'], appName: APP_NAME, blockConnection: true, blockTimeMS },
  });

const SHUTDOWN_ORDER = ['Shutting down', 'Database is disconnected', 'Server has stopped'];

beforeAll(async () => {
  database = await startReplicaSet();
  client = await new mongoose.mongo.MongoClient(database.uri).connect();
});

afterEach(async () => {
  await failPoint({ mode: 'off' });
  if (server?.child.exitCode === null) server.child.kill('SIGKILL');
  server = undefined;
});

afterAll(async () => {
  await client?.close();
  await database?.remove();
});

describe.each(['SIGINT', 'SIGTERM'])('on %s', (signal) => {
  it('stops listening, disconnects from the database and exits cleanly', async () => {
    const { port, lines, messages, exit, signal: send } = await startEntryPoint();
    send(signal);
    const { exitCode, elapsedMs } = await exit();
    expect(exitCode).toBe(0);
    expect(elapsedMs).toBeLessThan(2_000);
    expect(messages().slice(-3)).toEqual(SHUTDOWN_ORDER);
    expect(lines().at(-3).signal).toBe(signal);
    await expect(fetch(`http://127.0.0.1:${port}/health/live`)).rejects.toThrow();
  });
});

describe('shutdown', () => {
  it.each([
    ['sent nothing', ''],
    ['sent half a request', HALF_A_REQUEST],
  ])('is not held up by a connection that has %s', async (_case, text) => {
    const { port, messages, exit, signal } = await startEntryPoint();
    await openSocket(port, text);
    signal('SIGTERM');
    const { exitCode, elapsedMs } = await exit();
    expect(exitCode).toBe(0);
    expect(elapsedMs).toBeGreaterThan(2_500);
    expect(elapsedMs).toBeLessThan(6_000);
    expect(messages().slice(-3)).toEqual(SHUTDOWN_ORDER);
  });

  it('answers a request in progress first, however often it is told to stop', async () => {
    const { port, lines, messages, exit, signal } = await startEntryPoint();
    await slowReadiness(1_200);
    let answered = false;
    const response = fetch(`http://127.0.0.1:${port}/health/ready`).then((result) => {
      answered = true;
      return result;
    });
    await delay(400);
    expect(answered).toBe(false);
    signal('SIGINT');
    signal('SIGINT');
    signal('SIGTERM');
    const exited = exit();
    expect((await response).status).toBe(200);
    const { exitCode, elapsedMs } = await exited;
    expect(exitCode).toBe(0);
    // The client's connection is kept alive for 5 seconds, which must not be waited for.
    expect(elapsedMs).toBeLessThan(3_000);
    const order = messages().filter((message) => SHUTDOWN_ORDER.includes(message));
    expect(order).toEqual(SHUTDOWN_ORDER);
    expect(lines().find((line) => line.msg === 'Shutting down').signal).toBe('SIGINT');
  });

  it('gives up after ten seconds if it cannot finish', async () => {
    const { child, messages, exit, signal } = await startEntryPoint();
    child.send('never close');
    signal('SIGTERM');
    const { exitCode, elapsedMs } = await exit();
    expect(exitCode).toBe(1);
    expect(elapsedMs).toBeGreaterThan(9_500);
    expect(elapsedMs).toBeLessThan(12_000);
    expect(messages()).toContain('Shutdown took too long; exiting');
    expect(messages()).not.toContain('Server has stopped');
  });
});
