import mongoose from 'mongoose';

export const RESERVATION_STATUS = Object.freeze({
  HELD: 'HELD',
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED',
});

const embedded = { _id: false };
const vehicleSchema = new mongoose.Schema(
  {
    registration: { type: String, required: true },
    // Not called `type`, which Mongoose would read as a type declaration.
    vehicleType: { type: String, required: true },
    model: { type: String, required: true },
  },
  embedded,
);
const priceSchema = new mongoose.Schema(
  {
    currency: { type: String, required: true },
    lines: [
      new mongoose.Schema(
        {
          kind: { type: String, required: true },
          minutes: { type: Number, required: true },
          ratePaise: { type: Number, required: true },
          amountPaise: { type: Number, required: true },
        },
        embedded,
      ),
    ],
    totalPaise: { type: Number, required: true },
  },
  embedded,
);

const reservationSchema = new mongoose.Schema(
  {
    slotId: { type: mongoose.ObjectId, ref: 'Slot', required: true },
    facilityId: { type: mongoose.ObjectId, ref: 'Facility', required: true },
    driverId: { type: mongoose.ObjectId, ref: 'GuestSession', required: true },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    status: { type: String, enum: Object.values(RESERVATION_STATUS), required: true },
    holdExpiresAt: { type: Date, required: true },
    // Shown to people and printed in the QR code. Knowing it gives no access to anything.
    // Missing, like the two below, from reservations made before they existed.
    reference: String,
    // Copies, so that later changes to the vehicle or the rates do not alter a booking.
    vehicle: vehicleSchema,
    price: priceSchema,
    idempotencyKey: { type: String, required: true },
    requestHash: { type: String, required: true },
    cancelledAt: Date,
    cancelledBy: mongoose.ObjectId,
  },
  { timestamps: true },
);

reservationSchema.index({ slotId: 1, status: 1, startAt: 1 });
reservationSchema.index({ facilityId: 1, status: 1, startAt: 1 });
reservationSchema.index({ driverId: 1, startAt: -1 });
reservationSchema.index({ driverId: 1, idempotencyKey: 1 }, { unique: true });

reservationSchema.index(
  { reference: 1 },
  { unique: true, partialFilterExpression: { reference: { $type: 'string' } } },
);

export const Reservation = mongoose.model('Reservation', reservationSchema);
