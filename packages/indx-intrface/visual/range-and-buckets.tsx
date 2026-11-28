// RangeFilterPanel and BucketFilterPanel in the states they draw, for a screenshot (27 Nov 2026). Built
// by visual/shoot.mjs --page=visual/range-and-buckets.tsx with `recipe` aliased to a module exporting both.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { SearchContext } from '../src/context/SearchContext';
// @ts-expect-error resolved by the build (shoot.mjs), not by TypeScript
import { RangeFilterPanel, BucketFilterPanel } from 'recipe';

const noop = () => {};
// Release years 1950 to 2024, more of them recently, as the film catalogue has.
const years = Array.from({ length: 75 }, (_, i) => ({ key: String(1950 + i), value: Math.round(4 + i * i / 40 + (i % 7) * 3) }));
const ratings = [2.1, 3.4, 4.8, 5.2, 5.9, 6.1, 6.4, 6.8, 7.0, 7.3, 7.7, 8.1, 8.6, 9.2].map((v, i) => ({ key: String(v), value: 5 + (i % 5) * 7 }));

function contextFor(state: Record<string, unknown>, loading = false) {
  return {
    state: {
      facets: { year: years, rating: ratings, single: [{ key: '2020', value: 12 }] },
      filterableFields: ['year', 'rating', 'single'], facetableFields: ['year', 'rating', 'single'],
      rangeFilters: {}, bucketFilters: {}, query: '', facetDebounceDelayMillis: 0,
      rangeBounds: { year: { min: 1950, max: 2024 }, rating: { min: 2.1, max: 9.2 }, single: { min: 2020, max: 2020 } },
      facetStats: { year: { min: 1950, max: 2024 }, rating: { min: 2.1, max: 9.2 }, single: { min: 2020, max: 2020 } },
      ...state,
    },
    isFetchingInitial: loading, allowEmptySearch: true, authError: undefined,
    setRangeFilter: noop, resetRangeFilter: noop, toggleBucketFilter: noop, describeFilter: noop,
  } as any;
}

const RATING = [
  { label: '8 and up', min: 8 }, { label: '7 - 8', min: 7, max: 7.9999 },
  { label: '6 - 7', min: 6, max: 6.9999 }, { label: 'Below 6', max: 5.9999 },
];

const CASES: { title: string; state?: Record<string, unknown>; loading?: boolean; node: React.ReactNode }[] = [
  { title: 'Range, slider and histogram', node: <RangeFilterPanel label="Release year" field="year" control="slider" showHistogram /> },
  { title: 'Range, a filter on', state: { rangeFilters: { year: { min: 1990, max: 1999 } } },
    node: <RangeFilterPanel label="Release year" field="year" control="slider" showHistogram showActivePanel /> },
  { title: 'Range, narrowed by others', state: { facetStats: { year: { min: 1975, max: 2010 } } },
    node: <RangeFilterPanel label="Release year" field="year" control="slider" showHistogram /> },
  { title: 'Range, inputs only', node: <RangeFilterPanel label="Rating" field="rating" /> },
  { title: 'Range, one value', node: <RangeFilterPanel label="Year" field="single" control="slider" /> },
  { title: 'Range, loading', loading: true, node: <RangeFilterPanel label="Release year" field="year" control="slider" showHistogram /> },
  { title: 'Buckets, checkboxes', state: { bucketFilters: { rating: [{ min: 8, max: 9.2 }] } },
    node: <BucketFilterPanel label="Rating" field="rating" buckets={RATING} showEmpty /> },
  { title: 'Buckets, buttons in a grid', node: <BucketFilterPanel label="Rating" field="rating" control="button" layout="grid" buckets={RATING} /> },
  { title: 'Buckets, radio, width', state: { bucketFilters: { year: [{ min: 1980, max: 1989 }] } },
    node: <BucketFilterPanel label="Decade" field="year" control="radio" width={10} limit={4} /> },
  { title: 'Buckets, loading', loading: true, node: <BucketFilterPanel label="Rating" field="rating" buckets={RATING} /> },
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
