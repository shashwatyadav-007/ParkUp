import type { ReactNode } from 'react';

/** For inputs and selects inside a Field. */
export const control =
  'border-line bg-panel focus-visible:outline-ink min-h-11 w-full rounded-md border px-3 font-normal focus-visible:outline-2';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex min-w-40 flex-1 flex-col gap-1 font-semibold">
      {label}
      {children}
    </label>
  );
}

interface CheckboxProps {
  label: string;
  isChecked: boolean;
  onChange: (isChecked: boolean) => void;
}

export function Checkbox({ label, isChecked, onChange }: CheckboxProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2">
      <input
        type="checkbox"
        className="accent-brand-ink size-5"
        checked={isChecked}
        onChange={(event) => {
          onChange(event.target.checked);
        }}
      />
      {label}
    </label>
  );
}
