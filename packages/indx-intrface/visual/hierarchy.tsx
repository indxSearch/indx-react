// HierarchicalFilterPanel in the states it draws, for a screenshot (27 Nov 2026). Built by
// visual/shoot.mjs --page=visual/hierarchy.tsx with `recipe` aliased to a module exporting it.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { SearchContext } from '../src/context/SearchContext';
// @ts-expect-error resolved by the build (shoot.mjs), not by TypeScript
import { HierarchicalFilterPanel } from 'recipe';

const noop = () => {};
const FIELDS = ['lvl0', 'lvl1', 'lvl2'];
const facets = {
  lvl0: [{ key: 'Clothing', value: 120 }, { key: 'Shoes', value: 64 }, { key: 'Bags', value: 31 }, { key: 'Jewellery', value: 12 }],
  lvl1: [{ key: 'Clothing > Jackets', value: 48 }, { key: 'Clothing > Shirts', value: 40 }, { key: 'Clothing > Trousers', value: 32 }],
  lvl2: [{ key: 'Clothing > Jackets > Rain jackets', value: 20 }, { key: 'Clothing > Jackets > Down jackets', value: 18 }, { key: 'Clothing > Jackets > Blazers', value: 10 }],
};

function contextFor(filters: Record<string, string[]>, loading = false, facetable = FIELDS) {
  return {
    state: { facets: loading ? null : facets, filters, filterableFields: FIELDS, facetableFields: facetable, query: '' },
    isFetchingInitial: loading, authError: undefined, allowEmptySearch: true, setHierarchy: noop, describeFilter: noop,
  } as any;
}

const CASES: { title: string; ctx: any; props?: Record<string, unknown> }[] = [
  { title: 'Top level', ctx: contextFor({}) },
  { title: 'Two levels open', ctx: contextFor({ lvl0: ['Clothing'], lvl1: ['Clothing > Jackets'] }) },
  { title: 'Limit, by name', ctx: contextFor({}), props: { limit: 2, sortBy: 'name' } },
  { title: 'Loading', ctx: contextFor({}, true) },
  { title: 'A level not facetable', ctx: contextFor({}, false, ['lvl0', 'lvl1']) },
];

function Page() {
  return (
    <div className="grid">
      {CASES.map(c => (
        <section key={c.title} className="case">
          <h2>{c.title}</h2>
          <SearchContext.Provider value={c.ctx}>
            <HierarchicalFilterPanel fields={FIELDS} label="Category" separator=" > " {...c.props} />
          </SearchContext.Provider>
        </section>
      ))}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Page />);
