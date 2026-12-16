import type { ComponentType } from 'react';

import { PositionSketch } from './PositionSketch';

export interface MapPlace {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

export interface MapProps {
  places: MapPlace[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
}

/**
 * The map next to the listings. A real map service needs an account and a key, which the
 * owner has to choose. Replace this with a component that takes the same props; routes,
 * travel times and traffic belong there too, once a service really supplies them.
 */
export const FacilityMap: ComponentType<MapProps> = PositionSketch;

/** A plain link, opened only on request. It needs no key and sends nothing beforehand. */
export function openStreetMapLink({ latitude, longitude }: Omit<MapPlace, 'id' | 'name'>) {
  const [lat, lon] = [String(latitude), String(longitude)];
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`;
}
