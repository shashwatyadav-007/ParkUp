import { Router } from 'express';

import { GUEST_COOKIE, readCookie } from '../../middleware/requireDriver.js';
import { createGuestSession, findDriverId } from './guestSession.service.js';

const LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

/** Public: it is how a browser gets an identity. Keeps the one it has, if it is valid. */
export function createSessionRouter({ isSecure }) {
  const router = Router();
  router.post('/', async (req, res) => {
    const existing = readCookie(req, GUEST_COOKIE);
    if (!existing || !(await findDriverId(existing))) {
      res.cookie(GUEST_COOKIE, await createGuestSession(), {
        httpOnly: true,
        sameSite: 'lax',
        secure: isSecure,
        path: '/api',
        maxAge: LIFETIME_MS,
      });
    }
    res.status(204).end();
  });
  return router;
}
