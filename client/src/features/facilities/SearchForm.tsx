import { useState } from 'react';

import { Button } from '../../components/Button';
import { Checkbox, control, Field } from '../../components/Field';
import { useLanguage } from '../../i18n/language';
import { toClock } from '../../utils/time';
import { CATEGORIES, COVER_TYPES, FEATURES, type Locality, VEHICLE_TYPES } from './facilities';
import { localityName, PLACES } from './localities';
import { NO_FILTERS, type SearchChoice } from './searchChoice';
import { firstChoice } from './windowChoice';
import { WindowForm } from './WindowForm';

const MY_LOCATION = 'my-location';
const PRICES = [10, 20, 30, 40, 50, 60, 80, 100];
const DISTANCES = [1_000, 2_000, 5_000, 10_000];

interface SelectProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

function Select<T extends string>({ label, value, options, onChange }: SelectProps<T>) {
  return (
    <Field label={label}>
      <select
        className={control}
        value={value}
        onChange={(event) => {
          const chosen = options.find((option) => option.value === event.target.value);
          if (chosen) onChange(chosen.value);
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

interface SearchFormProps {
  choice: SearchChoice;
  localities: Locality[];
  onChange: (choice: SearchChoice) => void;
}

export function SearchForm({ choice, localities, onChange }: SearchFormProps) {
  const { m, language, format } = useLanguage();
  const [text, setText] = useState(choice.text);
  const [location, setLocation] = useState<'idle' | 'asking' | 'refused'>('idle');
  const [earliest] = useState(() => firstChoice(new Date()));
  const change = (changes: Partial<SearchChoice>) => {
    onChange({ ...choice, ...changes });
  };
  const any = { value: '' as const, label: m.common.any };
  const named = <T extends string>(values: readonly T[], names: Record<T, string>) =>
    values.map((value) => ({ value, label: names[value] }));

  function measureFrom(value: string) {
    setLocation('idle');
    if (value !== MY_LOCATION) {
      const origin = PLACES.find(({ name }) => name === value) ?? null;
      change({ origin, sort: origin ? 'distance' : 'name' });
      return;
    }
    setLocation('asking');
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        setLocation('idle');
        change({ origin: { name: MY_LOCATION, latitude, longitude }, sort: 'distance' });
      },
      () => {
        setLocation('refused');
      },
      { timeout: 10_000 },
    );
  }

  const prices = [
    any,
    ...PRICES.map((rupees) => ({ value: String(rupees), label: format.money(rupees * 100) })),
  ];
  return (
    <form
      role="search"
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        change({ text });
      }}
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-1 basis-64">
          <Field label={m.search.text}>
            <input
              type="search"
              className={control}
              value={text}
              maxLength={80}
              onChange={(event) => {
                setText(event.target.value);
              }}
            />
          </Field>
        </div>
        <Button submits>{m.search.submit}</Button>
      </div>

      <div className="flex flex-wrap gap-4">
        <Select
          label={m.search.plan}
          value={choice.plan}
          options={[
            { value: 'HOURLY', label: m.search.byHour },
            { value: 'MONTHLY', label: m.search.byMonth },
          ]}
          onChange={(plan) => {
            change({ plan });
          }}
        />
        <Select
          label={m.search.vehicle}
          value={choice.vehicleType}
          options={[any, ...named(VEHICLE_TYPES, m.vehicleTypes)]}
          onChange={(vehicleType) => {
            change({ vehicleType });
          }}
        />
        <Select
          label={m.search.locality}
          value={choice.locality}
          options={[
            { value: '', label: m.search.allLocalities },
            ...localities.map(({ name }) => ({ value: name, label: localityName(name, language) })),
            // From a shared address, before the list has arrived or after it has changed.
            ...(choice.locality && !localities.some(({ name }) => name === choice.locality)
              ? [{ value: choice.locality, label: localityName(choice.locality, language) }]
              : []),
          ]}
          onChange={(locality) => {
            change({ locality });
          }}
        />
        <Select
          label={m.search.sort}
          value={choice.sort}
          options={[
            { value: 'name', label: m.search.sortName },
            { value: 'price', label: m.search.sortPrice },
            { value: 'priceDescending', label: m.search.sortPriceDescending },
            ...(choice.origin
              ? [{ value: 'distance' as const, label: m.search.sortDistance }]
              : []),
            ...(choice.when
              ? [{ value: 'availability' as const, label: m.search.sortAvailability }]
              : []),
          ]}
          onChange={(sort) => {
            change({ sort });
          }}
        />
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <Select
          label={m.search.distanceFrom}
          value={choice.origin?.name ?? ''}
          options={[
            { value: '', label: m.search.nowhere },
            { value: MY_LOCATION, label: m.search.myLocation },
            ...PLACES.map(({ name }) => ({ value: name, label: localityName(name, language) })),
          ]}
          onChange={measureFrom}
        />
        {choice.origin && (
          <Select
            label={m.search.maxDistance}
            value={choice.maxDistanceMeters}
            options={[
              any,
              ...DISTANCES.map((meters) => ({
                value: String(meters),
                label: format.distance(meters),
              })),
            ]}
            onChange={(maxDistanceMeters) => {
              change({ maxDistanceMeters });
            }}
          />
        )}
        <Checkbox
          label={m.search.when}
          isChecked={choice.when !== null}
          onChange={(isChecked) => {
            change({ when: isChecked ? earliest : null });
          }}
        />
      </div>
      {location !== 'idle' && (
        <p role="status" className="text-ink-muted">
          {location === 'asking' ? m.search.locating : m.search.locationRefused}
        </p>
      )}
      {choice.when && (
        <div className="border-line bg-panel rounded-2xl border p-4">
          <WindowForm
            choice={choice.when}
            firstDate={earliest.date}
            onChange={(when) => {
              change({ when });
            }}
          />
          <Checkbox
            label={m.search.onlyFree}
            isChecked={choice.onlyFree}
            onChange={(onlyFree) => {
              change({ onlyFree });
            }}
          />
        </div>
      )}

      <details className="border-line bg-panel rounded-2xl border p-4">
        <summary className="focus-visible:outline-ink cursor-pointer font-semibold focus-visible:outline-2">
          {m.search.filters}
        </summary>
        <div className="mt-4 flex flex-col gap-4">
          <div className="flex flex-wrap gap-4">
            <Select
              label={m.search.category}
              value={choice.category}
              options={[any, ...named(CATEGORIES, m.categories)]}
              onChange={(category) => {
                change({ category });
              }}
            />
            <Select
              label={m.search.cover}
              value={choice.cover}
              options={[any, ...named(COVER_TYPES, m.cover)]}
              onChange={(cover) => {
                change({ cover });
              }}
            />
            <Select
              label={m.search.minPrice}
              value={choice.minRupees}
              options={prices}
              onChange={(minRupees) => {
                change({ minRupees });
              }}
            />
            <Select
              label={m.search.maxPrice}
              value={choice.maxRupees}
              options={prices}
              onChange={(maxRupees) => {
                change({ maxRupees });
              }}
            />
            <Select
              label={m.search.openAt}
              value={choice.openAtMinute}
              options={[
                any,
                ...Array.from({ length: 24 }, (_, hour) => ({
                  value: String(hour * 60),
                  label: toClock(hour * 60),
                })),
              ]}
              onChange={(openAtMinute) => {
                change({ openAtMinute });
              }}
            />
          </div>
          <fieldset className="flex flex-wrap gap-x-6">
            <legend className="font-semibold">{m.search.features}</legend>
            {FEATURES.map((feature) => (
              <Checkbox
                key={feature}
                label={m.features[feature]}
                isChecked={choice.features.includes(feature)}
                onChange={(isChecked) => {
                  change({
                    features: isChecked
                      ? [...choice.features, feature]
                      : choice.features.filter((each) => each !== feature),
                  });
                }}
              />
            ))}
            {(
              [
                ['hasAccessibleSlots', m.search.accessible],
                ['hasEvCharging', m.search.evCharging],
                ['isOpen24Hours', m.search.open24Hours],
              ] as const
            ).map(([key, label]) => (
              <Checkbox
                key={key}
                label={label}
                isChecked={choice[key]}
                onChange={(isChecked) => {
                  change({ [key]: isChecked });
                }}
              />
            ))}
          </fieldset>
        </div>
      </details>
      <div>
        <Button
          look="secondary"
          onClick={() => {
            setText('');
            onChange(NO_FILTERS);
          }}
        >
          {m.search.clear}
        </Button>
      </div>
    </form>
  );
}
