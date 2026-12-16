import { isAdmin } from '../modules/guests/guestSession.service.js';
import { AppError } from '../utils/AppError.js';

/** Needs requireDriver before it. Asks the database every time, so that access can end. */
export function requireAdmin({ clock }) {
  return async (req, _res, next) => {
    if (!(await isAdmin(req.driverId, { now: clock() }))) {
      throw new AppError('FORBIDDEN', 403, 'Only an administrator can do this.');
    }
    next();
  };
}
