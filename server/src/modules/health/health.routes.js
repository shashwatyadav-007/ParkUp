import { Router } from 'express';

import { createReadyHandler, live } from './health.controller.js';

/** Public: hosting tools call these without credentials. */
export function createHealthRouter({ isDatabaseReady }) {
  const router = Router();
  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  router.get('/live', live);
  router.get('/ready', createReadyHandler(isDatabaseReady));
  return router;
}
