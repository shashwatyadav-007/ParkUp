import { useEffect, useState } from 'react';

import { fetchServerStatus, type ServerStatus } from './serverStatus';

export const RECHECK_AFTER_MS = 10_000;

/** Checks the server now and again after each answer, until the component unmounts. */
export function useServerStatus(): { status: ServerStatus | 'loading'; checkNow: () => void } {
  const [status, setStatus] = useState<ServerStatus | 'loading'>('loading');
  const [round, setRound] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = async () => {
      const result = await fetchServerStatus(controller.signal);
      if (controller.signal.aborted) return;
      setStatus(result);
      timer = setTimeout(() => void check(), RECHECK_AFTER_MS);
    };
    void check();

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [round]);

  const checkNow = () => {
    setStatus('loading');
    setRound((current) => current + 1);
  };
  return { status, checkNow };
}
