import { once } from 'node:events';
import { createServer } from 'node:http';

import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { prepareGracefulClose } from './utils/gracefulClose.js';

async function listen(server, { host, port }) {
  server.listen({ host, port });
  await once(server, 'listening');
  return server.address();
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
  const closeServer = prepareGracefulClose(server, logger);

  let address;
  try {
    address = await listen(server, config);
  } catch (error) {
    await database.disconnect();
    throw error;
  }
  const { port } = address;
  logger.info({ address: address.address, port }, 'Server is listening');

  return {
    port,
    async stop() {
      await closeServer();
      await database.disconnect();
      logger.info('Server has stopped');
    },
  };
}
