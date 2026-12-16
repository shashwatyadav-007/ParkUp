import { createQrCode } from '../utils/qrCode';

const MARGIN = 4;

/** Always dark on white, because scanners need the contrast. */
export function QrCode({ text, label }: { text: string; label: string }) {
  const modules = createQrCode(text);
  const size = modules.length + MARGIN * 2;
  const path = modules
    .flatMap((row, y) =>
      row.map((isDark, x) =>
        isDark ? `M${String(x + MARGIN)} ${String(y + MARGIN)}h1v1h-1z` : '',
      ),
    )
    .join('');
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      shapeRendering="crispEdges"
      className="size-40"
    >
      <rect width={size} height={size} fill="#ffffff" />
      <path d={path} fill="#000000" />
    </svg>
  );
}
