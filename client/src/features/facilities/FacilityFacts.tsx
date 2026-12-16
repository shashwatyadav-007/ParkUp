import type { ReactNode } from 'react';

import { useLanguage } from '../../i18n/language';
import { toClock } from '../../utils/time';
import { ALL_DAY_MINUTES, type Facility } from './facilities';

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-ink-muted text-sm font-semibold">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Everything about a facility that helps to choose it. */
export function FacilityFacts({ facility }: { facility: Facility }) {
  const { m, format } = useLanguage();
  const { metro, opensAtMinute, closesAtMinute, distanceMeters, rates, peak } = facility;
  const isAlwaysOpen = opensAtMinute === 0 && closesAtMinute === ALL_DAY_MINUTES;
  return (
    <>
      {distanceMeters !== null && (
        <p className="font-semibold">{m.facility.distance(format.distance(distanceMeters))}</p>
      )}
      <dl className="grid gap-3 sm:grid-cols-2">
        <Fact label={m.facility.landmarks}>{facility.landmarks.join(' · ') || '–'}</Fact>
        <Fact label={m.facility.metro}>
          {metro
            ? m.facility.metroDistance(metro.station, format.distance(metro.distanceMeters))
            : m.facility.noMetro}
        </Fact>
        <Fact label={m.facility.hours}>
          {isAlwaysOpen
            ? m.facility.always
            : `${toClock(opensAtMinute)} – ${toClock(closesAtMinute)}`}
        </Fact>
        <Fact label={m.facility.rates}>
          {rates.map((rate) => (
            <span key={rate.vehicleType} className="block">
              {m.vehicleTypes[rate.vehicleType]}:{' '}
              {m.facility.perHour(format.money(rate.hourlyPaise))},{' '}
              {m.facility.perDay(format.money(rate.dailyPaise))}
              {rate.monthlyPaise !== null &&
                `, ${m.facility.perMonth(format.money(rate.monthlyPaise))}`}
            </span>
          ))}
          {peak && (
            <span className="block">
              {m.facility.peak(
                toClock(peak.startsAtMinute),
                toClock(peak.endsAtMinute),
                peak.extraPercent,
              )}
            </span>
          )}
          {facility.hasEvCharging && facility.evFeePaise > 0 && (
            <span className="block">{m.facility.evFee(format.money(facility.evFeePaise))}</span>
          )}
        </Fact>
      </dl>
      <ul className="flex flex-wrap gap-2 text-sm">
        {[
          ...(facility.category === 'OTHER' ? [] : [m.categories[facility.category]]),
          m.cover[facility.cover],
          ...(facility.hasEvCharging ? [m.search.evCharging] : []),
          ...facility.features.map((feature) => m.features[feature]),
        ].map((label) => (
          <li key={label} className="bg-muted-soft rounded px-2 py-1">
            {label}
          </li>
        ))}
      </ul>
    </>
  );
}

export function DemoBadge() {
  const { m } = useLanguage();
  return (
    <span className="bg-warning-soft text-warning rounded px-2 py-1 text-sm font-semibold">
      {m.search.demo}
    </span>
  );
}
