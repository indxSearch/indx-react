// Server rendering (29 Nov 2026): the first search run where the page is made, the page drawn from it
// as HTML, and the browser taking it over without fetching anything again.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { render, screen, waitFor, act } from '@testing-library/react';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { loadSearchState } from '../core/serverState';
import { routeFromParams } from '../core/routing';
import { server } from './mocks/server';

const OPTIONS = { url: 'http://localhost', team: 'team', dataset: 'test', preAuthenticatedToken: 'test-token' } as const;

/** Every request the page makes, by path. */
function requests() {
  const seen: string[] = [];
  const onStart = ({ request }: { request: Request }) => { seen.push(new URL(request.url).pathname); };
  server.events.on('request:start', onStart);
  return { seen, done: () => server.events.removeListener('request:start', onStart) };
}

let ctx: ReturnType<typeof useSearchContext>;
function Titles() {
  ctx = useSearchContext();
  return <ul>{(ctx.state.results ?? []).map(r => <li key={r.documentKey}>{r.document.title}</li>)}</ul>;
}

describe('server rendering', () => {
  it('runs the address\'s search where the page is made, as plain data', async () => {
    const state = await loadSearchState({ ...OPTIONS, allowEmptySearch: true, route: routeFromParams(new URLSearchParams('q=shoe&sort=-price')) });
    expect(state.version).toBe(1);
    expect(state.state.query).toBe('shoe');
    expect(state.state.sortBy).toBe('price');
    expect(state.state.results?.map(r => r.document.title)).toEqual(['Shoe A', 'Shoe B']);
    expect(state.info.facetableFields.length).toBeGreaterThan(0);
    // Plain data: it survives JSON whole.
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });

  it('draws the page from it as HTML, results and all', async () => {
    const state = await loadSearchState({ ...OPTIONS, allowEmptySearch: true, route: { query: 'shoe' } });
    const html = renderToString(<SearchProvider {...OPTIONS} allowEmptySearch serverState={state}><Titles /></SearchProvider>);
    expect(html).toContain('Shoe A');
    expect(html).toContain('Shoe B');
  });

  it('is taken over in the browser with nothing fetched again, until the visitor changes something', async () => {
    const state = await loadSearchState({ ...OPTIONS, allowEmptySearch: true, route: { query: 'shoe' } });
    const log = requests();
    try {
      render(<SearchProvider {...OPTIONS} allowEmptySearch serverState={state}><Titles /></SearchProvider>);
      // There at once: no waiting for a search.
      expect(screen.getByText('Shoe A')).toBeTruthy();
      expect(ctx.isFetchingInitial).toBe(false);
      await new Promise(r => setTimeout(r, 50));
      expect(log.seen).toEqual([]);
      act(() => { ctx.setQuery('shoe b'); });
      await waitFor(() => expect(log.seen.some(p => p.endsWith('/search'))).toBe(true));
    } finally {
      log.done();
    }
  });

  it('carries the marks when the page shows Highlights, so the browser need not search for them', async () => {
    const state = await loadSearchState({ ...OPTIONS, allowEmptySearch: true, route: { query: 'shoe' }, highlight: true });
    expect(state.state.highlights).toBe(true);
  });

  it('rejects when the dataset cannot be opened', async () => {
    const { http, HttpResponse } = await import('msw');
    server.use(http.get('http://localhost/api/teams/team/datasets/test/fields/filterable', () => HttpResponse.json({ code: 'datasetNotFound' }, { status: 404 })));
    await expect(loadSearchState({ ...OPTIONS, allowEmptySearch: true })).rejects.toThrow();
  });
});
