// SortByPanel and ActiveFiltersPanel in the states they draw, for a screenshot (27 Nov 2026). Built by
// visual/shoot.mjs --page=visual/sort-and-chips.tsx with `recipe` aliased to a module exporting both.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { SearchContext } from '../src/context/SearchContext';
// @ts-expect-error resolved by the build (shoot.mjs), not by TypeScript
import { SortByPanel, ActiveFiltersPanel } from 'recipe';

const noop = () => {};

function contextFor(state: Record<string, unknown>, loading = false) {
  return {
    state: {
      sortableFields: ['year', 'rating', 'title'], sortBy: null, sortAscending: true,
      filters: {}, rangeFilters: {}, bucketFilters: {}, filterDescriptions: {},
      ...state,
    },
    isFetchingInitial: loading, allowEmptySearch: true, authError: undefined,
    setSort: noop, resetFilters: noop, resetSingleFilter: noop, resetRangeFilter: noop, resetBucketFilter: noop,
    describeFilter: noop,
  } as any;
}

const CHIPS = {
  filters: { genre: ['Comedy', 'Drama'], inStock: ['true'] },
  rangeFilters: { year: { min: 1990, max: 1999 } },
  bucketFilters: { price: [{ min: 0, max: 50 }] },
  filterDescriptions: { genre: { label: 'Genre' }, inStock: { label: 'In stock', toggle: true }, price: { label: 'Price', buckets: [{ min: 0, max: 50, label: 'Under 50' }] } },
};

const CASES: { title: string; state?: Record<string, unknown>; loading?: boolean; node: React.ReactNode }[] = [
  { title: 'Sort, select, none', node: <SortByPanel /> },
  { title: 'Sort, select, chosen', state: { sortBy: 'year', sortAscending: false }, node: <SortByPanel options={[
    { field: 'year', ascending: false, label: 'Newest first' }, { field: 'rating', ascending: false, label: 'Highest rated' }]} /> },
  { title: 'Sort, radios', state: { sortBy: 'rating', sortAscending: false }, node: <SortByPanel control="radio" options={[
    { field: 'year', ascending: false, label: 'Newest first' }, { field: 'rating', ascending: false, label: 'Highest rated' },
    { field: 'title', ascending: true, label: 'A to Z' }]} /> },
  { title: 'Sort, collapsed', node: <SortByPanel startCollapsed /> },
  { title: 'Sort, loading', loading: true, node: <SortByPanel control="radio" /> },
  { title: 'Active filters, panel', state: CHIPS, node: <ActiveFiltersPanel /> },
  { title: 'Active filters, row', state: CHIPS, node: <ActiveFiltersPanel layout="row" title="Filters" clearLabel="Clear" /> },
  { title: 'Active filters, one', state: { filters: { genre: ['Science fiction and fantasy for a long title'] } }, node: <ActiveFiltersPanel /> },
];

function Page() {
  return (
    <div className="grid">
      {CASES.map(c => (
        <section key={c.title} className="case">
          <h2>{c.title}</h2>
          <SearchContext.Provider value={contextFor(c.state ?? {}, c.loading)}>{c.node}</SearchContext.Provider>
        </section>
      ))}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Page />);
