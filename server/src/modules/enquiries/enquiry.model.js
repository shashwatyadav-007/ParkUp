import mongoose from 'mongoose';

export const ENQUIRY_TOPICS = Object.freeze(['CONTACT', 'OWNER', 'PLATFORM']);
export const ENQUIRY_STATUS = Object.freeze({ NEW: 'NEW', CLOSED: 'CLOSED' });

const enquirySchema = new mongoose.Schema(
  {
    driverId: { type: mongoose.ObjectId, ref: 'GuestSession', required: true },
    topic: { type: String, enum: ENQUIRY_TOPICS, required: true },
    status: { type: String, enum: Object.values(ENQUIRY_STATUS), required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: String,
    message: { type: String, required: true },
  },
  { timestamps: true },
);

enquirySchema.index({ status: 1, createdAt: -1 });
enquirySchema.index({ driverId: 1, createdAt: -1 });

export const Enquiry = mongoose.model('Enquiry', enquirySchema);
