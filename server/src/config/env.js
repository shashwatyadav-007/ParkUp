import { isIP } from 'node:net';

import { z } from 'zod';

/** Raised when the environment is unusable. Names settings, never their values. */
export class ConfigError extends Error {
  constructor(problems) {
    super(`Invalid configuration:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
    this.name = 'ConfigError';
    this.problems = problems;
  }
}

// Multi-host connection strings are not valid URLs, so this cannot use URL.
const MONGODB_URI_PATTERN = /^mongodb(?:\+srv)?:\/\/[^/?#\s]+\/([^/?#\s]+)\?([^#\s]+)$/;

const isOrigin = (value) => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return ['http:', 'https:'].includes(url.protocol) && url.origin === value;
};

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'];
const ENVIRONMENTS = ['development', 'test', 'production'];

// Every message is written out, so that a library default cannot echo a value.
const schema = z.object({
  NODE_ENV: z
    .enum(ENVIRONMENTS, { error: `must be one of ${ENVIRONMENTS.join(', ')}` })
    .default('development'),
  // Reachable only from this machine unless the environment says otherwise.
  HOST: z
    .string()
    .default('127.0.0.1')
    .refine((value) => isIP(value) !== 0, { error: 'must be an IP address' }),
  PORT: z
    .string()
    .default('4000')
    .refine((value) => /^\d{1,5}$/.test(value) && Number(value) >= 1 && Number(value) <= 65535, {
      error: 'must be a whole number from 1 to 65535',
    })
    .transform(Number),
  LOG_LEVEL: z
    .enum(LOG_LEVELS, { error: `must be one of ${LOG_LEVELS.join(', ')}` })
    .default('info'),
  CLIENT_ORIGIN: z
    .string({ error: 'is required' })
    .refine(isOrigin, { error: 'must be an http(s) origin with no path or trailing slash' }),
  // Without it there is no administrator. Long enough that guessing it is hopeless.
  ADMIN_ACCESS_KEY: z.string().min(32, { error: 'must have at least 32 characters' }).optional(),
  MONGODB_URI: z.string({ error: 'is required' }).transform((uri, context) => {
    const match = MONGODB_URI_PATTERN.exec(uri);
    const options = new URLSearchParams(match?.[2]);
    const replicaSet = options.get('replicaSet');
    if (!match || !replicaSet) {
      context.addIssue({
        code: 'custom',
        message: 'must be a MongoDB connection string with a database name and replicaSet',
      });
      return z.NEVER;
    }
    if (options.get('directConnection') === 'true') {
      context.addIssue({ code: 'custom', message: 'must not set directConnection' });
      return z.NEVER;
    }
    return { uri, databaseName: match[1], replicaSet };
  }),
});

/**
 * Validates the environment and returns the application's configuration.
 *
 * @param {Record<string, string | undefined>} [env]
 * @throws {ConfigError} if any setting is missing or invalid
 */
export function loadConfig(env = process.env) {
  const result = schema.safeParse(env);
  if (!result.success) {
    throw new ConfigError(
      result.error.issues.map((issue) => `${issue.path.join('.')} ${issue.message}`),
    );
  }
  const { data } = result;
  return Object.freeze({
    environment: data.NODE_ENV,
    host: data.HOST,
    port: data.PORT,
    logLevel: data.LOG_LEVEL,
    clientOrigin: data.CLIENT_ORIGIN,
    adminAccessKey: data.ADMIN_ACCESS_KEY,
    mongodb: Object.freeze(data.MONGODB_URI),
  });
}
