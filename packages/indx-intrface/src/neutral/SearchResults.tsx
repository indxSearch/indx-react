// The result list in the neutral look, intrface's default (27 Nov 2026): rows divided by a hairline,
// each with its number beside it, in the page's font and theme. What it lists is useSearchResults',
// as in Indx's look (@indxsearch/intrface/indx).
import React from 'react';
import styles from './neutral.module.css';
import { SearchResult, SearchResultsMessage, SearchResultsSkeleton } from './SearchResult';
import { useSearchResults, type SearchResultsProps } from '../hooks/useSearchResults';

export type { SearchResultsProps, SearchResultMeta } from '../hooks/useSearchResults';

/** The result list; `SearchResults<Film>` types the item each row's template gets. */
export function SearchResults<T extends object = Record<string, any>>({ children: render, ...props }: SearchResultsProps<T>): React.ReactElement | null {
  // The rows hold the record's fields as the server sent them; T is the page's word for their shape.
  const children = render as unknown as SearchResultsProps['children'];
  const model = useSearchResults(props);

  switch (model.status) {
    case 'picks':
      return (
        <div data-slot="search-results" data-picks="" className={styles.scope}>
          <div data-slot="search-results-picks" className={styles.picksHead}>
            <span className={styles.picksTitle}>{model.label}</span>
            <span className={styles.count}>{model.count}</span>
            <span className={styles.spacer} />
            <button type="button" className={styles.more} onClick={model.showSearch}>{model.showSearchLabel}</button>
          </div>
          {model.rows === null ? <SearchResultsSkeleton rows={Math.max(1, model.count)} /> : model.rows.map(p => (
            <SearchResult key={p.key} index={p.n}>
              {children(p.display, p.meta)}
              {p.why && <div data-slot="search-result-why" className={styles.why}>{p.why}</div>}
            </SearchResult>
          ))}
        </div>
      );
    case 'loading':
      return model.idle ? <div data-slot="search-results-idle" /> : <SearchResultsSkeleton rows={model.rows} />;
    case 'error':
      return <SearchResultsMessage error={model.error} onRetry={model.retry} />;
    case 'idle':
      // Before a search: an empty place, for a page to fill or style (Indx's look shows its mark).
      return <div data-slot="search-results-idle" />;
    case 'empty':
      // Nothing found: SearchInput's No results says so.
      return null;
  }

  return (
    <div data-slot="search-results" className={styles.scope}>
      {model.rewritten && (
        <div data-slot="search-results-rewritten" className={styles.searchedFor} aria-live="polite">
          <span>Searching for <strong>{model.rewritten}</strong></span>
          {model.searchAsTyped && <button type="button" className={styles.more} onClick={model.searchAsTyped}>Search for your exact words</button>}
        </div>
      )}
      {model.dimmed && <p data-slot="search-results-not-found" className={styles.note} aria-live="polite">{model.dimmed}</p>}
      <div className={model.dimmed ? styles.dimmed : undefined}>
        {model.rows.map(row => row.display ? (
          <SearchResult key={row.key} index={row.index} score={row.score} showScore={model.showScore}>
            {children(row.display, row.meta)}
          </SearchResult>
        ) : (
          <div key={row.key} className={styles.note}>Invalid JSON</div>
        ))}
      </div>
      {model.loadMore && (
        <div className={styles.loadMore}>
          <button type="button" className={styles.chip} onClick={model.loadMore.load}>{model.loadMore.label}</button>
        </div>
      )}
    </div>
  );
}
