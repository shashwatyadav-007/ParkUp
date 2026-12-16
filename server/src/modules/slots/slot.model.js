import mongoose from 'mongoose';

import { VEHICLE_TYPES } from '../facilities/facility.model.js';

export const SLOT_STATUS = Object.freeze({ ACTIVE: 'ACTIVE', OUT_OF_SERVICE: 'OUT_OF_SERVICE' });
export const SLOT_TYPES = Object.freeze(['STANDARD', 'ACCESSIBLE', 'EV']);

const slotSchema = new mongoose.Schema(
  {
    facilityId: { type: mongoose.ObjectId, ref: 'Facility', required: true },
    floor: { type: Number, required: true },
    code: { type: String, required: true },
    type: { type: String, enum: SLOT_TYPES, required: true },
    vehicleType: { type: String, enum: VEHICLE_TYPES, required: true, default: 'CAR' },
    status: { type: String, enum: Object.values(SLOT_STATUS), required: true },
    // The slot lock. Changed only by withSlotLock, and says nothing about availability.
    reservationVersion: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

slotSchema.index({ facilityId: 1, code: 1 }, { unique: true });

export const Slot = mongoose.model('Slot', slotSchema);
