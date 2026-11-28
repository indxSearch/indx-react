// Numbered pages in the neutral look, intrface's default (27 Nov 2026): UI SDK's pagination, a navigation
// landmark with the current page marked, over useSearchPages. Indx's look is @indxsearch/intrface/indx.
import React from 'react';
import {
  Pagination, PaginationEllipsis, PaginationItem, PaginationLink, PaginationList, PaginationNext, PaginationPrevious,
} from '@ui-sdk/react/pagination';
import styles from './neutral.module.css';
import { useSearchPages } from '../hooks/useSearchPages';

export interface SearchPaginationProps {
  /** Pages listed on each side of the current one. Default 1. */
  siblings?: number;
  /** Indx's look only; kept so the props match. */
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

export const SearchPagination: React.FC<SearchPaginationProps> = ({ siblings = 1, onPageChange, labels, className = '' }) => {
  const { hidden, page, pages, go, capped } = useSearchPages();
  if (hidden) return null;
  const cappedLine = labels?.capped
    ?? ((pageable: number, all: number) => `The first ${pageable.toLocaleString()} of ${all.toLocaleString()} results can be paged through. Narrow the search to see the rest.`);
  return (
    <div className={`${styles.scope} ${styles.pages} ${className}`}>
      <Pagination aria-label="Result pages" pageCount={pages} page={page} siblings={siblings}
                  onPageChange={(p: number) => { go(p); onPageChange?.(p); }}>
        <PaginationList className={styles.pageList}>
          {({ items }: { items: (number | string)[] }) => (
            <>
              <PaginationItem>
                <PaginationPrevious className={styles.pageStep} aria-label={labels?.previous ?? 'Previous page'}>
                  <span className={styles.stepBack} aria-hidden="true" />
                </PaginationPrevious>
              </PaginationItem>
              {items.map(item => (
                <PaginationItem key={item}>
                  {typeof item === 'number'
                    ? <PaginationLink page={item} className={styles.pageLink} aria-label={labels?.page?.(item) ?? `Page ${item}`} />
                    : <PaginationEllipsis className={styles.ellipsis} />}
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext className={styles.pageStep} aria-label={labels?.next ?? 'Next page'}>
                  <span className={styles.stepOn} aria-hidden="true" />
                </PaginationNext>
              </PaginationItem>
            </>
          )}
        </PaginationList>
      </Pagination>
      {capped && page === pages && <p className={styles.note}>{cappedLine(capped.pageable, capped.total)}</p>}
    </div>
  );
};
