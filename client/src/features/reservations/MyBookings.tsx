import { useCallback, useState } from 'react';

import { Link } from '../../app/router';
import { Button } from '../../components/Button';
import { LoadFailure } from '../../components/LoadFailure';
import { Notice } from '../../components/Notice';
import { Pager } from '../../components/Pager';
import { useRemoteData } from '../../hooks/useRemoteData';
import { useLanguage } from '../../i18n/language';
import { BookingCard } from './BookingCard';
import { fetchReservations, PAGE_SIZE, type View, VIEWS } from './reservations';

export function MyBookings() {
  const { m } = useLanguage();
  const [view, setView] = useState<View>('upcoming');
  const [page, setPage] = useState(1);
  const [cancelledSlot, setCancelledSlot] = useState<string>();
  const load = useCallback(
    (signal: AbortSignal) => fetchReservations(view, page, signal),
    [view, page],
  );
  const { state, reload } = useRemoteData(load);

  return (
    <section aria-labelledby="bookings-heading" className="flex flex-col gap-4">
      <h1 id="bookings-heading" className="text-3xl font-bold">
        {m.bookings.heading}
      </h1>
      <div role="group" aria-label={m.bookings.heading} className="flex flex-wrap gap-2">
        {VIEWS.map((each) => (
          <Button
            key={each}
            look={each === view ? 'primary' : 'secondary'}
            aria-pressed={each === view}
            onClick={() => {
              setView(each);
              setPage(1);
              setCancelledSlot(undefined);
            }}
          >
            {m.bookings.views[each]}
          </Button>
        ))}
      </div>
      {cancelledSlot && <Notice tone="success">{m.bookings.cancelled(cancelledSlot)}</Notice>}
      {state.status === 'loading' && <p role="status">{m.bookings.loading}</p>}
      {state.status === 'error' && <LoadFailure error={state.error} onRetry={reload} />}
      {state.status === 'ready' && state.data.total === 0 && (
        <p>
          {m.bookings.none[view]}{' '}
          <Link to="/parking" className="text-brand-ink font-semibold underline">
            {m.app.nav.find}
          </Link>
        </p>
      )}
      {state.status === 'ready' && (
        <>
          <ul className="flex flex-col gap-4">
            {state.data.data.map((reservation) => (
              <li key={reservation.id}>
                <BookingCard
                  reservation={reservation}
                  onChange={reload}
                  onCancelled={() => {
                    setCancelledSlot(reservation.slot.code);
                  }}
                />
              </li>
            ))}
          </ul>
          <Pager page={page} pageSize={PAGE_SIZE} total={state.data.total} onChange={setPage} />
        </>
      )}
    </section>
  );
}
