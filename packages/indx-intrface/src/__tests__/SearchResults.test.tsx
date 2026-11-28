import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, act, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { SearchResults as IndxResults, parseArrayString } from '../components/SearchResults';
import { SearchResults as NeutralResults } from '../neutral/SearchResults';
import { server } from './mocks/server';
import { SEARCH_RESPONSE } from './mocks/fixtures';

vi.mock('@indxsearch/systm', () => ({
  Skeleton: () => <div data-testid="skeleton" />,
  Button: ({ children, onClick }: any) => <button onClick={onClick}>{children}</button>,
}));
vi.mock('@indxsearch/pixl', () => {
  const icon = () => <span />;
  return {
    Ai_agent: icon,
    Indx: () => <div data-testid="idle-logo" />,
    Cloud: icon, Key: icon, Lock: icon, Search: icon, Hour_glass: icon, Speedometer: icon, Warning: icon,
  };
});
vi.mock('../components/SearchResult', () => ({
  SearchResult: ({ children, showScore }: any) => <div data-testid="result" data-show-score={String(!!showScore)}>{children}</div>,
}));
// The neutral look's row the same way; its skeleton and message stay its own.
vi.mock('../neutral/SearchResult', async (actual) => ({
  ...(await actual<typeof import('../neutral/SearchResult')>()),
  SearchResult: ({ children, showScore }: any) => <div data-testid="result" data-show-score={String(!!showScore)}>{children}</div>,
}));

const DS = 'http://localhost/api/teams/team/datasets/test';

describe('parseArrayString', () => {
  it('parses JSON and Python list literals only', () => {
    expect(parseArrayString('["a","b"]')).toEqual(['a', 'b']);
    expect(parseArrayString("['Overgrow', 'Chlorophyll']")).toEqual(['Overgrow', 'Chlorophyll']);
    expect(parseArrayString('[]')).toEqual([]);
    expect(parseArrayString('[Draft] Report, v2 [final]')).toBeUndefined();
    expect(parseArrayString('[1, 2]')).toEqual(['1', '2']);
  });
});

/** The list before a search: Indx's look shows its mark, the neutral one an empty place. */
const idleShown = () => document.querySelector('[data-testid="idle-logo"], [data-slot="search-results-idle"]');
const idle = () => waitFor(() => expect(idleShown()).toBeTruthy());

// Both looks pass every test below: one behaviour, two looks (27 Nov 2026).
const RECIPES = [['indx', IndxResults], ['neutral', NeutralResults]] as const;

describe.each(RECIPES)('%s recipe', (_recipe, SearchResults) => {
let setQueryRef: (q: string) => void = () => {};
function QueryTap() {
  setQueryRef = useSearchContext().setQuery;
  return null;
}

function renderResults(props: Partial<React.ComponentProps<typeof IndxResults>> = {}, dataset = 'test') {
  return render(
    <SearchProvider url="http://localhost" team="team" dataset={dataset} preAuthenticatedToken="test-token" enableFacets={false}>
      <QueryTap />
      <SearchResults {...props}>
        {item => <span data-testid="title" data-type={Array.isArray(item.title) ? 'array' : typeof item.title}>{String(item.title)}</span>}
      </SearchResults>
    </SearchProvider>
  );
}

describe('array-like strings', () => {
  it('are left untouched by default', async () => {
    server.use(http.post(`${DS}/documents/lookup`, () =>
      HttpResponse.json([{ id: 1, title: '[Draft] Report, v2 [final]' }, { id: 2, title: 'Plain' }])));
    renderResults();
    await idle();
    act(() => setQueryRef('report'));
    const titles = await screen.findAllByTestId('title');
    expect(titles[0].dataset.type).toBe('string');
    expect(titles[0].textContent).toBe('[Draft] Report, v2 [final]');
  });

  it('become arrays with parseArrayStrings', async () => {
    server.use(http.post(`${DS}/documents/lookup`, () =>
      HttpResponse.json([{ id: 1, title: "['a', 'b']" }, { id: 2, title: 'Plain' }])));
    renderResults({ parseArrayStrings: true });
    await idle();
    act(() => setQueryRef('ab'));
    const titles = await screen.findAllByTestId('title');
    expect(titles[0].dataset.type).toBe('array');
    expect(titles[1].dataset.type).toBe('string');
  });
});

describe('showScore', () => {
  it('follows the search setting, on by default, when not given', async () => {
    renderResults();
    await idle();
    act(() => setQueryRef('report'));
    const results = await screen.findAllByTestId('result');
    expect(results[0].dataset.showScore).toBe('true');
  });

  it('wins over the setting when given', async () => {
    renderResults({ showScore: false });
    await idle();
    act(() => setQueryRef('report'));
    const results = await screen.findAllByTestId('result');
    expect(results.every(r => r.dataset.showScore === 'false')).toBe(true);
  });
});

describe('errors', () => {
  it('shows the initialisation error instead of the idle placeholder', async () => {
    const MISSING = 'http://localhost/api/teams/team/datasets/typo';
    server.use(http.get(`${MISSING}/status`, () => new HttpResponse(null, { status: 404 })));
    renderResults({}, 'typo');
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/Nothing to search here/);
    expect(alert.textContent).toMatch(/404/);
    expect(screen.queryByText('Try again')).toBeNull();
    expect(idleShown()).toBeNull();
  });

  it('shows a failed search', async () => {
    server.use(http.post(`${DS}/search`, () => HttpResponse.json({}, { status: 401 })));
    renderResults();
    await idle();
    act(() => setQueryRef('shoes'));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/Search is unavailable/);
    expect(alert.textContent).toMatch(/401/);
    // A visitor cannot fix a key, so there is nothing to retry.
    expect(screen.queryByText('Try again')).toBeNull();
  });

  it('offers Try again when the server cannot be reached, and recovers', async () => {
    renderResults();
    await idle();
    server.use(http.post(`${DS}/search`, () => HttpResponse.error(), { once: true }));
    act(() => setQueryRef('shoes'));
    expect((await screen.findByRole('alert')).textContent).toMatch(/can’t be reached/);
    act(() => screen.getByText('Try again').click());
    expect((await screen.findAllByTestId('title')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('retries by itself while the dataset is getting ready', async () => {
    renderResults();
    await idle();
    server.use(http.post(`${DS}/search`, () => HttpResponse.json(
      { code: 'invalidState', retryable: true, currentState: 'Indexing' },
      { status: 409, headers: { 'Retry-After': '0' } },
    ), { once: true }));
    act(() => setQueryRef('shoes'));
    expect((await screen.findByRole('alert')).textContent).toMatch(/getting ready/);
    expect(screen.queryByText('Try again')).toBeNull();
    expect((await screen.findAllByTestId('title')).length).toBeGreaterThan(0);
  });
});

describe('no results', () => {
  it('renders nothing: the search field says so', async () => {
    server.use(http.post(`${DS}/search`, () => HttpResponse.json({ ...SEARCH_RESPONSE, records: [] })));
    const { container } = renderResults();
    await idle();
    act(() => setQueryRef('xyzzy'));
    await waitFor(() => expect(screen.queryByTestId('idle-logo')).toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();
    expect(container.textContent).toBe('');
  });
});

// Review of 1 Nov 2026: with the provider fetching 10 and the page showing 30, the first batch
// never offered Load more, though the server held more.
describe('load more', () => {
  function renderWithMax(maxResults?: number) {
    return render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="test-token" enableFacets={false} maxResults={maxResults}>
        <QueryTap />
        <SearchResults>{item => <span data-testid="title">{String(item.title)}</span>}</SearchResults>
      </SearchProvider>
    );
  }

  it('asks the server for more when the batch came back full', async () => {
    const asked: number[] = [];
    server.use(http.post(`${DS}/search`, async ({ request }) => {
      asked.push((await request.json() as { maxNumberOfRecordsToReturn: number }).maxNumberOfRecordsToReturn);
      return HttpResponse.json(SEARCH_RESPONSE);
    }));
    renderWithMax(2);
    await idle();
    act(() => setQueryRef('shoes'));
    await waitFor(() => expect(screen.getAllByTestId('title')).toHaveLength(2));

    const button = await screen.findByRole('button', { name: 'Load more' });
    act(() => button.click());
    await waitFor(() => expect(asked).toContain(32));
  });

  it('offers nothing more when the batch was not full', async () => {
    renderWithMax(); // asks for 10, gets 2
    await idle();
    act(() => setQueryRef('shoes'));
    await waitFor(() => expect(screen.getAllByTestId('title')).toHaveLength(2));
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
  });
});

describe('under a Search or ask offer', () => {
  const offer = (over: Record<string, unknown>) => ({ available: true, offer: 'strong', strictCoverage: true, notFound: false, ...over }) as never;

  it('keeps the whole list, a fallback with nothing counted included', async () => {
    server.use(http.post(`${DS}/search`, () => HttpResponse.json({ ...SEARCH_RESPONSE, isFallback: true, countedTotal: 0 })));
    renderResults({ searchOrAsk: offer({}) });
    await idle();
    act(() => setQueryRef('which shoe is the lightest'));
    await waitFor(() => expect(screen.getAllByTestId('result').length).toBe(2));
    expect(screen.queryByText(/may not hold/)).toBeNull();
  });

  it('dims the list with a line above it when the judge reads the answer as not in it', async () => {
    renderResults({ searchOrAsk: offer({ notFound: true }) });
    await idle();
    act(() => setQueryRef('which shoe won the race'));
    await screen.findByText('These results may not hold what you are asking about');
    expect(screen.getAllByTestId('result').length).toBe(2);
  });
});

describe('the assistant\'s picks', () => {
  const picks = { askId: 'a1', search: null, picks: [
    { n: 1, documentKey: 2, title: 'Shoe B', why: 'The lighter one' },
    { n: 2, documentKey: 1, title: 'Shoe A', why: 'For trails' },
  ] };

  it('lists the picks in their order, each with why, in place of the search', async () => {
    const asked: number[][] = [];
    server.use(http.post(`${DS}/documents/lookup`, async ({ request }) => {
      const keys = await request.json() as number[];
      asked.push(keys);
      return HttpResponse.json(keys.map(k => ({ id: k, title: k === 1 ? 'Shoe A' : 'Shoe B' })));
    }));
    let shown = 0;
    renderResults({ picks, onShowSearch: () => { shown++; } });
    await waitFor(() => expect(screen.getAllByTestId('title').map(t => t.textContent)).toEqual(['Shoe B', 'Shoe A']));
    expect(asked).toContainEqual([2, 1]);
    expect(screen.getByText('Picked by the assistant')).toBeTruthy();
    expect(screen.getByText('The lighter one')).toBeTruthy();
    screen.getByText('Show the search instead').click();
    expect(shown).toBe(1);
  });

  it('gives the list back to the search once the field changes, Clear included', async () => {
    server.use(http.post(`${DS}/documents/lookup`, async ({ request }) =>
      HttpResponse.json((await request.json() as number[]).map(k => ({ id: k, title: k === 1 ? 'Shoe A' : 'Shoe B' })))));
    renderResults({ picks });
    await screen.findByText('Picked by the assistant');
    // The picks came while the field was empty; any change to it (typing, or Clear after a question) is the search's.
    act(() => setQueryRef('shoes'));
    await waitFor(() => expect(screen.queryByText('Picked by the assistant')).toBeNull());
  });

  it('offers all a search found when the picks came with one', async () => {
    server.use(http.post(`${DS}/documents/lookup`, async ({ request }) =>
      HttpResponse.json((await request.json() as number[]).map(k => ({ id: k, title: `Shoe ${k}` })))));
    renderResults({ picks: { ...picks, search: { filters: [], text: '', found: 45, more: false } }, onShowSearch: () => {} });
    await screen.findByText('Show all 45 found');
  });

  it('reports a pick opened against the answer, at its number', async () => {
    server.use(http.post(`${DS}/documents/lookup`, async ({ request }) =>
      HttpResponse.json((await request.json() as number[]).map(k => ({ id: k, title: `Shoe ${k}` })))));
    const selects: unknown[] = [];
    server.use(http.post(`${DS}/events/select`, async ({ request }) => { selects.push(await request.json()); return new HttpResponse(null, { status: 204 }); }));
    render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="test-token" enableFacets={false}>
        <SearchResults picks={picks}>{(item, { select }) => <button data-testid="pick" onClick={() => void select()}>{String(item.title)}</button>}</SearchResults>
      </SearchProvider>
    );
    const rows = await screen.findAllByTestId('pick');
    rows[1]!.click();
    await waitFor(() => expect(selects).toEqual([{ queryId: 'a1', documentKey: 1, position: 2 }]));
  });
});
});
