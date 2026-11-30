// One result per product (30 Nov 2026): distinct sends the server's collapseBy with the searches that
// list records, and nothing with the counts-only ones; a page without it sends nothing.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, waitFor, act } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { server } from './mocks/server';
import { pageCount, resultCount } from '../core/types';

const SEARCH = 'http://localhost/api/teams/team/datasets/test/search';
const bodies: { text?: string; collapseBy?: string[]; maxNumberOfRecordsToReturn?: number; facetFields?: string[]; facetValueLimit?: number }[] = [];
let ctx: ReturnType<typeof useSearchContext>;
function Grab() { ctx = useSearchContext(); return null; }

function serve(groups = 3) {
  bodies.length = 0;
  server.use(http.post(SEARCH, async ({ request }) => {
    const body = await request.json() as any;
    bodies.push(body);
    // The groups' count: the distinct field's facet, one entry a group.
    if (body.facetFields?.[0] === 'group')
      return HttpResponse.json({ records: [], facets: { group: Array.from({ length: groups }, (_, i) => ({ key: `g${i}`, value: 2 })) }, count: 40, isFallback: false });
    return HttpResponse.json({ records: [{ documentKey: 1, score: 1 }], documents: [{ title: 'A' }], facets: {}, count: 40, isFallback: false });
  }));
}

describe('distinct', () => {
  it('sends collapseBy with the searches that list records', async () => {
    serve();
    render(<SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" distinct="group"><Grab /></SearchProvider>);
    await waitFor(() => expect(ctx.isFetchingInitial).toBe(false));
    act(() => { ctx.setQuery('shoe'); });
    await waitFor(() => expect(bodies.some(b => b.text === 'shoe' && (b.maxNumberOfRecordsToReturn ?? 0) > 0)).toBe(true));
    const listing = bodies.filter(b => b.text === 'shoe' && (b.maxNumberOfRecordsToReturn ?? 0) > 0);
    expect(listing.every(b => JSON.stringify(b.collapseBy) === '["group"]')).toBe(true);
    expect(bodies.filter(b => b.maxNumberOfRecordsToReturn === 0).every(b => b.collapseBy === undefined)).toBe(true);
  });

  it('sends nothing without it', async () => {
    serve();
    render(<SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t"><Grab /></SearchProvider>);
    await waitFor(() => expect(ctx.isFetchingInitial).toBe(false));
    act(() => { ctx.setQuery('shoe'); });
    await waitFor(() => expect(bodies.some(b => b.text === 'shoe')).toBe(true));
    expect(bodies.every(b => b.collapseBy === undefined)).toBe(true);
  });

  it('counts the groups beside the search, and the pages and the count are theirs', async () => {
    serve(3);
    render(<SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" distinct="group" maxResults={1}><Grab /></SearchProvider>);
    await waitFor(() => expect(ctx.isFetchingInitial).toBe(false));
    act(() => { ctx.setQuery('shoe'); });
    await waitFor(() => expect(ctx.state.distinctTotal).toBe(3));
    const asked = bodies.find(b => b.facetFields?.[0] === 'group')!;
    expect(asked.facetValueLimit).toBe(1000);
    expect(asked.maxNumberOfRecordsToReturn).toBe(0);
    // 40 records, 3 products: three pages of one, not forty.
    expect(ctx.state.countedTotal).toBe(40);
    expect(pageCount(ctx.state)).toBe(3);
    expect(resultCount(ctx.state)).toEqual({ count: 3, atLeast: false, of: 'groups' });
  });

  it('says at least when the groups are more than it reads', async () => {
    serve(1000);
    render(<SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" distinct="group"><Grab /></SearchProvider>);
    await waitFor(() => expect(ctx.isFetchingInitial).toBe(false));
    act(() => { ctx.setQuery('shoe'); });
    await waitFor(() => expect(ctx.state.distinctTotal).toBe(1000));
    expect(resultCount(ctx.state)).toEqual({ count: 1000, atLeast: true, of: 'groups' });
  });
});

describe('a search the server refused', () => {
  it('is an error with the server\'s reason, not an empty list', async () => {
    bodies.length = 0;
    server.use(http.post(SEARCH, async ({ request }) => {
      const body = await request.json() as any;
      if (body.text === 'shoe') return HttpResponse.json({ records: [], count: 0, reason: { message: 'Query.CollapseBy: no such field, an array, or a field with no role: group.' } });
      return HttpResponse.json({ records: [], facets: {}, isFallback: false });
    }));
    render(<SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t"><Grab /></SearchProvider>);
    await waitFor(() => expect(ctx.isFetchingInitial).toBe(false));
    act(() => { ctx.setQuery('shoe'); });
    await waitFor(() => expect(ctx.state.error).toContain('no role: group'));
    expect(ctx.state.errorInfo?.kind).toBe('setup');
    expect(ctx.state.results).toBeNull();
  });
});
