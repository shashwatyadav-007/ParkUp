import { AppError } from '../utils/AppError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Stops other sites from making a browser send changes with the session cookie. */
export function requireClientOrigin(clientOrigin) {
  return (req, _res, next) => {
    const { origin } = req.headers;
    if (!SAFE_METHODS.has(req.method) && origin !== undefined && origin !== clientOrigin) {
      throw new AppError('FORBIDDEN', 403, 'This request came from an unknown site.');
    }
    next();
  };
}
