import { useCallback, useState } from 'react';

import { Button } from '../../components/Button';
import { control, Field } from '../../components/Field';
import { LoadFailure } from '../../components/LoadFailure';
import { Pager } from '../../components/Pager';
import { useRemoteData } from '../../hooks/useRemoteData';
import { contentFor } from '../../i18n/language';
import { PAGE_SIZE } from '../reservations/reservations';
import { fetchAllBookings, fetchAllFacilities } from './admin';

const { m, format } = contentFor('en', () => undefined);

export function AllBookings() {
  const [filter, setFilter] = useState({ facilityId: '', reference: '' });
  const [reference, setReference] = useState('');
  const [page, setPage] = useState(1);
  const load = useCallback(
    (signal: AbortSignal) => fetchAllBookings(filter, page, signal),
    [filter, page],
  );
  const { state, reload } = useRemoteData(load);
  const facilities = useRemoteData(fetchAllFacilities).state;

  return (
    <div className="flex flex-col gap-4">
      <form
        aria-label="Filter bookings"
        className="flex flex-wrap items-end gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setFilter({ ...filter, reference: reference.trim() });
          setPage(1);
        }}
      >
        <Field label="Facility">
          <select
            className={control}
            value={filter.facilityId}
            onChange={(event) => {
              setFilter({ ...filter, facilityId: event.target.value });
              setPage(1);
            }}
          >
            <option value="">All facilities</option>
            {facilities.status === 'ready' &&
              facilities.data.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
          </select>
        </Field>
        <Field label="Booking reference">
          <input
            className={control}
            value={reference}
            placeholder="PU-7K3M9QXD"
            onChange={(event) => {
              setReference(event.target.value);
            }}
          />
        </Field>
        <Button submits>Find</Button>
      </form>
      {state.status === 'loading' && <p role="status">Loading bookings…</p>}
      {state.status === 'error' && <LoadFailure error={state.error} onRetry={reload} />}
      {state.status === 'ready' && state.data.total === 0 && <p>There are no such bookings.</p>}
      {state.status === 'ready' && state.data.total > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-line border-b">
                  {['Reference', 'Facility', 'Slot', 'Time', 'Vehicle', 'Estimate', 'Status'].map(
                    (heading) => (
                      <th key={heading} scope="col" className="p-2">
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {state.data.data.map((booking) => (
                  <tr key={booking.id} className="border-line border-b align-top">
                    <th scope="row" className="p-2 font-mono whitespace-nowrap">
                      {booking.reference ?? '–'}
                    </th>
                    <td className="p-2">{booking.facility.name}</td>
                    <td className="p-2 whitespace-nowrap">{booking.slot.code}</td>
                    <td className="p-2">{format.window(booking)}</td>
                    <td className="p-2">{booking.vehicle?.registration ?? '–'}</td>
                    <td className="p-2">
                      {booking.price ? format.money(booking.price.totalPaise) : '–'}
                    </td>
                    <td className="p-2">{m.bookings.statuses[booking.status]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} pageSize={PAGE_SIZE} total={state.data.total} onChange={setPage} />
        </>
      )}
    </div>
  );
}
