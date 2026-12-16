import mongoose from 'mongoose';

import { VEHICLE_TYPES } from '../facilities/facility.model.js';

const vehicleSchema = new mongoose.Schema(
  {
    driverId: { type: mongoose.ObjectId, ref: 'GuestSession', required: true },
    registration: { type: String, required: true },
    type: { type: String, enum: VEHICLE_TYPES, required: true },
    model: { type: String, required: true },
  },
  { timestamps: true },
);

vehicleSchema.index({ driverId: 1, registration: 1 }, { unique: true });

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);
