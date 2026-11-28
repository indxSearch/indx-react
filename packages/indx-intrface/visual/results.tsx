// SearchResults, its rows, messages and skeleton, SearchPagination and SearchPerPage, in the states they
// draw, for a screenshot (27 Nov 2026). Built by visual/shoot.mjs --page=visual/results.tsx with `recipe`
// aliased to a module exporting SearchResults, SearchResultRow, SearchPagination and SearchPerPage.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { SearchContext } from '../src/context/SearchContext';
// @ts-expect-error resolved by the build (shoot.mjs), not by TypeScript
import { SearchResults, SearchResultRow, SearchPagination, SearchPerPage } from 'recipe';

const noop = () => {};
const films = ['Heat', 'Alien', 'Arrival', 'Paddington 2', 'Spirited Away', 'Fargo', 'Amélie', 'Up'];
const results = films.map((title, i) => ({
  document: { title, year: 1980 + i * 5, overview: `A film about ${title.toLowerCase()} and what happens next.` },
  documentKey: i + 1, score: 98 - i * 7, position: i + 1,
}));

function contextFor(state: Record<string, unknown>, extra: Record<string, unknown> = {}) {
  return {
    state: {
      results, resultsSuppressed: false, searchSettings: { maxNumberOfRecordsToReturn: 8, showScore: true },
      countedTotal: 240, query: 'film', error: undefined, errorInfo: undefined, pageSize: undefined, page: 2,
      ...state,
    },
    isFetchingInitial: false, authError: undefined, authErrorInfo: undefined, allowEmptySearch: true, retry: noop,
    fetchMoreResults: noop, selectResult: () => Promise.resolve(), searchText: undefined, searchAsTyped: undefined,
    picks: undefined, showPicks: noop, setPage: noop, defaultPageSize: 8, setSearchSettings: noop,
    url: '', team: '', dataset: '', authenticatedFetch: () => Promise.resolve(new Response('[]')),
    setQuery: noop, toggleFilter: noop, setRangeFilter: noop, setSort: noop,
    ...extra,
  } as any;
}

const row = (item: Record<string, any>) => (
  <>
    <SearchResultRow variant="title">{item.title}<span>{item.year}</span></SearchResultRow>
    <SearchResultRow>{item.overview}</SearchResultRow>
  </>
);

const CASES: { title: string; ctx: any; node: React.ReactNode; wide?: boolean }[] = [
  { title: 'Results, scores and numbers, Load more', ctx: contextFor({ results: results.slice(0, 3) , countedTotal: 240, searchSettings: { maxNumberOfRecordsToReturn: 3, showScore: true } }),
    node: <SearchResults resultsPerPage={3}>{row}</SearchResults> },
  { title: 'Searching for other words', ctx: contextFor({ results: results.slice(0, 2), query: 'films with a bear' }, { searchText: 'bear', searchAsTyped: noop }),
    node: <SearchResults showScore={false}>{row}</SearchResults> },
  { title: 'Dimmed under the offer', ctx: contextFor({ results: results.slice(0, 2) }),
    node: <SearchResults showIndex={false} searchOrAsk={{ notFound: true } as any}>{row}</SearchResults> },
  { title: 'Loading', ctx: contextFor({}, { isFetchingInitial: true }), node: <SearchResults resultsPerPage={3}>{row}</SearchResults> },
  { title: 'Error', ctx: contextFor({ error: 'down', errorInfo: { kind: 'unreachable', message: 'down', technical: 'Network error: no response from the server.', retryable: true } }),
    node: <SearchResults>{row}</SearchResults> },
  { title: 'Pages and per page', ctx: contextFor({ results: results.slice(0, 1), countedTotal: 240, page: 4, pageSize: 20, searchSettings: { maxNumberOfRecordsToReturn: 20, showScore: false } }),
    node: <><SearchPagination /><div style={{ height: 12 }} /><SearchPerPage /></> },
];

function Page() {
  return (
    <div className="grid">
      {CASES.map(c => (
        <section key={c.title} className="case">
          <h2>{c.title}</h2>
          <SearchContext.Provider value={c.ctx}>{c.node}</SearchContext.Provider>
        </section>
      ))}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Page />);
