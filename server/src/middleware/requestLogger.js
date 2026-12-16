import { randomUUID } from 'node:crypto';

import { pinoHttp } from 'pino-http';

function levelFor(req, res, error) {
  if (res.statusCode === 503) return 'warn';
  if (error || res.statusCode >= 500) return 'error';
  // Successful health checks are polled constantly and would drown everything else.
  // Express shortens `url` inside a router, so only `originalUrl` still says /health.
  const succeeded = res.writableFinished && res.statusCode < 400;
  return succeeded && req.originalUrl.startsWith('/health/') ? 'debug' : 'info';
}

/** Gives every request an ID, returns it as X-Request-Id, and logs the outcome. */
export function requestLogger(logger) {
  return pinoHttp({
    logger,
    genReqId: (_req, res) => {
      const id = randomUUID();
      res.setHeader('X-Request-Id', id);
      return id;
    },
    customAttributeKeys: { reqId: 'requestId' },
    quietReqLogger: true,
    customLogLevel: levelFor,
    // Only these fields: headers and bodies may hold credentials or personal data.
    serializers: {
      req: ({ method, url }) => ({ method, path: url.split('?')[0] }),
      res: ({ statusCode }) => ({ statusCode }),
    },
  });
}
