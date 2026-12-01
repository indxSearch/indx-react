// The breadcrumb (1 Dec 2026): the hierarchy's chosen path as a trail, against the same mock catalogue as
// Hierarchy.test.tsx, in both looks, beside the menu and on its own.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from './mocks/server';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { HierarchicalFilterPanel } from '../neutral/HierarchicalFilterPanel';
import { Breadcrumb as IndxCrumb } from '../components/Breadcrumb';
import { Breadcrumb as NeutralCrumb } from '../neutral/Breadcrumb';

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


const RECIPES = [['indx', IndxCrumb], ['neutral', NeutralCrumb]] as const;

describe.each(RECIPES)('%s recipe', (_recipe, Breadcrumb) => {
  function Results() {
    const { state } = useSearchContext();
    return <ol aria-label="results">{(state.results ?? []).map(r => <li key={r.document.title}>{r.document.title}</li>)}</ol>;
  }
  function Choose({ path }: { path: string[] }) {
    const { setHierarchy } = useSearchContext();
    return <button type="button" onClick={() => setHierarchy!(LEVELS, path)}>go</button>;
  }
  const results = () => within(screen.getByRole('list', { name: 'results' })).queryAllByRole('listitem').map(li => li.textContent);
  const trail = () => screen.queryByRole('navigation', { name: 'Breadcrumb' });
  const steps = () => within(trail()!).queryAllByRole('listitem').map(li => li.textContent);

  it('shows the chosen path, and a step goes back up to it', async () => {
    catalogueServer();
    render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch>
        <Breadcrumb fields={LEVELS} />
        <Choose path={['Clothing', 'Shoes', 'Running']} />
        <Results />
      </SearchProvider>,
    );
    await waitFor(() => expect(results()).toHaveLength(6));
    expect(trail()).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'go' }));
    await waitFor(() => expect(results()).toHaveLength(2));
    expect(steps()).toEqual(['All', 'Clothing', 'Shoes', 'Running']);
    // Where the list is now is not a button.
    expect(within(trail()!).queryByRole('button', { name: 'Running' })).toBeNull();
    expect(within(trail()!).getByText('Running').closest('[aria-current="page"]')).toBeTruthy();

    fireEvent.click(within(trail()!).getByRole('button', { name: 'Clothing' }));
    await waitFor(() => expect(results()).toHaveLength(4));
    expect(steps()).toEqual(['All', 'Clothing']);

    fireEvent.click(within(trail()!).getByRole('button', { name: 'All' }));
    await waitFor(() => expect(results()).toHaveLength(6));
    expect(trail()).toBeNull();
  });

  it('follows the menu, keeps its place with showEmpty, and shows the last part of a whole path', async () => {
    catalogueServer();
    render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch>
        <Breadcrumb fields={LEVELS} rootLabel="Everything" showEmpty separator=" > " />
        <HierarchicalFilterPanel label="Category" fields={LEVELS} />
        <Results />
      </SearchProvider>,
    );
    await waitFor(() => expect(results()).toHaveLength(6));
    expect(steps()).toEqual(['Everything']);
    fireEvent.click(screen.getByRole('button', { name: /^Outdoor/ }));
    await waitFor(() => expect(results()).toHaveLength(2));
    expect(steps()).toEqual(['Everything', 'Outdoor']);
  });
});
