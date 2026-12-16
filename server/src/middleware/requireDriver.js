import { findDriverId } from '../modules/guests/guestSession.service.js';
import { AppError } from '../utils/AppError.js';

export const GUEST_COOKIE = 'parkup_guest';

export function readCookie(req, name) {
  const prefix = `${name}=`;
  const pair = (req.headers.cookie ?? '').split(/; */).find((part) => part.startsWith(prefix));
  return pair?.slice(prefix.length);
}

/** Sets `req.driverId` from the session cookie, the only source of identity. */
export async function requireDriver(req, _res, next) {
  const token = readCookie(req, GUEST_COOKIE);
  const driverId = token ? await findDriverId(token) : null;
  if (!driverId) throw new AppError('UNAUTHENTICATED', 401, 'Your session has ended.');
  req.driverId = driverId;
  next();
}
