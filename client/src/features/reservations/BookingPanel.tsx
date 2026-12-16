import { Link } from '../../app/router';
import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { useLanguage } from '../../i18n/language';
import type { Facility, Slot, TimeWindow } from '../facilities/facilities';
import { BookingReference } from './BookingReference';
import { ChosenSlot } from './ChosenSlot';
import { HoldCountdown } from './HoldCountdown';
import { PriceBreakdown } from './PriceBreakdown';
import type { Reservation } from './reservations';
import type { useBooking } from './useBooking';

/** What was booked, as the server stored it. */
function Summary({ reservation }: { reservation: Reservation }) {
  const { m, format } = useLanguage();
  const { vehicle, price } = reservation;
  return (
    <>
      <p>{format.window(reservation)}</p>
      {vehicle && (
        <p>
          {m.booking.vehicle}: <strong>{vehicle.registration}</strong>, {vehicle.model}
        </p>
      )}
      {price && <PriceBreakdown price={price} />}
    </>
  );
}

interface BookingPanelProps {
  booking: ReturnType<typeof useBooking>;
  facility: Facility;
  slot: Slot | undefined;
  window: TimeWindow;
}

export function BookingPanel({ booking, facility, slot, window }: BookingPanelProps) {
  const { m, errorText } = useLanguage();
  const { step, isBusy, error } = booking;
  return (
    <section
      aria-labelledby="booking-heading"
      className="border-line bg-panel flex flex-col gap-4 rounded-lg border p-5 shadow-lg"
    >
      <h2 id="booking-heading" className="text-xl font-semibold">
        {m.booking.heading}
      </h2>
      {error && <Notice tone="error">{errorText(error)}</Notice>}

      {step.name === 'choosing' &&
        (slot ? (
          <ChosenSlot booking={booking} facility={facility} slot={slot} window={window} />
        ) : (
          <p className="text-ink-muted">{m.booking.choose}</p>
        ))}

      {step.name === 'held' && (
        <>
          <p>
            {m.booking.slot} <strong>{step.reservation.slot.code}</strong> {m.booking.held}
          </p>
          <Summary reservation={step.reservation} />
          {step.reservation.holdExpiresAt && (
            <HoldCountdown expiresAt={step.reservation.holdExpiresAt} />
          )}
          <Button disabled={isBusy} onClick={() => void booking.confirm(step.reservation)}>
            {m.booking.confirm}
          </Button>
          <Button
            look="secondary"
            disabled={isBusy}
            onClick={() => void booking.release(step.reservation)}
          >
            {m.booking.release}
          </Button>
        </>
      )}

      {step.name === 'confirmed' && (
        <>
          <Notice tone="success">
            {m.booking.confirmed} <strong>{step.reservation.slot.code}</strong>.
          </Notice>
          {step.reservation.reference && (
            <BookingReference reference={step.reservation.reference} />
          )}
          <Summary reservation={step.reservation} />
          <Link to="/bookings" className="text-brand-ink font-semibold underline">
            {m.booking.viewAll}
          </Link>
          <Button look="secondary" onClick={booking.startOver}>
            {m.booking.another}
          </Button>
        </>
      )}
    </section>
  );
}
