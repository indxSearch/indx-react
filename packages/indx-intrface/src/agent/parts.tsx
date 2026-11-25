import type { ReactNode } from 'react';
import { createChange, definePrimitive } from '@ui-sdk/core';
import { usePart, usePrimitive } from '@ui-sdk/react/primitive';
import { useSearchContext } from '../context/SearchContext';

// intrface's parts as UI SDK primitives (25 Nov 2026, Notes/intrface-agent-plan-2026-11-25.md). Each
// wraps a part of the page and maps the search state SearchProvider already has, so an agent reads
// and sets it through UI SDK's bridge. The parts keep their look: the wrapper is a plain element
// around them, and what it adds is the binding.

type Item = { value: string; label: string };

/** The search text: setValue searches, as typing does. */
const searchText = definePrimitive({
  name: 'search',
  options: { value: 'string', onValueChange: 'callback' },
  controlled: ['value'],
  state: (o: { value?: string; onValueChange?: (v: string, d: unknown) => void }) => ({ value: o.value ?? '' }),
  sync: (o) => (o.value === undefined ? {} : { value: o.value }),
  api: (context) => {
    const change = createChange(context);
    return { setValue: (value: string) => change('value', value, { reason: 'imperative' } as never) };
  },
  slots: (slot) => ({ root: slot({}) }),
  agent: { actions: ['setValue'] },
});

/** A value facet: its values with their counts as items, the ticked ones its value. */
const facet = definePrimitive({
  name: 'facet',
  options: { value: 'value', items: 'value', onValueChange: 'callback' },
  controlled: ['value'],
  state: (o: { value?: string[]; items?: Item[]; onValueChange?: (v: string[], d: unknown) => void }) =>
    ({ value: o.value ?? [], items: o.items ?? [] }),
  sync: (o) => ({ ...(o.value === undefined ? {} : { value: o.value }), ...(o.items === undefined ? {} : { items: o.items }) }),
  api: (context) => {
    const change = createChange(context);
    const set = (value: string[]) => change('value', value, { reason: 'imperative' } as never);
    return {
      setValue: (value: string[]) => set(value),
      toggle: (item: string) => {
        const now = context.store.get().value as string[];
        return set(now.includes(item) ? now.filter(v => v !== item) : [...now, item]);
      },
    };
  },
  slots: (slot) => ({ root: slot({}) }),
  agent: { actions: ['setValue', 'toggle'] },
});

/** A range: its limits as the value, the dataset's bounds beside them; null clears it. */
type Range = { min: number; max: number } | null;
const range = definePrimitive({
  name: 'range',
  options: { value: 'value', bounds: 'value', onValueChange: 'callback' },
  controlled: ['value'],
  state: (o: { value?: Range; bounds?: Range; onValueChange?: (v: Range, d: unknown) => void }) =>
    ({ value: o.value ?? null, bounds: o.bounds ?? null }),
  sync: (o) => ({ ...(o.value === undefined ? {} : { value: o.value }), ...(o.bounds === undefined ? {} : { bounds: o.bounds }) }),
  api: (context) => {
    const change = createChange(context);
    return {
      setValue: (value: Range) => change('value', value, { reason: 'imperative' } as never),
      clear: () => change('value', null, { reason: 'imperative' } as never),
    };
  },
  slots: (slot) => ({ root: slot({}) }),
  agent: { actions: ['setValue', 'clear'] },
});

/** The order: a sortable field and its direction, or relevance (an empty value). */
const sort = definePrimitive({
  name: 'sort',
  options: { value: 'string', ascending: 'boolean', items: 'value', onValueChange: 'callback', onAscendingChange: 'callback' },
  controlled: ['value', 'ascending'],
  state: (o: { value?: string; ascending?: boolean; items?: Item[]; onValueChange?: (v: string, d: unknown) => void; onAscendingChange?: (v: boolean, d: unknown) => void }) =>
    ({ value: o.value ?? '', ascending: o.ascending ?? true, items: o.items ?? [] }),
  sync: (o) => ({
    ...(o.value === undefined ? {} : { value: o.value }),
    ...(o.ascending === undefined ? {} : { ascending: o.ascending }),
    ...(o.items === undefined ? {} : { items: o.items }),
  }),
  api: (context) => {
    const change = createChange(context);
    return {
      setValue: (value: string) => change('value', value, { reason: 'imperative' } as never),
      setAscending: (ascending: boolean) => change('ascending', ascending, { reason: 'imperative' } as never),
    };
  },
  slots: (slot) => ({ root: slot({}) }),
  agent: { actions: ['setValue', 'setAscending'] },
});

/** The results, read, and picked as a person's click is (selectResult, which the statistics count).
 *  Its value is the result picked last: UI SDK lists a component's items for an agent when it
 *  chooses among them, as a listbox does. */
const results = definePrimitive({
  name: 'results',
  options: { items: 'value', onPick: 'callback' },
  state: (o: { items?: Item[]; onPick?: (value: string) => void }) => ({ items: o.items ?? [], value: null as string | null }),
  sync: (o) => (o.items === undefined ? {} : { items: o.items }),
  api: (context) => {
    const change = createChange(context);
    return {
      items: () => context.store.get().items as Item[],
      pick: (value: string) => {
        change('value', value, { reason: 'imperative' } as never);
        context.options().onPick?.(value);
        return true;
      },
    };
  },
  slots: (slot) => ({ root: slot({}) }),
  // The items given to the agent explicitly: without, the bridge listed none for the results.
  agent: { actions: ['pick'], items: (api) => (api as { items: () => Item[] }).items() },
});

// ── The parts: a wrapper around intrface's own, the primitive bound to it ─────────────────────

export interface AgentSearchTextProps {
  /** What the agent calls it. Default "Search". */
  label?: string;
  /** The field itself, e.g. `<SearchInput />`. */
  children: ReactNode;
}

/** The search text to an agent: its value, and `setValue`, which searches as typing does. */
export function AgentSearchText({ label = 'Search', children }: AgentSearchTextProps) {
  const { state, setQuery } = useSearchContext();
  const h = usePrimitive(searchText, { value: state.query, onValueChange: (v: string) => setQuery(v) });
  return usePart(h, 'root', {}, { 'aria-label': label, role: 'search', children } as never, 'div');
}

export interface AgentFacetProps {
  /** The field the facet is of. */
  field: string;
  /** What the agent calls it, like the panel's label. */
  label: string;
  /** The panel itself, e.g. `<ValueFilterPanel field="genres" />`. */
  children: ReactNode;
}

/** A value facet to an agent: its values with their counts as items, the ticked ones its value;
 *  `toggle` and `setValue` tick as a person does, one value at a time. */
export function AgentFacet({ field, label, children }: AgentFacetProps) {
  const { state, toggleFilter } = useSearchContext();
  const picked = state.filters[field] ?? [];
  const items: Item[] = (state.facets?.[field] ?? []).map((f: { key: string; value: number | null }) =>
    ({ value: f.key, label: f.value == null ? f.key : `${f.key} (${f.value})` }));
  const h = usePrimitive(facet, {
    value: picked, items,
    // A new set of ticked values, as the toggles a person would make to get there.
    onValueChange: (next: string[]) => {
      for (const v of picked) if (!next.includes(v)) toggleFilter(field, v);
      for (const v of next) if (!picked.includes(v)) toggleFilter(field, v);
    },
  });
  return usePart(h, 'root', {}, { 'aria-label': label, role: 'group', children } as never, 'div');
}

export interface AgentRangeProps {
  /** The numeric field the range is of. */
  field: string;
  /** What the agent calls it, like the panel's label. */
  label: string;
  /** The panel itself, e.g. `<RangeFilterPanel field="price" />`. */
  children: ReactNode;
}

/** A range to an agent: its limits as `{ min, max }`, the dataset's bounds beside them; `setValue`
 *  sets the range, `clear` takes it off. */
export function AgentRange({ field, label, children }: AgentRangeProps) {
  const { state, setRangeFilter, resetRangeFilter } = useSearchContext();
  const value = state.rangeFilters[field] ?? null;
  const bounds = state.rangeBounds[field] ?? state.facetStats?.[field] ?? null;
  const h = usePrimitive(range, {
    value, bounds,
    onValueChange: (next: Range) => (next ? setRangeFilter(field, next.min, next.max) : resetRangeFilter(field, true)),
  });
  return usePart(h, 'root', {}, { 'aria-label': label, role: 'group', children } as never, 'div');
}

export interface AgentSortProps {
  /** What the agent calls it. Default "Sort by". */
  label?: string;
  /** The panel itself, e.g. `<SortByPanel />`. */
  children: ReactNode;
}

/** The order to an agent: a sortable field as the value (empty for relevance), and the direction. */
export function AgentSort({ label = 'Sort by', children }: AgentSortProps) {
  const { state, setSort } = useSearchContext();
  const items: Item[] = [{ value: '', label: 'Relevance' }, ...state.sortableFields.map(f => ({ value: f, label: f }))];
  const h = usePrimitive(sort, {
    value: state.sortBy ?? '', ascending: state.sortAscending ?? true, items,
    onValueChange: (v: string) => setSort(v || null, state.sortAscending ?? true),
    onAscendingChange: (a: boolean) => setSort(state.sortBy ?? null, a),
  });
  return usePart(h, 'root', {}, { 'aria-label': label, children } as never, 'div');
}

export interface AgentResultsProps {
  /** What the agent calls it. Default "Results". */
  label?: string;
  /** A result's name as the agent reads it: its title, its name. */
  title: (document: unknown, position: number) => string;
  /** The list itself, e.g. `<SearchResults>…</SearchResults>`. */
  children: ReactNode;
}

/** The results to an agent: each by its place and name; `pick` chooses one as a person's click does,
 *  reported with selectResult so the statistics count it. */
export function AgentResults({ label = 'Results', title, children }: AgentResultsProps) {
  const { state, selectResult } = useSearchContext();
  const list = state.results ?? [];
  const items: Item[] = list.map(r => ({ value: String(r.position), label: title(r.document, r.position) }));
  const h = usePrimitive(results, {
    items,
    onPick: (value: string) => {
      const chosen = list.find(r => String(r.position) === value);
      if (chosen) void selectResult?.(chosen);
    },
  });
  return usePart(h, 'root', {}, { 'aria-label': label, children } as never, 'div');
}
