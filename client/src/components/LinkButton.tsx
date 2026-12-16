import type { ReactNode } from 'react';

import { Link } from '../app/router';

const looks = {
  primary: 'bg-brand text-on-brand',
  secondary: 'border-line bg-panel text-ink border',
  onDark: 'border-on-dark-muted text-on-dark border',
};

interface LinkButtonProps {
  to: string;
  look?: keyof typeof looks;
  children: ReactNode;
}

export function LinkButton({ to, look = 'primary', children }: LinkButtonProps) {
  return (
    <Link
      to={to}
      className={`focus-visible:outline-ink inline-flex min-h-11 items-center justify-center rounded-full px-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 ${looks[look]}`}
    >
      {children}
    </Link>
  );
}
