// The sort menu as a UI SDK primitive (27 Nov 2026): a native select, or a radio group of one tab stop
// with the arrows choosing as they go. What it offers comes in as options from useSortChoice. Its parts
// carry data-slot (`sort-choice`, `sort-choice-select`, `sort-choice-radio`, ...).
import { createRovingFocus, definePrimitive } from '@ui-sdk/core';
import type { SortChoice } from '../core/sortChoices';

export interface SortChoiceOptions {
  /** The choice in force: `field:asc`, `field:desc`, or `none`. */
  value?: string;
  choices?: SortChoice[];
  control?: 'select' | 'radio';
  /** What the choices are called as a group: "Sort by". */
  label?: string;
  onChoose?: (value: string) => void;
}

type State = { value: string; choices: SortChoice[]; control: 'select' | 'radio'; label: string; focused: string | null };

const flag = (on: boolean) => (on ? '' : undefined);

export const sortChoice = definePrimitive({
  name: 'sort-choice',
  options: { value: 'string', choices: 'value', control: 'string', label: 'string', onChoose: 'callback' },
  controlled: [],
  state: (o: SortChoiceOptions): State => ({
    value: o.value ?? 'none', choices: o.choices ?? [], control: o.control ?? 'select', label: o.label ?? '', focused: null,
  }),
  sync: (o) => ({
    ...(o.value === undefined ? {} : { value: o.value }),
    ...(o.choices === undefined ? {} : { choices: o.choices }),
    ...(o.control === undefined ? {} : { control: o.control }),
    ...(o.label === undefined ? {} : { label: o.label }),
  }),
  api: (context) => {
    const choose = (value: string) => { context.options().onChoose?.(value); return true; };
    const roving = createRovingFocus(context, {
      slot: 'radio',
      key: 'focused',
      remember: false,
      orientation: () => 'both',
      loop: () => true,
      preferred: (part) => part.key === context.store.get().value,
      claims: (s, part) => part.key === (s.choices.some(c => c.value === s.value) ? s.value : s.choices[0]?.value),
    });
    return {
      roving,
      /** Sorts by a choice, as a person's pick does. */
      setValue: choose,
      keydown: (event: KeyboardEvent, el: HTMLElement) => {
        const moved = roving.keydown(event, el);
        if (moved && moved.key !== moved.from) choose(moved.key);
      },
      items: () => context.store.get().choices.map(c => ({ value: c.value, label: c.label })),
    };
  },
  slots: (slot) => ({
    root: slot<{}, { value: string }>({
      state: (s) => ({ value: s.value }),
      attrs: (s) => ({ 'data-control': s.control, 'data-sorted': flag(s.value !== 'none') }),
    }),
    // The native select: the platform's menu, on a phone its own picker.
    select: slot({
      on: { change: (event, { api }) => { api.setValue((event.target as HTMLSelectElement).value); } },
    }),
    option: slot<{ value: string }>({
      props: { value: 'key' },
      attrs: (s, part) => ({ value: part.key, 'data-selected': flag(part.key === s.value) }),
    }),
    list: slot({
      role: 'radiogroup',
      keys: { none: 'Each radio handles the arrows (roving focus).' },
      attrs: (s) => ({ 'aria-label': s.label || undefined }),
    }),
    radio: slot<{ value: string }>({
      props: { value: 'key' },
      role: 'radio',
      focus: 'roving',
      press: ({ api, key }, event) => { event?.preventDefault(); api.setValue(key); },
      on: { keydown: (event, { el, api }) => { if (el) api.keydown(event as KeyboardEvent, el); } },
      bind: (el, part) => part.api.roving.bind(el, part),
      attrs: (s, part) => ({
        type: 'button',
        tabindex: part.api.roving.tabIndex(s, part),
        'aria-checked': String(part.key === s.value),
        'data-selected': flag(part.key === s.value),
      }),
    }),
  }),
  agent: { actions: ['setValue'], closed: true, items: (api) => (api as { items: () => unknown[] }).items() as never },
});
