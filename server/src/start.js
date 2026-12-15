import { once } from 'node:events';
import { createServer } from 'node:http';

import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';

async function listen(server, port) {
  server.listen(port);
  await once(server, 'listening');
  return server.address().port;
}

/**
 * Connects to the database, then starts accepting requests.
 *
 * @returns {Promise<{ port: number, stop: () => Promise<void> }>}
 * @throws {DatabaseUnavailableError} if the replica set cannot be used
 */
export async function start({ config, logger }) {
  const database = await connectDatabase({ config, logger });
  const server = createServer(createApp({ config, logger, isDatabaseReady: database.isReady }));

  let port;
  try {
    port = await listen(server, config.port);
  } catch (error) {
    await database.disconnect();
    throw error;
  }
  logger.info({ port }, 'Server is listening');

  return {
    port,
    async stop() {
      const closed = once(server, 'close');
      server.close();
      server.closeIdleConnections();
      await closed;
      await database.disconnect();
      logger.info('Server has stopped');
    },
  };
}
