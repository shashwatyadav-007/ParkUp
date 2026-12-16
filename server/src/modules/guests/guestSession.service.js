import { createHash, randomBytes } from 'node:crypto';

import { GuestSession } from './guestSession.model.js';

// A fast hash is enough: the token is 256 random bits, not a password.
const hash = (token) => createHash('sha256').update(token).digest('hex');

/** Creates an anonymous driver, and returns the only copy of the token that proves it. */
export async function createGuestSession() {
  const token = randomBytes(32).toString('base64url');
  await GuestSession.create({ tokenHash: hash(token) });
  return token;
}

/** @returns {Promise<string | null>} the driver's ID, or null if the token is unknown */
export async function findDriverId(token) {
  const session = await GuestSession.exists({ tokenHash: hash(token) });
  return session ? String(session._id) : null;
}

/** Makes a session an administrator's until a time, or ends that with null. */
export async function setAdminUntil(driverId, adminUntil) {
  const change = adminUntil ? { $set: { adminUntil } } : { $unset: { adminUntil: '' } };
  await GuestSession.updateOne({ _id: driverId }, change);
}

export async function isAdmin(driverId, { now, session = null }) {
  const filter = { _id: driverId, adminUntil: { $gt: now } };
  return (await GuestSession.exists(filter).session(session)) !== null;
}
