import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';

import { allowTestAddress } from '../support/testAddresses.js';
import { uriFor } from '../support/temporaryDatabase.js';

const refused = /Tests may only connect to temporary databases/;

describe('the test database guard', () => {
  it.each([27017, 27018])('refuses port %i through every way of connecting', async (port) => {
    await expect(mongoose.connect(uriFor(port, 'rs0'))).rejects.toThrow(refused);
    await expect(mongoose.createConnection(uriFor(port)).asPromise()).rejects.toThrow(refused);
    const client = new mongoose.mongo.MongoClient(uriFor(port));
    await expect(client.connect()).rejects.toThrow(refused);
    await expect(client.db().command({ ping: 1 })).rejects.toThrow(refused);
  });

  it('refuses those ports even among several hosts or under another host name', async () => {
    const several = 'mongodb://127.0.0.1:1,127.0.0.1:27018/parkup?replicaSet=rs0';
    await expect(mongoose.connect(several)).rejects.toThrow(refused);
    await expect(mongoose.connect('mongodb://localhost:27018/parkup')).rejects.toThrow(refused);
  });

  it('refuses any address that no test started, such as one from .env', async () => {
    await expect(mongoose.connect('mongodb://db.example:5000/parkup')).rejects.toThrow(refused);
  });

  it.each([27017, 27018])('cannot be told to allow port %i', (port) => {
    expect(() => allowTestAddress(port)).toThrow(/must never use port/);
  });
});
