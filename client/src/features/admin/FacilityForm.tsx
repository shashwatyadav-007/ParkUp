import { useState } from 'react';

import { Button } from '../../components/Button';
import { Checkbox, control, Field } from '../../components/Field';
import { Notice } from '../../components/Notice';
import { useAction } from '../../hooks/useAction';
import { en } from '../../i18n/en';
import { toClock } from '../../utils/time';
import {
  CATEGORIES,
  COVER_TYPES,
  type Facility,
  FEATURES,
  VEHICLE_TYPES,
} from '../facilities/facilities';
import { saveFacility } from './admin';
import { type FacilityDraft, NEW_FACILITY, PERIODS, toDetails, toDraft } from './facilityDraft';

const HOURS = Array.from({ length: 49 }, (_, index) => toClock(index * 30));

type TextKey = {
  [K in keyof FacilityDraft]: FacilityDraft[K] extends string ? K : never;
}[keyof FacilityDraft];

interface FacilityFormProps {
  facility: Facility | undefined;
  onSaved: (facility: Facility) => void;
}

export function FacilityForm({ facility, onSaved }: FacilityFormProps) {
  const [draft, setDraft] = useState(() => (facility ? toDraft(facility) : NEW_FACILITY));
  const { isBusy, error, run } = useAction();
  const change = (changes: Partial<FacilityDraft>) => {
    setDraft({ ...draft, ...changes });
  };

  const input = (
    key: TextKey,
    label: string,
    props: { type?: string; isOptional?: boolean } = {},
  ) => (
    <Field label={label}>
      <input
        className={control}
        type={props.type ?? 'text'}
        step="any"
        required={!props.isOptional}
        value={draft[key]}
        onChange={(event) => {
          change({ [key]: event.target.value });
        }}
      />
    </Field>
  );
  const lines = (key: TextKey, label: string) => (
    <Field label={label}>
      <textarea
        className={`${control} py-2`}
        rows={3}
        value={draft[key]}
        onChange={(event) => {
          change({ [key]: event.target.value });
        }}
      />
    </Field>
  );
  const hour = (key: TextKey, label: string, isOptional = false) => (
    <Field label={label}>
      <select
        className={control}
        value={draft[key]}
        onChange={(event) => {
          change({ [key]: event.target.value });
        }}
      >
        {isOptional && <option value="">None</option>}
        {/* A time set in some other way must not change just because it is shown. */}
        {[...new Set([...HOURS, draft[key]])].filter(Boolean).map((time) => (
          <option key={time}>{time}</option>
        ))}
      </select>
    </Field>
  );

  return (
    <form
      aria-label={facility ? `Edit ${facility.name}` : 'New facility'}
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        void run(async () => {
          onSaved(await saveFacility(facility?.id, toDetails(draft, facility)));
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {input('name', 'Name')}
        <Field label="Status">
          <select
            className={control}
            value={draft.status}
            onChange={(event) => {
              change({ status: event.target.value as FacilityDraft['status'] });
            }}
          >
            <option value="ACTIVE">Active, can be booked</option>
            <option value="INACTIVE">Inactive, hidden from drivers</option>
          </select>
        </Field>
        {input('locality', 'Locality')}
        {input('pinCode', 'PIN code')}
        {input('address', 'Address')}
        <Field label="Parking type">
          <select
            className={control}
            value={draft.cover}
            onChange={(event) => {
              change({ cover: event.target.value as FacilityDraft['cover'] });
            }}
          >
            {COVER_TYPES.map((type) => (
              <option key={type} value={type}>
                {en.cover[type]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Near or in">
          <select
            className={control}
            value={draft.category}
            onChange={(event) => {
              change({ category: event.target.value as FacilityDraft['category'] });
            }}
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {en.categories[category]}
              </option>
            ))}
          </select>
        </Field>
        {lines('description', 'Description')}
        {input('latitude', 'Latitude', { type: 'number' })}
        {input('longitude', 'Longitude', { type: 'number' })}
        {input('metroStation', 'Nearest metro station, if any', { isOptional: true })}
        {input('metroMeters', 'Distance from it in metres', { type: 'number', isOptional: true })}
        {lines('landmarks', 'Landmarks, one per line')}
        {lines('floors', 'Floors, one per line, lowest first')}
        {hour('opensAt', 'Opens at')}
        {hour('closesAt', 'Closes at')}
      </div>
      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-2 font-semibold">
          Rates in rupees. Leave the hourly rate empty if a vehicle type is not supported, and the
          monthly rate empty if it cannot park by the month.
        </legend>
        {VEHICLE_TYPES.flatMap((type) =>
          PERIODS.map((period) => (
            <Field key={`${type}-${period}`} label={`${en.vehicleTypes[type]}, ${period}`}>
              <input
                className={control}
                type="number"
                min={0}
                step="any"
                required={period === 'daily' && draft.rates[type].hourly !== ''}
                value={draft.rates[type][period]}
                onChange={(event) => {
                  const rate = { ...draft.rates[type], [period]: event.target.value };
                  change({ rates: { ...draft.rates, [type]: rate } });
                }}
              />
            </Field>
          )),
        )}
        {hour('peakFrom', 'Peak hours from', true)}
        {hour('peakTo', 'Peak hours to', true)}
        {input('peakPercent', 'Extra in peak hours, %', { type: 'number', isOptional: true })}
        {input('evFee', 'EV charging fee per booking', { type: 'number' })}
      </fieldset>
      <fieldset className="flex flex-wrap gap-x-6">
        <legend className="font-semibold">Security and accessibility</legend>
        {FEATURES.map((feature) => (
          <Checkbox
            key={feature}
            label={en.features[feature]}
            isChecked={draft.features.includes(feature)}
            onChange={(isChecked) => {
              const others = draft.features.filter((each) => each !== feature);
              change({ features: isChecked ? [...others, feature] : others });
            }}
          />
        ))}
      </fieldset>
      {error && (
        <Notice tone="error">
          {error.message}
          {error.details.map(({ field, message }) => (
            <span key={field} className="block">
              {field}: {message}
            </span>
          ))}
        </Notice>
      )}
      <div>
        <Button submits disabled={isBusy}>
          {isBusy ? 'Saving…' : 'Save facility'}
        </Button>
      </div>
    </form>
  );
}
