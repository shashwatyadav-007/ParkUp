import { once } from 'node:events';

import { MongoMemoryReplSet, MongoMemoryServer } from 'mongodb-memory-server';

import { MONGODB_VERSION } from './databaseVersion.js';
import { allowFreePort } from './testAddresses.js';

export const REPLICA_SET = 'parkup-test';
const DATABASE = 'parkup_test';
const binary = { version: MONGODB_VERSION };

/** Starts a one-member replica set on a free port. */
export async function startReplicaSet() {
  // Allowed before starting, because the library itself connects to set it up. If the
  // library had to choose another port, the guard would refuse it.
  const port = await allowFreePort();
  const replicaSet = await MongoMemoryReplSet.create({
    binary,
    instanceOpts: [{ port }],
    replSet: {
      count: 1,
      name: REPLICA_SET,
      storageEngine: 'wiredTiger',
      // Allows fail points, which simulate a database that stops answering.
      args: ['--setParameter', 'enableTestCommands=1'],
    },
  });
  const [member] = replicaSet.servers;
  return {
    port,
    uri: replicaSet.getUri(DATABASE),
    // Stops and restarts only the process, keeping its data, as in a real outage.
    // Restarting the whole set would also reconfigure it, which can collide with
    // the server's own start-up and fail at random.
    async pause() {
      // Wait for the process to close completely. The library would otherwise take its
      // late close event for a failure of the next process.
      const closed = once(member.instanceInfo.instance.mongodProcess, 'close');
      await member.stop({ doCleanup: false });
      await closed;
    },
    resume: () => member.start(true),
    remove: () => replicaSet.stop({ doCleanup: true }),
  };
}

/** Starts a server that is not a replica set. */
export async function startStandalone() {
  const port = await allowFreePort();
  const server = await MongoMemoryServer.create({ binary, instance: { port } });
  return { port, remove: () => server.stop({ doCleanup: true }) };
}

export function uriFor(port, replicaSet = REPLICA_SET) {
  return `mongodb://127.0.0.1:${port}/${DATABASE}?replicaSet=${replicaSet}`;
}
