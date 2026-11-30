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
