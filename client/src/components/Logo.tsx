/** An original mark: a map pin whose head is a parking sign. */
export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 32 40" className="h-9 w-7" aria-hidden="true">
        <path
          d="M16 0C7.2 0 0 7.1 0 15.9 0 27.5 16 40 16 40s16-12.5 16-24.1C32 7.1 24.8 0 16 0Z"
          className="fill-brand"
        />
        <path
          d="M11 24V8h6.2a5.4 5.4 0 0 1 0 10.8H14.6V24Zm3.6-8.4h2.2a2.1 2.1 0 0 0 0-4.2h-2.2Z"
          className="fill-dark"
        />
      </svg>
      <span className="font-display text-2xl font-bold">ParkUp</span>
    </span>
  );
}
