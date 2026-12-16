import { vi } from 'vitest';

export interface Call {
  method: string;
  path: string;
  query: URLSearchParams;
  headers: Record<string, string>;
  body: unknown;
}
export type Answer = Response | Promise<Response>;

/** Answers requests by `METHOD /path`, without the query, and records them. */
export function fakeApi(routes: Record<string, (call: Call) => Answer>) {
  const calls: Call[] = [];
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    const { pathname, searchParams } = new URL(url);
    const call: Call = {
      method: init.method ?? 'GET',
      path: pathname.replace('/api/v1', ''),
      query: searchParams,
      headers: init.headers as Record<string, string>,
      body: typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined,
    };
    calls.push(call);
    const name = `${call.method} ${call.path}`;
    const route = routes[name];
    if (!route) return Promise.reject(new Error(`This test does not answer ${name}.`));
    return Promise.resolve(route(call));
  });
  return {
    to: (name: string) => calls.filter((call) => `${call.method} ${call.path}` === name),
  };
}

export const ok = (data: unknown, meta?: unknown) => Response.json({ data, meta });
export const refusal = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message, details: [], requestId: 'x' } }, { status });

export const testPrice = {
  currency: 'INR',
  lines: [
    { kind: 'HOURLY', minutes: 60, ratePaise: 4000, amountPaise: 4000 },
    { kind: 'PEAK', minutes: 60, ratePaise: 5050, amountPaise: 5050 },
  ],
  totalPaise: 9050,
};

export const facility = (changes: object = {}) => ({
  id: 'f1',
  name: 'Test Parking',
  isDemo: false,
  status: 'ACTIVE',
  locality: 'Indiranagar',
  address: '1 Test Road',
  pinCode: '560038',
  latitude: 12.97,
  longitude: 77.64,
  landmarks: ['CMH Road'],
  metro: { station: 'Indiranagar', distanceMeters: 500 },
  timeZone: 'Asia/Kolkata',
  opensAtMinute: 0,
  closesAtMinute: 1440,
  cover: 'COVERED',
  features: ['CCTV'],
  rates: [
    { vehicleType: 'CAR', hourlyPaise: 4000, dailyPaise: 30000 },
    { vehicleType: 'TWO_WHEELER', hourlyPaise: 1500, dailyPaise: 10000 },
  ],
  peak: null,
  evFeePaise: 0,
  floors: [
    { level: 0, name: 'Ground floor' },
    { level: 1, name: 'First floor' },
  ],
  distanceMeters: null,
  slotCount: 4,
  hasEvCharging: false,
  ...changes,
});
export const listOf = (items: object[]) => ok(items, { page: 1, limit: 100, total: items.length });

export function reservation(changes: object = {}) {
  return {
    id: 'r1',
    status: 'HELD',
    startAt: '2030-03-01T09:00:00.000Z',
    endAt: '2030-03-01T11:00:00.000Z',
    holdExpiresAt: new Date(Date.now() + 300_000).toISOString(),
    createdAt: '2030-02-28T09:00:00.000Z',
    cancelledAt: null,
    canConfirm: true,
    canCancel: true,
    reference: 'PU-7K3M9QXD',
    vehicle: { registration: 'KA01AB1234', type: 'CAR', model: 'Tata Nexon' },
    price: testPrice,
    facility: { id: 'f1', name: 'Test Parking', address: '1 Test Road', pinCode: '560038' },
    slot: { id: 's1', code: 'G-01', floorName: 'Ground floor' },
    ...changes,
  };
}

export const confirmed = (changes: object = {}) =>
  reservation({ status: 'CONFIRMED', canConfirm: false, holdExpiresAt: null, ...changes });
