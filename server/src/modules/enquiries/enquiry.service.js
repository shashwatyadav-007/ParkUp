import { AppError } from '../../utils/AppError.js';
import { Enquiry, ENQUIRY_STATUS } from './enquiry.model.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_PER_DAY = 5;

/** @throws {AppError} RATE_LIMITED after a few in one day */
export async function sendEnquiry({ driverId, topic, name, email, phone, message, now }) {
  const recent = { driverId, createdAt: { $gt: new Date(now.getTime() - DAY_MS) } };
  if ((await Enquiry.countDocuments(recent)) >= MAX_PER_DAY) {
    throw new AppError('RATE_LIMITED', 429, 'You have sent several messages today already.');
  }
  const status = ENQUIRY_STATUS.NEW;
  // From the same clock as the limit above.
  await Enquiry.create({ driverId, topic, status, name, email, phone, message, createdAt: now });
}

/** Lists enquiries for administrators, newest first. */
export async function listEnquiries({ status, page, limit }) {
  const filter = status ? { status } : {};
  const total = await Enquiry.countDocuments(filter);
  const enquiries = await Enquiry.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
  const items = enquiries.map((each) => ({
    id: String(each._id),
    topic: each.topic,
    status: each.status,
    name: each.name,
    email: each.email,
    phone: each.phone ?? null,
    message: each.message,
    createdAt: each.createdAt,
  }));
  return { enquiries: items, total };
}

/** @throws {AppError} NOT_FOUND */
export async function setEnquiryStatus({ enquiryId, status }) {
  const { matchedCount } = await Enquiry.updateOne({ _id: enquiryId }, { $set: { status } });
  if (matchedCount === 0) throw new AppError('NOT_FOUND', 404, 'That message does not exist.');
}
