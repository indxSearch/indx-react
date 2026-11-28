// A value facet's list, worked out from the search's facets with no React and no look (27 Nov 2026):
// what ValueFilterPanel did inline before the facet list pilot, so the Indx and the neutral recipe, and a
// page's own, all list the same values in the same order. The rules are the panel's, unchanged.

/** How one value is chosen. `radio` is single-select; `toggle` is a boolean field's one switch. */
export type FacetControl = 'checkbox' | 'radio' | 'button' | 'toggle';
export type FacetSortBy = 'histogram' | 'alphabetical' | 'numeric';

/** One value as listed: its count (null when unknown), whether it is ticked, whether it can be. */
export interface FacetEntry {
  value: string;
  count: number | null;
  selected: boolean;
  /** Nothing would match: a count of 0. An unknown count stays enabled. */
  disabled: boolean;
}

export type FacetView =
  /** Nothing to list. */
  | { kind: 'none' }
  /** A boolean field's switch: on, how many hold true, and whether it can be switched on. */
  | { kind: 'toggle'; on: boolean; count: number | null; disabled: boolean }
  /** A switch asked for on a field that is not boolean: drawn, switched off and disabled. */
  | { kind: 'toggleUnavailable' }
  | { kind: 'list'; entries: FacetEntry[] };

export interface FacetViewInput {
  /** The search's facet for the field, as it came: `{ key, value }` per value. */
  facet: { key: string; value: number | null }[];
  selected: string[];
  control: FacetControl;
  /** The counts first seen, when values are kept with a count of 0 once a search drops them. */
  preserved?: Record<string, number | null> | null;
  preserveBlankFacetState?: boolean;
  preserveBlankFacetStateOrder?: boolean;
  sortFacetsBy?: FacetSortBy;
  showNull?: boolean;
}

const BOOLEAN_KEYS = new Set(['true', 'false', 'null']);

/** The counts to keep for `preserveBlankFacetState`: the first facet that holds values. */
export function preservedCounts(facet: { key: string; value: number | null }[]): Record<string, number | null> | null {
  if (facet.length === 0) return null;
  return facet.reduce((acc, f) => { acc[f.key] = f.value; return acc; }, {} as Record<string, number | null>);
}

export function facetView({
  facet, selected, control, preserved, preserveBlankFacetState = false, preserveBlankFacetStateOrder = false,
  sortFacetsBy = 'histogram', showNull = false,
}: FacetViewInput): FacetView {
  const counts = new Map<string, number | null>();
  if (preserveBlankFacetState && preserved) for (const key of Object.keys(preserved)) counts.set(key, 0);
  for (const f of facet) counts.set(f.key, f.value);

  // The server returns only keys present in the filtered set, so once a toggle is on the facet may
  // hold just { true: n }, or nothing: a field is boolean when every key it has is a boolean literal,
  // or when it has none and its own filter is on.
  const keys = Array.from(counts.keys());
  const isBoolean = control === 'toggle'
    && ((keys.length > 0 && keys.every(k => BOOLEAN_KEYS.has(k))) || (keys.length === 0 && selected.length > 0));
  if (control === 'toggle' && !isBoolean) return { kind: 'toggleUnavailable' };
  if (isBoolean) {
    // The null bucket counts as false: off is everything that is not true.
    if (counts.has('null')) { counts.set('false', (counts.get('false') ?? 0) + (counts.get('null') ?? 0)); counts.delete('null'); }
    const raw = counts.get('true');
    const count = typeof raw === 'number' ? raw : null;
    const on = selected.includes('true');
    // Disabled only when nothing would match, and never while on, so it can always be switched off.
    return { kind: 'toggle', on, count, disabled: count === 0 && !on };
  }

  let entries = Array.from(counts.entries());
  if (!showNull) entries = entries.filter(([key]) => key !== 'null');
  if (entries.length === 0 && !preserveBlankFacetState) return { kind: 'none' };

  if (!preserveBlankFacetStateOrder) {
    const positive = (c: number | null) => typeof c === 'number' && c > 0;
    const compare = sortFacetsBy === 'alphabetical' ? (a: string, b: string) => a.localeCompare(b)
      : sortFacetsBy === 'numeric' ? (a: string, b: string) => {
          const x = Number(a), y = Number(b);
          return !isNaN(x) && !isNaN(y) ? x - y : a.localeCompare(b);
        }
      : null;
    // Values with records first, then those at 0 or unknown; within each, the order asked for, or the
    // engine's (histogram).
    const first = entries.filter(([, c]) => positive(c));
    const rest = entries.filter(([, c]) => !positive(c));
    if (compare) { first.sort(([a], [b]) => compare(a, b)); rest.sort(([a], [b]) => compare(a, b)); }
    entries = [...first, ...rest];
  }
  return { kind: 'list', entries: entries.map(([value, count]) => entry(value, count, selected)) };
}

export function entry(value: string, count: number | null, selected: string[]): FacetEntry {
  return { value, count, selected: selected.includes(value), disabled: count === 0 };
}
