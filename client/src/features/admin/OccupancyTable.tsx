import { Button } from '../../components/Button';
import { LoadFailure } from '../../components/LoadFailure';
import { useRemoteData } from '../../hooks/useRemoteData';
import { fetchOccupancy } from './admin';

export function OccupancyTable() {
  const { state, reload } = useRemoteData(fetchOccupancy);
  if (state.status === 'loading') return <p role="status">Loading occupancy…</p>;
  if (state.status === 'error') return <LoadFailure error={state.error} onRetry={reload} />;
  if (state.data.length === 0) return <p>There are no facilities yet.</p>;
  return (
    <div className="flex flex-col items-start gap-4">
      <Button look="secondary" onClick={reload}>
        Refresh
      </Button>
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-line border-b">
              {['Facility', 'Booked now', 'Out of service', 'Upcoming bookings'].map((heading) => (
                <th key={heading} scope="col" className="p-2">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {state.data.map((each) => {
              const usable = each.slotCount - each.outOfService;
              return (
                <tr key={each.facilityId} className="border-line border-b">
                  <th scope="row" className="p-2">
                    {each.name}
                  </th>
                  <td className="p-2">
                    {each.occupiedNow} of {usable}{' '}
                    <meter
                      aria-label={`Booked now at ${each.name}`}
                      min={0}
                      max={Math.max(usable, 1)}
                      value={each.occupiedNow}
                    />
                  </td>
                  <td className="p-2">{each.outOfService}</td>
                  <td className="p-2">{each.upcoming}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-ink-muted text-sm">
        Counted from bookings. ParkUp has no sensors, so it cannot know whether a car is there.
      </p>
    </div>
  );
}
