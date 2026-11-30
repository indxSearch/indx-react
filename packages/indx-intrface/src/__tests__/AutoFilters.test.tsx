// Filters planned from the dataset (26 Nov 2026): planFilters' rules, the names made from field
// names, and AutoFilters drawing the plan, which stays when a search comes back without facets.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from './mocks/server';
import { planFilters, fieldLabel, type FilterPlanDataset } from '../core';
import { SearchProvider, useSearchContext, type SearchContextType } from '../context/SearchContext';
import { AutoFilters } from '../components/AutoFilters';

const values = (...keys: string[]) => keys.map((key, i) => ({ key, value: 10 - i }));
const many = (n: number, prefix: string) => Array.from({ length: n }, (_, i) => ({ key: `${prefix}${i}`, value: 1 }));

const DATASET: FilterPlanDataset = {
  filterableFields: ['title', 'type1', 'generation', 'base_total', 'isLegendary', 'only', 'lvl0', 'lvl1', 'notFacetable'],
  facetableFields: ['title', 'type1', 'generation', 'base_total', 'isLegendary', 'only', 'lvl0', 'lvl1', 'notFilterable'],
  fieldTypes: { title: 'String', type1: 'String', generation: 'Number', base_total: 'Number', isLegendary: 'Boolean', only: 'String', lvl0: 'String', lvl1: 'String' },
  facets: {
    title: many(800, 'Pokémon '),
    type1: values('water', 'fire', 'grass'),
    generation: values('1', '2', '3', '4', '5', '6', '7'),
    base_total: many(200, '').map((v, i) => ({ ...v, key: String(180 + i * 3) })),
    isLegendary: values('false', 'true'),
    only: values('one'),
    lvl0: values('Clothing', 'Outdoor'),
    lvl1: values('Shoes', 'Hats', 'Camping'),
  },
};

describe('planFilters', () => {
  it('chooses a panel per field from the dataset, in its order, and leaves out what cannot be a filter', () => {
    expect(planFilters(DATASET).map(f => [f.field, f.kind, f.label])).toEqual([
      // title: 800 values, a title, not a filter. only: one value. notFacetable/notFilterable: one role short.
      ['type1', 'values', 'Type 1'],
      ['generation', 'values', 'Generation'], // a number with seven values is a list
      ['base_total', 'range', 'Base total'],
      ['isLegendary', 'toggle', 'Is legendary'],
      ['lvl0', 'values', 'Lvl 0'],
      ['lvl1', 'values', 'Lvl 1'],
    ]);
  });

  it('takes the page\'s fields, order, names, kinds and category menu', () => {
    const plan = planFilters(DATASET, {
      fields: ['base_total', 'title', 'type1', 'notFacetable'],
      labels: { type1: 'Type', base_total: 'Total' },
      kinds: { base_total: 'values' },
      hierarchy: ['lvl0', 'lvl1'],
    });
    expect(plan.map(f => [f.field, f.kind, f.label])).toEqual([
      ['lvl0', 'hierarchy', 'Categories'],
      ['base_total', 'values', 'Total'],
      // Asked for: kept, its 800 values or not. A field that cannot filter is still left out.
      ['title', 'values', 'Title'],
      ['type1', 'values', 'Type'],
    ]);
    expect(plan[0].levels).toEqual(['lvl0', 'lvl1']);
    expect(planFilters(DATASET, { exclude: ['type1', 'base_total'] }).map(f => f.field)).not.toContain('type1');
  });

  it('leaves nothing out when the start\'s search gave no values', () => {
    const plan = planFilters({ ...DATASET, facets: {} });
    expect(plan.map(f => [f.field, f.kind])).toEqual([
      ['title', 'values'], ['type1', 'values'], ['generation', 'range'], ['base_total', 'range'],
      ['isLegendary', 'toggle'], ['only', 'values'], ['lvl0', 'values'], ['lvl1', 'values'],
    ]);
  });

  it('a number with up to 20 values is a list (decades), with more a range (years)', () => {
    const numbers = (n: number) => Array.from({ length: n }, (_, i) => ({ key: String(1900 + i * 10), value: 1 }));
    const plan = planFilters({
      filterableFields: ['decade', 'year'], facetableFields: ['decade', 'year'],
      fieldTypes: { decade: 'Number', year: 'Number' }, facets: { decade: numbers(13), year: numbers(21) },
    });
    expect(plan.map(f => [f.field, f.kind])).toEqual([['decade', 'values'], ['year', 'range']]);
  });

  it('makes names from field names', () => {
    expect(fieldLabel('base_total')).toBe('Base total');
    expect(fieldLabel('isLegendary')).toBe('Is legendary');
    expect(fieldLabel('type1')).toBe('Type 1');
    expect(fieldLabel('productID')).toBe('Product ID');
    expect(fieldLabel('ISBN')).toBe('ISBN');
    expect(fieldLabel('Lev.kat1')).toBe('Lev kat 1');
    expect(fieldLabel('release-year')).toBe('Release year');
  });
});

describe('AutoFilters', () => {
  const DS = 'http://localhost/api/teams/team/datasets/test';
  const FACETS = {
    colour: [{ key: 'red', value: 3 }, { key: 'blue', value: 2 }],
    in_stock: [{ key: 'true', value: 4 }, { key: 'false', value: 1 }],
    sku: many(300, 'SKU-'),
  };

  function serve(searchFacets: () => object, plan?: object[]) {
    let searches = 0;
    if (plan) server.use(http.get(`${DS}/filter-setup`, () => HttpResponse.json(plan)));
    server.use(
      // As many records as the facets count, so colour is on every record and always shown (30 Nov 2026).
      http.get(`${DS}/status`, () => HttpResponse.json({ systemState: 'Ready', documentCount: 5 })),
      http.get(`${DS}/fields/filterable`, () => HttpResponse.json(['colour', 'in_stock', 'sku'])),
      http.get(`${DS}/fields/facetable`, () => HttpResponse.json(['colour', 'in_stock', 'sku'])),
      http.get(`${DS}/fields/configuration`, () => HttpResponse.json([
        { fieldName: 'colour', fieldType: 'String' }, { fieldName: 'in_stock', fieldType: 'Boolean' }, { fieldName: 'sku', fieldType: 'String' },
      ])),
      http.post(`${DS}/search`, async ({ request }) => {
        const body = await request.json() as any;
        // The start's blank search (no rows) gives the dataset's values; the page's searches what the test says.
        const facets = body.maxNumberOfRecordsToReturn === 0 ? FACETS : (searches++, searchFacets());
        return HttpResponse.json({ records: [{ documentKey: 1, score: 1 }], documents: [{ title: 'One' }], facets, count: 1, isFallback: false });
      }),
    );
  }

  let ctx: SearchContextType;
  const Grab = () => { ctx = useSearchContext(); return null; };
  const renderAuto = () => render(
    <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch>
      <Grab />
      <AutoFilters labels={{ in_stock: 'In stock' }} />
    </SearchProvider>,
  );

  it('draws a panel per planned field, named, and names the chips the same way', async () => {
    serve(() => FACETS);
    renderAuto();
    await waitFor(() => expect(screen.getByText('Colour')).toBeTruthy());
    expect(screen.getByText('In stock')).toBeTruthy();
    // The SKUs are too many to be a filter.
    expect(screen.queryByText('Sku')).toBeNull();
    await waitFor(() => expect(ctx.state.filterDescriptions?.colour?.label).toBe('Colour'));
  });

  it('shows the owner\'s filters from the console, in their order, names and panels', async () => {
    serve(() => FACETS, [
      { field: 'in_stock', kind: 'toggle', label: 'Available now' },
      { field: 'colour', kind: 'buttons', label: 'Colour of it', valueCount: 2 },
    ]);
    render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch>
        <Grab />
        <AutoFilters labels={{ in_stock: 'In stock' }} />
      </SearchProvider>,
    );
    await waitFor(() => expect(screen.getByText('Colour of it')).toBeTruthy());
    // The page's own name wins over the owner's.
    expect(screen.getByText('In stock')).toBeTruthy();
    expect(screen.queryByText('Available now')).toBeNull();
    // Buttons, in the owner's order: the switch first.
    expect(screen.getByRole('button', { name: /red/ })).toBeTruthy();
    const text = document.body.textContent ?? '';
    expect(text.indexOf('In stock')).toBeLessThan(text.indexOf('Colour of it'));
  });

  it('starts the panels named in startCollapsed collapsed, or every panel with true', async () => {
    serve(() => FACETS);
    const expanded = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}:`) }).getAttribute('aria-expanded');
    const { unmount } = render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch>
        <AutoFilters startCollapsed={['colour']} />
      </SearchProvider>,
    );
    await waitFor(() => expect(screen.getByText('Colour')).toBeTruthy());
    expect(expanded('Colour')).toBe('false');
    expect(screen.queryByText('red')).toBeNull();
    unmount();

    render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch>
        <AutoFilters startCollapsed />
      </SearchProvider>,
    );
    await waitFor(() => expect(screen.getByText('Colour')).toBeTruthy());
    expect(expanded('Colour')).toBe('false');
  });

  it('keeps its panels when a search comes back without facets, with the dataset\'s values', async () => {
    serve(() => ({}));
    renderAuto();
    await waitFor(() => expect(screen.getByText('Colour')).toBeTruthy());
    await waitFor(() => expect(ctx.state.results).toHaveLength(1));
    expect(screen.getByText('red')).toBeTruthy();
    expect(screen.getByText('blue')).toBeTruthy();
  });
});
