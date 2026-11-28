// A bucket filter as data (27 Nov 2026): the buckets with their counts, which are ticked, Show more.
// BucketFilterPanel's recipes draw from it, and so can a page's own components.
import { useEffect, useMemo, useState } from 'react';
import { useSearchContext } from '../context/SearchContext';
import { useDescribeFilter } from './useDescribeFilter';
import type { NumericRange } from '../core/types';
import { buildBuckets, countIn, type Bucket, type BucketSpec } from '../core/buckets';
import { precisionOf } from '../utils/numeric';

export type { BucketSpec } from '../core/buckets';

export interface BucketFilterPanelProps {
  field: string;
  label?: string;
  /**
   * Bucket width, or the lower edges of the buckets. A number gives equal-width
   * buckets aligned to multiples of it across the field's range (width 20 on a
   * 5-200 field: 0-19, 20-39, ... 180-199). An array gives the lower edge of
   * each bucket, the last entry closing the final one: [1, 21, 41, 81, 181] is
   * 1-20, 21-40, 41-80, 81-180. Ignored when `buckets` is given.
   */
  width?: number | number[];
  /** Explicit buckets, optionally named and open-ended. Takes precedence over `width`. */
  buckets?: BucketSpec[];
  /** The control each bucket renders as. `radio` is single-select: a click replaces the selection. */
  control?: 'checkbox' | 'radio' | 'button';
  /** @deprecated Use `control`. */
  displayType?: 'checkbox' | 'button';
  layout?: 'list' | 'grid';
  showCount?: boolean;
  /**
   * Keep buckets that hold no values, shown disabled. Off by default: the server
   * never lists a facet value with a count of 0, and a bucket follows the same
   * rule. Turn it on for a fixed set of named buckets that should always be
   * visible, the way `preserveBlankFacetState` keeps a value panel's list stable.
   */
  showEmpty?: boolean;
  /** Buckets shown before a "Show more" button. Unlimited when omitted. */
  limit?: number;
  /** Tint the panel while it has a selection. */
  showActivePanel?: boolean;
  collapsible?: boolean;
  startCollapsed?: boolean;
}

/** One bucket as listed: its name, its range, its count (null when unknown), and the tick. */
export interface BucketRow {
  /** Unique within the panel: the range's limits. */
  key: string;
  label: string;
  range: NumericRange;
  count: number | null;
  selected: boolean;
  /** Nothing in it, and not ticked. */
  disabled: boolean;
  toggle: () => void;
}

export type BucketFilterModel =
  | { status: 'hidden' }
  | { status: 'loading'; rows: number }
  | { status: 'misconfigured'; missing: string[] }
  | {
      status: 'list';
      /** The buckets to draw now. */
      rows: BucketRow[];
      total: number;
      /** How many Show more adds (all the rest); 0 when none is hidden. */
      more: number;
      showMore: () => void;
      selected: number;
    };

export function useBucketFilter({
  field, label, width, buckets: bucketSpecs, control: controlProp, displayType, showEmpty = false, limit,
}: BucketFilterPanelProps): BucketFilterModel {
  const {
    state: { facets, filterableFields, facetableFields, bucketFilters, rangeBounds, facetStats, query },
    toggleBucketFilter, authError, isFetchingInitial, allowEmptySearch,
  } = useSearchContext();

  const control = controlProp ?? displayType ?? 'checkbox';
  const facetValues: { key: string; value: number | null }[] | undefined = facets?.[field];
  const selected = bucketFilters[field] ?? [];
  const [visibleCount, setVisibleCount] = useState(limit ?? Infinity);
  useEffect(() => { setVisibleCount(limit ?? Infinity); }, [limit, facetValues]);

  // The field's extent: the query's bounds when known, else the live stats. Open-ended buckets close here.
  const bounds = rangeBounds?.[field] ?? facetStats?.[field];
  const step = useMemo(() => {
    const values: number[] = [];
    if (bounds) values.push(bounds.min, bounds.max);
    if (Array.isArray(facetValues)) for (const f of facetValues) values.push(Number(f.key));
    return precisionOf(values.filter(Number.isFinite));
  }, [bounds, facetValues]);
  const buckets = useMemo<Bucket[]>(() => buildBuckets(bucketSpecs, width, bounds, step), [bucketSpecs, width, bounds, step]);
  useDescribeFilter(field, { label, buckets: buckets.map(b => ({ min: b.range.min, max: b.range.max, label: b.label })) });

  // Every bucket is its own range and two never share a value, so the panel's counts come from a
  // search that leaves its selection out: the search does that for any field with selected buckets.
  if (authError) return { status: 'hidden' };
  if (isFetchingInitial || !facets) return { status: 'loading', rows: Math.max(1, Math.min(buckets.length || 5, 8)) };
  if (!allowEmptySearch && !query) return { status: 'hidden' };
  if (!filterableFields?.includes(field)) return { status: 'misconfigured', missing: ['filterable'] };
  const countable = facetableFields?.includes(field) && Array.isArray(facetValues);

  const isSelected = (b: Bucket) => selected.some(r => r.min === b.range.min && r.max === b.range.max);
  let rows: BucketRow[] = buckets.map(b => {
    const count = countable ? countIn(b, facetValues) : null;
    const on = isSelected(b);
    return {
      key: `${b.range.min}-${b.range.max}`, label: b.label, range: b.range, count, selected: on,
      disabled: count === 0 && !on, toggle: () => toggleBucketFilter(field, b.range, control === 'radio'),
    };
  });
  if (!showEmpty) rows = rows.filter(r => r.count !== 0 || r.selected);
  if (rows.length === 0) return { status: 'hidden' };
  const visible = rows.slice(0, visibleCount);
  return {
    status: 'list', rows: visible, total: rows.length, more: rows.length - visible.length,
    showMore: () => setVisibleCount(rows.length), selected: selected.length,
  };
}
