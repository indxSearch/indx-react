import React from 'react';
import { Chevron_left, Chevron_right } from '@indxsearch/pixl';
import { Button } from '../Button/Button';
import styles from './Pagination.module.css';

export interface PaginationProps {
  /** The page shown, from 1. */
  page: number;
  /** How many pages there are. Below 2 nothing is drawn. */
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Pages listed on each side of the current one; the first and the last are always listed. Default 1. */
  siblings?: number;
  size?: 'micro' | 'default';
  /** Turns every button off, as while the page it asked for is on its way. */
  disabled?: boolean;
  labels?: { previous?: string; next?: string; page?: (page: number) => string };
  className?: string;
  'aria-label'?: string;
}

/** The pages to list: the first, the last, the current with its siblings, and a gap (null) where
 *  pages are left out. A gap of one page lists that page instead, as it takes the same room. */
export function paginationItems(page: number, pageCount: number, siblings = 1): (number | null)[] {
  const from = Math.max(1, Math.min(page - siblings, pageCount - 2 * siblings - 2));
  const to = Math.min(pageCount, Math.max(page + siblings, 2 * siblings + 3));
  const items: (number | null)[] = [];
  if (from > 1) items.push(1);
  if (from === 3) items.push(2); else if (from > 3) items.push(null);
  for (let p = from; p <= to; p++) items.push(p);
  if (to === pageCount - 2) items.push(pageCount - 1); else if (to < pageCount - 2) items.push(null);
  if (to < pageCount) items.push(pageCount);
  return items;
}

/** Numbered pages: previous, the pages around the current one, next. The current page is the
 *  secondary button, as a current tab; the others are ghost. (26 Nov 2026) */
export const Pagination: React.FC<PaginationProps> = ({
  page,
  pageCount,
  onPageChange,
  siblings = 1,
  size = 'micro',
  disabled = false,
  labels,
  className = '',
  'aria-label': ariaLabel = 'Pages',
}) => {
  if (pageCount < 2) return null;
  const current = Math.min(Math.max(1, page), pageCount);
  const pageLabel = labels?.page ?? ((p: number) => `Page ${p}`);
  const item = `${styles.item} ${styles[size]}`;
  const go = (p: number) => { if (p !== current) onPageChange(p); };
  return (
    <nav aria-label={ariaLabel} className={`${styles.root} ${className}`}>
      <ul className={styles.list}>
        <li>
          <Button variant="ghost" size={size} className={item} iconLeft={<Chevron_left />} aria-label={labels?.previous ?? 'Previous page'}
            disabled={disabled || current === 1} onClick={() => go(current - 1)} />
        </li>
        {paginationItems(current, pageCount, siblings).map((p, i) => (
          <li key={p ?? `gap${i}`}>
            {p === null
              ? <span className={`${styles.gap} ${styles[size]}`} aria-hidden="true">…</span>
              : (
                <Button variant={p === current ? 'secondary' : 'ghost'} size={size} className={item}
                  aria-label={pageLabel(p)} aria-current={p === current ? 'page' : undefined}
                  disabled={disabled} onClick={() => go(p)}>
                  {p}
                </Button>
              )}
          </li>
        ))}
        <li>
          <Button variant="ghost" size={size} className={item} iconLeft={<Chevron_right />} aria-label={labels?.next ?? 'Next page'}
            disabled={disabled || current === pageCount} onClick={() => go(current + 1)} />
        </li>
      </ul>
    </nav>
  );
};
