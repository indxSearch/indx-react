import type { ReactNode } from 'react';
import { createChange, definePrimitive } from '@ui-sdk/core';
import { usePart, usePrimitive } from '@ui-sdk/react/primitive';
import { useSearchContext } from '@indxsearch/intrface';

// intrface's parts as UI SDK primitives (25 Nov 2026, Notes/intrface-agent-plan-2026-11-25.md): each
// wraps a part of ours and maps the search state it already has, so an agent reads and sets it
// through UI SDK's bridge. A draft for @indxsearch/intrface/agent, kept here while it is a mockup.

type Item = { value: string; label: string };
type Reason = { reason?: string };

/** The search text: setValue searches, as typing does. */
const searchText = definePrimitive({
  name: 'search',
  options: { value: 'string', onValueChange: 'callback' },
  controlled: ['value'],
  state: (o: { value?: string; onValueChange?: (v: string, d: unknown) => void }) => ({ value: o.value ?? '' }),
  sync: (o) => (o.value === undefined ? {} : { value: o.value }),
  api: (context) => {
    const change = createChange(context);
    return { setValue: (value: string, { reason = 'imperative' }: Reason = {}) => change('value', value, { reason } as never) };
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

/** The results, read, and picked as a person's click is (selectResult). */
const results = definePrimitive({
  name: 'results',
  options: { items: 'value', onPick: 'callback' },
  state: (o: { items?: Item[]; onPick?: (value: string) => void }) => ({ items: o.items ?? [] }),
  sync: (o) => (o.items === undefined ? {} : { items: o.items }),
  api: (context) => ({
    pick: (value: string) => { context.options().onPick?.(value); return true; },
  }),
  slots: (slot) => ({ root: slot({}) }),
  agent: { actions: ['pick'] },
});

// ── The bindings: a wrapper of ours around intrface's part, the primitive on it ─────────────────

export function AgentSearchText({ label = 'Search', children }: { label?: string; children: ReactNode }) {
  const { state, setQuery } = useSearchContext();
  const h = usePrimitive(searchText, { value: state.query, onValueChange: (v: string) => setQuery(v) });
  return usePart(h, 'root', {}, { 'aria-label': label, role: 'search', children } as never, 'div');
}

export function AgentFacet({ field, label, children }: { field: string; label: string; children: ReactNode }) {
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

export function AgentSort({ label = 'Sort by', children }: { label?: string; children: ReactNode }) {
  const { state, setSort } = useSearchContext();
  const items: Item[] = [{ value: '', label: 'Relevance' }, ...state.sortableFields.map(f => ({ value: f, label: f }))];
  const h = usePrimitive(sort, {
    value: state.sortBy ?? '', ascending: state.sortAscending ?? true, items,
    onValueChange: (v: string) => setSort(v || null, state.sortAscending ?? true),
    onAscendingChange: (a: boolean) => setSort(state.sortBy ?? null, a),
  });
  return usePart(h, 'root', {}, { 'aria-label': label, children } as never, 'div');
}

export function AgentResults({ label = 'Results', title, children }:
  { label?: string; title: (document: unknown, position: number) => string; children: ReactNode }) {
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
