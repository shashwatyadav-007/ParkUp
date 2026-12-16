const PILLARS = [60, 190, 610, 740];
const CARS = [
  { x: 95, colour: '#e9e7e2' },
  { x: 355, colour: '#f5b81c' },
  { x: 485, colour: '#8d8a82' },
];

/** Drawn for ParkUp, because there are no photographs that it may use yet. */
export function CarParkPicture({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 800 460" role="img" aria-label={label} className="h-auto w-full rounded-2xl">
      <rect width="800" height="460" fill="#2b2926" />
      <path d="M0 0h800v70L560 190H240L0 70Z" fill="#1c1b19" />
      <path d="M0 460h800V330L560 230H240L0 330Z" fill="#45423c" />
      <path d="M240 190h320v40H240Z" fill="#6b675e" />
      {[120, 260, 400, 540, 680].map((x) => (
        <path
          key={x}
          d={`M${String(x - 34)} 34h68l-${String(8 + Math.abs(400 - x) / 40)} 14h-52Z`}
          fill="#fdf1cd"
        />
      ))}
      {[70, 200, 330, 460, 590, 720].map((x) => (
        <path
          key={x}
          d={`M${String(400 + (x - 400) * 0.62)} 262L${String(x)} 420`}
          stroke="#f5b81c"
          strokeWidth="5"
        />
      ))}
      {PILLARS.map((x) => (
        <g key={x}>
          <rect x={x - 14} y="60" width="28" height="270" fill="#8d8a82" />
          <path d={`M${String(x - 14)} 250h28v26h-28Z`} fill="#f5b81c" />
          <path
            d={`M${String(x - 14)} 276l28-26M${String(x)} 276l14-13`}
            stroke="#1c1b19"
            strokeWidth="6"
          />
        </g>
      ))}
      {CARS.map(({ x, colour }) => (
        <g key={x} transform={`translate(${String(x)} 300)`}>
          <ellipse cx="50" cy="76" rx="58" ry="9" fill="#1c1b19" opacity="0.6" />
          <path d="M16 30 26 6q2-6 10-6h28q8 0 10 6l10 24Z" fill={colour} />
          <path d="M24 28 32 9q1-3 5-3h26q4 0 5 3l8 19Z" fill="#1c1b19" />
          <rect x="2" y="28" width="96" height="36" rx="12" fill={colour} />
          <circle cx="18" cy="44" r="6" fill="#fdf1cd" />
          <circle cx="82" cy="44" r="6" fill="#fdf1cd" />
          <rect x="34" y="48" width="32" height="9" rx="2" fill="#f7f7f5" />
          <rect x="8" y="60" width="16" height="16" rx="4" fill="#1c1b19" />
          <rect x="76" y="60" width="16" height="16" rx="4" fill="#1c1b19" />
        </g>
      ))}
      <g transform="translate(250 330)">
        <circle r="32" cx="20" cy="20" fill="none" stroke="#f5b81c" strokeWidth="5" />
        <path d="M12 36V4h10a9 9 0 0 1 0 18h-5v14Zm5-19h5a4 4 0 0 0 0-8h-5Z" fill="#f5b81c" />
      </g>
    </svg>
  );
}
