import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { confirmed, facility, fakeApi, listOf, ok, refusal } from '../../../tests/fakeApi';
import { AdminPage } from './AdminPage';

const SESSION = 'GET /admin/session';
const slot = (changes: object = {}) => ({
  id: 's1',
  floor: 0,
  code: 'G-01',
  type: 'STANDARD',
  vehicleType: 'CAR',
  isActive: true,
  ...changes,
});
const done = () => new Response(null, { status: 204 });
const signedIn = {
  [SESSION]: () => ok({ isAdmin: true }),
  'GET /admin/occupancy': () =>
    listOf([
      {
        facilityId: 'f1',
        name: 'Test Parking',
        slotCount: 10,
        outOfService: 2,
        occupiedNow: 3,
        upcoming: 4,
      },
    ]),
  'GET /admin/facilities': () => listOf([facility({ status: 'INACTIVE' })]),
};
const click = async (name: string) => {
  fireEvent.click(await screen.findByRole('button', { name }));
};

describe('AdminPage', () => {
  it('shows nothing but the sign-in until the server accepts the key', async () => {
    let isAdmin = false;
    let attempts = 0;
    fakeApi({
      ...signedIn,
      [SESSION]: () => ok({ isAdmin }),
      'POST /admin/session': () => {
        attempts += 1;
        if (attempts === 1) return refusal(403, 'FORBIDDEN', 'That access key is not correct.');
        isAdmin = true;
        return done();
      },
    });
    render(<AdminPage />);
    const form = await screen.findByRole('form', { name: 'Administrator sign-in' });
    expect(screen.queryByRole('button', { name: 'Bookings' })).toBeNull();
    fireEvent.submit(form);
    expect((await screen.findByRole('alert')).textContent).toMatch(/not correct/);
    fireEvent.submit(form);
    expect(await screen.findByText(/3 of 8/)).toBeTruthy();
  });

  it('edits a facility without losing what it does not show', async () => {
    const api = fakeApi({ ...signedIn, 'PUT /admin/facilities/f1': () => ok(facility()) });
    render(<AdminPage />);
    await click('Facilities, rates and slots');
    await click('Edit Test Parking');
    fireEvent.change(screen.getByLabelText('Car, hourly'), { target: { value: '45.5' } });
    fireEvent.change(screen.getByLabelText('Opens at'), { target: { value: '06:30' } });
    fireEvent.submit(screen.getByRole('form', { name: 'Edit Test Parking' }));
    expect(await screen.findByText('Test Parking was saved.')).toBeTruthy();
    expect(api.to('PUT /admin/facilities/f1')[0]?.body).toEqual({
      name: 'Test Parking',
      status: 'INACTIVE',
      locality: 'Indiranagar',
      address: '1 Test Road',
      pinCode: '560038',
      latitude: 12.97,
      longitude: 77.64,
      landmarks: ['CMH Road'],
      metro: { station: 'Indiranagar', distanceMeters: 500 },
      opensAtMinute: 390,
      closesAtMinute: 1440,
      cover: 'COVERED',
      features: ['CCTV'],
      rates: [
        { vehicleType: 'CAR', hourlyPaise: 4550, dailyPaise: 30000 },
        { vehicleType: 'TWO_WHEELER', hourlyPaise: 1500, dailyPaise: 10000 },
      ],
      peak: null,
      evFeePaise: 0,
      floors: [
        { level: 0, name: 'Ground floor' },
        { level: 1, name: 'First floor' },
      ],
    });
  });

  it('adds slots, and explains why one cannot be taken out of service', async () => {
    let slots = [slot()];
    const api = fakeApi({
      ...signedIn,
      'GET /admin/facilities/f1/slots': () => listOf(slots),
      'POST /admin/facilities/f1/slots': () => {
        slots = [slot(), slot({ id: 's2', code: 'G-02' })];
        return ok({ slotsCreated: 1 });
      },
      'PATCH /admin/slots/s1': () => refusal(409, 'INVALID_STATE', 'It still has reservations.'),
    });
    render(<AdminPage />);
    await click('Facilities, rates and slots');
    await click('Edit Test Parking');
    fireEvent.change(await screen.findByLabelText(/Slot numbers/), {
      target: { value: 'g-02, g-03' },
    });
    fireEvent.submit(screen.getByRole('form', { name: 'Add slots' }));
    expect(await screen.findByRole('rowheader', { name: 'G-02' })).toBeTruthy();
    expect(api.to('POST /admin/facilities/f1/slots')[0]?.body).toEqual({
      floor: 0,
      type: 'STANDARD',
      vehicleType: 'CAR',
      codes: ['G-02', 'G-03'],
    });
    await click('Take out of service: G-01');
    expect((await screen.findByRole('alert')).textContent).toMatch(/still has reservations/);
    expect(api.to('PATCH /admin/slots/s1')[0]?.body).toEqual({ status: 'OUT_OF_SERVICE' });
  });

  it('finds a booking by its reference', async () => {
    const api = fakeApi({ ...signedIn, 'GET /admin/bookings': () => listOf([confirmed()]) });
    render(<AdminPage />);
    await click('Bookings');
    expect(await screen.findByRole('rowheader', { name: 'PU-7K3M9QXD' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Booking reference'), {
      target: { value: ' PU-7K3M9QXD ' },
    });
    fireEvent.submit(screen.getByRole('form', { name: 'Filter bookings' }));
    await screen.findByRole('rowheader', { name: 'PU-7K3M9QXD' });
    expect(api.to('GET /admin/bookings').at(-1)?.query.get('reference')).toBe('PU-7K3M9QXD');
  });
});
