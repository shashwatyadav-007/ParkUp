import { AppError } from '../utils/AppError.js';

export function notFound(_req, _res, next) {
  next(new AppError('NOT_FOUND', 404, 'The requested resource was not found.'));
}

function toAppError(error) {
  if (error instanceof AppError) return error;
  // Express and its body parser mark errors caused by the request as exposable.
  if (error?.expose === true || error instanceof URIError) {
    return new AppError('VALIDATION_FAILED', 400, 'The request is malformed or too large.');
  }
  return null;
}

/** Builds every error response. Express recognises it by its four parameters. */
export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }
  let known = toAppError(error);
  if (!known) {
    req.log.error({ err: error }, 'Unexpected error');
    known = new AppError('INTERNAL_ERROR', 500, 'Something went wrong. Please try again.');
  }
  if (known.code === 'RETRY_LATER') res.setHeader('Retry-After', '1');
  res.status(known.httpStatus).json({
    error: {
      code: known.code,
      message: known.message,
      details: known.details,
      requestId: req.id,
    },
  });
}
