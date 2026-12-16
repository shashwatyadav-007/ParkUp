import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { confirmed, fakeApi, ok, refusal, reservation } from '../../../tests/fakeApi';
import { MyBookings } from './MyBookings';

const LIST = 'GET /reservations';
const CANCEL = 'POST /reservations/r1/cancel';
const SESSION = 'POST /session';
const pageOf = (...reservations: object[]) =>
  ok(reservations, { page: 1, limit: 10, total: reservations.length });
const click = (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }));
};

describe('MyBookings', () => {
  it('shows each booking with its details, status and permitted actions', async () => {
    fakeApi({
      [LIST]: () =>
        pageOf(
          confirmed(),
          reservation({ id: 'r2', status: 'CANCELLED', canConfirm: false, canCancel: false }),
        ),
    });
    render(<MyBookings />);
    const [first, second] = await screen.findAllByRole('article');
    if (!first || !second) throw new Error('Two bookings were expected.');
    expect(first.textContent).toMatch(
      /G-01, Ground floor.*Test Parking.*Confirmed.*KA01AB1234.*₹90.50.*PU-7K3M9QXD/,
    );
    expect(within(first).getByRole('button', { name: 'Cancel booking' })).toBeTruthy();
    expect(second.textContent).toContain('Cancelled');
    expect(within(second).queryAllByRole('button')).toEqual([]);
  });

  it('cancels only after asking, and then shows the new state', async () => {
    let isCancelled = false;
    const cancelled = confirmed({ status: 'CANCELLED', canCancel: false });
    const api = fakeApi({
      [LIST]: ({ query }) => {
        if (query.get('view') === 'cancelled') return pageOf(...(isCancelled ? [cancelled] : []));
        return pageOf(...(isCancelled ? [] : [confirmed()]));
      },
      [CANCEL]: () => {
        isCancelled = true;
        return ok(cancelled);
      },
    });
    render(<MyBookings />);
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    click('Keep it');
    expect(api.to(CANCEL)).toHaveLength(0);
    click('Cancel booking');
    click('Yes, cancel it');
    expect(await screen.findByText(/slot G-01 was cancelled/)).toBeTruthy();
    expect(api.to(CANCEL)).toHaveLength(1);
    expect(await screen.findByText(/no bookings yet/)).toBeTruthy();
    click('Cancelled');
    expect(await screen.findByRole('article')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).toBeNull();
  });

  it('keeps showing the booking, with the reason, when it cannot be cancelled', async () => {
    fakeApi({
      [LIST]: () => pageOf(confirmed()),
      [CANCEL]: () => refusal(422, 'BOOKING_POLICY_VIOLATION', 'It has already started.'),
    });
    render(<MyBookings />);
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    click('Yes, cancel it');
    expect((await screen.findByRole('alert')).textContent).toBe('It has already started.');
    expect(screen.getByText('Confirmed')).toBeTruthy();
  });

  it('gets a session first when there is none', async () => {
    let hasSession = false;
    const api = fakeApi({
      [LIST]: () => (hasSession ? pageOf() : refusal(401, 'UNAUTHENTICATED', 'No session.')),
      [SESSION]: () => {
        hasSession = true;
        return new Response(null, { status: 204 });
      },
    });
    render(<MyBookings />);
    expect(await screen.findByText(/no bookings yet/)).toBeTruthy();
    expect(api.to(SESSION)).toHaveLength(1);
  });

  it('does not show data of an unexpected shape', async () => {
    fakeApi({ [LIST]: () => pageOf({ ...confirmed(), status: 'SOMETHING_NEW' }) });
    render(<MyBookings />);
    expect((await screen.findByRole('alert')).textContent).toMatch(/does not understand/);
  });

  it('shows the QR code when asked, and copes with bookings from before references', async () => {
    fakeApi({
      [LIST]: () =>
        pageOf(confirmed(), confirmed({ id: 'old', reference: null, vehicle: null, price: null })),
    });
    render(<MyBookings />);
    const [first, old] = await screen.findAllByRole('article');
    if (!first || !old) throw new Error('Two bookings were expected.');
    fireEvent.click(within(first).getByRole('button', { name: 'Show QR code' }));
    expect(within(first).getByRole('img').getAttribute('aria-label')).toContain('PU-7K3M9QXD');
    expect(old.textContent).toContain('old');
    expect(within(old).queryByRole('button', { name: 'Show QR code' })).toBeNull();
  });
});
