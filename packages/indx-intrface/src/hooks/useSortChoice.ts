// The sort menu as data (27 Nov 2026): SortByPanel's recipes draw from it, and so can a page's own
// select. No markup, no CSS, no systm.
import { useEffect } from 'react';
import { useSearchContext } from '../context/SearchContext';
import { parseSort, sortChoices, sortValue, type SortChoice, type SortOption } from '../core/sortChoices';

export type { SortOption, SortChoice } from '../core/sortChoices';

export interface SortByPanelProps {
  /**
   * The choices to offer, in this order, each with its own label: "Most voted", "Newest first".
   * Without it the panel lists every sortable field twice, by its field name, ascending and
   * descending. An option whose field is not sortable is left out, with a warning.
   */
  options?: SortOption[];
  /** The label of the choice that turns sorting off (default "None"); `null` leaves it out. */
  noneLabel?: string | null;
  /** A select, or one radio per option. */
  control?: 'select' | 'radio';
  /** @deprecated Use `control`. `'dropdown'` maps to `'select'`. */
  displayType?: 'dropdown' | 'radio';
  collapsible?: boolean;
  startCollapsed?: boolean;
}

export type SortChoiceModel =
  | { status: 'loading' }
  /** No field is sortable: nothing to offer. */
  | { status: 'hidden' }
  | {
      status: 'ready';
      /** The choice in force: `field:asc`, `field:desc`, or `none`. */
      value: string;
      choices: SortChoice[];
      /** Sorts by a choice's value, or turns sorting off with `none`. */
      choose: (value: string) => void;
    };

export function useSortChoice({ options, noneLabel = 'None' }: Pick<SortByPanelProps, 'options' | 'noneLabel'> = {}): SortChoiceModel {
  const { state: { sortableFields, sortBy, sortAscending }, setSort, isFetchingInitial } = useSearchContext();
  const { choices, dropped } = sortChoices(sortableFields ?? [], options, noneLabel);
  const droppedKey = isFetchingInitial || !sortableFields?.length ? '' : dropped.map(o => `${o.field}\u0000${o.label}`).join('\u0001');
  useEffect(() => {
    if (!droppedKey) return;
    for (const entry of droppedKey.split('\u0001')) {
      const [field, label] = entry.split('\u0000');
      console.warn(`[SortByPanel] '${field}' is not sortable, so "${label}" is left out. Mark the field Sortable in the dataset's field configuration.`);
    }
  }, [droppedKey]);

  if (isFetchingInitial) return { status: 'loading' };
  if (!sortableFields || sortableFields.length === 0) return { status: 'hidden' };
  return {
    status: 'ready',
    value: sortValue(sortBy, sortAscending),
    choices,
    choose: (value: string) => {
      const sort = parseSort(value);
      if (sort) setSort(sort.field, sort.ascending); else setSort(null, true);
    },
  };
}
