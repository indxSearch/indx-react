// The chips of the filters in use, worked out with no React and no look (27 Nov 2026): what
// ActiveFiltersPanel did inline, so its two looks and a page's own name them alike.
import type { FilterDescription, NumericRange } from './types';

/** One filter in use, named for the visitor. `kind` says which reset takes it away. */
export type ActiveFilter =
  | { key: string; text: string; kind: 'value'; field: string; value: string }
  | { key: string; text: string; kind: 'range'; field: string }
  | { key: string; text: string; kind: 'bucket'; field: string; range: NumericRange };

export interface ActiveFiltersInput {
  filters: Record<string, string[]>;
  rangeFilters: Record<string, NumericRange>;
  bucketFilters: Record<string, NumericRange[]>;
  filterDescriptions?: Record<string, FilterDescription>;
  /** The name a chip gives a field; before the panel's own label and the field's name. */
  labels?: Record<string, string> | ((field: string) => string | undefined);
}

const sameRange = (a: NumericRange, b: NumericRange) => a.min === b.min && a.max === b.max;

export function activeFilters({ filters, rangeFilters, bucketFilters, filterDescriptions, labels }: ActiveFiltersInput): ActiveFilter[] {
  const described = (field: string): FilterDescription => filterDescriptions?.[field] ?? {};
  const nameOf = (field: string) =>
    (typeof labels === 'function' ? labels(field) : labels?.[field]) ?? described(field).label ?? field;
  const out: ActiveFilter[] = [];
  for (const [field, values] of Object.entries(filters)) {
    for (const value of values) {
      // A toggle is on or off: its name says it all.
      const text = described(field).toggle && value === 'true' ? nameOf(field) : `${nameOf(field)}: ${value}`;
      out.push({ key: `v:${field}:${value}`, text, kind: 'value', field, value });
    }
  }
  for (const [field, { min, max }] of Object.entries(rangeFilters))
    out.push({ key: `r:${field}`, text: `${nameOf(field)}: ${min} to ${max}`, kind: 'range', field });
  for (const [field, ranges] of Object.entries(bucketFilters)) {
    for (const range of ranges) {
      // The bucket's name as its panel shows it ("Under 50"), else its limits.
      const named = described(field).buckets?.find(b => sameRange(b, range))?.label;
      out.push({ key: `b:${field}:${range.min}:${range.max}`, text: `${nameOf(field)}: ${named ?? `${range.min} to ${range.max}`}`, kind: 'bucket', field, range });
    }
  }
  return out;
}
