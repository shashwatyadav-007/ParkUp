import { useState } from 'react';

import { type ApiError, toApiError } from '../services/api';

/** Runs one change at a time, and remembers why the last one failed. */
export function useAction() {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<ApiError>();

  /** @returns whether it succeeded */
  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setIsBusy(true);
    setError(undefined);
    try {
      await action();
      return true;
    } catch (cause) {
      setError(toApiError(cause));
      return false;
    } finally {
      setIsBusy(false);
    }
  }
  return { isBusy, error, run };
}
