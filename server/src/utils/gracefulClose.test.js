import { once } from 'node:events';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

import { afterEach, describe, expect, it } from 'vitest';

import { recordingLogger } from '../../tests/support/testConfig.js';
import { prepareGracefulClose } from './gracefulClose.js';

let server;

async function listen(handler) {
  const { logger, lines } = recordingLogger();
  server = createServer(handler);
  const close = prepareGracefulClose(server, logger);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  return {
    lines,
    url: `http://127.0.0.1:${port}`,
    async timeToClose() {
      const began = performance.now();
      await close();
      return performance.now() - began;
    },
    /** Sends raw text, and collects the answer until the server closes the connection. */
    async send(text) {
      const socket = connect(port, '127.0.0.1');
      let received = '';
      socket.on('data', (chunk) => (received += chunk));
      socket.on('error', () => undefined);
      const closed = once(socket, 'close');
      await once(socket, 'connect');
      if (text) socket.write(text);
      await delay(100);
      return { socket, answer: closed.then(() => received) };
    },
  };
}

afterEach(() => {
  server?.closeAllConnections();
  server?.close();
});

describe('prepareGracefulClose', () => {
  it('lets an active request outlast the limit for incomplete ones', async () => {
    const { url, timeToClose, send, lines } = await listen((_req, res) => {
      setTimeout(() => res.end('done'), 4_500);
    });
    const { answer } = await send();
    const response = fetch(url);
    await delay(100);
    const closing = timeToClose();
    const began = performance.now();
    expect(await answer).toBe('');
    expect(performance.now() - began).toBeLessThan(3_500);
    expect(await (await response).text()).toBe('done');
    expect(await closing).toBeLessThan(5_000);
    expect(lines).toEqual([]);
  });

  it('does not wait for a kept-alive connection once its answer is complete', async () => {
    const { url, timeToClose } = await listen((_req, res) => {
      // Already sent when closing begins, so the client was promised a kept connection.
      res.write('first ');
      setTimeout(() => res.end('last'), 500);
    });
    const response = await fetch(url);
    const closing = timeToClose();
    expect(await response.text()).toBe('first last');
    expect(await closing).toBeLessThan(1_500);
  });

  it('answers every request already sent on one connection', async () => {
    const delays = { '/slow': 200, '/fast': 0, '/slower': 400 };
    const { timeToClose, send } = await listen((req, res) => {
      setTimeout(() => res.end(`answer to ${req.url}`), delays[req.url]);
    });
    const requests = Object.keys(delays).map(
      (path) => `GET ${path} HTTP/1.1\r\nHost: server.test\r\n\r\n`,
    );
    const { answer } = await send(requests.join(''));
    expect(await timeToClose()).toBeLessThan(1_500);
    expect(await answer).toMatch(/to \/slow[^e][^]*to \/fast[^]*to \/slower/);
  });

  it('answers a request that is completed in time', async () => {
    const { timeToClose, send } = await listen((_req, res) => res.end('done'));
    const { socket, answer } = await send('GET / HTTP/1.1\r\n');
    const closing = timeToClose();
    socket.write('Host: server.test\r\n\r\n');
    expect(await answer).toContain('done');
    expect(await closing).toBeLessThan(1_500);
  });

  it('closes a connection whose request body never arrives', async () => {
    const { timeToClose, send } = await listen((req) => req.resume());
    await send('POST / HTTP/1.1\r\nHost: server.test\r\nContent-Length: 10\r\n\r\nhalf');
    const elapsedMs = await timeToClose();
    expect(elapsedMs).toBeGreaterThan(2_500);
    expect(elapsedMs).toBeLessThan(4_000);
  });

  it('cuts off a request that is never answered, and says so', async () => {
    const { url, timeToClose, lines } = await listen(() => undefined);
    const response = expect(fetch(url)).rejects.toThrow();
    await delay(100);
    const elapsedMs = await timeToClose();
    expect(elapsedMs).toBeGreaterThan(7_500);
    expect(elapsedMs).toBeLessThan(9_000);
    await response;
    expect(lines).toMatchObject([{ msg: 'Closing with requests unanswered', requests: 1 }]);
  });
});
