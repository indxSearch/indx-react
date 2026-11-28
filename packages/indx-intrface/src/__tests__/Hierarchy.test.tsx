// The hierarchical menu (25 Nov 2026): the core's setHierarchy and HierarchicalFilterPanel against a
// mock server that filters a small catalogue for real, so the counts follow the filters as Indx's do.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from './mocks/server';
import { createSearch } from '../core';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { HierarchicalFilterPanel as IndxPanel } from '../components/HierarchicalFilterPanel';
import { HierarchicalFilterPanel as NeutralPanel } from '../neutral/HierarchicalFilterPanel';
import { ActiveFiltersPanel } from '../components/ActiveFiltersPanel';

const DS = 'http://localhost/api/teams/team/datasets/test';
const LEVELS = ['lvl0', 'lvl1', 'lvl2'];

const CATALOGUE = [
  { title: 'Trail runner', lvl0: 'Clothing', lvl1: 'Shoes', lvl2: 'Running' },
  { title: 'Road runner', lvl0: 'Clothing', lvl1: 'Shoes', lvl2: 'Running' },
  { title: 'Hiking boot', lvl0: 'Clothing', lvl1: 'Shoes', lvl2: 'Hiking' },
  { title: 'Wool hat', lvl0: 'Clothing', lvl1: 'Hats', lvl2: 'Winter' },
  { title: 'Tent', lvl0: 'Outdoor', lvl1: 'Camping', lvl2: 'Tents' },
  { title: 'Stove', lvl0: 'Outdoor', lvl1: 'Camping', lvl2: 'Cooking' },
];

/** The searches sent: each one's filter as field=value conditions, and whether it asked for rows. */
function catalogueServer() {
  const sent: { conditions: string[]; rows: number }[] = [];
  server.use(
    http.get(`${DS}/fields/filterable`, () => HttpResponse.json(LEVELS)),
    http.get(`${DS}/fields/facetable`, () => HttpResponse.json(LEVELS)),
    http.get(`${DS}/fields/configuration`, () => HttpResponse.json(LEVELS.map(f => ({ fieldName: f, fieldType: 'String' })))),
    http.post(`${DS}/search`, async ({ request }) => {
      const body = await request.json() as any;
      const conditions: string[] = body.filter?.hashString?.match(/[\w.]+=[^()]+?(?= AND |\)|$)/g) ?? [];
      const held = CATALOGUE.filter(r => conditions.every(c => { const [f, v] = c.split('='); return (r as any)[f] === v; }));
      sent.push({ conditions, rows: body.maxNumberOfRecordsToReturn });
      const facets: Record<string, { key: string; value: number }[]> = {};
      for (const f of LEVELS) {
        const counts = new Map<string, number>();
        for (const r of held) counts.set((r as any)[f], (counts.get((r as any)[f]) ?? 0) + 1);
        facets[f] = [...counts].map(([key, value]) => ({ key, value }));
      }
      const rows = held.slice(0, body.maxNumberOfRecordsToReturn);
      return HttpResponse.json({
        records: rows.map((_, i) => ({ documentKey: i + 1, score: 1 })),
        documents: rows,
        facets,
        count: held.length,
        isFallback: false,
      });
    }),
  );
  return sent;
}

const keys = (facet: { key: string }[] | undefined) => (facet ?? []).map(v => v.key).sort();

describe('setHierarchy in the core', () => {
  it('filters to the path and keeps each chosen level\'s siblings', async () => {
    const sent = catalogueServer();
    const search = createSearch({ url: 'http://localhost', team: 'team', dataset: 'test', preAuthenticatedToken: 't', allowEmptySearch: true });
    search.start();
    await waitFor(() => expect(search.getSnapshot().state.results).not.toBeNull());

    sent.length = 0;
    search.setHierarchy(LEVELS, ['Clothing', 'Shoes']);
    await waitFor(() => expect(search.getSnapshot().state.results).toHaveLength(3));
    const { state } = search.getSnapshot();

    // The list: Clothing > Shoes only.
    expect(state.filters).toEqual({ lvl0: ['Clothing'], lvl1: ['Shoes'] });
    // One search for the list, one per chosen level for its siblings, each leaving that level and
    // the ones below it out.
    expect(sent.map(s => s.conditions.sort().join(' & ')).sort()).toEqual(['', 'lvl0=Clothing', 'lvl0=Clothing & lvl1=Shoes']);
    // Every top category, Shoes' siblings under Clothing, and Shoes' own children.
    expect(keys(state.facets.lvl0)).toEqual(['Clothing', 'Outdoor']);
    expect(keys(state.facets.lvl1)).toEqual(['Hats', 'Shoes']);
    expect(keys(state.facets.lvl2)).toEqual(['Hiking', 'Running']);
  });

  it('a shorter path clears the levels below, and an empty one the whole hierarchy', async () => {
    catalogueServer();
    const search = createSearch({ url: 'http://localhost', team: 'team', dataset: 'test', preAuthenticatedToken: 't', allowEmptySearch: true });
    search.start();
    await waitFor(() => expect(search.getSnapshot().state.results).not.toBeNull());
    search.setHierarchy(LEVELS, ['Clothing', 'Shoes', 'Running']);
    await waitFor(() => expect(search.getSnapshot().state.results).toHaveLength(2));
    search.setHierarchy(LEVELS, ['Clothing']);
    await waitFor(() => expect(search.getSnapshot().state.results).toHaveLength(4));
    expect(search.getSnapshot().state.filters).toEqual({ lvl0: ['Clothing'] });
    search.setHierarchy(LEVELS, []);
    await waitFor(() => expect(search.getSnapshot().state.results).toHaveLength(6));
    expect(search.getSnapshot().state.filters).toEqual({});
  });

  it('taking a level away takes the levels below it', async () => {
    catalogueServer();
    const search = createSearch({ url: 'http://localhost', team: 'team', dataset: 'test', preAuthenticatedToken: 't', allowEmptySearch: true });
    search.start();
    await waitFor(() => expect(search.getSnapshot().state.results).not.toBeNull());
    search.setHierarchy(LEVELS, ['Clothing', 'Shoes', 'Running']);
    await waitFor(() => expect(search.getSnapshot().state.results).toHaveLength(2));
    search.resetSingleFilter('lvl1', 'Shoes');
    await waitFor(() => expect(search.getSnapshot().state.results).toHaveLength(4));
    expect(search.getSnapshot().state.filters).toEqual({ lvl0: ['Clothing'] });
  });
});

// Both looks pass every test below: one behaviour, two looks (27 Nov 2026).
const RECIPES = [['indx', IndxPanel], ['neutral', NeutralPanel]] as const;

describe.each(RECIPES)('%s recipe', (_recipe, HierarchicalFilterPanel) => {
describe('HierarchicalFilterPanel', () => {
  function Results() {
    const { state } = useSearchContext();
    return <ol aria-label="results">{(state.results ?? []).map(r => <li key={r.document.title}>{r.document.title}</li>)}</ol>;
  }
  function renderMenu(props: Partial<React.ComponentProps<typeof HierarchicalFilterPanel>> = {}) {
    catalogueServer();
    return render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch>
        <HierarchicalFilterPanel label="Category" fields={LEVELS} {...props} />
        <ActiveFiltersPanel />
        <Results />
      </SearchProvider>,
    );
  }
  const results = () => within(screen.getByRole('list', { name: 'results' })).queryAllByRole('listitem').map(li => li.textContent);
  const item = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });

  it('opens a category onto its children, goes back up on a second click, and filters the list', async () => {
    renderMenu();
    await waitFor(() => expect(results()).toHaveLength(6));
    expect(screen.queryByRole('button', { name: /^Shoes/ })).toBeNull();

    fireEvent.click(item('Clothing'));
    await waitFor(() => expect(results()).toHaveLength(4));
    expect(item('Clothing').getAttribute('aria-current')).toBe('true');
    expect(item('Clothing').getAttribute('aria-expanded')).toBe('true');
    // The sibling stays to move sideways to.
    expect(item('Outdoor')).toBeTruthy();
    expect(item('Shoes').textContent).toContain('3');

    fireEvent.click(item('Shoes'));
    await waitFor(() => expect(results()).toEqual(['Trail runner', 'Road runner', 'Hiking boot']));
    expect(item('Hats')).toBeTruthy();
    expect(item('Running').textContent).toContain('2');

    fireEvent.click(item('Shoes'));
    await waitFor(() => expect(results()).toHaveLength(4));
    expect(screen.queryByRole('button', { name: /^Running/ })).toBeNull();
  });

  it('moves sideways at the top', async () => {
    renderMenu();
    await waitFor(() => expect(results()).toHaveLength(6));
    fireEvent.click(item('Clothing'));
    await waitFor(() => expect(results()).toHaveLength(4));
    fireEvent.click(item('Outdoor'));
    await waitFor(() => expect(results()).toEqual(['Tent', 'Stove']));
    expect(item('Camping')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Shoes/ })).toBeNull();
  });

  it('shows the last part of a whole path', async () => {
    catalogueServer();
    server.use(http.post(`${DS}/search`, () => HttpResponse.json({
      records: [], documents: [], count: 0, isFallback: false,
      facets: { lvl0: [{ key: 'Clothing', value: 4 }], lvl1: [{ key: 'Clothing > Shoes', value: 3 }], lvl2: [] },
    })));
    render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch>
        <HierarchicalFilterPanel label="Category" fields={LEVELS} separator=" > " />
      </SearchProvider>,
    );
    await waitFor(() => item('Clothing'));
    fireEvent.click(item('Clothing'));
    await waitFor(() => expect(screen.getByRole('button', { name: /^Shoes/ }).getAttribute('title')).toBe('Clothing > Shoes'));
  });

  it('says which level is not set up', async () => {
    catalogueServer();
    server.use(http.get(`${DS}/fields/facetable`, () => HttpResponse.json(['lvl0', 'lvl1'])));
    render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch>
        <HierarchicalFilterPanel label="Category" fields={LEVELS} />
      </SearchProvider>,
    );
    await waitFor(() => expect(screen.getByText(/lvl2/)).toBeTruthy());
  });
});
});
