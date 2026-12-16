import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  confirmed,
  facility,
  fakeApi,
  listOf,
  ok,
  refusal,
  reservation,
  testPrice,
} from '../../../tests/fakeApi';
import { REFRESH_AFTER_MS } from './FacilityAvailability';
import { FacilityPage } from './FacilityPage';

const slot = (code: string, availability = 'AVAILABLE', vehicleType = 'CAR') => ({
  vehicleType,
  id: code === 'G-01' ? 's1' : code,
  code,
  type: 'STANDARD',
  availability,
});
const availability = (first = 'AVAILABLE') =>
  ok({
    facilityId: 'f1',
    floors: [
      {
        level: 0,
        name: 'Ground floor',
        slots: [slot('G-01', first), slot('G-02', 'RESERVED'), slot('G-03', 'UNAVAILABLE')],
      },
      {
        level: 1,
        name: 'First floor',
        slots: [slot('F1-01'), slot('T-01', 'AVAILABLE', 'TWO_WHEELER')],
      },
    ],
  });

const FACILITY = 'GET /facilities/f1';
const QUOTE = 'GET /facilities/f1/quote';
const VEHICLES = 'GET /vehicles';
const AVAILABILITY = 'GET /facilities/f1/availability';
const RESERVE = 'POST /reservations';
const CONFIRM = 'POST /reservations/r1/confirm';

const browsing = {
  [FACILITY]: () => ok(facility()),
  [QUOTE]: () => ok({ ...testPrice, isOpen: true }),
  [VEHICLES]: () => listOf([car]),
  [AVAILABILITY]: () => availability(),
};
const car = { id: 'v1', registration: 'KA01AB1234', type: 'CAR', model: 'Tata Nexon' };
const button = (name: RegExp) => screen.getByRole('button', { name });
const click = (name: RegExp) => {
  fireEvent.click(button(name));
};

async function chooseSlot() {
  render(<FacilityPage id="f1" />);
  fireEvent.click(await screen.findByRole('button', { name: /G-01/ }));
  await screen.findByRole('button', { name: /Reserve G-01/ });
}

describe('browsing', () => {
  it('shows the facility, its floors and numbered slots, with states in words', async () => {
    fakeApi(browsing);
    render(<FacilityPage id="f1" />);
    expect(screen.getByRole('status').textContent).toMatch(/Loading/);
    expect(await screen.findByRole('heading', { name: 'Test Parking' })).toBeTruthy();
    expect(screen.getByText(/Indiranagar, about 500 m/)).toBeTruthy();
    const free = await screen.findByRole('button', { name: /G-01.*Available/ });
    expect(free).toHaveProperty('disabled', false);
    expect(button(/G-02.*Reserved/)).toHaveProperty('disabled', true);
    expect(button(/G-03.*Unavailable/)).toHaveProperty('disabled', true);

    click(/^First floor$/);
    expect(button(/F1-01/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /G-01/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /T-01/ })).toBeNull();
    click(/^Two-wheeler$/);
    expect(button(/T-01/)).toBeTruthy();
  });

  it('asks again when the time changes', async () => {
    const api = fakeApi(browsing);
    render(<FacilityPage id="f1" />);
    await screen.findByRole('button', { name: /G-01/ });
    const before = api.to(AVAILABILITY).length;
    fireEvent.change(screen.getByLabelText('For'), { target: { value: '60' } });
    await screen.findByRole('button', { name: /G-01/ });
    expect(api.to(AVAILABILITY)).toHaveLength(before + 1);
  });

  it('says what went wrong, and loads when tried again', async () => {
    let isBroken = true;
    fakeApi({
      ...browsing,
      [FACILITY]: () =>
        isBroken ? refusal(500, 'INTERNAL_ERROR', 'Something went wrong.') : ok(facility()),
    });
    render(<FacilityPage id="f1" />);
    expect((await screen.findByRole('alert')).textContent).toBe('Something went wrong.');
    isBroken = false;
    click(/Try again/);
    expect(await screen.findByRole('heading', { name: 'Test Parking' })).toBeTruthy();
  });

  it('notices by itself that the chosen slot was taken', async () => {
    vi.useFakeTimers();
    let first = 'AVAILABLE';
    fakeApi({ ...browsing, [AVAILABILITY]: () => availability(first) });
    render(<FacilityPage id="f1" />);
    await act(() => vi.advanceTimersByTimeAsync(0));
    await act(() => vi.advanceTimersByTimeAsync(0));
    click(/G-01/);
    await act(() => vi.advanceTimersByTimeAsync(0));
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(button(/Reserve G-01/)).toBeTruthy();
    first = 'RESERVED';
    await act(() => vi.advanceTimersByTimeAsync(REFRESH_AFTER_MS));
    expect(button(/G-01.*Reserved/)).toHaveProperty('disabled', true);
    expect(screen.queryByRole('button', { name: /Reserve G-01/ })).toBeNull();
  });
});

describe('booking', () => {
  it('holds, then confirms, and never claims a booking early', async () => {
    let answer: (response: Response) => void = () => undefined;
    const api = fakeApi({
      ...browsing,
      [RESERVE]: () => new Promise<Response>((resolve) => (answer = resolve)),
      [CONFIRM]: () => ok(confirmed()),
    });
    await chooseSlot();
    click(/Reserve G-01/);
    expect(button(/Reserving/)).toHaveProperty('disabled', true);
    expect(screen.queryByText(/held|confirmed/i)).toBeNull();

    await act(async () => {
      answer(ok(reservation()));
      await Promise.resolve();
    });
    expect(await screen.findByText(/held for you, but not booked yet/)).toBeTruthy();
    expect(screen.getByRole('timer').textContent).toMatch(/left to confirm/);
    click(/Confirm booking/);
    expect(await screen.findByText(/Booking confirmed/)).toBeTruthy();
    expect(screen.getByText('PU-7K3M9QXD')).toBeTruthy();
    expect(screen.getByRole('img', { name: /QR code for booking PU-7K3M9QXD/ })).toBeTruthy();

    const [request] = api.to(RESERVE);
    expect(request?.body).toEqual({
      slotId: 's1',
      vehicleId: 'v1',
      startAt: expect.any(String) as string,
      endAt: expect.any(String) as string,
    });
    expect(request?.headers['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('explains a conflict and shows the new availability', async () => {
    let first = 'AVAILABLE';
    fakeApi({
      ...browsing,
      [AVAILABILITY]: () => availability(first),
      [RESERVE]: () => {
        first = 'RESERVED';
        return refusal(409, 'SLOT_UNAVAILABLE', 'This slot has just been reserved.');
      },
    });
    await chooseSlot();
    click(/Reserve G-01/);
    expect((await screen.findByRole('alert')).textContent).toBe(
      'This slot has just been reserved.',
    );
    expect(await screen.findByRole('button', { name: /G-01.*Reserved/ })).toBeTruthy();
    expect(screen.queryByText(/held for you/)).toBeNull();
  });

  it('reuses the key when the outcome is unknown, and not after a refusal', async () => {
    const answers = [
      () => Promise.reject(new TypeError('Failed to fetch')),
      () => refusal(503, 'RETRY_LATER', 'Busy.'),
      () => refusal(422, 'BOOKING_POLICY_VIOLATION', 'Too late.'),
      () => ok(reservation()),
    ];
    const api = fakeApi({
      ...browsing,
      [RESERVE]: () => (answers.shift() ?? (() => ok(reservation())))(),
    });
    await chooseSlot();
    for (const message of [/did not answer/, /Busy/, /Too late/]) {
      click(/Reserve G-01/);
      expect((await screen.findByRole('alert')).textContent).toMatch(message);
    }
    click(/Reserve G-01/);
    await screen.findByText(/held for you/);
    const keys = api.to(RESERVE).map(({ headers }) => headers['Idempotency-Key']);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).toBe(keys[0]);
    expect(keys[3]).not.toBe(keys[0]);
  });

  it('starts again when the hold ran out', async () => {
    fakeApi({
      ...browsing,
      [RESERVE]: () => ok(reservation()),
      [CONFIRM]: () => refusal(409, 'HOLD_EXPIRED', 'The time to confirm has run out.'),
    });
    await chooseSlot();
    click(/Reserve G-01/);
    await screen.findByText(/held for you/);
    click(/Confirm booking/);
    expect((await screen.findByRole('alert')).textContent).toMatch(/run out/);
    expect(await screen.findByRole('button', { name: /Reserve G-01/ })).toBeTruthy();
  });

  it('refreshes availability after releasing a slot', async () => {
    const api = fakeApi({
      ...browsing,
      [RESERVE]: () => ok(reservation()),
      'POST /reservations/r1/cancel': () => ok(reservation({ status: 'CANCELLED' })),
    });
    await chooseSlot();
    click(/Reserve G-01/);
    await screen.findByText(/held for you/);
    const before = api.to(AVAILABILITY).length;
    click(/Release slot/);
    const panel = screen.getByRole('region', { name: 'Your booking' });
    expect(await within(panel).findByRole('button', { name: /Reserve G-01/ })).toBeTruthy();
    expect(api.to(AVAILABILITY).length).toBeGreaterThan(before);
  });

  it('shows the cost line by line before reserving, and that nothing is paid', async () => {
    fakeApi(browsing);
    await chooseSlot();
    const panel = within(screen.getByRole('region', { name: 'Your booking' }));
    expect(panel.getByText('1 hour at ₹40 per hour')).toBeTruthy();
    expect(panel.getByText('1 hour at the peak rate of ₹50.50 per hour')).toBeTruthy();
    expect(panel.getByText('₹90.50')).toBeTruthy();
    expect(panel.getByText(/takes no payment/)).toBeTruthy();
  });

  it('cannot reserve while the facility is closed', async () => {
    fakeApi({ ...browsing, [QUOTE]: () => ok({ ...testPrice, isOpen: false }) });
    await chooseSlot();
    expect((await screen.findByRole('alert')).textContent).toMatch(/not open for all/);
    expect(button(/Reserve G-01/)).toHaveProperty('disabled', true);
  });

  it('asks for a vehicle of the right type first, and uses the one that is added', async () => {
    const scooter = { id: 'v2', registration: 'KA05MN4321', type: 'TWO_WHEELER', model: 'Ather' };
    let vehicles = [scooter];
    const api = fakeApi({
      ...browsing,
      [VEHICLES]: () => listOf(vehicles),
      'POST /vehicles': () => {
        vehicles = [scooter, car];
        return ok(car);
      },
    });
    render(<FacilityPage id="f1" />);
    fireEvent.click(await screen.findByRole('button', { name: /G-01/ }));
    const form = within(await screen.findByRole('form', { name: 'Add a vehicle' }));
    expect(screen.queryByRole('button', { name: /Reserve G-01/ })).toBeNull();
    fireEvent.change(form.getByLabelText('Registration number'), {
      target: { value: 'KA 01 AB 1234' },
    });
    fireEvent.change(form.getByLabelText('Model'), { target: { value: 'Tata Nexon' } });
    fireEvent.submit(screen.getByRole('form', { name: 'Add a vehicle' }));
    expect(await screen.findByRole('button', { name: /Reserve G-01/ })).toBeTruthy();
    expect(api.to('POST /vehicles')[0]?.body).toEqual({
      registration: 'KA 01 AB 1234',
      type: 'CAR',
      model: 'Tata Nexon',
    });
  });
});
