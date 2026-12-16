import { useCallback, useState } from 'react';

import { Button } from '../../components/Button';
import { control, Field } from '../../components/Field';
import { LoadFailure } from '../../components/LoadFailure';
import { Notice } from '../../components/Notice';
import { useAction } from '../../hooks/useAction';
import { useRemoteData } from '../../hooks/useRemoteData';
import { en } from '../../i18n/en';
import {
  type Facility,
  SLOT_TYPES,
  type SlotType,
  type VehicleType,
} from '../facilities/facilities';
import { addSlots, fetchSlots, setSlotActive } from './admin';

function AddSlots({ facility, onAdded }: { facility: Facility; onAdded: () => void }) {
  const [floor, setFloor] = useState(facility.floors[0]?.level ?? 0);
  const [type, setType] = useState<SlotType>('STANDARD');
  const [vehicleType, setVehicleType] = useState<VehicleType>(
    facility.rates[0]?.vehicleType ?? 'CAR',
  );
  const [codes, setCodes] = useState('');
  const { isBusy, error, run } = useAction();

  async function add() {
    const list = codes
      .toUpperCase()
      .split(/[\s,]+/)
      .filter(Boolean);
    const slots = { floor, type, vehicleType, codes: list };
    if (!(await run(() => addSlots(facility.id, slots)))) return;
    setCodes('');
    onAdded();
  }

  return (
    <form
      aria-label="Add slots"
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void add();
      }}
    >
      <div className="flex flex-wrap gap-4">
        <Field label="Floor">
          <select
            className={control}
            value={floor}
            onChange={(event) => {
              setFloor(Number(event.target.value));
            }}
          >
            {facility.floors.map(({ level, name }) => (
              <option key={level} value={level}>
                {name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Vehicle">
          <select
            className={control}
            value={vehicleType}
            onChange={(event) => {
              setVehicleType(event.target.value as VehicleType);
            }}
          >
            {facility.rates.map((rate) => (
              <option key={rate.vehicleType} value={rate.vehicleType}>
                {en.vehicleTypes[rate.vehicleType]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Slot type">
          <select
            className={control}
            value={type}
            onChange={(event) => {
              setType(event.target.value as SlotType);
            }}
          >
            {SLOT_TYPES.map((each) => (
              <option key={each} value={each}>
                {en.slots.types[each]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Slot numbers, separated by commas">
          <input
            required
            className={control}
            value={codes}
            placeholder="A-01, A-02"
            onChange={(event) => {
              setCodes(event.target.value);
            }}
          />
        </Field>
      </div>
      {error && (
        <Notice tone="error">
          {error.message} {error.details.map(({ message }) => message).join(', ')}
        </Notice>
      )}
      <div>
        <Button submits disabled={isBusy}>
          Add slots
        </Button>
      </div>
    </form>
  );
}

/** Every slot of a facility, which can be taken out of service and returned. */
export function SlotManager({ facility }: { facility: Facility }) {
  const load = useCallback((signal: AbortSignal) => fetchSlots(facility.id, signal), [facility.id]);
  const { state, reload } = useRemoteData(load);
  const { isBusy, error, run } = useAction();

  return (
    <section aria-label={`Slots of ${facility.name}`} className="flex flex-col gap-4">
      <h4 className="text-lg font-semibold">Slots</h4>
      <AddSlots facility={facility} onAdded={reload} />
      {error && <Notice tone="error">{error.message}</Notice>}
      {state.status === 'loading' && <p role="status">Loading slots…</p>}
      {state.status === 'error' && <LoadFailure error={state.error} onRetry={reload} />}
      {state.status === 'ready' && state.data.length === 0 && <p>There are no slots yet.</p>}
      {state.status === 'ready' && state.data.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-line border-b">
                {['Slot', 'Floor', 'Vehicle', 'Type', 'Status'].map((heading) => (
                  <th key={heading} scope="col" className="p-2">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {state.data.map(({ id, code, floor, vehicleType, type, isActive }) => (
                <tr key={id} className="border-line border-b">
                  <th scope="row" className="p-2">
                    {code}
                  </th>
                  <td className="p-2">
                    {facility.floors.find(({ level }) => level === floor)?.name}
                  </td>
                  <td className="p-2">{en.vehicleTypes[vehicleType]}</td>
                  <td className="p-2">{en.slots.types[type]}</td>
                  <td className="p-2">
                    <Button
                      look="secondary"
                      disabled={isBusy}
                      aria-label={`${isActive ? 'Take out of service' : 'Return to service'}: ${code}`}
                      onClick={() => void run(() => setSlotActive(id, !isActive)).then(reload)}
                    >
                      {isActive ? 'In service' : 'Out of service'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
