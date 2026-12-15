import pino from 'pino';

export function createLogger({ level = 'info', destination } = {}) {
  return pino(
    {
      level,
      redact: {
        paths: ['authorization', 'cookie', 'password', 'token', '*.password', '*.token'],
        censor: '[redacted]',
      },
    },
    destination,
  );
}
