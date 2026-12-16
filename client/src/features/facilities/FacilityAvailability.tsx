import { useCallback, useEffect, useRef, useState } from 'react';

import { Button } from '../../components/Button';
import { LoadFailure } from '../../components/LoadFailure';
import { Notice } from '../../components/Notice';
import { useRemoteData } from '../../hooks/useRemoteData';
import { useLanguage } from '../../i18n/language';
import { BookingPanel } from '../reservations/BookingPanel';
import { useBooking } from '../reservations/useBooking';
import { type Facility, fetchAvailability, type TimeWindow } from './facilities';
import { SlotGrid } from './SlotGrid';

export const REFRESH_AFTER_MS = 15_000;
// Below this width the booking panel is under the slots, and out of sight.
const SIDE_BY_SIDE_PX = 1024;

interface FacilityAvailabilityProps {
  facility: Facility;
  /** Must be stable between renders. */
  window: TimeWindow;
}

export function FacilityAvailability({ facility, window }: FacilityAvailabilityProps) {
  const { m } = useLanguage();
  const panel = useRef<HTMLDivElement>(null);
  const load = useCallback(
    (signal: AbortSignal) => fetchAvailability(facility.id, window, signal),
    [facility.id, window],
  );
  const { state, reload } = useRemoteData(load);
  const [level, setLevel] = useState(facility.floors[0]?.level);
  const [vehicleType, setVehicleType] = useState(facility.rates[0]?.vehicleType);
  const [selectedId, setSelectedId] = useState<string>();
  const booking = useBooking(reload);
  const isChoosing = booking.step.name === 'choosing';

  useEffect(() => {
    const timer = setInterval(reload, REFRESH_AFTER_MS);
    return () => {
      clearInterval(timer);
    };
  }, [reload]);

  if (state.status === 'error' && isChoosing) {
    return <LoadFailure error={state.error} onRetry={reload} />;
  }
  const floors = state.status === 'ready' ? state.data : undefined;
  const floor = floors?.find((each) => each.level === level);
  const slots = floor?.slots.filter((slot) => slot.vehicleType === vehicleType);
  // Someone else may have taken the selected slot since it was chosen.
  const selected = floors
    ?.flatMap(({ slots }) => slots)
    .find((slot) => slot.id === selectedId && slot.availability === 'AVAILABLE');

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
      <section aria-labelledby="slots-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="slots-heading" className="text-xl font-semibold">
            {m.slots.heading(facility.name)}
          </h2>
          <Button look="secondary" onClick={reload}>
            {m.common.refresh}
          </Button>
        </div>
        <div role="group" aria-label={m.search.vehicle} className="flex flex-wrap gap-2">
          {facility.rates.map((rate) => (
            <Button
              key={rate.vehicleType}
              look={rate.vehicleType === vehicleType ? 'primary' : 'secondary'}
              aria-pressed={rate.vehicleType === vehicleType}
              onClick={() => {
                setVehicleType(rate.vehicleType);
                setSelectedId(undefined);
              }}
            >
              {m.vehicleTypes[rate.vehicleType]}
            </Button>
          ))}
        </div>
        <div role="group" aria-label={m.slots.floor} className="flex flex-wrap gap-2">
          {facility.floors.map((each) => (
            <Button
              key={each.level}
              look={each.level === level ? 'primary' : 'secondary'}
              aria-pressed={each.level === level}
              onClick={() => {
                setLevel(each.level);
              }}
            >
              {each.name}
            </Button>
          ))}
        </div>
        {state.status === 'loading' && <p role="status">{m.slots.loading}</p>}
        {slots?.length === 0 && <Notice tone="info">{m.slots.none}</Notice>}
        {slots && slots.length > 0 && (
          <SlotGrid
            slots={slots}
            selectedId={isChoosing ? selected?.id : undefined}
            onSelect={(slot) => {
              setSelectedId(slot.id);
              if (isChoosing) booking.clearError();
              if (booking.step.name === 'confirmed') booking.startOver();
              if (innerWidth < SIDE_BY_SIDE_PX) {
                panel.current?.scrollIntoView({ behavior: 'smooth' });
              }
            }}
          />
        )}
      </section>
      <div ref={panel} className="scroll-mt-4">
        <BookingPanel booking={booking} facility={facility} slot={selected} window={window} />
      </div>
    </div>
  );
}
