// The order at the search field's end, as data (29 Nov 2026): what the quiet button reads and the
// menu it opens, for both looks. Relevance first; then the page's own choices, or every sortable
// field with its two directions, as the console's search preview offers them.
import { useState } from 'react';
import { useSortChoice } from './useSortChoice';
import { parseSort, SORT_NONE, type SortOption } from '../core/sortChoices';

export type SortInFieldModel =
  | { status: 'hidden' }
  | {
      status: 'ready';
      /** What the button reads: "Relevance", the chosen option's label, or the field's name. */
      label: string;
      /** The direction beside the field's name; null for relevance and for an option's own label. */
      direction: 'asc' | 'desc' | null;
      open: boolean;
      setOpen: (open: boolean) => void;
      /** The choice in force: `field:asc`, `field:desc`, or `none`. */
      value: string;
      /** The page's choices, when it gave them: one row each. */
      options: { label: string; value: string }[] | null;
      /** Without options: each sortable field, with its two directions. */
      fields: { field: string; asc: string; desc: string }[];
      choose: (value: string) => void;
    };

export const RELEVANCE = 'Relevance';

export function useSortInField(sortOptions: SortOption[] | undefined): SortInFieldModel {
  const model = useSortChoice({ options: sortOptions, noneLabel: RELEVANCE });
  const [open, setOpen] = useState(false);
  if (model.status !== 'ready') return { status: 'hidden' };
  const current = parseSort(model.value);
  const options = sortOptions ? model.choices.filter(c => c.value !== SORT_NONE) : null;
  const fields = options ? [] : Array.from(new Set(model.choices.filter(c => c.value !== SORT_NONE).map(c => parseSort(c.value)!.field)))
    .map(field => ({ field, asc: `${field}:asc`, desc: `${field}:desc` }));
  const chosen = options?.find(o => o.value === model.value);
  return {
    status: 'ready',
    label: !current ? RELEVANCE : chosen ? chosen.label : current.field,
    direction: !current || chosen ? null : current.ascending ? 'asc' : 'desc',
    open, setOpen,
    value: model.value,
    options, fields,
    choose: (value: string) => { setOpen(false); if (value !== model.value) model.choose(value); },
  };
}
