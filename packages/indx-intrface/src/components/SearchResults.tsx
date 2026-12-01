// SearchResults.tsx
import React from 'react';
import styles from './SearchResults.module.css';
import { SearchResultsMessage } from './SearchResultsMessage';
import { SearchResult } from './SearchResult';
import { SearchResultsSkeleton } from './SearchResultsSkeleton';
import { Ai_agent, Indx } from '@indxsearch/pixl';
import { Button } from '@indxsearch/systm';
import { useSearchResults, type SearchResultsProps } from '../hooks/useSearchResults';

export type { SearchResultsProps, SearchResultMeta } from '../hooks/useSearchResults';
export { parseArrayString } from '../hooks/useSearchResults';

/**
 * The result list in Indx's own look, drawn with systm (`@indxsearch/intrface/indx`). What it lists is
 * `useSearchResults`'s, shared with the neutral recipe; this file is only the drawing, the same markup
 * as before (27 Nov 2026).
 */
/** The result list; `SearchResults<Film>` types the item each row's template gets. */
export function SearchResults<T extends object = Record<string, any>>({ children: render, ...props }: SearchResultsProps<T>): React.ReactElement | null {
  // The rows hold the record's fields as the server sent them; T is the page's word for their shape.
  const children = render as unknown as SearchResultsProps['children'];
  const model = useSearchResults(props);

  switch (model.status) {
    case 'picks':
      return (
        <>
          <div className={styles.picksHead}>
            <span className={styles.picksTitle}><Ai_agent size={14} color="currentColor" />{model.label}</span>
            <span className={styles.picksCount}>{model.count}</span>
            <span className={styles.picksSpacer} />
            <Button variant="ghost" size="micro" onClick={model.showSearch}>{model.showSearchLabel}</Button>
          </div>
          {model.rows === null ? <SearchResultsSkeleton rows={Math.max(1, model.count)} /> : (
            <div>
              {model.rows.map(p => (
                <SearchResult key={p.key} index={p.n} showScore={false}>
                  {children(p.display, p.meta)}
                  {p.why && <div className={styles.why}><Ai_agent size={12} color="currentColor" /><span>{p.why}</span></div>}
                </SearchResult>
              ))}
            </div>
          )}
        </>
      );
    case 'loading':
      return model.idle
        ? <div className={styles.placeholder}><Indx size={200} color="var(--lv5)"/></div>
        : <SearchResultsSkeleton rows={model.rows} />;
    case 'error':
      return <SearchResultsMessage error={model.error} onRetry={model.retry} />;
    case 'idle':
      return <div className={styles.placeholder}><Indx size={200} color="var(--lv5)"/></div>;
    case 'empty':
      // Nothing to show: SearchInput's No results chip says so.
      return null;
  }

  return (
    <>
      {model.rewritten && (
        <div className={styles.searchedFor} aria-live="polite">
          <span>Searching for <strong>{model.rewritten}</strong></span>
          {model.searchAsTyped && <Button variant="ghost" size="micro" onClick={model.searchAsTyped}>Search for your exact words</Button>}
        </div>
      )}
      {model.dimmed && <p className={styles.notFound} aria-live="polite">{model.dimmed}</p>}
      <div className={model.dimmed ? styles.dimmed : undefined}>
        {model.rows.map(row => row.display ? (
          <SearchResult key={row.key} index={row.index} score={row.score} showScore={model.showScore}>
            {children(row.display, row.meta)}
          </SearchResult>
        ) : (
          <div key={row.key} className={styles.invalid}>
            <p>Invalid JSON</p>
          </div>
        ))}
      </div>
      {model.loadMore && (
        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <Button variant="secondary" size="micro" onClick={model.loadMore.load}>{model.loadMore.label}</Button>
        </div>
      )}
    </>
  );
}
