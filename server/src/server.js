import { ConfigError, loadConfig } from './config/env.js';
import { start } from './start.js';
import { createLogger } from './utils/logger.js';

const SHUTDOWN_LIMIT_MS = 10_000;

async function main() {
  const config = loadConfig();
  const logger = createLogger({ level: config.logLevel });
  // State is unknown after an uncaught error, so log it and let the process restart.
  process.on('uncaughtException', (error) => {
    logger.fatal({ err: error }, 'Uncaught error');
    process.exit(1);
  });
  const { stop } = await start({ config, logger });

  let stopping = false;
  const shutDown = async (signal) => {
    if (stopping) return;
    stopping = true;
    logger.info({ signal }, 'Shutting down');
    setTimeout(() => {
      logger.error('Shutdown took too long; exiting');
      process.exit(1);
    }, SHUTDOWN_LIMIT_MS).unref();
    await stop();
  };
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      shutDown(signal).catch((error) => {
        logger.error({ err: error }, 'Shutdown failed');
        process.exit(1);
      });
    });
  }
}

try {
  await main();
} catch (error) {
  // The configured logger may not exist yet, so this one uses the defaults.
  const logger = createLogger();
  if (error instanceof ConfigError) {
    logger.fatal({ problems: error.problems }, 'Invalid configuration; the server did not start');
  } else {
    logger.fatal({ err: error }, 'The server did not start');
  }
  // Exit now: a half-open database connection could keep the process alive, neither
  // running nor restarted.
  process.exit(1);
}
