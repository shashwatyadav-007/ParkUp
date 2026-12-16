import { addMissingDetails, createFacilityIfMissing } from '../facilities/facility.service.js';
import { SLOT_STATUS } from '../slots/slot.model.js';
import { createMissingSlots } from '../slots/slot.service.js';

const at = (hours) => hours * 60;
const rupees = (amount) => amount * 100;
/** Rates in rupees by the hour, day and month. */
const rate = (vehicleType, hourly, daily, monthly) => ({
  vehicleType,
  hourlyPaise: rupees(hourly),
  dailyPaise: rupees(daily),
  monthlyPaise: monthly === undefined ? null : rupees(monthly),
});
const rates = (car, carDaily, twoWheeler, twoWheelerDaily, carMonthly, twoWheelerMonthly) => [
  rate('CAR', car, carDaily, carMonthly),
  rate('TWO_WHEELER', twoWheeler, twoWheelerDaily, twoWheelerMonthly),
];
const peak = (from, to, extraPercent) => ({
  startsAtMinute: at(from),
  endsAtMinute: at(to),
  extraPercent,
});

// None of these facilities exists. The localities, landmarks, PIN codes and metro stations
// are real; positions and distances are rough, and the prices are made up.
const places = [
  {
    locality: 'Koramangala',
    category: 'COMMERCIAL',
    description: 'Covered parking for offices and cafes, with lifts to the street.',
    address: 'Demonstration site near 80 Feet Road, Koramangala, Bengaluru',
    pinCode: '560034',
    latitude: 12.9352,
    longitude: 77.6245,
    landmarks: ['80 Feet Road', 'Jyoti Nivas College', 'Koramangala Indoor Stadium'],
    metro: { station: 'Central Silk Board', distanceMeters: 2000 },
    hours: [at(6), at(24)],
    cover: 'COVERED',
    features: ['CCTV', 'SECURITY_GUARD', 'LIFT', 'RAMP'],
    rates: rates(50, 400, 20, 150, 4500, 1500),
    peak: peak(17, 21, 20),
    evFeePaise: rupees(80),
    floors: ['Basement', 'Ground floor'],
  },
  {
    locality: 'Indiranagar',
    category: 'SHOPPING',
    description: 'One basement close to shops and restaurants.',
    address: 'Demonstration site near 100 Feet Road, Indiranagar, Bengaluru',
    pinCode: '560038',
    latitude: 12.9745,
    longitude: 77.6405,
    landmarks: ['100 Feet Road', 'CMH Road'],
    metro: { station: 'Indiranagar', distanceMeters: 500 },
    hours: [at(7), at(23)],
    cover: 'COVERED',
    features: ['CCTV', 'SECURITY_GUARD', 'GATED_ENTRY'],
    rates: rates(60, 450, 20, 160),
    peak: peak(18, 22, 25),
    evFeePaise: 0,
    floors: ['Basement'],
  },
  {
    locality: 'Whitefield',
    category: 'IT_PARK',
    description: 'Two covered floors for people who work in the tech parks.',
    address: 'Demonstration site near ITPL Main Road, Whitefield, Bengaluru',
    pinCode: '560066',
    latitude: 12.9858,
    longitude: 77.735,
    landmarks: ['International Tech Park (ITPL)', 'ITPL Main Road'],
    metro: { station: 'Pattandur Agrahara', distanceMeters: 400 },
    hours: [0, at(24)],
    cover: 'COVERED',
    features: ['CCTV', 'SECURITY_GUARD', 'GATED_ENTRY', 'LIFT', 'RAMP', 'ACCESSIBLE_TOILET'],
    rates: rates(40, 250, 15, 90, 3500, 1200),
    peak: peak(8, 11, 15),
    evFeePaise: rupees(100),
    floors: ['Ground floor', 'First floor'],
  },
  {
    locality: 'Electronic City',
    category: 'IT_PARK',
    description: 'A guarded open yard for commuters.',
    address: 'Demonstration site near Hosur Road, Electronic City Phase 1, Bengaluru',
    pinCode: '560100',
    latitude: 12.8465,
    longitude: 77.6655,
    landmarks: ['Electronic City Phase 1', 'Hosur Road'],
    metro: { station: 'Electronic City', distanceMeters: 700 },
    hours: [0, at(24)],
    cover: 'OPEN',
    features: ['CCTV', 'SECURITY_GUARD', 'GATED_ENTRY'],
    rates: rates(30, 180, 10, 60, 2500, 900),
    peak: null,
    evFeePaise: rupees(90),
    floors: ['Open yard'],
  },
  {
    locality: 'MG Road',
    category: 'METRO_STATION',
    description: 'Two basements for shopping, work and the metro.',
    address: 'Demonstration site near Mahatma Gandhi Road, Bengaluru',
    pinCode: '560001',
    latitude: 12.9748,
    longitude: 77.6085,
    landmarks: ['Brigade Road', 'Cubbon Park', 'Commercial Street'],
    metro: { station: 'Mahatma Gandhi Road', distanceMeters: 250 },
    hours: [at(7), at(24)],
    cover: 'COVERED',
    features: ['CCTV', 'SECURITY_GUARD', 'LIFT', 'RAMP', 'ACCESSIBLE_TOILET'],
    rates: rates(80, 600, 30, 220),
    peak: peak(17, 22, 30),
    evFeePaise: rupees(100),
    floors: ['Lower basement', 'Upper basement'],
  },
  {
    locality: 'Hebbal',
    category: 'RESIDENTIAL',
    description: 'A simple open yard, mostly used by residents.',
    address: 'Demonstration site near Bellary Road, Hebbal, Bengaluru',
    pinCode: '560024',
    latitude: 13.0358,
    longitude: 77.597,
    landmarks: ['Hebbal Flyover', 'Hebbal Lake'],
    metro: null,
    hours: [at(5), at(23)],
    cover: 'OPEN',
    features: ['SECURITY_GUARD'],
    rates: rates(25, 150, 10, 50, 2000, 700),
    peak: null,
    evFeePaise: 0,
    floors: ['Open yard'],
  },
  {
    locality: 'Jayanagar',
    category: 'SHOPPING',
    description: 'Open parking near the shopping complex.',
    address: 'Demonstration site near 4th Block, Jayanagar, Bengaluru',
    pinCode: '560011',
    latitude: 12.9285,
    longitude: 77.5832,
    landmarks: ['Jayanagar 4th Block', 'Jayanagar Shopping Complex'],
    metro: { station: 'Jayanagar', distanceMeters: 400 },
    hours: [at(8), at(22)],
    cover: 'OPEN',
    features: ['CCTV', 'RAMP'],
    rates: rates(30, 200, 10, 70),
    peak: peak(17, 20, 20),
    evFeePaise: 0,
    floors: ['Open yard'],
  },
  {
    locality: 'Majestic',
    category: 'RAILWAY_STATION',
    description: 'Covered parking for train, bus and metro travellers.',
    address: 'Demonstration site near Kempegowda Bus Station, Majestic, Bengaluru',
    pinCode: '560009',
    latitude: 12.977,
    longitude: 77.5725,
    landmarks: ['Kempegowda Bus Station', 'KSR Bengaluru railway station'],
    metro: { station: 'Nadaprabhu Kempegowda Station, Majestic', distanceMeters: 300 },
    hours: [0, at(24)],
    cover: 'COVERED',
    features: ['CCTV', 'SECURITY_GUARD', 'GATED_ENTRY', 'LIFT', 'RAMP'],
    rates: rates(45, 300, 15, 100, 4000, 1300),
    peak: peak(8, 11, 20),
    evFeePaise: rupees(80),
    floors: ['Basement', 'Ground floor'],
  },
  {
    locality: 'Marathahalli',
    category: 'COMMERCIAL',
    description: 'Open parking beside the Outer Ring Road.',
    address: 'Demonstration site near Outer Ring Road, Marathahalli, Bengaluru',
    pinCode: '560037',
    latitude: 12.9569,
    longitude: 77.7011,
    landmarks: ['Marathahalli Bridge', 'Outer Ring Road'],
    metro: null,
    hours: [at(6), at(23)],
    cover: 'OPEN',
    features: ['CCTV', 'SECURITY_GUARD'],
    rates: rates(35, 220, 15, 80, 2800, 1000),
    peak: peak(8, 11, 15),
    evFeePaise: 0,
    floors: ['Open yard'],
  },
  {
    locality: 'HSR Layout',
    category: 'RESIDENTIAL',
    description: 'A covered ground floor for residents and their visitors.',
    address: 'Demonstration site near 27th Main Road, HSR Layout, Bengaluru',
    pinCode: '560102',
    latitude: 12.9116,
    longitude: 77.6474,
    landmarks: ['27th Main Road', 'Agara Lake'],
    metro: null,
    hours: [0, at(24)],
    cover: 'COVERED',
    features: ['CCTV', 'GATED_ENTRY', 'RAMP'],
    rates: rates(40, 260, 15, 90, 3200, 1100),
    peak: null,
    evFeePaise: rupees(70),
    floors: ['Ground floor'],
  },
  {
    locality: 'Bellandur',
    category: 'IT_PARK',
    description: 'Covered parking for offices along the Outer Ring Road.',
    address: 'Demonstration site near Outer Ring Road, Bellandur, Bengaluru',
    pinCode: '560103',
    latitude: 12.9304,
    longitude: 77.6784,
    landmarks: ['Outer Ring Road', 'Bellandur Lake'],
    metro: null,
    hours: [at(6), at(24)],
    cover: 'COVERED',
    features: ['CCTV', 'SECURITY_GUARD', 'GATED_ENTRY', 'LIFT'],
    rates: rates(45, 280, 15, 100, 3600, 1200),
    peak: peak(9, 11, 20),
    evFeePaise: rupees(90),
    floors: ['Basement', 'Ground floor'],
  },
  {
    locality: 'Yeshwanthpur',
    category: 'RAILWAY_STATION',
    description: 'A large open yard that also takes autos, vans, buses and trucks.',
    address: 'Demonstration site near Tumkur Road, Yeshwanthpur, Bengaluru',
    pinCode: '560022',
    latitude: 13.0238,
    longitude: 77.5529,
    landmarks: ['Yeshwanthpur railway station', 'Tumkur Road'],
    metro: { station: 'Yeshwanthpur', distanceMeters: 400 },
    hours: [0, at(24)],
    cover: 'OPEN',
    features: ['CCTV', 'SECURITY_GUARD', 'GATED_ENTRY'],
    rates: [
      ...rates(30, 200, 10, 70, 2600, 900),
      rate('THREE_WHEELER', 15, 100, 1500),
      rate('VAN', 50, 350, 5000),
      rate('BUS', 120, 900),
      rate('TRUCK', 100, 800),
    ],
    peak: null,
    evFeePaise: 0,
    floors: ['Open yard'],
  },
];

const CARS_PER_FLOOR = 10;
// How many slots a floor has for each other type of vehicle, and the letter of their codes.
const OTHER_SLOTS = [
  { vehicleType: 'TWO_WHEELER', letter: 'T', count: 6 },
  { vehicleType: 'THREE_WHEELER', letter: 'A', count: 4 },
  { vehicleType: 'VAN', letter: 'V', count: 3 },
  { vehicleType: 'BUS', letter: 'B', count: 2 },
  { vehicleType: 'TRUCK', letter: 'L', count: 2 },
];

function slotsOnFloor(level, { rates: offered, hasEvCharging, hasRamp }) {
  const codeOf = (letter, number) => `${letter}${level + 1}-${String(number).padStart(2, '0')}`;
  const cars = Array.from({ length: CARS_PER_FLOOR }, (_, index) => {
    const number = index + 1;
    let type = 'STANDARD';
    if (hasRamp && number === 1) type = 'ACCESSIBLE';
    if (hasEvCharging && number > CARS_PER_FLOOR - 2) type = 'EV';
    return {
      floor: level,
      code: codeOf('C', number),
      type,
      vehicleType: 'CAR',
      status: number === 5 ? SLOT_STATUS.OUT_OF_SERVICE : SLOT_STATUS.ACTIVE,
    };
  });
  const others = OTHER_SLOTS.filter(({ vehicleType }) =>
    offered.some((each) => each.vehicleType === vehicleType),
  ).flatMap(({ vehicleType, letter, count }) =>
    Array.from({ length: count }, (_, index) => ({
      floor: level,
      code: codeOf(letter, index + 1),
      type: 'STANDARD',
      vehicleType,
      status: SLOT_STATUS.ACTIVE,
    })),
  );
  return [...cars, ...others];
}

/**
 * Creates the demonstration facilities and their slots. Running it again changes nothing,
 * except that facilities from an earlier version get the fields they lack.
 */
export async function seedDemoData() {
  const created = { facilitiesCreated: 0, slotsCreated: 0 };
  for (const { hours, floors, ...place } of places) {
    const { facilityId, isNew } = await createFacilityIfMissing({
      ...place,
      name: `ParkUp Demo ${place.locality}`,
      isDemo: true,
      status: 'ACTIVE',
      opensAtMinute: hours[0],
      closesAtMinute: hours[1],
      floors: floors.map((name, level) => ({ level, name })),
    });
    const slots = floors.flatMap((_name, level) =>
      slotsOnFloor(level, {
        rates: place.rates,
        hasEvCharging: place.evFeePaise > 0,
        hasRamp: place.features.includes('RAMP'),
      }),
    );
    if (!isNew) await addMissingDetails(facilityId, place);
    created.facilitiesCreated += isNew ? 1 : 0;
    created.slotsCreated += await createMissingSlots(facilityId, slots);
  }
  return created;
}
