import { useState } from 'react';

import { Button } from '../../components/Button';
import { useLanguage } from '../../i18n/language';
import { localityName, PLACES } from '../facilities/localities';
import type { MapProps } from './mapProvider';

const SIZE = 600;
const MARGIN = 70;
const ZOOMS = [1, 1.6, 2.6, 4];

// One degree of longitude is shorter than one of latitude, by this factor at 13° north.
const LONGITUDE_FACTOR = Math.cos((12.97 * Math.PI) / 180);

/**
 * Draws where places are in relation to each other, from their stored coordinates. It is
 * what ParkUp can honestly show without a map service, and says so.
 */
export function PositionSketch({ places, selectedId, onSelect }: MapProps) {
  const { m, language } = useLanguage();
  const [zoomLevel, setZoomLevel] = useState(0);
  const zoom = ZOOMS[zoomLevel] ?? 1;

  const all = [...places, ...PLACES];
  const xOf = (longitude: number) => longitude * LONGITUDE_FACTOR;
  const west = Math.min(...all.map(({ longitude }) => xOf(longitude)));
  const east = Math.max(...all.map(({ longitude }) => xOf(longitude)));
  const south = Math.min(...all.map(({ latitude }) => latitude));
  const north = Math.max(...all.map(({ latitude }) => latitude));
  // The same scale both ways, so that distances can be compared.
  const scale = (SIZE - 2 * MARGIN) / Math.max(east - west, north - south);
  const toPoint = ({ latitude, longitude }: { latitude: number; longitude: number }) => ({
    x: SIZE / 2 + (xOf(longitude) - (west + east) / 2) * scale,
    y: SIZE / 2 - (latitude - (south + north) / 2) * scale,
  });

  const selected = places.find(({ id }) => id === selectedId);
  const centre = selected && zoom > 1 ? toPoint(selected) : { x: SIZE / 2, y: SIZE / 2 };
  const view = SIZE / zoom;
  const within = (value: number) => Math.min(Math.max(value - view / 2, 0), SIZE - view);
  const viewBox = [within(centre.x), within(centre.y), view, view].map(String).join(' ');

  return (
    <figure className="border-line bg-panel flex flex-col gap-3 rounded-2xl border p-3 shadow-sm">
      <div className="relative">
        <svg viewBox={viewBox} className="bg-muted-soft block h-auto w-full rounded-xl">
          {PLACES.map((place) => {
            const { x, y } = toPoint(place);
            return (
              <text
                key={place.name}
                x={x}
                y={y + 26 / zoom}
                textAnchor="middle"
                className="fill-ink-muted"
                fontSize={15 / zoom}
              >
                {localityName(place.name, language)}
              </text>
            );
          })}
          {places.map((place) => {
            const { x, y } = toPoint(place);
            const isSelected = place.id === selectedId;
            return (
              <g
                key={place.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={place.name}
                className="focus-visible:outline-ink cursor-pointer focus-visible:outline-2"
                onClick={() => {
                  onSelect(place.id);
                }}
                onKeyDown={(event) => {
                  if (event.key !== ' ' && event.key !== 'Enter') return;
                  event.preventDefault();
                  onSelect(place.id);
                }}
              >
                <title>{place.name}</title>
                <g
                  transform={`translate(${String(x)} ${String(y)}) scale(${String((isSelected ? 1.5 : 1) / zoom)})`}
                >
                  {/* Larger than the pin, so that a finger can hit it. */}
                  <circle cy="-14" r="24" fill="transparent" />
                  <path
                    d="M0 0C-5-9-14-15-14-25a14 14 0 0 1 28 0C14-15 5-9 0 0Z"
                    className={isSelected ? 'fill-brand' : 'fill-dark'}
                    stroke="#fff"
                    strokeWidth="2"
                  />
                  <circle cy="-25" r="5" className={isSelected ? 'fill-dark' : 'fill-brand'} />
                </g>
              </g>
            );
          })}
        </svg>
        <div className="absolute top-2 right-2 flex flex-col gap-2">
          <Button
            look="secondary"
            aria-label={m.search.zoomIn}
            disabled={zoomLevel === ZOOMS.length - 1}
            onClick={() => {
              setZoomLevel(zoomLevel + 1);
            }}
          >
            +
          </Button>
          <Button
            look="secondary"
            aria-label={m.search.zoomOut}
            disabled={zoomLevel === 0}
            onClick={() => {
              setZoomLevel(zoomLevel - 1);
            }}
          >
            −
          </Button>
        </div>
      </div>
      <figcaption className="text-ink-muted text-sm">{m.search.mapNote}</figcaption>
    </figure>
  );
}
