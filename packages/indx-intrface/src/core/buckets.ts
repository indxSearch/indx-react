// A bucket filter's buckets and counts, with no React and no look (27 Nov 2026): what BucketFilterPanel
// did inline, so its two looks and a page's own lay the same buckets and count them alike.
import type { NumericRange } from './types';
import { roundTo } from '../utils/numeric';

/** A bucket the caller spells out. Leave `min` or `max` off for an open end. */
export interface BucketSpec {
  label?: string;
  min?: number;
  max?: number;
}

export interface Bucket {
  label: string;
  /** The range sent to the server. Open ends are closed at the field's bounds. */
  range: NumericRange;
  /** Whether a facet value falls in the bucket, open ends honoured. */
  contains: (value: number) => boolean;
}

/**
 * The buckets: the specs given, else equal widths aligned to multiples of `width` across the field, else
 * the lower edges in `width` (the last closing the final bucket). Laid on the field's own `step`, so the
 * top of one bucket and the bottom of the next don't overlap (range filters are inclusive at both ends).
 */
export function buildBuckets(specs: BucketSpec[] | undefined, width: number | number[] | undefined,
  bounds: NumericRange | undefined, step: number): Bucket[] {
  const lo = bounds?.min ?? -Number.MAX_VALUE;
  const hi = bounds?.max ?? Number.MAX_VALUE;
  const make = (min: number | undefined, max: number | undefined, name?: string): Bucket => ({
    label: name ?? (min === undefined ? `up to ${max}` : max === undefined ? `${min} and up` : `${min}-${max}`),
    range: { min: min ?? lo, max: max ?? hi },
    contains: v => (min === undefined || v >= min) && (max === undefined || v <= max),
  });
  if (specs && specs.length > 0) return specs.map(b => make(b.min, b.max, b.label));
  if (Array.isArray(width)) {
    const edges = [...width].sort((a, b) => a - b);
    const out: Bucket[] = [];
    for (let i = 0; i < edges.length - 1; i++) out.push(make(edges[i], roundTo(edges[i + 1] - step, step)));
    return out;
  }
  if (typeof width === 'number' && width > 0 && bounds) {
    const out: Bucket[] = [];
    const first = Math.floor(bounds.min / width) * width;
    for (let start = first; start <= bounds.max; start = roundTo(start + width, step)) {
      out.push(make(roundTo(start, step), roundTo(start + width - step, step)));
    }
    return out;
  }
  return [];
}

/** A bucket's count: the sum over the facet values inside it; null when any of them is unknown. */
export function countIn(bucket: Bucket, facetValues: { key: string; value: number | null }[] | undefined): number | null {
  if (!facetValues) return null;
  let sum = 0;
  let seen = false;
  for (const f of facetValues) {
    const v = Number(f.key);
    if (Number.isNaN(v) || !bucket.contains(v)) continue;
    if (typeof f.value !== 'number') return null;
    sum += f.value;
    seen = true;
  }
  return seen ? sum : 0;
}
