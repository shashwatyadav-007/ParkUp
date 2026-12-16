import type { ComponentProps } from 'react';

const styles = {
  primary: 'bg-brand text-on-brand',
  secondary: 'border-line bg-panel text-ink border',
  danger: 'bg-danger text-white',
};

interface ButtonProps extends Omit<ComponentProps<'button'>, 'type' | 'className'> {
  look?: keyof typeof styles;
  /** Submits the form that it is in. */
  submits?: boolean;
}

export function Button({ look = 'primary', submits = false, ...props }: ButtonProps) {
  return (
    <button
      type={submits ? 'submit' : 'button'}
      className={`focus-visible:outline-ink min-h-11 cursor-pointer rounded-md px-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${styles[look]}`}
      {...props}
    />
  );
}
