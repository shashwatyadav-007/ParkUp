import { once } from 'node:events';

const INCOMPLETE_LIMIT_MS = 3_000;
// Leaves time to disconnect from the database before the limit in server.js.
const ACTIVE_LIMIT_MS = 8_000;

/**
 * Prepares an HTTP server to close without waiting for clients that never finish.
 * Call it before the server starts listening, because it follows every connection.
 *
 * The returned function stops accepting connections and closes idle ones at once. A
 * connection that has not sent a complete request is closed after three seconds. A
 * complete request may finish, but is cut off after eight.
 *
 * @returns {() => Promise<void>} resolves when no connection is left
 */
export function prepareGracefulClose(server, logger) {
  const sockets = new Set();
  const requests = new Set();
  let isClosing = false;

  server.on('connection', (socket) => {
    sockets.add(socket);
    socket.once('close', () => sockets.delete(socket));
  });
  server.on('request', (req, res) => {
    requests.add(req);
    res.once('close', () => {
      requests.delete(req);
      if (!isClosing) return;
      // Otherwise the connection would be kept alive for the client's next request. Only
      // this one, and only if nothing sent on it is still waiting: closeIdleConnections()
      // would also drop queued requests and answers that are still being sent.
      const isWaiting = [...requests].some((other) => other.socket === req.socket);
      if (!isWaiting) req.socket.destroy();
    });
  });

  // Node's closeIdleConnections() leaves out connections that never sent a complete request.
  const closeIncomplete = () => {
    const active = new Set([...requests].filter((req) => req.complete).map((req) => req.socket));
    for (const socket of sockets) {
      if (!active.has(socket)) socket.destroy();
    }
  };

  return async function close() {
    const closed = once(server, 'close');
    isClosing = true;
    // Also closes the connections that are idle now.
    server.close();

    const incompleteTimer = setTimeout(closeIncomplete, INCOMPLETE_LIMIT_MS);
    const activeTimer = setTimeout(() => {
      logger.warn({ requests: requests.size }, 'Closing with requests unanswered');
      server.closeAllConnections();
    }, ACTIVE_LIMIT_MS);
    try {
      await closed;
    } finally {
      clearTimeout(incompleteTimer);
      clearTimeout(activeTimer);
    }
  };
}
