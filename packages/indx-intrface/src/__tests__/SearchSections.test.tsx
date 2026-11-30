// Sections (30 Nov 2026): one search/groups call answers every section on the page, not counted in the
// statistics; a section with nothing leaves; See all shows when a section holds more than it lists; the
// page's empty state when none holds anything; an older answer never replaces a newer one.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { http, HttpResponse, delay } from 'msw';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { SearchSections, SearchSection } from '../neutral/SearchSections';
import { server } from './mocks/server';

const GROUPS = 'http://localhost/api/teams/team/datasets/test/search/groups';
const calls: { url: string; body: any }[] = [];
let ctx: ReturnType<typeof useSearchContext>;
function Grab() { ctx = useSearchContext(); return null; }

const hits = (n: number, prefix: string) => ({
  records: Array.from({ length: n }, (_, i) => ({ documentKey: i + 1, score: 1 })),
  documents: Array.from({ length: n }, (_, i) => ({ title: `${prefix} ${i + 1}` })),
});

function serve(answer: (text: string) => Record<string, any>, wait?: (text: string) => number) {
  calls.length = 0;
  server.use(http.post(GROUPS, async ({ request }) => {
    const body = await request.json() as any;
    calls.push({ url: request.url, body });
    if (wait) await delay(wait(body.text));
    return HttpResponse.json({ groups: answer(body.text) });
  }));
}

function Page() {
  return (
    <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t">
      <Grab />
      <SearchSections empty={<p>Nothing for this.</p>}>
        <SearchSection name="products" heading="Products" filter='type = "product"' rows={2} seeAll="/products">
          {r => <span>{r.document.title}</span>}
        </SearchSection>
        <SearchSection name="guides" heading="Guides" filter='type = "guide"' rows={3} layout="grid">
          {r => <span>{r.document.title}</span>}
        </SearchSection>
      </SearchSections>
    </SearchProvider>
  );
}

describe('SearchSections', () => {
  it('asks every section in one call, not counted, and lists each', async () => {
    serve(() => ({ products: { ...hits(2, 'Jacket'), count: 12 }, guides: { ...hits(1, 'How to dress'), count: 1 } }));
    render(<Page />);
    await waitFor(() => expect(ctx.isFetchingInitial).toBe(false));
    act(() => { ctx.setQuery('winter'); });
    await screen.findByText('Jacket 1');
    expect(screen.getByText('How to dress 1')).toBeTruthy();
    const last = calls[calls.length - 1];
    expect(last.url).toContain('count=false');
    expect(last.body.text).toBe('winter');
    expect(last.body.includeDocuments).toBe(true);
    expect(last.body.groups).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'products', rows: 2, filter: 'type = "product"', candidates: expect.objectContaining({ fallback: false }) }),
      expect.objectContaining({ name: 'guides', rows: 3, filter: 'type = "guide"' }),
    ]));
    // 12 products, 2 listed: See all. 1 guide, all listed: none.
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getAllByText('See all')).toHaveLength(1);
  });

  it('a section with nothing leaves, and the page says nothing when none has anything', async () => {
    serve(text => text === 'none'
      ? { products: { records: [], count: 0 }, guides: { records: [], count: 0 } }
      : { products: { ...hits(1, 'Jacket'), count: 1 }, guides: { records: [], count: 0 } });
    render(<Page />);
    await waitFor(() => expect(ctx.isFetchingInitial).toBe(false));
    act(() => { ctx.setQuery('jacket'); });
    await screen.findByText('Jacket 1');
    expect(screen.queryByText('Guides')).toBeNull();
    act(() => { ctx.setQuery('none'); });
    await screen.findByText('Nothing for this.');
  });

  it('an older answer never replaces a newer one', async () => {
    serve(text => ({ products: { ...hits(1, text), count: 1 }, guides: { records: [], count: 0 } }), text => (text === 'slow' ? 150 : 0));
    render(<Page />);
    await waitFor(() => expect(ctx.isFetchingInitial).toBe(false));
    act(() => { ctx.setQuery('slow'); });
    act(() => { ctx.setQuery('fast'); });
    await screen.findByText('fast 1');
    await new Promise(r => setTimeout(r, 250));
    expect(screen.queryByText('slow 1')).toBeNull();
    expect(screen.getByText('fast 1')).toBeTruthy();
  });

  it('a section the server refused says why', async () => {
    serve(() => ({ products: { error: { title: 'Bad filter', detail: 'No field named type.' }, status: 400 }, guides: { records: [], count: 0 } }));
    render(<Page />);
    await waitFor(() => expect(ctx.isFetchingInitial).toBe(false));
    act(() => { ctx.setQuery('jacket'); });
    expect((await screen.findByRole('alert')).textContent).toContain('No field named type.');
  });
});
