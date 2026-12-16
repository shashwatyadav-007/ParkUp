import { useCallback, useRef, useState } from 'react';

import { Button } from '../../components/Button';
import { LoadFailure } from '../../components/LoadFailure';
import { Notice } from '../../components/Notice';
import { useRemoteData } from '../../hooks/useRemoteData';
import { useLanguage } from '../../i18n/language';
import { FacilityMap } from '../map/mapProvider';
import { fetchLocalities, searchFacilities } from './facilities';
import { FacilityCard } from './FacilityCard';
import { fromAddress, type SearchChoice, toAddress, toSearchQuery } from './searchChoice';
import { SearchForm } from './SearchForm';

export function FindParking() {
  const { m } = useLanguage();
  const [choice, setChoice] = useState(() => fromAddress(location.search));
  const query = toSearchQuery(choice);
  const load = useCallback((signal: AbortSignal) => searchFacilities(query, signal), [query]);
  const { state, reload } = useRemoteData(load);
  // Without the localities the search still works, so a failure here is not shown.
  const localities = useRemoteData(fetchLocalities).state;
  const [selectedId, setSelectedId] = useState<string>();
  // On a narrow screen only one of the two fits.
  const [showsMap, setShowsMap] = useState(false);
  const cards = useRef(new Map<string, HTMLLIElement>());

  function change(next: SearchChoice) {
    setChoice(next);
    history.replaceState(null, '', toAddress(next));
  }
  function selectOnMap(id: string) {
    setSelectedId(id);
    cards.current.get(id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  const facilities = state.status === 'ready' ? state.data.data : [];
  const selected = facilities.find(({ id }) => id === selectedId);
  return (
    <section aria-labelledby="search-heading" className="flex flex-col gap-6">
      <h1 id="search-heading" className="text-3xl font-bold">
        {m.search.heading}
      </h1>
      <SearchForm
        choice={choice}
        localities={localities.status === 'ready' ? localities.data : []}
        onChange={change}
      />
      {state.status === 'loading' && <p role="status">{m.search.loading}</p>}
      {state.status === 'error' && <LoadFailure error={state.error} onRetry={reload} />}
      {state.status === 'ready' && state.data.total === 0 && (
        <Notice tone="info">{m.search.none}</Notice>
      )}
      {facilities.length > 0 && (
        <>
          {facilities.some(({ isDemo }) => isDemo) && (
            <Notice tone="info">{m.search.demoNotice}</Notice>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="font-semibold">
              {m.search.results(state.status === 'ready' ? state.data.total : 0)}
            </p>
            <div className="lg:hidden">
              <Button
                look="secondary"
                onClick={() => {
                  setShowsMap(!showsMap);
                }}
              >
                {showsMap ? m.search.showList : m.search.showMap}
              </Button>
            </div>
          </div>
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <ul
              className={`${showsMap ? 'hidden' : 'flex'} flex-col gap-4 lg:flex lg:max-h-[85vh] lg:overflow-y-auto lg:pr-2`}
            >
              {facilities.map((facility) => (
                <li
                  key={facility.id}
                  ref={(element) => {
                    if (element) cards.current.set(facility.id, element);
                    else cards.current.delete(facility.id);
                  }}
                >
                  <FacilityCard
                    facility={facility}
                    choice={choice}
                    isSelected={facility.id === selectedId}
                    onSelect={() => {
                      setSelectedId(facility.id);
                    }}
                  />
                </li>
              ))}
            </ul>
            <section
              aria-label={m.search.map}
              className={`${showsMap ? 'flex' : 'hidden'} flex-col gap-4 lg:sticky lg:top-4 lg:flex`}
            >
              <FacilityMap places={facilities} selectedId={selectedId} onSelect={selectOnMap} />
              {/* Next to the list the card itself is highlighted; here it has to be shown. */}
              {selected && (
                <div className="lg:hidden">
                  <FacilityCard
                    facility={selected}
                    choice={choice}
                    isSelected
                    onSelect={() => undefined}
                  />
                </div>
              )}
            </section>
          </div>
          <p className="text-ink-muted text-sm">{m.facility.distanceNote}</p>
        </>
      )}
    </section>
  );
}
