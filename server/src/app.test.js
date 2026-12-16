import { once } from 'node:events';

import express from 'express';
import pino from 'pino';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { CLIENT_ORIGIN, recordingLogger, testConfig } from '../tests/support/testConfig.js';
import { createApp } from './app.js';
import { errorHandler } from './middleware/errors.js';
import { requestLogger } from './middleware/requestLogger.js';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

function build(isDatabaseReady = async () => true) {
  const { logger, lines } = recordingLogger();
  return { app: createApp({ config: testConfig(), logger, isDatabaseReady }), lines };
}

describe('health checks', () => {
  it('reports liveness without asking about the database', async () => {
    const isDatabaseReady = vi.fn(async () => false);
    const response = await request(build(isDatabaseReady).app).get('/health/live');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { status: 'ok' } });
    expect(isDatabaseReady).not.toHaveBeenCalled();
  });

  it('reports ready when the database is', async () => {
    const response = await request(build().app).get('/health/ready');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { status: 'ready' } });
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('answers 503 in the standard shape when the database is not ready', async () => {
    const response = await request(build(async () => false).app).get('/health/ready');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'The service is temporarily unavailable.',
        details: [],
        requestId: expect.stringMatching(UUID),
      },
    });
  });
});

describe('errors', () => {
  it('answers 404 with the request ID that is also in the header', async () => {
    const response = await request(build().app).get('/unknown');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(response.body.error.requestId).toMatch(UUID);
    expect(response.headers['x-request-id']).toBe(response.body.error.requestId);
  });

  it.each([
    ['malformed', '{bad'],
    ['too large', JSON.stringify({ text: 'x'.repeat(200_000) })],
  ])('answers 400 to a body that is %s', async (_case, body) => {
    const response = await request(build().app)
      .post('/unknown')
      .set('Content-Type', 'application/json')
      .send(body);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('hides the cause of an unexpected error but logs it', async () => {
    const { logger, lines } = recordingLogger();
    const app = express();
    app.use(requestLogger(logger));
    app.get('/fail', async () => {
      throw new Error('secret detail');
    });
    app.use(errorHandler);

    const response = await request(app).get('/fail');
    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe('INTERNAL_ERROR');
    expect(response.text).not.toContain('secret detail');
    const logged = lines.find((line) => line.msg === 'Unexpected error');
    expect(logged.err.message).toBe('secret detail');
    expect(logged.requestId).toBe(response.body.error.requestId);
  });
});

describe('browser protection', () => {
  it('allows only the configured client origin', async () => {
    const { app } = build();
    const allowed = await request(app).get('/health/live').set('Origin', CLIENT_ORIGIN);
    expect(allowed.headers['access-control-allow-origin']).toBe(CLIENT_ORIGIN);
    const other = await request(app).get('/health/live').set('Origin', 'http://other.test');
    expect(other.headers).not.toHaveProperty('access-control-allow-origin');
  });

  it('sends security headers and does not name the framework', async () => {
    const { headers } = await request(build().app).get('/health/live');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers).toHaveProperty('content-security-policy');
    expect(headers).not.toHaveProperty('x-powered-by');
  });
});

describe('request log', () => {
  it.each([
    ['debug', 'a successful liveness check', '/health/live', async () => true],
    ['debug', 'a successful readiness check', '/health/ready?from=monitor', async () => true],
    ['warn', 'a failed readiness check', '/health/ready', async () => false],
    [
      'error',
      'a readiness check that breaks',
      '/health/ready',
      async () => Promise.reject(new Error('x')),
    ],
    ['info', 'an unknown health address', '/health/unknown', async () => true],
    ['info', 'any other request', '/unknown', async () => true],
  ])('uses the level %s for %s', async (level, _case, path, isDatabaseReady) => {
    const { app, lines } = build(isDatabaseReady);
    await request(app).get(path);
    const entries = lines.filter((line) => line.req);
    expect(entries).toHaveLength(1);
    expect(entries[0].level).toBe(pino.levels.values[level]);
    expect(entries[0].req.path).toBe(path.split('?')[0]);
  });

  it('keeps a health check that the caller gave up on visible', async () => {
    const asked = Promise.withResolvers();
    const { app, lines } = build(() => {
      asked.resolve();
      return new Promise(() => undefined);
    });
    const server = app.listen(0, '127.0.0.1');
    try {
      await once(server, 'listening');
      const caller = new AbortController();
      const url = `http://127.0.0.1:${server.address().port}/health/ready`;
      const response = expect(fetch(url, { signal: caller.signal })).rejects.toThrow();
      await asked.promise;
      caller.abort();
      await response;
      await vi.waitFor(() => expect(lines.find((line) => line.req)).toBeDefined());
      expect(lines.find((line) => line.req)).toMatchObject({
        level: pino.levels.values.info,
        msg: 'request aborted',
      });
    } finally {
      server.close();
    }
  });

  it('leaves out query strings, headers and bodies', async () => {
    const { app, lines } = build();
    await request(app)
      .post('/unknown?key=secret-query')
      .set('Authorization', 'Bearer secret-token')
      .set('Cookie', 'session=secret-cookie')
      .send({ password: 'secret-body' });
    const entry = lines.find((line) => line.msg === 'request completed');
    expect(entry.req).toEqual({ method: 'POST', path: '/unknown' });
    expect(entry.requestId).toMatch(UUID);
    expect(JSON.stringify(lines)).not.toContain('secret-');
  });
});
