import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { bookingPolicy } from './config/bookingPolicy.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { requestLogger } from './middleware/requestLogger.js';
import { requireClientOrigin } from './middleware/requireClientOrigin.js';
import { createAdminRouter } from './modules/admin/admin.routes.js';
import { createEnquiryRouter } from './modules/enquiries/enquiry.routes.js';
import {
  createFacilityRouter,
  createLocalityRouter,
} from './modules/facilities/facility.routes.js';
import { createSessionRouter } from './modules/guests/guestSession.routes.js';
import { createHealthRouter } from './modules/health/health.routes.js';
import { createReservationRouter } from './modules/reservations/reservation.routes.js';
import { createVehicleRouter } from './modules/vehicles/vehicle.routes.js';

/** Builds the Express application without starting it, so that tests can import it. */
export function createApp({ config, logger, isDatabaseReady, clock = () => new Date() }) {
  const app = express();

  app.use(requestLogger(logger));
  app.use(helmet());
  // A list, so that the header is sent only when the origin matches.
  app.use(cors({ origin: [config.clientOrigin], credentials: true }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/health', createHealthRouter({ isDatabaseReady }));

  const api = express.Router();
  api.use(requireClientOrigin(config.clientOrigin));
  api.use('/session', createSessionRouter({ isSecure: config.environment === 'production' }));
  api.use('/facilities', createFacilityRouter({ clock }));
  api.use('/reservations', createReservationRouter({ clock, policy: bookingPolicy }));
  api.use('/localities', createLocalityRouter());
  api.use('/vehicles', createVehicleRouter());
  api.use('/enquiries', createEnquiryRouter({ clock }));
  api.use(
    '/admin',
    createAdminRouter({ accessKey: config.adminAccessKey, clock, policy: bookingPolicy }),
  );
  app.use('/api/v1', api);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
