import { Button } from '../../components/Button';
import { LoadFailure } from '../../components/LoadFailure';
import { Notice } from '../../components/Notice';
import { useAction } from '../../hooks/useAction';
import { useRemoteData } from '../../hooks/useRemoteData';
import { useLanguage } from '../../i18n/language';
import { VehicleForm } from './VehicleForm';
import { fetchVehicles, removeVehicle } from './vehicles';

export function MyVehicles() {
  const { m, errorText } = useLanguage();
  const { state, reload } = useRemoteData(fetchVehicles);
  const { isBusy, error, run } = useAction();

  async function remove(id: string) {
    await run(() => removeVehicle(id));
    reload();
  }

  return (
    <section aria-labelledby="vehicles-heading" className="flex flex-col gap-4">
      <h1 id="vehicles-heading" className="text-3xl font-bold">
        {m.vehicles.heading}
      </h1>
      {error && <Notice tone="error">{errorText(error)}</Notice>}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div>
          {state.status === 'loading' && <p role="status">{m.vehicles.loading}</p>}
          {state.status === 'error' && <LoadFailure error={state.error} onRetry={reload} />}
          {state.status === 'ready' && state.data.length === 0 && <p>{m.vehicles.none}</p>}
          {state.status === 'ready' && (
            <ul className="flex flex-col gap-3">
              {state.data.map(({ id, registration, type, model }) => (
                <li
                  key={id}
                  className="border-line bg-panel flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
                >
                  <span>
                    <strong className="block">{registration}</strong>
                    {model}, {m.vehicleTypes[type]}
                  </span>
                  <Button look="secondary" disabled={isBusy} onClick={() => void remove(id)}>
                    {m.vehicles.remove(registration)}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="border-line bg-panel rounded-lg border p-5 shadow-sm">
          <VehicleForm onSaved={reload} />
        </div>
      </div>
    </section>
  );
}
