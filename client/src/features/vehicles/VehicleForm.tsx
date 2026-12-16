import { useState } from 'react';

import { Button } from '../../components/Button';
import { control, Field } from '../../components/Field';
import { Notice } from '../../components/Notice';
import { useAction } from '../../hooks/useAction';
import { useLanguage } from '../../i18n/language';
import { VEHICLE_TYPES, type VehicleType } from '../facilities/facilities';
import { addVehicle } from './vehicles';

interface VehicleFormProps {
  /** Offers only this type, for a slot that needs it. */
  onlyType?: VehicleType;
  onSaved: () => void;
}

export function VehicleForm({ onlyType, onSaved }: VehicleFormProps) {
  const { m, errorText } = useLanguage();
  const [registration, setRegistration] = useState('');
  const [model, setModel] = useState('');
  const [chosenType, setChosenType] = useState<VehicleType>('CAR');
  const { isBusy, error, run } = useAction();
  const type = onlyType ?? chosenType;

  async function save() {
    if (!(await run(() => addVehicle({ registration, type, model })))) return;
    setRegistration('');
    setModel('');
    onSaved();
  }

  return (
    <form
      aria-label={m.vehicles.add}
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <Field label={m.vehicles.registration}>
        <input
          required
          className={`${control} uppercase placeholder:normal-case`}
          value={registration}
          maxLength={20}
          autoComplete="off"
          placeholder={m.vehicles.registrationHint}
          onChange={(event) => {
            setRegistration(event.target.value);
          }}
        />
      </Field>
      <Field label={m.vehicles.type}>
        <select
          className={control}
          value={type}
          onChange={(event) => {
            setChosenType(event.target.value as VehicleType);
          }}
        >
          {VEHICLE_TYPES.filter((each) => !onlyType || each === onlyType).map((each) => (
            <option key={each} value={each}>
              {m.vehicleTypes[each]}
            </option>
          ))}
        </select>
      </Field>
      <Field label={m.vehicles.model}>
        <input
          required
          className={control}
          value={model}
          maxLength={60}
          onChange={(event) => {
            setModel(event.target.value);
          }}
        />
      </Field>
      {error && (
        <Notice tone="error">
          {errorText(error)}
          {error.details.map(({ field, message }) => (
            <span key={field} className="block">
              {m.vehicles[field as 'registration' | 'model']}: {message}
            </span>
          ))}
        </Notice>
      )}
      <Button submits disabled={isBusy}>
        {isBusy ? m.common.saving : m.vehicles.add}
      </Button>
    </form>
  );
}
