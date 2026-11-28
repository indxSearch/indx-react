// The filters in use as a UI SDK primitive (27 Nov 2026): a chip per filter that takes it away, and a
// button that takes them all. The chips come in as options from useActiveFilters. Its parts carry
// data-slot (`active-filters`, `active-filters-chip`, `active-filters-clear`).
import { definePrimitive } from '@ui-sdk/core';

export interface ActiveFiltersChipData { key: string; text: string }

export interface ActiveFiltersOptions {
  chips?: ActiveFiltersChipData[];
  onRemove?: (key: string) => void;
  onClear?: () => void;
}

type State = { chips: ActiveFiltersChipData[] };

export const activeFiltersList = definePrimitive({
  name: 'active-filters',
  options: { chips: 'value', onRemove: 'callback', onClear: 'callback' },
  controlled: [],
  state: (o: ActiveFiltersOptions): State => ({ chips: o.chips ?? [] }),
  sync: (o) => (o.chips === undefined ? {} : { chips: o.chips }),
  api: (context) => ({
    /** Takes one filter away, by its key. */
    remove: (key: string) => { context.options().onRemove?.(key); return true; },
    /** Takes every filter away. */
    clear: () => { context.options().onClear?.(); return true; },
    items: () => context.store.get().chips.map(c => ({ value: c.key, label: c.text })),
  }),
  slots: (slot) => ({
    root: slot<{}, { count: number }>({
      state: (s) => ({ count: s.chips.length }),
      attrs: (s) => ({ 'data-empty': s.chips.length === 0 ? '' : undefined }),
    }),
    list: slot({}),
    chip: slot<{ value: string }>({
      props: { value: 'key' },
      role: 'button',
      focus: 'native',
      press: ({ api, key }) => { api.remove(key); },
      attrs: () => ({ type: 'button' }),
    }),
    clear: slot({
      present: (s) => s.chips.length > 0,
      role: 'button',
      focus: 'native',
      press: ({ api }) => { api.clear(); },
      attrs: () => ({ type: 'button' }),
    }),
  }),
  agent: { actions: ['remove', 'clear'], items: (api) => (api as { items: () => unknown[] }).items() as never },
});
