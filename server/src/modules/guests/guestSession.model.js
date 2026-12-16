import mongoose from 'mongoose';

const guestSessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true, select: false },
    // Set only after the administrator's access key was given.
    adminUntil: Date,
  },
  { timestamps: true },
);

guestSessionSchema.index({ tokenHash: 1 }, { unique: true });

export const GuestSession = mongoose.model('GuestSession', guestSessionSchema);
