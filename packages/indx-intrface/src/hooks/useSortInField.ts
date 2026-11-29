// The order at the search field's end, as data (29 Nov 2026): what the quiet button reads and the
// menu it opens, for both looks. Relevance first; then the page's own choices, or every sortable
// field with its two directions, as the console's search preview offers them.
import { useState } from 'react';
import { useSortChoice } from './useSortChoice';
import { parseSort, SORT_NONE, type SortOption } from '../core/sortChoices';
import { fieldLabel } from '../core/filterPlan';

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
      /** Without options: each sortable field, named as AutoFilters names its panels, with its two directions. */
      /** `inText` is the name inside a sentence: "Lowest release year first", "Lowest ISBN first". */
      fields: { field: string; label: string; inText: string; asc: string; desc: string }[];
      choose: (value: string) => void;
    };

export const RELEVANCE = 'Relevance';

/** A name inside a sentence: its first letter lowered, unless its first word is an abbreviation. */
const inText = (label: string) => {
  const first = label.split(' ')[0];
  return first.length > 1 && first === first.toUpperCase() ? label : label.charAt(0).toLowerCase() + label.slice(1);
};

export function useSortInField(sortOptions: SortOption[] | undefined): SortInFieldModel {
  const model = useSortChoice({ options: sortOptions, noneLabel: RELEVANCE });
  const [open, setOpen] = useState(false);
  if (model.status !== 'ready') return { status: 'hidden' };
  const current = parseSort(model.value);
  const options = sortOptions ? model.choices.filter(c => c.value !== SORT_NONE) : null;
  const fields = options ? [] : Array.from(new Set(model.choices.filter(c => c.value !== SORT_NONE).map(c => parseSort(c.value)!.field)))
    .map(field => ({ field, label: fieldLabel(field), inText: inText(fieldLabel(field)), asc: `${field}:asc`, desc: `${field}:desc` }));
  const chosen = options?.find(o => o.value === model.value);
  return {
    status: 'ready',
    label: !current ? RELEVANCE : chosen ? chosen.label : fieldLabel(current.field),
    direction: !current || chosen ? null : current.ascending ? 'asc' : 'desc',
    open, setOpen,
    value: model.value,
    options, fields,
    choose: (value: string) => { setOpen(false); if (value !== model.value) model.choose(value); },
  };
}
