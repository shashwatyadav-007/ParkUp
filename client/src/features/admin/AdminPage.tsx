import { useState } from 'react';

import { Button } from '../../components/Button';
import { control, Field } from '../../components/Field';
import { LoadFailure } from '../../components/LoadFailure';
import { Notice } from '../../components/Notice';
import { useAction } from '../../hooks/useAction';
import { useRemoteData } from '../../hooks/useRemoteData';
import { fetchIsAdmin, signIn, signOut } from './admin';
import { AllBookings } from './AllBookings';
import { ManageFacilities } from './ManageFacilities';
import { OccupancyTable } from './OccupancyTable';

function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [accessKey, setAccessKey] = useState('');
  const { isBusy, error, run } = useAction();
  return (
    <form
      aria-label="Administrator sign-in"
      className="flex max-w-md flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void run(() => signIn(accessKey)).then((isSignedIn) => {
          if (isSignedIn) onSignedIn();
        });
      }}
    >
      <Field label="Administrator access key">
        <input
          required
          type="password"
          autoComplete="off"
          className={control}
          value={accessKey}
          onChange={(event) => {
            setAccessKey(event.target.value);
          }}
        />
      </Field>
      {error && <Notice tone="error">{error.message}</Notice>}
      <Button submits disabled={isBusy}>
        Sign in
      </Button>
    </form>
  );
}

const sections = [
  { name: 'Occupancy', content: <OccupancyTable /> },
  { name: 'Facilities, rates and slots', content: <ManageFacilities /> },
  { name: 'Bookings', content: <AllBookings /> },
];

/**
 * In English only. Hiding it protects nothing: the server checks every request from here.
 */
export function AdminPage() {
  const { state, reload } = useRemoteData(fetchIsAdmin);
  const { run } = useAction();
  const [name, setName] = useState(sections[0]?.name);

  return (
    <section lang="en" aria-labelledby="admin-heading" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="admin-heading" className="text-3xl font-bold">
          Administration
        </h1>
        {state.status === 'ready' && state.data && (
          <Button look="secondary" onClick={() => void run(signOut).then(reload)}>
            Sign out
          </Button>
        )}
      </div>
      {state.status === 'loading' && <p role="status">Checking your access…</p>}
      {state.status === 'error' && <LoadFailure error={state.error} onRetry={reload} />}
      {state.status === 'ready' && !state.data && <SignIn onSignedIn={reload} />}
      {state.status === 'ready' && state.data && (
        <>
          <div role="group" aria-label="Section" className="flex flex-wrap gap-2">
            {sections.map((section) => (
              <Button
                key={section.name}
                look={section.name === name ? 'primary' : 'secondary'}
                aria-pressed={section.name === name}
                onClick={() => {
                  setName(section.name);
                }}
              >
                {section.name}
              </Button>
            ))}
          </div>
          {sections.find((section) => section.name === name)?.content}
        </>
      )}
    </section>
  );
}
