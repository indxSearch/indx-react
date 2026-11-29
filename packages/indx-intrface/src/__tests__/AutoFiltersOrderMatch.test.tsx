// The order of a list and how its ticks combine (29 Nov 2026): a number listed as values reads in its
// own order, text by count; a field holding one value per record ORs what is ticked, a list field
// ANDs it; each one the page or the owner can set. And a switch folds like any panel.
import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { SearchContext } from '../context/SearchContext';
import type { PlannedFilter } from '../core';

const drawn: Record<string, Record<string, unknown>> = {};
const stand = (name: string) => (props: Record<string, unknown>) => {
  drawn[String(props.field ?? (props.fields as string[])[0])] = { panel: name, ...props };
  return null;
};
vi.mock('../components/RangeFilterPanel', () => ({ RangeFilterPanel: stand('range') }));
vi.mock('../components/ValueFilterPanel', () => ({ ValueFilterPanel: stand('values') }));
vi.mock('../components/BucketFilterPanel', () => ({ BucketFilterPanel: stand('buckets') }));
vi.mock('../components/HierarchicalFilterPanel', () => ({ HierarchicalFilterPanel: stand('hierarchy') }));

const { AutoFilters } = await import('../components/AutoFilters');

const OWNER: PlannedFilter[] = [
  { field: 'decade', kind: 'values', label: 'Decade' },
  { field: 'genres', kind: 'values', label: 'Genres' },
  { field: 'country', kind: 'values', label: 'Country', display: { sort: 'alphabetical', match: 'all', keepOrder: true } },
  { field: 'cat.lvl0', kind: 'hierarchy', label: 'Categories', levels: ['cat.lvl0', 'cat.lvl1'], display: { sort: 'alphabetical' } },
  { field: 'on_sale', kind: 'toggle', label: 'On sale', startCollapsed: true },
  { field: 'actors', kind: 'values', label: 'Cast', valueCount: 26000, display: { shown: 0 } },
];

function show(props: React.ComponentProps<typeof AutoFilters> = {}, state: Record<string, unknown> = {}) {
  const ctx = {
    state: { filterableFields: [], facetableFields: [], fieldTypes: { decade: 'String', genres: 'String', country: 'String' }, listFields: ['genres'], ...state },
    datasetFacets: { decade: [{ key: '2010', value: 9 }, { key: '1990', value: 4 }], genres: [{ key: 'Drama', value: 20 }] },
    datasetFilterPlan: OWNER, isFetchingInitial: false, authError: undefined,
  } as any;
  render(<SearchContext.Provider value={ctx}><AutoFilters {...props} /></SearchContext.Provider>);
}

describe('AutoFilters: order and match', () => {
  beforeEach(() => { for (const k of Object.keys(drawn)) delete drawn[k]; });

  it('a number listed as values in its own order, text by count', () => {
    show();
    expect(drawn.decade).toMatchObject({ sortFacetsBy: 'numeric' });
    expect(drawn.genres).toMatchObject({ sortFacetsBy: 'histogram', preserveBlankFacetStateOrder: false });
  });

  it('one value per record is any, a list field all', () => {
    show();
    expect(drawn.decade).toMatchObject({ match: 'any' });
    expect(drawn.genres).toMatchObject({ match: 'all' });
  });

  it('where the server did not say which fields hold lists, all, as before', () => {
    show({}, { fieldTypes: {}, listFields: [] });
    expect(drawn.decade).toMatchObject({ match: 'all' });
  });

  it('the owner\'s sort, match and kept order, and the page\'s over them', () => {
    show();
    expect(drawn.country).toMatchObject({ sortFacetsBy: 'alphabetical', match: 'all', preserveBlankFacetStateOrder: true });
    expect(drawn['cat.lvl0']).toMatchObject({ sortBy: 'name' });
    show({ display: { decade: { sort: 'count', match: 'all' } }, valueDisplay: { keepOrder: true } });
    expect(drawn.decade).toMatchObject({ sortFacetsBy: 'histogram', match: 'all', preserveBlankFacetStateOrder: true });
  });

  it('a switch folds as the owner set it', () => {
    show();
    expect(drawn.on_sale).toMatchObject({ control: 'toggle', startCollapsed: true });
  });

  it('asks for a field of many values as needed, and lists none of it before typing as set', () => {
    show();
    expect(drawn.actors).toMatchObject({ valuesOnDemand: true, limit: 0 });
    expect(drawn.genres).toMatchObject({ valuesOnDemand: false });
    expect(drawn.decade).toMatchObject({ valuesOnDemand: false });
  });
});
