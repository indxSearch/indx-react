// The facet list as a UI SDK primitive (27 Nov 2026, the facet list pilot): its parts, the attributes
// they carry, and what a person's click or an agent's action does. What is listed comes in as options
// from useFacetList; the primitive draws nothing, so the same definition serves the neutral recipe, a
// page's own components and, through UI SDK's adapters, other frameworks. Every part carries a
// data-slot (`facet-list`, `facet-list-item`, ...) and its state as data attributes, which is what a
// page styles it by.
import { createRovingFocus, definePrimitive } from '@ui-sdk/core';
import type { FacetControl } from '../core/facetValues';

/** One value as the parts read it. */
export interface FacetListItem {
  value: string;
  count: number | null;
  selected: boolean;
  disabled: boolean;
}

export interface FacetListOptions {
  items?: FacetListItem[];
  control?: FacetControl;
  /** What the radios are called as a group: the panel's title. */
  label?: string;
  /** How many the next Show more adds; 0 hides it. */
  more?: number;
  /** The list's name for its radios; the field. */
  name?: string;
  /** Nothing in the list matches what the search field holds. */
  empty?: boolean;
  searchText?: string;
  onToggle?: (value: string) => void;
  onShowMore?: () => void;
  onSearchTextChange?: (text: string) => void;
  onSearchFocus?: () => void;
}

type State = {
  items: FacetListItem[]; control: FacetControl; label: string; more: number; name: string;
  empty: boolean; searchText: string;
  /** The radio with the tab stop (createRovingFocus). */
  focused: string | null;
};

const flag = (on: boolean) => (on ? '' : undefined);
const itemOf = (state: State, value: string) => state.items.find(i => i.value === value);

export const facetList = definePrimitive({
  name: 'facet-list',
  options: {
    items: 'value', control: 'string', label: 'string', more: 'number', name: 'string', empty: 'boolean', searchText: 'string',
    onToggle: 'callback', onShowMore: 'callback', onSearchTextChange: 'callback', onSearchFocus: 'callback',
  },
  controlled: [],
  state: (o: FacetListOptions): State => ({
    items: o.items ?? [], control: o.control ?? 'checkbox', label: o.label ?? '',
    more: o.more ?? 0, name: o.name ?? '', empty: !!o.empty, searchText: o.searchText ?? '', focused: null,
  }),
  sync: (o) => ({
    ...(o.items === undefined ? {} : { items: o.items }),
    ...(o.control === undefined ? {} : { control: o.control }),
    ...(o.label === undefined ? {} : { label: o.label }),
    ...(o.more === undefined ? {} : { more: o.more }),
    ...(o.name === undefined ? {} : { name: o.name }),
    empty: !!o.empty,
    ...(o.searchText === undefined ? {} : { searchText: o.searchText }),
  }),
  api: (context) => {
    const toggle = (value: string) => { context.options().onToggle?.(value); return true; };
    // Radios are one tab stop, on the chosen value or the first that can be chosen; the arrows move
    // between them and choose as they go, as a radio group does. Checkboxes keep a stop each.
    const firstOpen = (s: State) => s.items.find(i => !i.disabled)?.value;
    const roving = createRovingFocus(context, {
      slot: 'control',
      key: 'focused',
      remember: false,
      // All four arrows, in a list or a grid alike: the radio group pattern.
      orientation: () => 'both',
      loop: () => true,
      disabled: (part) => !!itemOf(context.store.get(), part.key)?.disabled,
      preferred: (part) => !!itemOf(context.store.get(), part.key)?.selected,
      claims: (s, part) => part.key === (s.items.find(i => i.selected)?.value ?? firstOpen(s)),
    });
    return {
      toggle,
      roving,
      /** An arrow on a radio: focus moves, and the value it lands on is chosen. */
      keydown: (event: KeyboardEvent, el: HTMLElement) => {
        const moved = roving.keydown(event, el);
        if (moved && moved.key !== moved.from && !itemOf(context.store.get(), moved.key)?.selected) toggle(moved.key);
      },
      /** Ticks exactly these values: each one that differs is clicked, as a person would. */
      setValue: (values: string[]) => {
        const items = context.store.get().items;
        for (const i of items) if (i.selected !== values.includes(i.value)) toggle(i.value);
        return true;
      },
      showMore: () => { context.options().onShowMore?.(); return true; },
      setSearchText: (text: string) => { context.options().onSearchTextChange?.(text); return true; },
      /** The search field took focus: the server builds the field's value index before the first letter. */
      warm: () => { context.options().onSearchFocus?.(); },
      items: () => context.store.get().items.map(i => ({ value: i.value, label: i.value, count: i.count, selected: i.selected })),
    };
  },
  slots: (slot) => ({
    root: slot<{}, { control: FacetControl; selected: number }>({
      state: (s) => ({ control: s.control, selected: s.items.filter(i => i.selected).length }),
      attrs: (s) => ({ 'data-control': s.control, 'data-active': flag(s.items.some(i => i.selected)) }),
    }),
    search: slot({
      attrs: (s) => ({ type: 'search', value: s.searchText, autoComplete: 'off' }),
      on: {
        // Both: React reports typing as change, the platform as input; the same text twice is harmless.
        input: (event, { api }) => api.setSearchText((event.target as HTMLInputElement).value),
        change: (event, { api }) => api.setSearchText((event.target as HTMLInputElement).value),
        focus: (_event, { api }) => { api.warm(); },
      },
    }),
    // For radios, the group: named by the panel, its items only placing the radios (role none), so the
    // list's own markup stays valid.
    list: slot({
      role: (s) => (s.control === 'radio' ? 'radiogroup' : undefined),
      roles: ['radiogroup'],
      keys: { none: 'Each radio handles the arrows (roving focus).' },
      attrs: (s) => ({ 'aria-label': s.control === 'radio' && s.label ? s.label : undefined }),
    }),
    item: slot<{ value: string }, FacetListItem>({
      props: { value: 'key' },
      role: (s) => (s.control === 'radio' ? 'none' : undefined),
      roles: ['none'],
      state: (s, part) => itemOf(s, part.key) ?? { value: part.key, count: null, selected: false, disabled: false },
      attrs: (s, part) => {
        const i = itemOf(s, part.key);
        return { 'data-selected': flag(!!i?.selected), 'data-disabled': flag(!!i?.disabled), 'data-empty': flag(i?.count === 0) };
      },
    }),
    // A checkbox, radio or switch: a button with the role, as UI SDK's own checkbox is, so its state is
    // the primitive's alone and every framework's adapter draws it the same. Inside the item's label, so
    // the value's name is its accessible name and a click on the name ticks it.
    control: slot<{ value: string }>({
      props: { value: { kind: 'string', from: 'item' } },
      role: (s) => (s.control === 'radio' ? 'radio' : s.control === 'toggle' ? 'switch' : 'checkbox'),
      roles: ['checkbox', 'radio', 'switch'],
      focus: (s) => (s.control === 'radio' ? 'roving' : 'native'),
      press: ({ api, props }, event) => { event?.preventDefault(); api.toggle(props.value); },
      on: { keydown: (event, { el, api, store }) => { if (el && store.get().control === 'radio') api.keydown(event as KeyboardEvent, el); } },
      bind: (el, part) => (part.store.get().control === 'radio' ? part.api.roving.bind(el, part) : undefined),
      attrs: (s, part) => {
        const i = itemOf(s, part.props.value);
        return {
          type: 'button',
          tabindex: s.control === 'radio' ? part.api.roving.tabIndex(s, part) : undefined,
          'aria-checked': String(!!i?.selected),
          disabled: i?.disabled ? '' : undefined,
          'data-selected': flag(!!i?.selected),
          'data-disabled': flag(!!i?.disabled),
        };
      },
    }),
    // The `button` control: a pressed button per value.
    chip: slot<{ value: string }>({
      props: { value: { kind: 'string', from: 'item' } },
      role: 'button',
      focus: 'native',
      press: ({ api, props }) => { api.toggle(props.value); },
      attrs: (s, part) => {
        const i = itemOf(s, part.props.value);
        return { type: 'button', 'aria-pressed': String(!!i?.selected), disabled: i?.disabled ? '' : undefined, 'data-selected': flag(!!i?.selected) };
      },
    }),
    count: slot<{ value: string }>({ props: { value: { kind: 'string', from: 'item' } } }),
    more: slot({
      present: (s) => s.more > 0,
      role: 'button',
      focus: 'native',
      press: ({ api }) => { api.showMore(); },
      attrs: () => ({ type: 'button' }),
    }),
    empty: slot({ present: (s) => s.empty }),
  }),
  agent: { actions: ['toggle', 'setValue', 'showMore', 'setSearchText'], items: (api) => (api as { items: () => unknown[] }).items() as never },
});
