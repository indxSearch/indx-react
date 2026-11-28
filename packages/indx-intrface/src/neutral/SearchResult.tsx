// A result row in the neutral look (27 Nov 2026), and what draws in place of the list: the skeleton
// while the first search is on its way, the message when a search fails. Each element carries a
// data-slot (search-result, search-result-index, search-result-line, ...) for a page to style it by.
import React from 'react';
import styles from './neutral.module.css';
import type { SearchErrorInfo } from '../context/searchError';
import { searchErrorCopy } from '../core/errorCopy';
import { useSearchErrorRetry } from '../hooks/useSearchErrorRetry';

export interface SearchResultProps {
  skeleton?: boolean;
  index?: number;
  score?: number;
  showScore?: boolean;
  children?: React.ReactNode;
  /** Not drawn in the neutral look, which holds still while it waits; kept so the props match. */
  skeletonDelay?: number;
  /** Width percentages [titleWidth, subtitleWidth] for the skeleton bars. */
  skeletonWidths?: [number, number];
}

/** One result: its place in the list beside it, the score at the end. */
export const SearchResult: React.FC<SearchResultProps> = ({ skeleton = false, index, score, showScore = false, children, skeletonWidths = [62, 38] }) => (
  <div data-slot="search-result" className={`${styles.scope} ${styles.result}`}>
    {index !== undefined && <span data-slot="search-result-index" className={styles.resultIndex} aria-hidden="true">{index}</span>}
    <div data-slot="search-result-body" className={styles.resultBody}>
      {skeleton ? (
        <div className={styles.skeleton} aria-hidden="true">
          <span style={{ width: `${skeletonWidths[0]}%`, height: 12 }} />
          <span style={{ width: `${skeletonWidths[1]}%`, height: 8 }} />
        </div>
      ) : children}
    </div>
    {showScore && score !== undefined && <span data-slot="search-result-score" className={styles.resultScore}>{score}</span>}
  </div>
);

export interface SearchResultRowProps {
  variant?: 'title' | 'default';
  children: React.ReactNode;
}

/** A line of a result: its title, or a line of details. */
export const SearchResultRow: React.FC<SearchResultRowProps> = ({ variant = 'default', children }) => (
  <div data-slot={variant === 'title' ? 'search-result-title' : 'search-result-line'}
       className={variant === 'title' ? `${styles.resultLine} ${styles.resultTitle}` : styles.resultLine}>
    {children}
  </div>
);

export interface SearchResultsSkeletonProps { rows?: number }

const widthPairs: Array<[number, number]> = [[62, 38], [75, 45], [58, 33], [70, 42], [65, 50], [55, 35], [72, 40], [60, 30]];

export const SearchResultsSkeleton: React.FC<SearchResultsSkeletonProps> = ({ rows = 6 }) => (
  <div data-slot="search-results-skeleton" aria-busy="true">
    {Array.from({ length: rows }, (_, i) => <SearchResult key={i} skeleton skeletonWidths={widthPairs[i % widthPairs.length]} />)}
  </div>
);

export interface SearchResultsMessageProps {
  error: SearchErrorInfo;
  /** Tries again. Shown as a button where retrying can help; a dataset that is getting ready is retried by itself. */
  onRetry?: () => void;
  /** Hides the technical line, for a page whose visitors should not see it. */
  hideTechnical?: boolean;
}

/** In place of the list when a search fails: a line for the visitor, the reason, Try again. */
export const SearchResultsMessage: React.FC<SearchResultsMessageProps> = ({ error, onRetry, hideTechnical = false }) => {
  const { title, detail } = searchErrorCopy[error.kind];
  const showButton = useSearchErrorRetry(error, onRetry);
  return (
    <div data-slot="search-results-message" className={`${styles.scope} ${styles.message}`} role="alert">
      <div className={styles.messageTitle}>{title}</div>
      <div className={styles.messageDetail}>{detail}</div>
      {!hideTechnical && <code className={styles.code}>{error.technical}</code>}
      {showButton && <button type="button" className={styles.chip} onClick={onRetry}>Try again</button>}
    </div>
  );
};
