import { useState } from 'react';

import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { useAction } from '../../hooks/useAction';
import { useLanguage } from '../../i18n/language';
import { BookingReference } from './BookingReference';
import { HoldCountdown } from './HoldCountdown';
import { PriceBreakdown } from './PriceBreakdown';
import {
  cancelReservation,
  confirmReservation,
  type Reservation,
  type ReservationStatus,
} from './reservations';

const looks: Record<ReservationStatus, string> = {
  HELD: 'bg-warning-soft text-warning',
  CONFIRMED: 'bg-ok-soft text-ok',
  CANCELLED: 'bg-danger-soft text-danger',
  EXPIRED: 'bg-muted-soft text-ink-muted',
};

interface BookingCardProps {
  reservation: Reservation;
  /** Runs after every attempt to change it, because its state may differ from what is shown. */
  onChange: () => void;
  /** Runs as well after it was cancelled, which takes it out of the list. */
  onCancelled: () => void;
}

export function BookingCard({ reservation, onChange, onCancelled }: BookingCardProps) {
  const { m, format, errorText } = useLanguage();
  const { facility, slot, status, canCancel, canConfirm, holdExpiresAt, createdAt } = reservation;
  const { vehicle, price, reference } = reservation;
  const [isAsking, setIsAsking] = useState(false);
  const [showsQr, setShowsQr] = useState(false);
  const { isBusy, error, run } = useAction();

  async function change(operation: (id: string) => Promise<Reservation>) {
    const isDone = await run(() => operation(reservation.id));
    if (isDone && operation === cancelReservation) onCancelled();
    setIsAsking(false);
    onChange();
  }

  return (
    <article
      aria-label={m.bookings.label(slot.code, facility.name)}
      className="border-line bg-panel flex flex-col gap-3 rounded-lg border p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">
            {slot.code}, {slot.floorName}
          </h3>
          <p>{facility.name}</p>
          <p className="text-ink-muted text-sm">
            {facility.address} {facility.pinCode}
          </p>
        </div>
        <span className={`rounded px-2 py-1 text-sm font-semibold ${looks[status]}`}>
          {m.bookings.statuses[status]}
        </span>
      </div>
      <p>{format.window(reservation)}</p>
      {vehicle && (
        <p>
          {m.booking.vehicle}: <strong>{vehicle.registration}</strong>, {vehicle.model}
        </p>
      )}
      {price && (
        <details>
          <summary className="focus-visible:outline-ink cursor-pointer focus-visible:outline-2">
            {m.price.total}: <strong>{format.money(price.totalPaise)}</strong>
          </summary>
          <PriceBreakdown price={price} />
        </details>
      )}
      <p className="text-ink-muted text-sm">
        {m.bookings.madeOn(format.moment(createdAt))} {m.booking.reference}:{' '}
        {/* Bookings from before references existed still have an ID to quote. */}
        <span className="font-mono">{reference ?? reservation.id}</span>
      </p>
      {reference && showsQr && <BookingReference reference={reference} />}
      {canConfirm && holdExpiresAt && <HoldCountdown expiresAt={holdExpiresAt} />}
      {error && <Notice tone="error">{errorText(error)}</Notice>}
      {isAsking ? (
        <div role="group" aria-label={m.bookings.ask} className="flex flex-wrap gap-3">
          <p className="w-full font-semibold">
            {m.bookings.ask} {m.bookings.askNote}
          </p>
          <Button look="danger" disabled={isBusy} onClick={() => void change(cancelReservation)}>
            {isBusy ? m.bookings.cancelling : m.bookings.yes}
          </Button>
          <Button
            look="secondary"
            disabled={isBusy}
            onClick={() => {
              setIsAsking(false);
            }}
          >
            {m.bookings.keep}
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {reference && status === 'CONFIRMED' && (
            <Button
              look="secondary"
              aria-expanded={showsQr}
              onClick={() => {
                setShowsQr(!showsQr);
              }}
            >
              {showsQr ? m.bookings.hideQr : m.bookings.showQr}
            </Button>
          )}
          {canConfirm && (
            <Button disabled={isBusy} onClick={() => void change(confirmReservation)}>
              {m.booking.confirm}
            </Button>
          )}
          {canCancel && (
            <Button
              look="secondary"
              disabled={isBusy}
              onClick={() => {
                setIsAsking(true);
              }}
            >
              {m.bookings.cancel}
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
