// The filters in use, as parts in React (27 Nov 2026): unstyled, over the active-filters primitive.
// useActiveFilters says what is in use; these draw a chip per filter and Clear all.
//
//   const model = useActiveFilters();
//   <ActiveFilters model={model}>
//     <ActiveFiltersChips />
//     <ActiveFiltersClear>Clear all</ActiveFiltersClear>
//   </ActiveFilters>
import React, { createContext, useContext, type ReactNode } from 'react';
import { usePart, usePrimitive, type PartProps } from '@ui-sdk/react/primitive';
import { activeFiltersList } from './activeFiltersPrimitive';
import type { ActiveFiltersModel, ActiveFilterChip } from '../hooks/useActiveFilters';

const ModelContext = createContext<ActiveFiltersModel | null>(null);

/** The model from inside <ActiveFilters>, for a component of your own (shadcn's Badge or Button). */
export function useActiveFiltersModel(): ActiveFiltersModel {
  const m = useContext(ModelContext);
  if (!m) throw new Error('useActiveFiltersModel belongs inside <ActiveFilters>.');
  return m;
}

export type ActiveFiltersProps = Omit<PartProps<'div'>, 'children'> & { model: ActiveFiltersModel; children?: ReactNode };

export function ActiveFilters({ model, ...props }: ActiveFiltersProps) {
  const handle = usePrimitive(activeFiltersList, {
    chips: model.chips.map(c => ({ key: c.key, text: c.text })),
    onRemove: (key: string) => model.chips.find(c => c.key === key)?.remove(),
    onClear: model.clear,
  });
  return <ModelContext.Provider value={model}>{usePart(handle, 'root', {}, props as never, 'div')}</ModelContext.Provider>;
}

/** The chips, in a list: a function of each, or a chip that names the filter and takes it away. */
export function ActiveFiltersChips({ children, ...props }: Omit<PartProps<'ul'>, 'children'> & { children?: (chip: ActiveFilterChip) => ReactNode }) {
  const model = useActiveFiltersModel();
  const items = model.chips.map(c => <li key={c.key}>{children ? children(c) : <ActiveFiltersChip value={c.key}>{c.text}</ActiveFiltersChip>}</li>);
  return usePart(activeFiltersList, 'list', {}, { ...props, children: items } as never, 'ul');
}

/** One filter's chip, a button that takes it away; named "Remove <filter>" for a screen reader. */
export function ActiveFiltersChip({ value, ...props }: PartProps<'button'> & { value: string }) {
  const model = useActiveFiltersModel();
  const text = model.chips.find(c => c.key === value)?.text ?? value;
  return usePart(activeFiltersList, 'chip', { value }, { title: text, 'aria-label': `Remove ${text}`, ...props } as never, 'button');
}

/** Takes every filter away; present while there is one. */
export function ActiveFiltersClear({ children, ...props }: PartProps<'button'>) {
  return usePart(activeFiltersList, 'clear', {}, { ...props, children: children ?? 'Clear all' } as never, 'button');
}
