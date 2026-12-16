import mongoose from 'mongoose';

const STARTUP_LIMIT_MS = 5_000;
// Leaves room to answer within the three seconds allowed by docs/API_SPECIFICATION.md.
const READINESS_LIMIT_MS = 2_000;

/** Raised when the configured replica set cannot be used. Holds no connection details. */
export class DatabaseUnavailableError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'DatabaseUnavailableError';
  }
}

async function withinLimit(promise, limitMs) {
  let timer;
  const limit = new Promise((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new DatabaseUnavailableError(`The database did not answer within ${limitMs} ms.`));
    }, limitMs);
  });
  try {
    return await Promise.race([promise, limit]);
  } finally {
    clearTimeout(timer);
  }
}

// `hello` only reports state. It writes nothing and needs no privileges, so it
// does not show that the configured user is allowed to write.
async function requireWritablePrimary(expectedReplicaSet, limitMs) {
  const { db } = mongoose.connection;
  if (!db) throw new DatabaseUnavailableError('The database is not connected.');
  const state = await withinLimit(db.command({ hello: 1 }, { timeoutMS: limitMs }), limitMs);
  if (state.setName !== expectedReplicaSet) {
    throw new DatabaseUnavailableError('The database is not the configured replica set.');
  }
  if (!state.isWritablePrimary) {
    throw new DatabaseUnavailableError('The replica set has no writable primary.');
  }
}

// Uniqueness rules hold only once their index exists, so requests wait for this. In
// production a reviewed deployment step does it (docs/DATABASE_DESIGN.md).
async function createIndexes() {
  for (const model of Object.values(mongoose.models)) await model.createIndexes();
}

/**
 * Connects to the configured replica set and confirms that it has a writable primary.
 *
 * @returns {Promise<{ isReady: () => Promise<boolean>, disconnect: () => Promise<void> }>}
 * @throws {DatabaseUnavailableError} if it cannot be used
 */
export async function connectDatabase({ config, logger }) {
  const { uri, replicaSet } = config.mongodb;
  // Fail at once when disconnected instead of queueing operations.
  mongoose.set('bufferCommands', false);

  try {
    await mongoose.connect(uri, {
      // Done below instead, once the database has proved to be the right one.
      autoIndex: false,
      autoCreate: false,
      serverSelectionTimeoutMS: STARTUP_LIMIT_MS,
    });
    await requireWritablePrimary(replicaSet, STARTUP_LIMIT_MS);
    if (config.environment !== 'production') await createIndexes();
  } catch (error) {
    await mongoose.disconnect();
    throw new DatabaseUnavailableError(
      `Could not use the MongoDB replica set "${replicaSet}". Check that MongoDB is running at ` +
        'the address in MONGODB_URI, that it is a replica set with this name, and that it has a primary.',
      { cause: error },
    );
  }
  logger.info({ replicaSet }, 'Database is connected');

  return {
    async isReady() {
      try {
        await requireWritablePrimary(replicaSet, READINESS_LIMIT_MS);
        return true;
      } catch (error) {
        logger.warn({ reason: error.message }, 'Database is not ready');
        return false;
      }
    },
    async disconnect() {
      await mongoose.disconnect();
      logger.info('Database is disconnected');
    },
  };
}
