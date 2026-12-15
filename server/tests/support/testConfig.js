import { loadConfig } from '../../src/config/env.js';
import { createLogger } from '../../src/utils/logger.js';

export const CLIENT_ORIGIN = 'http://client.test';

/** Configuration built only from these values. It never reads process.env or .env. */
export function testConfig(uri = 'mongodb://127.0.0.1:1/parkup_test?replicaSet=parkup-test') {
  const config = loadConfig({ NODE_ENV: 'test', CLIENT_ORIGIN, MONGODB_URI: uri });
  return { ...config, port: 0 };
}

/** A logger that keeps its lines, so that tests can inspect them. */
export function recordingLogger() {
  const lines = [];
  const logger = createLogger({
    level: 'trace',
    destination: { write: (line) => lines.push(JSON.parse(line)) },
  });
  return { logger, lines };
}
