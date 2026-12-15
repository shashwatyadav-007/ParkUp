import { AppError } from '../../utils/AppError.js';

export function live(_req, res) {
  res.json({ data: { status: 'ok' } });
}

export function createReadyHandler(isDatabaseReady) {
  return async function ready(_req, res) {
    if (!(await isDatabaseReady())) {
      throw new AppError('SERVICE_UNAVAILABLE', 503, 'The service is temporarily unavailable.');
    }
    res.json({ data: { status: 'ready' } });
  };
}
