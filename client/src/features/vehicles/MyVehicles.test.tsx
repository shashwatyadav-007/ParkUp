import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { fakeApi, listOf, ok } from '../../../tests/fakeApi';
import { MyVehicles } from './MyVehicles';

const car = { id: 'v1', registration: 'KA01AB1234', type: 'CAR', model: 'Tata Nexon' };

describe('MyVehicles', () => {
  it('adds and removes a vehicle', async () => {
    let vehicles: object[] = [];
    fakeApi({
      'GET /vehicles': () => listOf(vehicles),
      'POST /vehicles': () => {
        vehicles = [car];
        return ok(car);
      },
      'DELETE /vehicles/v1': () => {
        vehicles = [];
        return new Response(null, { status: 204 });
      },
    });
    render(<MyVehicles />);
    expect(await screen.findByText(/not saved a vehicle/)).toBeTruthy();
    fireEvent.submit(screen.getByRole('form', { name: 'Add a vehicle' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Remove KA01AB1234' }));
    expect(await screen.findByText(/not saved a vehicle/)).toBeTruthy();
  });

  it('shows which field the server refused, and keeps what was typed', async () => {
    fakeApi({
      'GET /vehicles': () => listOf([]),
      'POST /vehicles': () =>
        Response.json(
          {
            error: {
              code: 'VALIDATION_FAILED',
              message: 'Some of the information is not valid.',
              details: [{ field: 'registration', message: 'must be an Indian number' }],
              requestId: 'x',
            },
          },
          { status: 400 },
        ),
    });
    render(<MyVehicles />);
    const input = screen.getByLabelText('Registration number');
    fireEvent.change(input, { target: { value: 'HELLO' } });
    fireEvent.submit(screen.getByRole('form', { name: 'Add a vehicle' }));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Registration number: must be an Indian number',
    );
    expect(input).toHaveProperty('value', 'HELLO');
  });
});
