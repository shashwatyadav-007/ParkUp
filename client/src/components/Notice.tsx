import type { ReactNode } from 'react';

const styles = {
  error: 'border-danger bg-danger-soft text-danger',
  success: 'border-ok bg-ok-soft text-ok',
  info: 'border-line bg-panel text-ink-muted',
};

interface NoticeProps {
  tone: keyof typeof styles;
  children: ReactNode;
}

/** A message that screen readers announce when it appears. */
export function Notice({ tone, children }: NoticeProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-md border p-3 ${styles[tone]}`}
    >
      {children}
    </div>
  );
}
