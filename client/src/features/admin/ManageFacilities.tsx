import { useState } from 'react';

import { Button } from '../../components/Button';
import { LoadFailure } from '../../components/LoadFailure';
import { Notice } from '../../components/Notice';
import { useRemoteData } from '../../hooks/useRemoteData';
import { fetchAllFacilities } from './admin';
import { FacilityForm } from './FacilityForm';
import { SlotManager } from './SlotManager';

const NEW = 'new';

export function ManageFacilities() {
  const { state, reload } = useRemoteData(fetchAllFacilities);
  const [openId, setOpenId] = useState<string>();
  const [savedName, setSavedName] = useState<string>();

  if (state.status === 'loading') return <p role="status">Loading facilities…</p>;
  if (state.status === 'error') return <LoadFailure error={state.error} onRetry={reload} />;
  const facility = state.data.find(({ id }) => id === openId);

  if (openId !== undefined) {
    return (
      <div className="border-line bg-panel flex flex-col gap-6 rounded-lg border p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">{facility?.name ?? 'New facility'}</h3>
          <Button
            look="secondary"
            onClick={() => {
              setOpenId(undefined);
              setSavedName(undefined);
            }}
          >
            Back to the list
          </Button>
        </div>
        {savedName && <Notice tone="success">{savedName} was saved.</Notice>}
        <FacilityForm
          key={openId}
          facility={facility}
          onSaved={({ id, name }) => {
            setSavedName(name);
            setOpenId(id);
            reload();
          }}
        />
        {facility && <SlotManager facility={facility} />}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button
          onClick={() => {
            setOpenId(NEW);
          }}
        >
          Add a facility
        </Button>
      </div>
      {state.data.length === 0 && <p>There are no facilities yet.</p>}
      <ul className="flex flex-col gap-3">
        {state.data.map(({ id, name, locality, status, slotCount, isDemo }) => (
          <li
            key={id}
            className="border-line bg-panel flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
          >
            <span>
              <strong className="block">{name}</strong>
              {locality}, {slotCount} slots, {status === 'ACTIVE' ? 'active' : 'inactive'}
              {isDemo && ', demonstration data'}
            </span>
            <Button
              look="secondary"
              aria-label={`Edit ${name}`}
              onClick={() => {
                setOpenId(id);
              }}
            >
              Edit
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
