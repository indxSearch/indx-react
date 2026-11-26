// The search in the page's address (26 Nov 2026): the query string both ways, applyRoute in the core,
// connectRouting against jsdom's history, and SearchProvider's routing prop.
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from './mocks/server';
import { createSearch, connectRouting, routeFromParams, routeToParams, routeOf } from '../core';
import { SearchProvider, useSearchContext } from '../context/SearchContext';

const DS = 'http://localhost/api/teams/team/datasets/test';
const ITEMS = Array.from({ length: 23 }, (_, i) => ({ title: `Item ${i + 1}`, colour: i % 2 ? 'red' : 'blue' }));

/** The searches sent, and an answer that pages ITEMS (or what the colour filter leaves of them). */
function routeServer() {
  const sent: { offset?: number; facets: boolean; text: string; colour?: string; sortBy?: string; sortAscending?: boolean }[] = [];
  server.use(
    http.get(`${DS}/fields/filterable`, () => HttpResponse.json(['colour'])),
    http.get(`${DS}/fields/facetable`, () => HttpResponse.json(['colour'])),
    http.get(`${DS}/fields/sortable`, () => HttpResponse.json(['colour'])),
    http.get(`${DS}/fields/configuration`, () => HttpResponse.json([{ fieldName: 'colour', fieldType: 'String' }])),
    http.post(`${DS}/search`, async ({ request }) => {
      const body = await request.json() as any;
      const colour = body.filter?.hashString?.match(/colour=(\w+)/)?.[1];
      const held = ITEMS.filter(r => !colour || r.colour === colour);
      // Initialisation's own search, for the dataset's facets, asks for no rows: not the page's.
      if (body.maxNumberOfRecordsToReturn > 0) sent.push({ offset: body.offset, facets: body.enableFacets, text: body.text, colour, sortBy: body.sortBy, sortAscending: body.sortAscending });
      const from = body.offset ?? 0;
      const rows = held.slice(from, from + body.maxNumberOfRecordsToReturn);
      return HttpResponse.json({
        records: rows.map((_, i) => ({ documentKey: from + i + 1, score: 1 })),
        documents: rows,
        facets: { colour: [{ key: 'red', value: 11 }, { key: 'blue', value: 12 }] },
        count: held.length,
        isFallback: false,
      });
    }),
  );
  return sent;
}

const make = () => createSearch({ url: 'http://localhost', team: 'team', dataset: 'test', preAuthenticatedToken: 't', allowEmptySearch: true, maxResults: 10 });
const titles = (search: ReturnType<typeof make>) => (search.getSnapshot().state.results ?? []).map(r => r.document.title);
const address = () => decodeURIComponent(window.location.search);
const go = (search: string) => window.history.replaceState(null, '', `/shop${search}`);

// Every connection is stopped after its test, so a failing one cannot answer the next one's popstate.
const stops: (() => void)[] = [];
const connect = (search: ReturnType<typeof make>) => { const stop = connectRouting(search); stops.push(stop); return stop; };
afterEach(() => { stops.splice(0).forEach(stop => stop()); go(''); });

describe('the query string', () => {
  it('reads back what it writes', () => {
    const route = {
      query: 'pika chu & co',
      filters: { 'Lev.kat1': ['Frukt & grønt', 'Meieri'], type1: ['water'] },
      ranges: { base_total: { min: 300, max: 600 }, temp: { min: -5, max: -1.5 } },
      buckets: { price: [{ min: 0, max: 50 }, { min: 100, max: 200 }] },
      sort: { field: 'attack', ascending: false },
      page: 3,
      perPage: 50,
    };
    const text = routeToParams(route).toString();
    expect(routeFromParams(new URLSearchParams(text))).toEqual(route);
    expect(decodeURIComponent(text.replace(/\+/g, ' '))).toContain('f.Lev.kat1=Frukt & grønt');
    expect(text).toContain('sort=-attack');
    expect(text).toContain('r.temp=-5..-1.5');
    expect(text).toContain('per=50');
  });

  it('leaves out what it cannot read, and parameters that are not its own', () => {
    expect(routeFromParams(new URLSearchParams('q=&page=x&per=0&r.a=5&r.b=9..1&b.c=..&sort=&utm_source=mail&fq=1'))).toEqual({});
    expect(routeFromParams(new URLSearchParams('page=1&per=100000'))).toEqual({});
  });

  it('a prefix keeps two searches apart', () => {
    const params = routeToParams({ query: 'a', filters: { x: ['1'] } }, 's1.');
    expect(params.toString()).toBe('s1.q=a&s1.f.x=1');
    expect(routeFromParams(new URLSearchParams(`${params}&q=b`), 's1.')).toEqual({ query: 'a', filters: { x: ['1'] } });
  });
});

describe('applyRoute in the core', () => {
  it('a route set before the start is the first search, on its page', async () => {
    const sent = routeServer();
    const search = make();
    search.applyRoute({ filters: { colour: ['red'] }, sort: { field: 'colour', ascending: false }, page: 2 });
    search.start();
    await waitFor(() => expect(titles(search)[0]).toBe('Item 22'));
    expect(sent).toEqual([{ offset: 10, facets: true, text: '', colour: 'red', sortBy: 'colour', sortAscending: false }]);
    expect(search.getSnapshot().state.page).toBe(2);
  });

  it('a route with new filters keeps its page, and the same route again sends nothing', async () => {
    const sent = routeServer();
    const search = make();
    search.start();
    await waitFor(() => expect(titles(search)).toHaveLength(10));
    sent.length = 0;
    search.applyRoute({ filters: { colour: ['red'] }, page: 2 });
    await waitFor(() => expect(titles(search)[0]).toBe('Item 22'));
    expect(sent.every(s => s.offset === 10 && s.colour === 'red')).toBe(true);

    sent.length = 0;
    search.applyRoute({ filters: { colour: ['red'] }, page: 2 });
    await new Promise(r => setTimeout(r, 30));
    expect(sent).toEqual([]);

    // Back to a route with nothing: every part cleared, the first page.
    search.applyRoute({});
    await waitFor(() => expect(titles(search)[0]).toBe('Item 1'));
    expect(routeOf(search.getSnapshot().state)).toEqual({});
  });
});

describe('connectRouting', () => {
  it('starts from the address and writes each change to it, keeping the page\'s own parameters', async () => {
    const sent = routeServer();
    go('?utm_source=mail&f.colour=red&page=2');
    const search = make();
    const stop = connect(search);
    search.start();
    await waitFor(() => expect(titles(search)[0]).toBe('Item 22'));
    expect(sent).toHaveLength(1);

    search.setPage(1);
    await waitFor(() => expect(titles(search)[0]).toBe('Item 2'));
    expect(address()).toBe('?utm_source=mail&f.colour=red');

    search.setSort('colour', false);
    expect(address()).toBe('?utm_source=mail&f.colour=red&sort=-colour');
    search.resetFilters();
    expect(address()).toBe('?utm_source=mail&sort=-colour');
    stop();
    search.setPage(2);
    expect(address()).toBe('?utm_source=mail&sort=-colour');
  });

  it('a filter is a step Back goes to; typing is one step, not one per letter', async () => {
    routeServer();
    const search = make();
    const stop = connect(search);
    search.start();
    await waitFor(() => expect(titles(search)).toHaveLength(10));
    const start = window.history.length;

    search.toggleFilter('colour', 'red');
    expect(window.history.length).toBe(start + 1);
    for (const text of ['i', 'it', 'ite', 'item']) search.setQuery(text);
    expect(window.history.length).toBe(start + 2);
    expect(address()).toBe('?q=item');
    search.setPage(2);
    expect(window.history.length).toBe(start + 3);
    stop();
  });

  it('Back and Forward put the search the address holds', async () => {
    const sent = routeServer();
    const search = make();
    const stop = connect(search);
    search.start();
    await waitFor(() => expect(titles(search)).toHaveLength(10));
    search.toggleFilter('colour', 'red');
    await waitFor(() => expect(titles(search)[0]).toBe('Item 2'));
    search.setPage(2);
    await waitFor(() => expect(titles(search)[0]).toBe('Item 22'));

    sent.length = 0;
    // As the browser does on Back: the address moves, then popstate.
    go('?f.colour=red');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await waitFor(() => expect(titles(search)[0]).toBe('Item 2'));
    // A page alone is the records only, and moving through history writes nothing back.
    expect(sent).toEqual([{ offset: undefined, facets: true, text: '', colour: 'red', sortBy: undefined, sortAscending: undefined }]);
    expect(address()).toBe('?f.colour=red');

    go('');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await waitFor(() => expect(titles(search)[0]).toBe('Item 1'));
    expect(search.getSnapshot().state.filters).toEqual({});
    stop();
  });
});

describe('the page size in the address', () => {
  it('is written when the visitor chooses one, and read back on Back', async () => {
    const sent = routeServer();
    go('?per=5');
    const search = make();
    connect(search);
    search.start();
    await waitFor(() => expect(titles(search)).toHaveLength(5));
    expect(sent[0]).toMatchObject({ offset: undefined });
    expect(search.getSnapshot().state.pageSize).toBe(5);

    search.setSearchSettings({ maxNumberOfRecordsToReturn: 10 });
    expect(address()).toBe('');
    await waitFor(() => expect(titles(search)).toHaveLength(10));

    go('?per=5&page=2');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await waitFor(() => expect(titles(search)[0]).toBe('Item 6'));
    expect(titles(search)).toHaveLength(5);
  });
});

describe('SearchProvider routing', () => {
  function Results() {
    const { state } = useSearchContext();
    return <ol aria-label="results">{(state.results ?? []).map(r => <li key={r.documentKey}>{r.document.title}</li>)}</ol>;
  }

  it('opens the search the address holds', async () => {
    routeServer();
    go('?f.colour=blue&page=2');
    render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch maxResults={10} routing>
        <Results />
      </SearchProvider>,
    );
    // Twelve blue items, every other from Item 1: the second page of ten holds the last two.
    await waitFor(() => expect(within(screen.getByRole('list', { name: 'results' })).queryAllByRole('listitem').map(li => li.textContent)).toEqual(['Item 21', 'Item 23']));
  });
});
