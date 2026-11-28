import React from 'react';
import { searchErrorCopy } from '../core/errorCopy';
import { useSearchErrorRetry } from '../hooks/useSearchErrorRetry';
import { Button } from '@indxsearch/systm';
import { Cloud, Key, Lock, Search, Hour_glass, Speedometer, Warning } from '@indxsearch/pixl';
import type { SearchErrorInfo, SearchErrorKind } from '../context/searchError';
import styles from './SearchResultsMessage.module.css';

// The words are every look's (core/errorCopy); the icon is Indx's.
const icons: Record<SearchErrorKind, typeof Cloud> = {
  unreachable: Cloud, unauthorized: Key, forbidden: Lock, notFound: Search, notReady: Hour_glass,
  unavailable: Warning, rateLimited: Speedometer, server: Warning, setup: Warning, unknown: Warning,
};

export interface SearchResultsMessageProps {
  error: SearchErrorInfo;
  /** Tries again. Shown as a button where retrying can help; a dataset that is getting ready is retried by itself. */
  onRetry?: () => void;
  /** Hides the technical line, for a page whose visitors should not see it. */
  hideTechnical?: boolean;
}

/** What SearchResults shows in place of the list when a search fails: an icon, a line for the
 *  visitor, the technical reason, and Try again where that can help. */
export const SearchResultsMessage: React.FC<SearchResultsMessageProps> = ({ error, onRetry, hideTechnical = false }) => {
  const Icon = icons[error.kind];
  const { title, detail } = searchErrorCopy[error.kind];
  const showButton = useSearchErrorRetry(error, onRetry);

  return (
    <div className={styles.message} role="alert">
      <span className={styles.icon}><Icon size={70} color="var(--lv4)" /></span>
      <div className={styles.title}>{title}</div>
      <div className={styles.detail}>{detail}</div>
      {!hideTechnical && <code className={styles.technical}>{error.technical}</code>}
      {showButton && (
        <Button variant="secondary" size="micro" className={styles.button} onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
};
