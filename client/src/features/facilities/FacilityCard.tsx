import { Link } from '../../app/router';
import { useLanguage } from '../../i18n/language';
import { toClock } from '../../utils/time';
import { ALL_DAY_MINUTES, type Facility } from './facilities';
import { DemoBadge } from './FacilityFacts';
import { localityName } from './localities';
import type { SearchChoice } from './searchChoice';

interface FacilityCardProps {
  facility: Facility;
  choice: Pick<SearchChoice, 'vehicleType' | 'plan'>;
  isSelected: boolean;
  onSelect: () => void;
}

/** The lowest price for what was searched, and the vehicle that it is for. */
function lowestRate({ rates }: Facility, { vehicleType, plan }: FacilityCardProps['choice']) {
  const priced = rates.flatMap((rate) => {
    const paise = plan === 'MONTHLY' ? rate.monthlyPaise : rate.hourlyPaise;
    const isWanted = !vehicleType || rate.vehicleType === vehicleType;
    return isWanted && paise !== null ? [{ vehicleType: rate.vehicleType, paise }] : [];
  });
  return priced.sort((a, b) => a.paise - b.paise)[0];
}

export function FacilityCard({ facility, choice, isSelected, onSelect }: FacilityCardProps) {
  const { m, language, format } = useLanguage();
  const { metro, freeSlotCount, opensAtMinute, closesAtMinute, distanceMeters } = facility;
  const rate = lowestRate(facility, choice);
  const perPeriod = choice.plan === 'MONTHLY' ? m.facility.perMonth : m.facility.perHour;
  const isAlwaysOpen = opensAtMinute === 0 && closesAtMinute === ALL_DAY_MINUTES;
  const hours = isAlwaysOpen
    ? m.facility.always
    : `${toClock(opensAtMinute)} – ${toClock(closesAtMinute)}`;
  const labels = [
    ...(facility.category === 'OTHER' ? [] : [m.categories[facility.category]]),
    m.cover[facility.cover],
    ...(facility.hasEvCharging ? [m.search.evCharging] : []),
    ...facility.features.map((feature) => m.features[feature]),
  ];

  return (
    <article
      aria-label={facility.name}
      // Pointing at a listing, or reaching it with the keyboard, shows it on the map.
      onMouseEnter={onSelect}
      onFocus={onSelect}
      className={`bg-panel flex flex-col gap-3 rounded-2xl border-2 p-5 shadow-sm ${isSelected ? 'border-brand' : 'border-line'}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">{facility.name}</h2>
          <p className="font-semibold">
            {localityName(facility.locality, language)} {facility.pinCode}
          </p>
        </div>
        {facility.isDemo && <DemoBadge />}
      </div>
      <p className="text-ink-muted text-sm">{facility.address}</p>
      {distanceMeters !== null && <p>{m.facility.distance(format.distance(distanceMeters))}</p>}
      <p className="text-sm">
        {metro && (
          <span className="block">
            {m.facility.metro}:{' '}
            {m.facility.metroDistance(metro.station, format.distance(metro.distanceMeters))}
          </span>
        )}
        <span className="block">
          {m.facility.landmarks}: {facility.landmarks.join(' · ')}
        </span>
        <span className="block">
          {m.facility.hours}: {hours}
        </span>
      </p>
      <ul className="flex flex-wrap gap-2 text-sm">
        {labels.map((label) => (
          <li key={label} className="bg-muted-soft rounded px-2 py-1">
            {label}
          </li>
        ))}
      </ul>
      {freeSlotCount !== null && (
        <p className={`font-semibold ${freeSlotCount > 0 ? 'text-ok' : 'text-danger'}`}>
          {freeSlotCount > 0 ? m.search.free(freeSlotCount) : m.search.noneFree}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {rate && (
          <p>
            <strong className="text-lg">{perPeriod(format.money(rate.paise))}</strong>
            <span className="text-ink-muted block text-sm">{m.vehicleTypes[rate.vehicleType]}</span>
          </p>
        )}
        <Link
          to={`/parking/${facility.id}`}
          aria-label={`${m.search.view}: ${facility.name}`}
          className="bg-brand text-on-brand focus-visible:outline-ink flex min-h-11 items-center rounded-full px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {m.search.view} ({m.facility.slots(facility.slotCount)})
        </Link>
      </div>
    </article>
  );
}
