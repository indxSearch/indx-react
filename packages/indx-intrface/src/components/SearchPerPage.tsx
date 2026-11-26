import React from 'react';
import { Select } from '@indxsearch/systm';
import { useSearchContext } from '../context/SearchContext';

export interface SearchPerPageProps {
  /** The sizes to offer. Default 10, 20 and 50; the provider's own size is added when missing. */
  options?: number[];
  /** What a size reads as. Default "20 per page". */
  format?: (size: number) => string;
  /** The field's name for screen readers. Default "Results per page". */
  label?: string;
  /** `ghost` (default) sits in a toolbar beside the count or the order; `default` is a bordered field. */
  variant?: 'ghost' | 'default';
  size?: 'micro' | 'default';
  className?: string;
}

/**
 * How many results a page holds, chosen by the visitor (InstantSearch's hitsPerPage). A choice
 * searches again from the first page; with `routing` it is kept in the address as `per`, unless it
 * is the provider's own maxResults. Pair it with SearchPagination and SearchResults with
 * `loadMore={false}`, which then shows a page at the chosen size (26 Nov 2026).
 */
export const SearchPerPage: React.FC<SearchPerPageProps> = ({
  options = [10, 20, 50],
  format = n => `${n} per page`,
  label = 'Results per page',
  variant = 'ghost',
  size = 'micro',
  className,
}) => {
  const { state, setSearchSettings, defaultPageSize, authError } = useSearchContext();
  if (authError) return null;
  const base = defaultPageSize ?? state.searchSettings.maxNumberOfRecordsToReturn;
  const current = state.pageSize ?? base;
  const sizes = [...new Set([...options, base, current])].filter(n => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
  return (
    <Select
      value={String(current)}
      onValueChange={v => setSearchSettings({ maxNumberOfRecordsToReturn: Number(v) })}
      options={sizes.map(n => ({ value: String(n), label: format(n) }))}
      aria-label={label}
      variant={variant}
      size={size}
      className={className}
    />
  );
};
