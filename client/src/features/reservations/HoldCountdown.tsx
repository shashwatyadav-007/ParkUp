import { useEffect, useState } from 'react';

import { useLanguage } from '../../i18n/language';

/** Time left to confirm, for guidance only: the server decides when a hold ends. */
export function HoldCountdown({ expiresAt }: { expiresAt: Date }) {
  const { m } = useLanguage();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1_000);
    return () => {
      clearInterval(timer);
    };
  }, []);

  const seconds = Math.max(0, Math.ceil((expiresAt.getTime() - now) / 1_000));
  if (seconds === 0) return <strong className="text-danger">{m.booking.ranOut}</strong>;
  const left = `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, '0')}`;
  return <strong role="timer">{m.booking.left(left)}</strong>;
}
