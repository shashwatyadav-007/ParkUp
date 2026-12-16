import { useCallback, useMemo, useState } from 'react';

import { Link } from '../../app/router';
import { LoadFailure } from '../../components/LoadFailure';
import { Notice } from '../../components/Notice';
import { useRemoteData } from '../../hooks/useRemoteData';
import { useLanguage } from '../../i18n/language';
import { openStreetMapLink } from '../map/mapProvider';
import { fetchFacility } from './facilities';
import { FacilityAvailability } from './FacilityAvailability';
import { DemoBadge, FacilityFacts } from './FacilityFacts';
import { localityName } from './localities';
import { firstChoice, toWindow } from './windowChoice';
import { WindowForm } from './WindowForm';

const link = 'text-brand-ink font-semibold underline';

export function FacilityPage({ id }: { id: string }) {
  const { m, language } = useLanguage();
  const load = useCallback((signal: AbortSignal) => fetchFacility(id, signal), [id]);
  const { state, reload } = useRemoteData(load);
  const [earliest] = useState(() => firstChoice(new Date()));
  const [choice, setChoice] = useState(earliest);
  const window = useMemo(() => toWindow(choice), [choice]);

  if (state.status === 'loading') return <p role="status">{m.facility.loading}</p>;
  const back = (
    <Link to="/parking" className={link}>
      {m.facility.back}
    </Link>
  );
  if (state.status === 'error') {
    return (
      <div className="flex flex-col gap-4">
        <LoadFailure error={state.error} onRetry={reload} />
        {back}
      </div>
    );
  }
  const facility = state.data;

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="facility-heading" className="flex flex-col gap-4">
        {back}
        <div className="flex flex-wrap items-center gap-3">
          <h1 id="facility-heading" className="text-3xl font-bold">
            {facility.name}
          </h1>
          {facility.isDemo && <DemoBadge />}
        </div>
        <p>
          <strong>{localityName(facility.locality, language)}</strong>
          <br />
          {facility.address} {facility.pinCode}
        </p>
        {facility.description && <p className="max-w-3xl">{facility.description}</p>}
        <FacilityFacts facility={facility} />
        <p className="text-ink-muted text-sm">
          {m.facility.distanceNote}{' '}
          <a href={openStreetMapLink(facility)} target="_blank" rel="noreferrer" className={link}>
            {m.facility.openMap}
          </a>
        </p>
      </section>
      <section aria-labelledby="window-heading" className="flex flex-col gap-3">
        <h2 id="window-heading" className="text-xl font-semibold">
          {m.window.heading}
        </h2>
        <WindowForm choice={choice} firstDate={earliest.date} onChange={setChoice} />
        <p className="text-ink-muted text-sm">{m.window.zone}</p>
      </section>
      {window ? (
        <FacilityAvailability facility={facility} window={window} />
      ) : (
        <Notice tone="info">{m.window.chooseDate}</Notice>
      )}
    </div>
  );
}
