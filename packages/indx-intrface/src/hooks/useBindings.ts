import { useSearchContext } from '../context/SearchContext';

/**
 * The search state as controlled components take it (25 Nov 2026): a `value` and an
 * `onValueChange`, and the choices as `items`. For a page built from its own components, UI SDK's
 * Input, CheckboxGroup, Listbox and Select, or Base UI's and Radix's alike: spread a binding on
 * one and it searches, filters and sorts through SearchProvider as intrface's own parts do. With
 * UI SDK's components, agents can then read and operate them too (UI SDK's agent bridge), and with
 * intrface's own parts, `@indxsearch/intrface/agent` wraps them on these same bindings.
 */

/** A change as UI SDK reports it: `source` is "agent" when an AI agent made it. */
type Details = { source?: string } | undefined;

/** Runs a change, as an agent's when UI SDK says an agent made it (marked when SearchAgent's `mark` is on). */
function useAsActor() {
  const { runAsAgent } = useSearchContext();
  return (details: unknown, change: () => void) =>
    ((details as Details)?.source === 'agent' && runAsAgent ? runAsAgent(change) : change());
}

/** One choice: its value, and how it reads with its count. */
export interface BindingItem {
  value: string;
  label: string;
  /** How many records hold it in the current search; null when not counted. */
  count?: number | null;
}

/** The search text: setting it searches, as typing does. */
export function useSearchTextBinding() {
  const { state, setQuery } = useSearchContext();
  const as = useAsActor();
  return { value: state.query, onValueChange: (value: string, details?: unknown) => as(details, () => setQuery(value)) };
}

/** A value facet: the ticked values, and its values with their counts in the current search as
 *  `items`. A new set of ticked values is made as the toggles a person would make to get there. */
export function useFacetBinding(field: string) {
  const { state, toggleFilter } = useSearchContext();
  const as = useAsActor();
  const value = state.filters[field] ?? [];
  const items: BindingItem[] = (state.facets?.[field] ?? []).map((f: { key: string; value: number | null }) =>
    ({ value: f.key, label: f.value == null ? f.key : `${f.key} (${f.value})`, count: f.value }));
  return {
    value, items,
    onValueChange: (next: string[], details?: unknown) => as(details, () => {
      for (const v of value) if (!next.includes(v)) toggleFilter(field, v);
      for (const v of next) if (!value.includes(v)) toggleFilter(field, v);
    }),
  };
}

/** A numeric range: its limits, or null when there is none, and the bounds of the current search. */
export function useRangeBinding(field: string) {
  const { state, setRangeFilter, resetRangeFilter } = useSearchContext();
  const as = useAsActor();
  return {
    value: state.rangeFilters[field] ?? null,
    bounds: state.rangeBounds[field] ?? state.facetStats?.[field] ?? null,
    onValueChange: (next: { min: number; max: number } | null, details?: unknown) =>
      as(details, () => (next ? setRangeFilter(field, next.min, next.max) : resetRangeFilter(field, true))),
  };
}

/** The order: a sortable field as the value, empty for relevance, the direction beside it, and the
 *  sortable fields as `items`, relevance first. */
export function useSortBinding() {
  const { state, setSort } = useSearchContext();
  const as = useAsActor();
  const ascending = state.sortAscending ?? true;
  return {
    value: state.sortBy ?? '',
    ascending,
    items: [{ value: '', label: 'Relevance' }, ...state.sortableFields.map(f => ({ value: f, label: f }))] as BindingItem[],
    onValueChange: (field: string, details?: unknown) => as(details, () => setSort(field || null, ascending)),
    onAscendingChange: (next: boolean, details?: unknown) => as(details, () => setSort(state.sortBy ?? null, next)),
  };
}

/** The results as `items`, by their place and a name you give, and `pick`, which reports the choice
 *  as a person's click does (selectResult), so the statistics count it. */
export function useResultsBinding(title: (document: unknown, position: number) => string) {
  const { state, selectResult } = useSearchContext();
  const list = state.results ?? [];
  return {
    items: list.map(r => ({ value: String(r.position), label: title(r.document, r.position) })) as BindingItem[],
    pick: (value: string) => {
      const chosen = list.find(r => String(r.position) === value);
      if (chosen) void selectResult?.(chosen);
    },
  };
}
