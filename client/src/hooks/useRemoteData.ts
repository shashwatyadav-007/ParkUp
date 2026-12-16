import { useCallback, useEffect, useState } from 'react';

import { type ApiError, toApiError } from '../services/api';

export type RemoteData<T> =
  { status: 'loading' } | { status: 'error'; error: ApiError } | { status: 'ready'; data: T };

type Load<T> = (signal: AbortSignal) => Promise<T>;

/**
 * Loads data now, whenever `load` changes, and on `reload`, which keeps the old data in
 * view until the new arrives. `load` must be stable between renders.
 */
export function useRemoteData<T>(load: Load<T>): { state: RemoteData<T>; reload: () => void } {
  const [result, setResult] = useState<{ load: Load<T>; state: RemoteData<T> }>();
  const [round, setRound] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const settle = (state: RemoteData<T>) => {
      if (!controller.signal.aborted) setResult({ load, state });
    };
    load(controller.signal).then(
      (data) => {
        settle({ status: 'ready', data });
      },
      (error: unknown) => {
        settle({ status: 'error', error: toApiError(error) });
      },
    );
    return () => {
      controller.abort();
    };
  }, [load, round]);

  const reload = useCallback(() => {
    setRound((current) => current + 1);
  }, []);
  // A result of another `load` describes something the user is no longer looking at.
  return { state: result?.load === load ? result.state : { status: 'loading' }, reload };
}
