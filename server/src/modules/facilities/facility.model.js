import mongoose from 'mongoose';

export const VEHICLE_TYPES = Object.freeze([
  'TWO_WHEELER',
  'THREE_WHEELER',
  'CAR',
  'VAN',
  'BUS',
  'TRUCK',
]);
export const CATEGORIES = Object.freeze([
  'AIRPORT',
  'RAILWAY_STATION',
  'METRO_STATION',
  'IT_PARK',
  'SHOPPING',
  'COMMERCIAL',
  'RESIDENTIAL',
  'OTHER',
]);
export const COVER_TYPES = Object.freeze(['COVERED', 'OPEN']);
export const FEATURES = Object.freeze([
  'CCTV',
  'SECURITY_GUARD',
  'GATED_ENTRY',
  'RAMP',
  'LIFT',
  'ACCESSIBLE_TOILET',
]);
export const FACILITY_STATUS = Object.freeze({ ACTIVE: 'ACTIVE', INACTIVE: 'INACTIVE' });

const embedded = { _id: false };
const floorSchema = new mongoose.Schema(
  {
    level: { type: Number, required: true },
    name: { type: String, required: true },
  },
  embedded,
);
const rateSchema = new mongoose.Schema(
  {
    vehicleType: { type: String, enum: VEHICLE_TYPES, required: true },
    hourlyPaise: { type: Number, required: true },
    dailyPaise: { type: Number, required: true },
    // Null where parking by the month is not offered.
    monthlyPaise: { type: Number, default: null },
  },
  embedded,
);
const metroSchema = new mongoose.Schema(
  {
    station: { type: String, required: true },
    distanceMeters: { type: Number, required: true },
  },
  embedded,
);
const peakSchema = new mongoose.Schema(
  {
    startsAtMinute: { type: Number, required: true },
    endsAtMinute: { type: Number, required: true },
    extraPercent: { type: Number, required: true },
  },
  embedded,
);

const facilitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    // Demonstration data, which the client must label as such.
    isDemo: { type: Boolean, required: true, default: false },
    status: { type: String, enum: Object.values(FACILITY_STATUS), required: true },
    locality: { type: String, required: true },
    address: { type: String, required: true },
    pinCode: { type: String, required: true },
    // GeoJSON: longitude comes first.
    location: {
      type: { type: String, enum: ['Point'], required: true },
      coordinates: { type: [Number], required: true },
    },
    landmarks: { type: [String], required: true },
    metro: { type: metroSchema, default: null },
    timeZone: { type: String, required: true },
    // Minutes after midnight in the facility's time zone. 0 to 1440 means always open.
    opensAtMinute: { type: Number, required: true },
    closesAtMinute: { type: Number, required: true },
    category: { type: String, enum: CATEGORIES, required: true, default: 'OTHER' },
    description: { type: String, default: '' },
    cover: { type: String, enum: COVER_TYPES, required: true },
    features: { type: [{ type: String, enum: FEATURES }], required: true },
    // One for each supported vehicle type.
    rates: { type: [rateSchema], required: true },
    peak: { type: peakSchema, default: null },
    evFeePaise: { type: Number, required: true, default: 0 },
    // Embedded: a building has few floors, and they are always shown with it.
    floors: { type: [floorSchema], required: true },
    // Lower-case copy of everything that the search box covers.
    searchText: { type: String, required: true },
  },
  { timestamps: true },
);

facilitySchema.index({ name: 1 }, { unique: true });
facilitySchema.index({ status: 1, locality: 1 });
facilitySchema.index({ location: '2dsphere' });

export const Facility = mongoose.model('Facility', facilitySchema);
