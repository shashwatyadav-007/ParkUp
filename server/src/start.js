import { once } from 'node:events';
import { createServer } from 'node:http';

import { createApp } from './app.js';

/**
 * Starts the server and resolves once it is accepting requests.
 *
 * @returns {Promise<{ port: number, stop: () => Promise<void> }>}
 */
export async function start({ config, logger }) {
  const server = createServer(createApp({ config, logger }));
  server.listen(config.port);
  await once(server, 'listening');
  const { port } = server.address();
  logger.info({ port }, 'Server is listening');

  return {
    port,
    async stop() {
      const closed = once(server, 'close');
      server.close();
      server.closeIdleConnections();
      await closed;
      logger.info('Server has stopped');
    },
  };
}
