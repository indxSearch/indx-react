// The sort menu's choices, worked out with no React and no look (27 Nov 2026): what SortByPanel did
// inline, so its two looks and a page's own offer the same choices.

/** One choice in the sort menu: a sortable field, a direction, and what the visitor reads. */
export type SortOption = {
  field: string;
  ascending: boolean;
  label: string;
};

/** A choice as the menu holds it: `field:asc`, `field:desc`, or `none` for relevance. */
export interface SortChoice { label: string; value: string }

export const SORT_NONE = 'none';

/** The choice the search is sorted by now. */
export const sortValue = (sortBy: string | null | undefined, ascending: boolean | undefined) =>
  sortBy ? `${sortBy}:${ascending ? 'asc' : 'desc'}` : SORT_NONE;

/** A choice back to a field and direction; null turns sorting off. */
export function parseSort(value: string): { field: string; ascending: boolean } | null {
  if (value === SORT_NONE || value === '') return null;
  const [field, direction] = value.split(':');
  return { field, ascending: direction === 'asc' };
}

/**
 * The choices to offer: the options given, in their order, leaving out (and naming in `dropped`) any
 * whose field is not sortable; without options, every sortable field both ways by its name. The
 * choice that turns sorting off comes first, unless its label is null.
 */
export function sortChoices(sortableFields: string[], options: SortOption[] | undefined, noneLabel: string | null):
  { choices: SortChoice[]; dropped: SortOption[] } {
  const dropped = options?.filter(o => !sortableFields.includes(o.field)) ?? [];
  const given = options
    ? options.filter(o => sortableFields.includes(o.field)).map(o => ({ label: o.label, value: sortValue(o.field, o.ascending) }))
    : sortableFields.flatMap(field => [
        { label: `${field} (asc)`, value: `${field}:asc` },
        { label: `${field} (desc)`, value: `${field}:desc` },
      ]);
  return { choices: noneLabel === null ? given : [{ label: noneLabel, value: SORT_NONE }, ...given], dropped };
}
