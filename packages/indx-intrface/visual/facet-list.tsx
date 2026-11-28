// The facet list in every state it draws, on one page, for a screenshot (27 Nov 2026). Built by
// visual/shoot.mjs with `recipe` aliased to the panel being pictured, so the same page shows today's
// panel, the Indx recipe and the neutral recipe. No server: each panel gets a search context of its own,
// written by hand, so what is pictured is the drawing alone.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { SearchContext } from '../src/context/SearchContext';
// @ts-expect-error resolved by the build (shoot.mjs), not by TypeScript
import { ValueFilterPanel } from 'recipe';

const GENRES = ['Drama', 'Comedy', 'Thriller', 'Action', 'Romance', 'Crime', 'Horror', 'Documentary',
  'Animation', 'Family', 'Fantasy', 'Science fiction', 'Western'];
const counts = [412, 388, 251, 240, 198, 160, 122, 97, 85, 61, 44, 12, 3];
const genres = GENRES.map((key, i) => ({ key, value: counts[i] }));
const many = Array.from({ length: 60 }, (_, i) => ({ key: `Actor ${String(i + 1).padStart(2, '0')}`, value: 60 - i }));

interface Case {
  title: string;
  props: Record<string, unknown>;
  facets?: Record<string, unknown>;
  filters?: Record<string, string[]>;
  loading?: boolean;
  notFacetable?: boolean;
}

const CASES: Case[] = [
  { title: 'Checkbox list, show more', props: { field: 'genre', label: 'Genre' }, filters: { genre: ['Comedy'] } },
  { title: 'Kept values, zero counts', props: { field: 'genre', label: 'Genre', preserveBlankFacetState: true },
    facets: { genre: [...genres.slice(0, 3), { key: 'Opera', value: 0 }, { key: 'Musical', value: 0 }] } },
  { title: 'Radio', props: { field: 'genre', label: 'Genre', control: 'radio', limit: 4 }, filters: { genre: ['Drama'] } },
  { title: 'Buttons, list', props: { field: 'genre', label: 'Genre', control: 'button', limit: 4 }, filters: { genre: ['Thriller'] } },
  { title: 'Buttons, grid', props: { field: 'genre', label: 'Genre', control: 'button', layout: 'grid', limit: 8 }, filters: { genre: ['Action'] } },
  { title: 'Toggle, on', props: { field: 'inStock', label: 'In stock', control: 'toggle' },
    facets: { inStock: [{ key: 'true', value: 42 }, { key: 'false', value: 8 }] }, filters: { inStock: ['true'] } },
  { title: 'Searchable', props: { field: 'actor', label: 'Actor', searchable: true, limit: 5 }, facets: { actor: many } },
  { title: 'Collapsed', props: { field: 'genre', label: 'Genre', startCollapsed: true } },
  { title: 'Active panel', props: { field: 'genre', label: 'Genre', showActivePanel: true, limit: 4, showCount: false }, filters: { genre: ['Crime'] } },
  { title: 'Loading', props: { field: 'genre', label: 'Genre' }, loading: true },
  { title: 'Field not facetable', props: { field: 'genre', label: 'Genre' }, notFacetable: true },
];

function contextFor(c: Case) {
  const fields = ['genre', 'inStock', 'actor'];
  const value = {
    state: {
      facets: c.loading ? null : (c.facets ?? { genre: genres }),
      filterableFields: fields,
      facetableFields: c.notFacetable ? [] : fields,
      filters: c.filters ?? {},
      query: '',
    },
    isFetchingInitial: !!c.loading,
    allowEmptySearch: true,
    toggleFilter: () => {},
    setValueMatch: () => {},
    searchFacetValues: undefined,
    describeFilter: () => {},
    authError: undefined,
  };
  return value as any;
}

function Page() {
  return (
    <div className="grid">
      {CASES.map(c => (
        <section key={c.title} className="case">
          <h2>{c.title}</h2>
          <SearchContext.Provider value={contextFor(c)}>
            <ValueFilterPanel {...c.props} />
          </SearchContext.Provider>
        </section>
      ))}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Page />);
