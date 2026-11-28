// How many results a page holds, in the neutral look (27 Nov 2026): the platform's own select, over
// useSearchPageSize. Indx's look is @indxsearch/intrface/indx.
import React from 'react';
import styles from './neutral.module.css';
import { useSearchPageSize } from '../hooks/useSearchPages';

export interface SearchPerPageProps {
  /** The sizes to offer. Default 10, 20 and 50; the provider's own size is added when missing. */
  options?: number[];
  /** What a size reads as. Default "20 per page". */
  format?: (size: number) => string;
  /** The field's name for screen readers. Default "Results per page". */
  label?: string;
  /** `ghost` (default) sits in a toolbar beside the count or the order; `default` is a bordered field. */
  variant?: 'ghost' | 'default';
  /** Indx's look only; kept so the props match. */
  size?: 'micro' | 'default';
  className?: string;
}

export const SearchPerPage: React.FC<SearchPerPageProps> = ({ options, format = n => `${n} per page`, label = 'Results per page', variant = 'ghost', className = '' }) => {
  const { hidden, value, sizes, choose } = useSearchPageSize(options);
  if (hidden) return null;
  return (
    <span data-slot="search-per-page" className={`${styles.scope} ${styles.selectWrap} ${styles.selectInline} ${className}`}>
      <select className={variant === 'ghost' ? `${styles.select} ${styles.selectGhost}` : styles.select} aria-label={label}
              value={String(value)} onChange={e => choose(Number(e.target.value))}>
        {sizes.map(n => <option key={n} value={String(n)}>{format(n)}</option>)}
      </select>
    </span>
  );
};
