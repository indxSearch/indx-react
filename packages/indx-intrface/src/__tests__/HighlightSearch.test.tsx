// Highlights over a search (29 Nov 2026): a Highlight on the page makes the searches ask for the match
// report, and marks the words the report says were met in its field; a page without one asks for nothing.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { Highlight as IndxHighlight } from '../components/Highlight';
import { Highlight as NeutralHighlight } from '../neutral/Highlight';
import { server } from './mocks/server';

const SEARCH = 'http://localhost/api/teams/team/datasets/test/search';
const bodies: { enableMatchReport?: boolean; text?: string }[] = [];

function serve() {
  bodies.length = 0;
  server.use(http.post(SEARCH, async ({ request }) => {
    const body = await request.json() as { enableMatchReport?: boolean; text?: string; maxNumberOfRecordsToReturn?: number };
    bodies.push(body);
    if (!body.text || body.maxNumberOfRecordsToReturn === 0) return HttpResponse.json({ records: [], facets: {}, isFallback: false });
    return HttpResponse.json({
      records: [{ documentKey: 1, score: 1 }],
      documents: [{ title: 'Toy Story', actors: ['Tom Hanks', 'Tim Allen'] }],
      facets: {},
      isFallback: false,
      ...(body.enableMatchReport ? { matchReport: { matches: [{ documentKey: 1, words: [
        { word: 'tom', field: 'actors', how: 'Whole', fields: [{ field: 'actors', how: 'Whole' }] },
        { word: 'toy', field: 'title', how: 'Whole', fields: [{ field: 'title', how: 'Whole' }] },
      ] }] } } : {}),
    });
  }));
}

let ctx: ReturnType<typeof useSearchContext>;
function Grab() { ctx = useSearchContext(); return null; }

const RECIPES = [['indx', IndxHighlight], ['neutral', NeutralHighlight]] as const;

describe.each(RECIPES)('%s recipe', (_recipe, Highlight) => {
  function First({ field }: { field: string }) {
    const { state } = useSearchContext();
    const first = state.results?.[0];
    return first ? <Highlight result={first} field={field} /> : null;
  }
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="test-token" enableFacets={false}>
      <Grab />{children}
    </SearchProvider>
  );

  it('asks for the report once a Highlight is shown, and marks the field\'s words', async () => {
    serve();
    render(<First field="actors" />, { wrapper });
    await waitFor(() => expect(ctx.isFetchingInitial).toBe(false));
    act(() => { ctx.setQuery('tom toy'); });
    await waitFor(() => expect(document.querySelector('mark[data-slot="highlight"]')?.textContent).toBe('Tom'));
    expect(screen.getByText(/Hanks, Tim Allen/)).toBeTruthy();
    expect(bodies.some(b => b.enableMatchReport === true)).toBe(true);
  });

  it('marks only the words met in its own field', async () => {
    serve();
    render(<First field="title" />, { wrapper });
    await waitFor(() => expect(ctx.isFetchingInitial).toBe(false));
    act(() => { ctx.setQuery('tom toy'); });
    await waitFor(() => expect(Array.from(document.querySelectorAll('mark')).map(m => m.textContent)).toEqual(['Toy']));
  });

  it('asks for nothing while no Highlight is on the page', async () => {
    serve();
    render(<span />, { wrapper });
    await waitFor(() => expect(ctx.isFetchingInitial).toBe(false));
    act(() => { ctx.setQuery('tom'); });
    await waitFor(() => expect(bodies.some(b => b.text === 'tom')).toBe(true));
    expect(bodies.some(b => b.enableMatchReport)).toBe(false);
  });
});
