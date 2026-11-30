// Distances for the near filter (30 Nov 2026). The server filters by a circle (POST filters/position);
// how far each result is, and the words for it, are the page's, from the record's coordinates.

export interface GeoPoint { latitude: number; longitude: number }

/** Kilometres between two points as the crow flies (haversine, a sphere of 6 371 km). */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.latitude - a.latitude) / 2) ** 2
    + Math.cos(r(a.latitude)) * Math.cos(r(b.latitude)) * Math.sin(r(b.longitude - a.longitude) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** "350 m", "2.4 km", "18 km": metres by fifty under a kilometre, one decimal under ten. */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

/** A record's point, from the object its field holds ({ latitude, longitude }); null when it has none. */
export function pointOf(document: unknown, field: string): GeoPoint | null {
  const v = field.split('.').reduce((o: any, k) => (o == null ? undefined : o[k]), document as any);
  const lat = Number(v?.latitude), lon = Number(v?.longitude);
  return v != null && Number.isFinite(lat) && Number.isFinite(lon) ? { latitude: lat, longitude: lon } : null;
}

// ---- The drawing (30 Nov 2026): Web Mercator, as map tiles are cut ----------------------------------

/** A point's place in the world at zoom z, in pixels of 256-pixel tiles. */
export function worldPixel(p: GeoPoint, z: number): { x: number; y: number } {
  const scale = 256 * 2 ** z;
  const lat = Math.max(-85.05112878, Math.min(85.05112878, p.latitude));
  const s = Math.sin((lat * Math.PI) / 180);
  return { x: ((p.longitude + 180) / 360) * scale, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * scale };
}

/** Metres a pixel covers at a latitude and zoom. */
export const metresPerPixel = (latitude: number, z: number) => (156543.03392 * Math.cos((latitude * Math.PI) / 180)) / 2 ** z;

/**
 * What a drawing of `width` by `height` pixels shows of a circle: the whole zoom (the largest at which
 * the circle and a margin fit), the circle's radius in pixels, the drawing's top-left corner in world
 * pixels, and, for map tiles, which tiles cover it and where each goes.
 */
export function circleView(center: GeoPoint, meters: number, width: number, height: number, margin = 1.3) {
  let z = 18;
  while (z > 1 && (meters * margin) / metresPerPixel(center.latitude, z) > Math.min(width, height) / 2) z--;
  const radius = meters / metresPerPixel(center.latitude, z);
  const c = worldPixel(center, z);
  const left = c.x - width / 2, top = c.y - height / 2;
  const tiles: { key: string; x: number; y: number; tx: number; ty: number; z: number }[] = [];
  const n = 2 ** z;
  for (let ty = Math.floor(top / 256); ty <= Math.floor((top + height) / 256); ty++) {
    if (ty < 0 || ty >= n) continue;
    for (let tx = Math.floor(left / 256); tx <= Math.floor((left + width) / 256); tx++) {
      tiles.push({ key: `${z}/${tx}/${ty}`, x: tx * 256 - left, y: ty * 256 - top, tx: ((tx % n) + n) % n, ty, z });
    }
  }
  const at = (p: GeoPoint) => { const w = worldPixel(p, z); return { x: w.x - left, y: w.y - top }; };
  return { z, radius, at, tiles };
}
