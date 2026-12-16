import { useCallback, useState } from 'react';

import { Button } from '../../components/Button';
import { control, Field } from '../../components/Field';
import { LoadFailure } from '../../components/LoadFailure';
import { Notice } from '../../components/Notice';
import { useRemoteData } from '../../hooks/useRemoteData';
import { useLanguage } from '../../i18n/language';
import { type Facility, fetchQuote, type Slot, type TimeWindow } from '../facilities/facilities';
import { VehicleForm } from '../vehicles/VehicleForm';
import { fetchVehicles } from '../vehicles/vehicles';
import { PriceBreakdown } from './PriceBreakdown';
import type { useBooking } from './useBooking';

interface ChosenSlotProps {
  booking: ReturnType<typeof useBooking>;
  facility: Facility;
  slot: Slot;
  window: TimeWindow;
}

/** The cost and the vehicle, which both have to be known before reserving. */
export function ChosenSlot({ booking, facility, slot, window }: ChosenSlotProps) {
  const { m, format } = useLanguage();
  const loadQuote = useCallback(
    (signal: AbortSignal) => fetchQuote(facility.id, slot.id, window, signal),
    [facility.id, slot.id, window],
  );
  const { state: quote, reload: reloadQuote } = useRemoteData(loadQuote);
  const { state: vehicles, reload: reloadVehicles } = useRemoteData(fetchVehicles);
  const [chosenId, setChosenId] = useState<string>();

  const suitable =
    vehicles.status === 'ready'
      ? vehicles.data.filter(({ type }) => type === slot.vehicleType)
      : [];
  // The one saved last is the likeliest choice, above all right after adding it.
  const vehicle = suitable.find(({ id }) => id === chosenId) ?? suitable.at(-1);
  const isOpen = quote.status === 'ready' && quote.data.isOpen;

  return (
    <>
      <p>
        {m.booking.slot} <strong>{slot.code}</strong>
        <br />
        {format.window(window)}
      </p>
      {quote.status === 'loading' && <p role="status">{m.price.loading}</p>}
      {quote.status === 'error' && <LoadFailure error={quote.error} onRetry={reloadQuote} />}
      {quote.status === 'ready' && <PriceBreakdown price={quote.data} />}
      {quote.status === 'ready' && !isOpen && <Notice tone="error">{m.price.closed}</Notice>}

      {vehicles.status === 'loading' && <p role="status">{m.vehicles.loading}</p>}
      {vehicles.status === 'error' && (
        <LoadFailure error={vehicles.error} onRetry={reloadVehicles} />
      )}
      {vehicles.status === 'ready' && !vehicle && (
        <>
          <p>{m.booking.needVehicle}</p>
          <VehicleForm onlyType={slot.vehicleType} onSaved={reloadVehicles} />
        </>
      )}
      {vehicle && (
        <>
          <Field label={m.booking.vehicle}>
            <select
              className={control}
              value={vehicle.id}
              onChange={(event) => {
                setChosenId(event.target.value);
              }}
            >
              {suitable.map(({ id, registration, model }) => (
                <option key={id} value={id}>
                  {registration}, {model}
                </option>
              ))}
            </select>
          </Field>
          <Button
            disabled={booking.isBusy || !isOpen}
            onClick={() =>
              void booking.reserve({ slotId: slot.id, vehicleId: vehicle.id, ...window })
            }
          >
            {booking.isBusy ? m.booking.reserving : m.booking.reserve(slot.code)}
          </Button>
        </>
      )}
    </>
  );
}
