// Numbered pages (26 Nov 2026): the core's setPage and SearchPagination against a mock server that
// pages a list as Indx does (offset, then rows), and systm's choice of the pages to list.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from './mocks/server';
import { createSearch } from '../core';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { SearchPagination as IndxPagination } from '../components/SearchPagination';
import { SearchResults as IndxResults } from '../components/SearchResults';
import { SearchPerPage as IndxPerPage } from '../components/SearchPerPage';
import { SearchPagination as NeutralPagination } from '../neutral/SearchPagination';
import { SearchResults as NeutralResults } from '../neutral/SearchResults';
import { SearchPerPage as NeutralPerPage } from '../neutral/SearchPerPage';
import { paginationItems } from '@indxsearch/systm';

const DS = 'http://localhost/api/teams/team/datasets/test';
const ITEMS = Array.from({ length: 23 }, (_, i) => ({ title: `Item ${i + 1}`, colour: i % 2 ? 'red' : 'blue' }));

/** The searches sent, and an answer that pages ITEMS (or what the filter leaves of them). */
function pagingServer(count?: number) {
  const sent: { offset?: number; rows: number; facets: boolean; text: string }[] = [];
  server.use(
    http.get(`${DS}/fields/filterable`, () => HttpResponse.json(['colour'])),
    http.get(`${DS}/fields/facetable`, () => HttpResponse.json(['colour'])),
    http.get(`${DS}/fields/configuration`, () => HttpResponse.json([{ fieldName: 'colour', fieldType: 'String' }])),
    http.post(`${DS}/search`, async ({ request }) => {
      const body = await request.json() as any;
      const colour = body.filter?.hashString?.match(/colour=(\w+)/)?.[1];
      const held = ITEMS.filter(r => !colour || r.colour === colour);
      sent.push({ offset: body.offset, rows: body.maxNumberOfRecordsToReturn, facets: body.enableFacets, text: body.text });
      const from = body.offset ?? 0;
      const rows = held.slice(from, from + body.maxNumberOfRecordsToReturn);
      return HttpResponse.json({
        records: rows.map((_, i) => ({ documentKey: from + i + 1, score: 1 })),
        documents: rows,
        facets: { colour: [{ key: 'red', value: 11 }, { key: 'blue', value: 12 }] },
        count: count ?? held.length,
        isFallback: false,
      });
    }),
  );
  return sent;
}

const open = async () => {
  const search = createSearch({ url: 'http://localhost', team: 'team', dataset: 'test', preAuthenticatedToken: 't', allowEmptySearch: true, maxResults: 10 });
  search.start();
  await waitFor(() => expect(search.getSnapshot().state.results).toHaveLength(10));
  return search;
};
const titles = (search: Awaited<ReturnType<typeof open>>) => search.getSnapshot().state.results!.map(r => r.document.title);

describe('setPage in the core', () => {
  it('asks for the page from where the pages before it end', async () => {
    const sent = pagingServer();
    const search = await open();
    sent.length = 0;
    search.setPage(2);
    await waitFor(() => expect(titles(search)[0]).toBe('Item 11'));
    // One search. An empty one carries the facets, as the server wants them with empty text.
    expect(sent).toEqual([{ offset: 10, rows: 10, facets: true, text: '' }]);
    const { state } = search.getSnapshot();
    expect(state.page).toBe(2);
    // The place in the whole list, as the statistics want it.
    expect(state.results!.map(r => r.position)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    expect(state.facets.colour).toHaveLength(2);
  });

  it('a text search pages without the facets', async () => {
    const sent = pagingServer();
    const search = await open();
    search.setQuery('item');
    await waitFor(() => expect(search.getSnapshot().state.query).toBe('item'));
    await waitFor(() => expect(sent.some(s => s.text === 'item' && s.facets)).toBe(true));
    sent.length = 0;
    search.setPage(3);
    await waitFor(() => expect(titles(search)).toEqual(['Item 21', 'Item 22', 'Item 23']));
    expect(sent).toEqual([{ offset: 20, rows: 10, facets: false, text: 'item' }]);
  });

  it('a new filter, sort or query goes back to the first page', async () => {
    const sent = pagingServer();
    const search = await open();
    search.setPage(3);
    await waitFor(() => expect(titles(search)[0]).toBe('Item 21'));

    sent.length = 0;
    search.toggleFilter('colour', 'red');
    await waitFor(() => expect(titles(search)[0]).toBe('Item 2'));
    expect(search.getSnapshot().state.page).toBeUndefined();
    expect(sent.every(s => s.offset === undefined)).toBe(true);

    search.setPage(2);
    await waitFor(() => expect(titles(search)[0]).toBe('Item 22'));
    search.setSort('colour', true);
    await waitFor(() => expect(titles(search)[0]).toBe('Item 2'));

    search.setPage(2);
    await waitFor(() => expect(search.getSnapshot().state.page).toBe(2));
    search.setQuery('item');
    await waitFor(() => expect(titles(search)[0]).toBe('Item 1'));
    expect(search.getSnapshot().state.page).toBeUndefined();
  });

  it('the same page again sends nothing', async () => {
    const sent = pagingServer();
    const search = await open();
    sent.length = 0;
    search.setPage(1);
    await new Promise(r => setTimeout(r, 30));
    expect(sent).toEqual([]);
  });
});

/** A step at its end: systm's is disabled; UI SDK's stays focusable and says aria-disabled. */
const steppedOut = (el: HTMLElement) => (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true';

// Both looks pass every test below: one behaviour, two looks (27 Nov 2026).
const RECIPES = [
  ['indx', { SearchPagination: IndxPagination, SearchResults: IndxResults, SearchPerPage: IndxPerPage }],
  ['neutral', { SearchPagination: NeutralPagination, SearchResults: NeutralResults, SearchPerPage: NeutralPerPage }],
] as const;

describe.each(RECIPES)('%s recipe', (_recipe, { SearchPagination, SearchResults, SearchPerPage }) => {
describe('SearchPagination', () => {
  function Results() {
    const { state } = useSearchContext();
    return <ol aria-label="results">{(state.results ?? []).map(r => <li key={r.documentKey}>{r.document.title}</li>)}</ol>;
  }
  const results = () => within(screen.getByRole('list', { name: 'results' })).queryAllByRole('listitem').map(li => li.textContent);
  const renderPages = () => render(
    <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch maxResults={10}>
      <Results />
      <SearchPagination />
    </SearchProvider>,
  );

  it('lists the pages and moves between them', async () => {
    pagingServer();
    renderPages();
    await waitFor(() => expect(results()).toHaveLength(10));
    const nav = screen.getByRole('navigation', { name: 'Result pages' });
    expect(within(nav).getByRole('button', { name: 'Page 1' }).getAttribute('aria-current')).toBe('page');
    expect(within(nav).getByRole('button', { name: 'Page 3' })).toBeTruthy();
    expect(within(nav).getByRole('button', { name: 'Previous page' })).toSatisfy(steppedOut);

    fireEvent.click(within(nav).getByRole('button', { name: 'Page 3' }));
    await waitFor(() => expect(results()).toEqual(['Item 21', 'Item 22', 'Item 23']));
    expect(within(nav).getByRole('button', { name: 'Next page' })).toSatisfy(steppedOut);

    fireEvent.click(within(nav).getByRole('button', { name: 'Previous page' }));
    await waitFor(() => expect(results()[0]).toBe('Item 11'));
  });

  it('says where the pages stop when the count passes what a search ranks', async () => {
    pagingServer(12000);
    renderPages();
    await waitFor(() => expect(results()).toHaveLength(10));
    const nav = screen.getByRole('navigation', { name: 'Result pages' });
    // 5,000 rankable records at ten a page.
    fireEvent.click(within(nav).getByRole('button', { name: 'Page 500' }));
    await waitFor(() => expect(screen.getByText(/The first 5,000 of 12,000 results/)).toBeTruthy());
  });

  it('numbers the rows from where the pages before them end', async () => {
    pagingServer();
    const { container } = render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch maxResults={10}>
        <SearchResults fields={['title']} resultsPerPage={10} loadMore={false}>{d => <span>{d.title}</span>}</SearchResults>
        <SearchPagination />
      </SearchProvider>,
    );
    await waitFor(() => expect(screen.getByText('Item 1')).toBeTruthy());
    const firstNumber = () => container.querySelector('[class*="indexNumber"], [data-slot="search-result-index"]')?.textContent;
    expect(firstNumber()).toBe('1');
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Result pages' })).getByRole('button', { name: 'Page 2' }));
    await waitFor(() => expect(screen.getByText('Item 11')).toBeTruthy());
    expect(firstNumber()).toBe('11');
  });

  it('draws nothing for one page', async () => {
    pagingServer(7);
    renderPages();
    await waitFor(() => expect(results()).toHaveLength(10));
    expect(screen.queryByRole('navigation', { name: 'Result pages' })).toBeNull();
  });
});

describe('the page size', () => {
  it('a size chosen searches again from the first page, and the pages follow it', async () => {
    const sent = pagingServer();
    const search = await open();
    search.setPage(2);
    await waitFor(() => expect(titles(search)[0]).toBe('Item 11'));
    sent.length = 0;
    search.setSearchSettings({ maxNumberOfRecordsToReturn: 20 });
    await waitFor(() => expect(titles(search)).toHaveLength(20));
    expect(sent.every(s => s.offset === undefined && s.rows === 20)).toBe(true);
    const { state } = search.getSnapshot();
    expect(state.page).toBeUndefined();
    expect(state.pageSize).toBe(20);
    expect(search.defaultPageSize).toBe(10);
    // Back to the search's own size: nothing chosen.
    search.setSearchSettings({ maxNumberOfRecordsToReturn: 10 });
    await waitFor(() => expect(titles(search)).toHaveLength(10));
    expect(search.getSnapshot().state.pageSize).toBeUndefined();
  });

  it('SearchPerPage shows the size, and numbered pages show a page whole at it', async () => {
    pagingServer();
    let ctx: ReturnType<typeof useSearchContext>;
    const Grab = () => { ctx = useSearchContext(); return null; };
    render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch maxResults={10}>
        <Grab />
        <SearchPerPage />
        <SearchResults fields={['title']} resultsPerPage={10} loadMore={false}>{d => <span>{d.title}</span>}</SearchResults>
        <SearchPagination />
      </SearchProvider>,
    );
    await waitFor(() => expect(screen.getByText('Item 10')).toBeTruthy());
    const field = screen.getByRole('combobox', { name: 'Results per page' });
    expect(field.textContent).toContain('10 per page');
    act(() => ctx!.setSearchSettings({ maxNumberOfRecordsToReturn: 20 }));
    await waitFor(() => expect(screen.getByText('Item 20')).toBeTruthy());
    expect(field.textContent).toContain('20 per page');
    expect(within(screen.getByRole('navigation', { name: 'Result pages' })).queryByRole('button', { name: 'Page 3' })).toBeNull();
  });
});

describe('paginationItems', () => {
  it('lists the first, the last, the current with its siblings, and gaps', () => {
    expect(paginationItems(1, 10)).toEqual([1, 2, 3, 4, 5, null, 10]);
    expect(paginationItems(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
    expect(paginationItems(10, 10)).toEqual([1, null, 6, 7, 8, 9, 10]);
    // A gap of one page lists the page.
    expect(paginationItems(4, 10)).toEqual([1, 2, 3, 4, 5, null, 10]);
    expect(paginationItems(2, 3)).toEqual([1, 2, 3]);
    expect(paginationItems(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});
});
