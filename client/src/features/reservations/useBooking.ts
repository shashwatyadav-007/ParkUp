import { useRef, useState } from 'react';

import { ApiError, isOutcomeUnknown, toApiError } from '../../services/api';
import {
  cancelReservation,
  confirmReservation,
  type Reservation,
  reserveSlot,
  type Wish,
} from './reservations';

export type BookingStep =
  | { name: 'choosing' }
  | { name: 'held'; reservation: Reservation }
  | { name: 'confirmed'; reservation: Reservation };

/**
 * Takes one booking from choosing a slot to its confirmation. A step changes only after
 * the server has answered. `onChange` runs whenever availability may have changed.
 */
export function useBooking(onChange: () => void) {
  const [step, setStep] = useState<BookingStep>({ name: 'choosing' });
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<ApiError>();
  // Kept after an unknown outcome, so that trying again cannot book twice.
  const attempt = useRef<{ request: string; key: string }>(undefined);

  async function run(operation: () => Promise<BookingStep>) {
    setIsBusy(true);
    setError(undefined);
    try {
      setStep(await operation());
    } catch (cause) {
      const failure = toApiError(cause);
      if (!isOutcomeUnknown(failure)) attempt.current = undefined;
      if (failure.code === 'HOLD_EXPIRED') setStep({ name: 'choosing' });
      setError(failure);
    } finally {
      setIsBusy(false);
      onChange();
    }
  }

  return {
    step,
    isBusy,
    error,
    reserve: (wish: Wish) =>
      run(async () => {
        const { slotId, vehicleId, startAt, endAt } = wish;
        const request = [slotId, vehicleId, startAt.getTime(), endAt.getTime()].join();
        if (attempt.current?.request !== request) {
          attempt.current = { request, key: crypto.randomUUID() };
        }
        const reservation = await reserveSlot(wish, attempt.current.key);
        attempt.current = undefined;
        return { name: 'held', reservation };
      }),
    confirm: ({ id }: Reservation) =>
      run(async () => ({ name: 'confirmed', reservation: await confirmReservation(id) })),
    release: ({ id }: Reservation) =>
      run(async () => {
        await cancelReservation(id);
        return { name: 'choosing' };
      }),
    startOver: () => {
      setStep({ name: 'choosing' });
      setError(undefined);
      onChange();
    },
    clearError: () => {
      setError(undefined);
    },
  };
}
