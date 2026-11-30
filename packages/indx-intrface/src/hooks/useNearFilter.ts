// The near filter as data (30 Nov 2026): records within a distance of a point, over the server's
// position filter. The point is the visitor's (the browser's location, asked for only on a click), a
// place the page names, or one of a list; the distance one of a few. NearFilterPanel's two looks draw
// from it. Kept when the visitor types: where they are does not depend on what they search for.
import { useState } from 'react';
import { useSearchContext } from '../context/SearchContext';
import { useDescribeFilter } from './useDescribeFilter';
import { distanceKm, pointOf, type GeoPoint } from '../core/geo';
import type { SearchResult } from '../core/types';

export interface NearPlace extends GeoPoint { label: string }

export interface NearFilterPanelProps {
  /** The field that holds the point: an object with `latitude` and `longitude`, both Filterable. */
  field: string;
  label?: string;
  /** The distances offered, in kilometres. Default 1, 2, 5, 10 and 25. */
  distances?: number[];
  /** Offer "Near me", the browser's location, asked for when clicked. Default on. */
  myLocation?: boolean;
  /** Places to measure from (a city's areas, a chain's stores), offered beside Near me. */
  places?: NearPlace[];
  /** The drawing of the circle, with the page's results as dots, once a point is chosen. Default on. */
  showMap?: boolean;
  /** An outline of the area under the drawing: the water as rings of [latitude, longitude], and place
   *  names. The page's own; none by default. */
  outline?: { water?: [number, number][][]; labels?: { text: string; latitude: number; longitude: number }[] };
  /** How "Near me" reads once chosen. Default "you". */
  youLabel?: string;
  showActivePanel?: boolean;
  collapsible?: boolean;
  startCollapsed?: boolean;
}

export type NearFilterModel =
  | { status: 'hidden' }
  | { status: 'loading'; rows: number }
  | { status: 'misconfigured'; missing: string[] }
  | {
      status: 'ready';
      /** The point measured from, or null before one is chosen. */
      from: NearPlace | null;
      /** The distance in force, km, or null. */
      distance: number | null;
      distances: number[];
      places: NearPlace[];
      myLocation: boolean;
      /** The browser is finding the visitor. */
      locating: boolean;
      /** Why the visitor's location could not be had. */
      locationError: string | null;
      useMyLocation: () => void;
      choosePlace: (place: NearPlace) => void;
      /** Within this many km: of the point chosen, else of the visitor (asked for now). */
      chooseDistance: (km: number) => void;
      clear: () => void;
    };

const DEFAULT_DISTANCES = [1, 2, 5, 10, 25];

export function useNearFilter({
  field, label, distances = DEFAULT_DISTANCES, myLocation = true, places = [], youLabel = 'you',
}: NearFilterPanelProps): NearFilterModel {
  const { state: { positionFilters, filterableFields, query }, setPositionFilter, authError, isFetchingInitial, allowEmptySearch } = useSearchContext();
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const held = positionFilters?.[field];
  const from: NearPlace | null = held ? { latitude: held.latitude, longitude: held.longitude, label: held.label ?? '' } : null;
  const distance = held ? held.meters / 1000 : null;
  const fallbackKm = distances[Math.min(2, distances.length - 1)] ?? 5;
  useDescribeFilter(field, { label });

  const set = (p: NearPlace, km: number) =>
    setPositionFilter?.(field, { latitude: p.latitude, longitude: p.longitude, meters: Math.round(km * 1000), label: p.label });

  const locate = (km: number) => {
    const geo = typeof navigator !== 'undefined' ? navigator.geolocation : undefined;
    if (!geo) { setLocationError('This browser cannot tell where you are.'); return; }
    setLocating(true);
    setLocationError(null);
    geo.getCurrentPosition(
      pos => { setLocating(false); set({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, label: youLabel }, km); },
      err => { setLocating(false); setLocationError(err.code === 1 ? 'Location is turned off for this page.' : 'Your location could not be found.'); },
      { maximumAge: 300000, timeout: 10000 },
    );
  };

  if (authError) return { status: 'hidden' };
  if (isFetchingInitial) return { status: 'loading', rows: 2 };
  if (!allowEmptySearch && !query) return { status: 'hidden' };
  const missing = [`${field}.latitude`, `${field}.longitude`].filter(f => !filterableFields?.includes(f));
  if (missing.length) return { status: 'misconfigured', missing: ['filterable'] };

  return {
    status: 'ready', from, distance, distances, places, myLocation, locating, locationError,
    useMyLocation: () => locate(distance ?? fallbackKm),
    choosePlace: p => set(p, distance ?? fallbackKm),
    chooseDistance: km => {
      if (from) set(from, km);
      else if (places.length === 1 && !myLocation) set(places[0], km);
      else if (myLocation) locate(km);
      else if (places[0]) set(places[0], km);
    },
    clear: () => { setLocationError(null); setPositionFilter?.(field, null); },
  };
}

/** How far a result is from the point the near filter measures from, in km; null without one, or
 *  when the record has no point. With `formatDistance` for the words. */
export function useDistance(result: Pick<SearchResult, 'document'> | undefined, field: string): number | null {
  const { state: { positionFilters } } = useSearchContext();
  const held = positionFilters?.[field];
  const at = result ? pointOf(result.document, field) : null;
  return held && at ? distanceKm(held, at) : null;
}
