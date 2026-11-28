import React from 'react';
import { Pagination } from '@indxsearch/systm';
import { useSearchPages } from '../hooks/useSearchPages';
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
  const { hidden, page, pages, go, capped } = useSearchPages();
  if (hidden) return null;
  const cappedLine = labels?.capped
    ?? ((pageable: number, all: number) => `The first ${pageable.toLocaleString()} of ${all.toLocaleString()} results can be paged through. Narrow the search to see the rest.`);
  return (
    <div className={`${styles.root} ${className}`}>
      <Pagination
        page={page}
        pageCount={pages}
        siblings={siblings}
        size={size}
        labels={labels}
        aria-label="Result pages"
        onPageChange={p => { go(p); onPageChange?.(p); }}
      />
      {capped && page === pages && <p className={styles.capped}>{cappedLine(capped.pageable, capped.total)}</p>}
    </div>
  );
};
