import { setTimeout as delay } from 'node:timers/promises';

import mongoose from 'mongoose';

import { AppError } from './AppError.js';

const FIRST_BACKOFF_MS = 5;
const LONGEST_BACKOFF_MS = 200;

const hasLabel = (error, label) =>
  error instanceof mongoose.mongo.MongoError && error.hasErrorLabel(label);

/**
 * Runs `operation(session)` in a transaction, as ADR-0005 requires. It is run again
 * after a conflict, so it must have no effect outside the database.
 *
 * The driver's own withTransaction() is not used: it retries for 120 seconds, and in
 * driver 7 its `timeoutMS` option has no effect.
 *
 * @throws {AppError} RETRY_LATER if it cannot finish within `retryLimitMs`
 * @throws whatever `operation` throws, after everything it wrote has been undone
 */
export async function runInTransaction(operation, { retryLimitMs }) {
  const deadline = performance.now() + retryLimitMs;

  const giveUp = (cause) => {
    const error = new AppError(
      'RETRY_LATER',
      503,
      'This slot is very busy at the moment. Please try again.',
    );
    error.cause = cause;
    throw error;
  };
  const requireTimeLeft = (cause) => {
    if (performance.now() >= deadline) giveUp(cause);
  };

  const commit = async (session) => {
    for (;;) {
      try {
        await session.commitTransaction();
        return;
      } catch (error) {
        // The commit may have succeeded, so repeat only the commit, never the operation.
        if (!hasLabel(error, 'UnknownTransactionCommitResult')) throw error;
        requireTimeLeft(error);
        await delay(LONGEST_BACKOFF_MS / 4);
      }
    }
  };

  const session = await mongoose.startSession();
  try {
    for (let attempt = 0; ; attempt += 1) {
      session.startTransaction({
        readPreference: 'primary',
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
        maxCommitTimeMS: retryLimitMs,
      });
      try {
        const result = await operation(session);
        await commit(session);
        return result;
      } catch (error) {
        if (session.inTransaction()) await session.abortTransaction();
        // No primary could be found. The result of a commit is then unknown, and repeating
        // the request is safe either way.
        if (error instanceof mongoose.mongo.MongoServerSelectionError) giveUp(error);
        if (!hasLabel(error, 'TransientTransactionError')) throw error;
        requireTimeLeft(error);
        const longest = Math.min(FIRST_BACKOFF_MS * 2 ** attempt, LONGEST_BACKOFF_MS);
        await delay(Math.random() * longest);
        requireTimeLeft(error);
      }
    }
  } finally {
    await session.endSession();
  }
}
