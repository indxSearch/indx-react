import React from 'react';
import { Pagination } from '@indxsearch/systm';
import { useSearchContext } from '../context/SearchContext';
import { MAX_PAGEABLE, pageCount } from '../core/types';
import styles from './SearchPagination.module.css';

export interface SearchPaginationProps {
  /** Pages listed on each side of the current one. Default 1. */
  siblings?: number;
  size?: 'micro' | 'default';
  /** Called after a page is chosen, e.g. to scroll the list back to its top. */
  onPageChange?: (page: number) => void;
  labels?: {
    previous?: string;
    next?: string;
    page?: (page: number) => string;
    /** The line under the pages when the count passes what can be paged. */
    capped?: (pageable: number, total: number) => string;
  };
  className?: string;
}

/**
 * Numbered pages for the list, as InstantSearch's pagination: each page is a search for its own
 * records from where the pages before it end (Query.Offset), the count and the facets as they
 * were. The page size is the provider's maxResults. A search ranks at most 5,000 records, so the
 * pages stop there and say so. A new query, filter or sort goes back to the first page.
 * (26 Nov 2026)
 */
export const SearchPagination: React.FC<SearchPaginationProps> = ({ siblings = 1, size = 'micro', onPageChange, labels, className = '' }) => {
  const { state, setPage, authError } = useSearchContext();
  if (!setPage || authError || state.error || state.resultsSuppressed) return null;
  const pages = pageCount(state);
  if (pages < 2) return null;
  const total = state.countedTotal;
  const capped = total !== undefined && total > MAX_PAGEABLE;
  const cappedLine = labels?.capped
    ?? ((pageable: number, all: number) => `The first ${pageable.toLocaleString()} of ${all.toLocaleString()} results can be paged through. Narrow the search to see the rest.`);
  return (
    <div className={`${styles.root} ${className}`}>
      <Pagination
        page={state.page ?? 1}
        pageCount={pages}
        siblings={siblings}
        size={size}
        labels={labels}
        aria-label="Result pages"
        onPageChange={page => { setPage(page); onPageChange?.(page); }}
      />
      {capped && (state.page ?? 1) === pages && <p className={styles.capped}>{cappedLine(MAX_PAGEABLE, total)}</p>}
    </div>
  );
};
