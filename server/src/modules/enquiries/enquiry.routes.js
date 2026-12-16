import { Router } from 'express';
import { z } from 'zod';

import { requireDriver } from '../../middleware/requireDriver.js';
import { objectId, pagination, validate } from '../../utils/validate.js';
import { ENQUIRY_STATUS, ENQUIRY_TOPICS } from './enquiry.model.js';
import { listEnquiries, sendEnquiry, setEnquiryStatus } from './enquiry.service.js';

const textOf = (max) =>
  z
    .string({ error: 'is required' })
    .trim()
    .min(1, { error: 'is required' })
    .max(max, { error: `must have at most ${max} characters` });

const enquiryBody = z.strictObject({
  topic: z.enum(ENQUIRY_TOPICS, { error: `must be one of ${ENQUIRY_TOPICS.join(', ')}` }),
  name: textOf(80),
  email: z.email({ error: 'must be an email address' }).max(200),
  // Indian mobile numbers, with or without the country code.
  phone: z
    .string()
    .transform((value) => value.replace(/[\s-]/g, ''))
    .refine((value) => /^(?:\+?91|0)?[6-9]\d{9}$/.test(value), {
      error: 'must be an Indian mobile number',
    })
    .optional(),
  message: textOf(2_000),
});
const statuses = Object.values(ENQUIRY_STATUS);
const status = z.enum(statuses, { error: `must be one of ${statuses.join(', ')}` });

/** Needs a guest session only, so that one browser cannot send without limit. */
export function createEnquiryRouter({ clock }) {
  const router = Router();
  router.use(requireDriver);
  router.post('/', async (req, res) => {
    const { topic, name, email, phone, message } = validate(enquiryBody, req.body);
    const { driverId } = req;
    await sendEnquiry({ driverId, topic, name, email, phone, message, now: clock() });
    req.log.info({ topic }, 'Enquiry received');
    res.status(204).end();
  });
  return router;
}

/** Mounted under /admin, behind its permission check. */
export function createEnquiryAdminRouter() {
  const router = Router();
  router.get('/', async (req, res) => {
    const query = validate(pagination.extend({ status: status.optional() }), req.query);
    const { enquiries, total } = await listEnquiries(query);
    res.json({ data: enquiries, meta: { page: query.page, limit: query.limit, total } });
  });
  router.patch('/:id', async (req, res) => {
    const { id: enquiryId } = validate(z.strictObject({ id: objectId }), req.params);
    const body = validate(z.strictObject({ status }), req.body);
    await setEnquiryStatus({ enquiryId, status: body.status });
    res.status(204).end();
  });
  return router;
}
