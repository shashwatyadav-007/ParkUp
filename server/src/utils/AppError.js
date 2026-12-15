/** An expected failure. `code` is one of the codes in docs/API_SPECIFICATION.md. */
export class AppError extends Error {
  constructor(code, httpStatus, message, details = []) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.details = details;
  }
}
