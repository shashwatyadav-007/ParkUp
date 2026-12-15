import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { errorHandler, notFound } from './middleware/errors.js';
import { requestLogger } from './middleware/requestLogger.js';
import { createHealthRouter } from './modules/health/health.routes.js';

/** Builds the Express application without starting it, so that tests can import it. */
export function createApp({ config, logger, isDatabaseReady }) {
  const app = express();

  app.use(requestLogger(logger));
  app.use(helmet());
  // A list, so that the header is sent only when the origin matches.
  app.use(cors({ origin: [config.clientOrigin] }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/health', createHealthRouter({ isDatabaseReady }));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
