// SearchInput in the states it draws, for a screenshot (27 Nov 2026). Built by visual/shoot.mjs
// --page=visual/search-input.tsx with `recipe` aliased to a module exporting SearchInput.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { SearchContext } from '../src/context/SearchContext';
// @ts-expect-error resolved by the build (shoot.mjs), not by TypeScript
import { SearchInput } from 'recipe';

const noop = () => {};
const ROWS = [{ document: { title: 'One' }, documentKey: 1, score: 1, position: 1 }];

function contextFor(state: Record<string, unknown>) {
  const ctx: Record<string, unknown> = {
    state: {
      query: '', filters: {}, rangeFilters: {}, bucketFilters: {}, results: ROWS, isFallback: false,
      searchSettings: { placeholderText: 'Search', maxNumberOfRecordsToReturn: 10 }, filterDescriptions: {},
      ...state,
    },
    setQuery: noop, resetFilters: noop, picks: undefined, showPicks: noop,
    resetSingleFilter: noop, resetRangeFilter: noop, resetBucketFilter: noop,
    url: '', team: '', dataset: '', authenticatedFetch: () => Promise.resolve(new Response('{}')),
    authError: undefined, isFetchingInitial: false,
  };
  // Anything else the field's own hooks call is a no-op; what must read as unset is listed above.
  return new Proxy(ctx, { get: (t, k) => (k in t ? (t as any)[k] : () => {}) }) as any;
}

const offer = (row: string, extra: Record<string, unknown> = {}) => ({
  available: true, door: true, offerRow: row, offerKind: null, enterAsks: row === 'ready', answerNow: null, notFound: false, ...extra,
}) as any;

const CASES: { title: string; ctx: any; props?: Record<string, unknown> }[] = [
  { title: 'Empty', ctx: contextFor({}) },
  { title: 'Typed', ctx: contextFor({ query: 'paddington' }) },
  { title: 'No results', ctx: contextFor({ query: 'zzqx', results: [] }) },
  { title: 'Nearest', ctx: contextFor({ query: 'padingtn bear', isFallback: true }) },
  { title: 'Two filters', ctx: contextFor({ query: 'bear', filters: { genre: ['Family', 'Comedy'] } }) },
  { title: 'Ask, the door', ctx: contextFor({ query: 'who directed' }), props: { onAsk: noop, searchOrAsk: offer('none') } },
  { title: 'Ask, the sure offer', ctx: contextFor({ query: 'who directed paddington?' }), props: { onAsk: noop, searchOrAsk: offer('ready') } },
  { title: 'Ask, the hint', ctx: contextFor({ query: 'who dir' }), props: { onAsk: noop, searchOrAsk: offer('hint') } },
];

function Page() {
  return (
    <div className="grid">
      {CASES.map(c => (
        <section key={c.title} className="case">
          <h2>{c.title}</h2>
          <SearchContext.Provider value={c.ctx}><SearchInput {...c.props} /></SearchContext.Provider>
        </section>
      ))}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Page />);
