import { once } from 'node:events';
import { connect, createServer } from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { start } from '../../src/start.js';
import { allowFreePort } from '../support/testAddresses.js';
import { startReplicaSet, startStandalone, uriFor } from '../support/temporaryDatabase.js';
import { recordingLogger, testConfig } from '../support/testConfig.js';

const READINESS_LIMIT_MS = 3_000;
const RECOVERY = { timeout: 25_000, interval: 250 };

let database;
let running;

async function startServer(uri = database.uri) {
  const { logger, lines } = recordingLogger();
  running = await start({ config: testConfig(uri), logger });
  const get = async (path) => {
    const began = performance.now();
    const response = await fetch(`http://127.0.0.1:${running.port}${path}`);
    const body = await response.json();
    return { status: response.status, body, elapsedMs: performance.now() - began };
  };
  return { get, lines };
}

async function expectUnavailable(get) {
  const ready = await get('/health/ready');
  expect(ready.status).toBe(503);
  expect(ready.body.error.code).toBe('SERVICE_UNAVAILABLE');
  expect(ready.elapsedMs).toBeLessThan(READINESS_LIMIT_MS);
  expect(JSON.stringify(ready.body)).not.toMatch(/127\.0\.0\.1|mongo|parkup|replica/i);
  expect((await get('/health/live')).status).toBe(200);
}

const expectRecovery = (get) =>
  vi.waitFor(async () => expect((await get('/health/ready')).status).toBe(200), RECOVERY);

beforeAll(async () => {
  database = await startReplicaSet();
});

afterEach(async () => {
  await running?.stop();
  running = undefined;
});

afterAll(() => database?.remove());

describe('readiness', () => {
  it('is ready with a writable primary and writes nothing', async () => {
    const { get } = await startServer();
    const collections = () => mongoose.connection.db.listCollections().toArray();
    const collectionsBefore = await collections();
    const before = await mongoose.connection.db.command({ serverStatus: 1 });
    expect((await get('/health/ready')).status).toBe(200);
    const after = await mongoose.connection.db.command({ serverStatus: 1 });
    expect(after.opcounters.insert).toBe(before.opcounters.insert);
    expect(after.opcounters.update).toBe(before.opcounters.update);
    expect(await collections()).toHaveLength(collectionsBefore.length);
  });

  it('fails when the database stops and recovers when it returns', async () => {
    const { get } = await startServer();
    await database.pause();
    try {
      await expectUnavailable(get);
    } finally {
      await database.resume();
    }
    await expectRecovery(get);
  });

  it('fails while the replica set has no primary, then recovers', async () => {
    const { get } = await startServer();
    await mongoose.connection.db
      .admin()
      .command({ replSetStepDown: 5, secondaryCatchUpPeriodSecs: 0, force: true });
    await expectUnavailable(get);
    await expectRecovery(get);
  });

  it('fails in time when the database accepts connections but does not answer', async () => {
    const { get } = await startServer();
    const admin = mongoose.connection.db.admin();
    await admin.command({
      configureFailPoint: 'failCommand',
      mode: 'alwaysOn',
      data: { failCommands: ['hello'], blockConnection: true, blockTimeMS: 10_000 },
    });
    try {
      await expectUnavailable(get);
    } finally {
      await admin.command({ configureFailPoint: 'failCommand', mode: 'off' });
    }
    await expectRecovery(get);
  });
});

describe('startup', () => {
  it('listens only on this machine by default', async () => {
    const { lines } = await startServer();
    const listening = lines.find((line) => line.msg === 'Server is listening');
    expect(listening).toMatchObject({ address: '127.0.0.1', port: running.port });
  });

  const unusable = /Could not use the MongoDB replica set/;

  async function expectRefusal(uri) {
    const { logger, lines } = recordingLogger();
    await expect(start({ config: testConfig(uri), logger })).rejects.toThrow(unusable);
    expect(lines.map((line) => line.msg)).not.toContain('Server is listening');
    expect(mongoose.connection.readyState).toBe(mongoose.ConnectionStates.disconnected);
  }

  it('refuses a database that is not a replica set', async () => {
    const standalone = await startStandalone();
    try {
      await expectRefusal(uriFor(standalone.port));
    } finally {
      await standalone.remove();
    }
  });

  it('refuses a replica set with another name', async () => {
    await expectRefusal(uriFor(database.port, 'another-set'));
  });

  it('refuses a database that cannot be reached', async () => {
    const port = await allowFreePort();
    await expectRefusal(uriFor(port));
  });

  it('releases the database when its port is taken', async () => {
    const blocker = createServer().listen(0, '127.0.0.1');
    await once(blocker, 'listening');
    const config = { ...testConfig(database.uri), port: blocker.address().port };
    try {
      await expect(start({ config, logger: recordingLogger().logger })).rejects.toThrow(
        'EADDRINUSE',
      );
      expect(mongoose.connection.readyState).toBe(mongoose.ConnectionStates.disconnected);
    } finally {
      blocker.close();
    }
  });

  // Runs the real entry point with only the given settings, so that nothing from this
  // machine or its .env file can leak in.
  async function runEntryPoint(env) {
    const entry = fileURLToPath(new URL('../../src/server.js', import.meta.url));
    const began = performance.now();
    const child = spawn(process.execPath, [entry], { env });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    const [exitCode] = await once(child, 'close');
    return { exitCode, output, elapsedMs: performance.now() - began };
  }

  it('exits with an error that names the settings when nothing is configured', async () => {
    const { exitCode, output } = await runEntryPoint({});
    expect(exitCode).toBe(1);
    expect(output).toContain('CLIENT_ORIGIN is required');
    expect(output).toContain('MONGODB_URI is required');
  });

  it('exits promptly when the database accepts connections but never answers', async () => {
    const silent = createServer().listen(await allowFreePort(), '127.0.0.1');
    await once(silent, 'listening');
    const sockets = new Set();
    silent.on('connection', (socket) => {
      sockets.add(socket);
      socket.on('error', () => undefined);
    });
    try {
      const { exitCode, output, elapsedMs } = await runEntryPoint({
        CLIENT_ORIGIN: 'http://client.test',
        MONGODB_URI: uriFor(silent.address().port),
      });
      expect(exitCode).toBe(1);
      expect(output).toMatch(unusable);
      expect(elapsedMs).toBeLessThan(12_000);
    } finally {
      for (const socket of sockets) socket.destroy();
      silent.close();
    }
  });
});

describe('shutdown', () => {
  it('stops listening and disconnects from the database', async () => {
    const appName = 'shutdown-test';
    await startServer(`${database.uri}&appName=${appName}`);
    const { port } = running;
    // A second client, because this process and its connections outlive the server.
    const observer = await new mongoose.mongo.MongoClient(database.uri).connect();
    const connections = () =>
      observer
        .db('admin')
        .aggregate([
          { $currentOp: { allUsers: true, idleConnections: true } },
          { $match: { appName } },
        ])
        .toArray();
    try {
      expect(await connections()).not.toEqual([]);
      const silent = connect(port, '127.0.0.1').on('error', () => undefined);
      await once(silent, 'connect');
      await running.stop();
      running = undefined;
      await vi.waitFor(async () => expect(await connections()).toEqual([]));
    } finally {
      await observer.close();
    }
    await expect(fetch(`http://127.0.0.1:${port}/health/live`)).rejects.toThrow();
    expect(mongoose.connection.readyState).toBe(mongoose.ConnectionStates.disconnected);
  });
});
