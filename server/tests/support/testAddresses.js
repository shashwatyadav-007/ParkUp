import { once } from 'node:events';
import { createServer } from 'node:net';

// 27017 is an unrelated local server and 27018 is the development database.
const FORBIDDEN_PORTS = [27017, 27018];
const allowed = new Set();

/** Lets this test file connect to a port on which it runs a temporary server. */
export function allowTestAddress(port) {
  if (FORBIDDEN_PORTS.includes(port)) {
    throw new Error(`Tests must never use port ${port}.`);
  }
  allowed.add(`127.0.0.1:${port}`);
}

/** Finds a port that nothing is using, and allows it. */
export async function allowFreePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  allowTestAddress(port);
  return port;
}

/** Refuses anything that was not explicitly allowed, including a database from .env. */
export function assertTestAddresses(hosts) {
  if (hosts.length === 0) {
    throw new Error('Tests may only connect to temporary databases, by explicit address.');
  }
  for (const host of hosts) {
    if (!allowed.has(String(host))) {
      throw new Error(`Tests may only connect to temporary databases, not to ${host}.`);
    }
  }
}
