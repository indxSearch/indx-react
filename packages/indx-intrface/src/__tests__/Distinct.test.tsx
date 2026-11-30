// One result per product (30 Nov 2026): distinct sends the server's collapseBy with the searches that
// list records, and nothing with the counts-only ones; a page without it sends nothing.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, waitFor, act } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { server } from './mocks/server';

const SEARCH = 'http://localhost/api/teams/team/datasets/test/search';
const bodies: { text?: string; collapseBy?: string[]; maxNumberOfRecordsToReturn?: number }[] = [];
let ctx: ReturnType<typeof useSearchContext>;
function Grab() { ctx = useSearchContext(); return null; }

function serve() {
  bodies.length = 0;
  server.use(http.post(SEARCH, async ({ request }) => {
    bodies.push(await request.json() as any);
    return HttpResponse.json({ records: [{ documentKey: 1, score: 1 }], documents: [{ title: 'A' }], facets: {}, isFallback: false });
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
});
