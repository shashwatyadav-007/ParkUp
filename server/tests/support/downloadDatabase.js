import { MongoBinary } from 'mongodb-memory-server';

import { MONGODB_VERSION } from './databaseVersion.js';

/** Fetches the test database once, before any test can time out waiting for it. */
export default async function setup() {
  await MongoBinary.getPath({ version: MONGODB_VERSION });
}
