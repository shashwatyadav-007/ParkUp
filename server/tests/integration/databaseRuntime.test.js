import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { MONGODB_VERSION } from '../support/databaseVersion.js';
import { REPLICA_SET, startReplicaSet } from '../support/temporaryDatabase.js';

// RT-2 in docs/TESTING_STRATEGY.md.
describe('RT-2: the test database', () => {
  let database;
  let connection;

  beforeAll(async () => {
    database = await startReplicaSet();
    connection = await mongoose.createConnection(database.uri).asPromise();
  });

  afterAll(async () => {
    await connection?.close();
    await database?.remove();
  });

  it('is the pinned version, running as a replica set', async () => {
    const { version } = await connection.db.command({ buildInfo: 1 });
    const { setName, isWritablePrimary } = await connection.db.command({ hello: 1 });
    expect({ version, setName, isWritablePrimary }).toEqual({
      version: MONGODB_VERSION,
      setName: REPLICA_SET,
      isWritablePrimary: true,
    });
  });

  it('commits and rolls back transactions through Mongoose', async () => {
    const records = connection.collection('runtime_check');
    await connection.transaction(async (session) => {
      await records.insertOne({ name: 'committed' }, { session });
    });
    await expect(
      connection.transaction(async (session) => {
        await records.insertOne({ name: 'rolled back' }, { session });
        throw new Error('abort');
      }),
    ).rejects.toThrow('abort');
    const names = (await records.find().toArray()).map(({ name }) => name);
    expect(names).toEqual(['committed']);
  });
});
