import { connectDatabase } from './config/database.js';
import { loadConfig } from './config/env.js';
import { seedDemoData } from './modules/demo/demoData.js';
import { createLogger } from './utils/logger.js';

const logger = createLogger();

async function main() {
  const config = loadConfig();
  if (config.environment === 'production') {
    throw new Error('Demo data does not belong in production.');
  }
  const database = await connectDatabase({ config, logger });
  try {
    logger.info(await seedDemoData(), 'Demo data is in place');
  } finally {
    await database.disconnect();
  }
}

try {
  await main();
} catch (error) {
  logger.fatal({ err: error }, 'Demo data was not created');
  process.exitCode = 1;
}
