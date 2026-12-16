import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { facility, fakeApi, listOf, refusal } from '../../../tests/fakeApi';
import { FindParking } from './FindParking';

const SEARCH = 'GET /facilities';
const LOCALITIES = 'GET /localities';
const localities = () =>
  listOf([
    { name: 'Indiranagar', facilityCount: 1 },
    { name: 'Hebbal', facilityCount: 1 },
  ]);

function renderSearch(search: () => Response = () => listOf([facility()])) {
  const api = fakeApi({ [SEARCH]: search, [LOCALITIES]: localities });
  render(<FindParking />);
  return { lastQuery: () => Object.fromEntries(api.to(SEARCH).at(-1)?.query ?? []) };
}
const select = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
};

afterEach(() => {
  Reflect.deleteProperty(navigator, 'geolocation');
});

describe('FindParking', () => {
  it('shows what helps to choose a facility', async () => {
    renderSearch(() =>
      listOf([
        facility({ isDemo: true, hasEvCharging: true, evFeePaise: 8000 }),
        facility({ id: 'f2', name: 'Far Parking', metro: null, distanceMeters: 2340 }),
      ]),
    );
    const card = within(await screen.findByRole('article', { name: 'Test Parking' }));
    expect(card.getByText('Demonstration')).toBeTruthy();
    expect(card.getByText(/1 Test Road 560038/)).toBeTruthy();
    expect(card.getByText(/Indiranagar, about 500 m/)).toBeTruthy();
    expect(card.getByText('Open 24 hours')).toBeTruthy();
    expect(card.getByText(/₹40 per hour/)).toBeTruthy();
    expect(card.getByText(/₹80 per booking for EV/)).toBeTruthy();
    expect(card.getByRole('link').getAttribute('href')).toBe('#/facilities/f1');
    expect(screen.getByText(/They do not exist/)).toBeTruthy();

    const far = within(screen.getByRole('article', { name: 'Far Parking' }));
    expect(far.getByText(/About 2.3 km away in a straight line/)).toBeTruthy();
    expect(far.getByText('No station nearby')).toBeTruthy();
    expect(far.queryByText('Demonstration')).toBeNull();
  });

  it('lets the server do the filtering, with every filter', async () => {
    const { lastQuery } = renderSearch();
    await screen.findByRole('article');
    expect(lastQuery()).toEqual({ limit: '100', sort: 'name' });

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: ' cmh road ' } });
    fireEvent.submit(screen.getByRole('search'));
    fireEvent.click(await screen.findByRole('button', { name: 'Indiranagar' }));
    select('Vehicle', 'TWO_WHEELER');
    select('Parking type', 'COVERED');
    select('Lowest price per hour', '10');
    select('Highest price per hour', '50');
    select('Open at', '360');
    for (const name of ['CCTV', 'Lift', 'EV charging', 'Open 24 hours']) {
      fireEvent.click(screen.getByRole('checkbox', { name }));
    }
    select('Sort by', 'price');
    await screen.findByRole('article');
    expect(lastQuery()).toEqual({
      limit: '100',
      q: 'cmh road',
      locality: 'Indiranagar',
      vehicleType: 'TWO_WHEELER',
      cover: 'COVERED',
      minHourlyPaise: '1000',
      maxHourlyPaise: '5000',
      openAtMinute: '360',
      features: 'CCTV,LIFT',
      hasEvCharging: 'true',
      isOpen24Hours: 'true',
      sort: 'price',
    });

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await screen.findByRole('article');
    expect(lastQuery()).toEqual({ limit: '100', sort: 'name' });
  });

  it('measures distances from a locality or from where the user is', async () => {
    const { lastQuery } = renderSearch();
    await screen.findByRole('article');
    select('Distance from', 'Hebbal');
    await screen.findByRole('article');
    expect(lastQuery()).toMatchObject({ latitude: '13.0358', sort: 'distance' });

    let locate: PositionCallback = () => undefined;
    const geolocation = { getCurrentPosition: (onFound: PositionCallback) => (locate = onFound) };
    Object.defineProperty(navigator, 'geolocation', { value: geolocation, configurable: true });
    select('Distance from', 'my-location');
    expect(screen.getByText(/Finding your location/)).toBeTruthy();
    act(() => {
      locate({ coords: { latitude: 12.9, longitude: 77.6 } } as GeolocationPosition);
    });
    await screen.findByRole('article');
    expect(lastQuery()).toMatchObject({ latitude: '12.9', longitude: '77.6' });
  });

  it('explains when the location is refused', async () => {
    renderSearch();
    await screen.findByRole('article');
    const geolocation = {
      getCurrentPosition: vi.fn((_ok, onError: () => void) => {
        onError();
      }),
    };
    Object.defineProperty(navigator, 'geolocation', { value: geolocation, configurable: true });
    select('Distance from', 'my-location');
    expect(screen.getByText(/Choose a locality instead/)).toBeTruthy();
  });

  it('says when nothing matches, and when the search fails', async () => {
    renderSearch(() => listOf([]));
    expect(await screen.findByText(/No parking matches/)).toBeTruthy();
  });

  it('can be tried again after a failure', async () => {
    let isBroken = true;
    renderSearch(() =>
      isBroken ? refusal(500, 'INTERNAL_ERROR', 'Something went wrong.') : listOf([facility()]),
    );
    expect((await screen.findByRole('alert')).textContent).toBe('Something went wrong.');
    isBroken = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('article')).toBeTruthy();
  });
});
