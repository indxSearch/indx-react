import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { server } from './mocks/server';
import { SEARCH_RESPONSE } from './mocks/fixtures';

// What the page tells the dataset's statistics: a session per page load on every search, and
// the chosen result through selectResult, carrying the queryId of the search it came from.

const DS_BASE = 'http://localhost/api/teams/team/datasets/test';

function setup(options: { source?: string; count?: boolean; locale?: string } = {}) {
  return renderHook(() => useSearchContext(), {
    wrapper: ({ children }) => (
      <SearchProvider url="http://localhost" team="team" dataset="test"
                      preAuthenticatedToken="test-token" enableFacets={false} {...options}>
        {children}
      </SearchProvider>
    ),
  });
}

// The parameters of the visitor's searches - the ones with text; start-up also sends a blank one.
function captureSearchParams(into: URLSearchParams[]) {
  server.use(http.post(`${DS_BASE}/search`, async ({ request }) => {
    const body = await request.clone().json() as { text?: string };
    if (body.text) into.push(new URL(request.url).searchParams);
    return HttpResponse.json(SEARCH_RESPONSE, { headers: { 'Indx-Query-Id': 'q-1' } });
  }));
}

describe('session', () => {
  it('sends one session id with every search of the page', async () => {
    const sessions: (string | null)[] = [];
    // The visitor's searches, the ones with text. Start-up also sends a blank search to seed
    // the range bounds; empty and unfiltered, the server never records it.
    server.use(http.post(`${DS_BASE}/search`, async ({ request }) => {
      const body = await request.clone().json() as { text?: string };
      if (body.text) sessions.push(new URL(request.url).searchParams.get('session'));
      return HttpResponse.json(SEARCH_RESPONSE);
    }));

    const { result } = setup();
    await waitFor(() => expect(result.current.isFetchingInitial).toBe(false));
    act(() => result.current.setQuery('shoe'));
    await waitFor(() => expect(result.current.state.results).not.toBeNull());
    act(() => result.current.setQuery('shoes'));
    await waitFor(() => expect(sessions.length).toBeGreaterThanOrEqual(2));

    expect(sessions[0]).toBeTruthy();
    expect(new Set(sessions).size).toBe(1);
    expect(sessions[0]).toBe(result.current.sessionId);
  });
});

describe('locale', () => {
  it('sends the browser language when the page names none', async () => {
    const sent: URLSearchParams[] = [];
    captureSearchParams(sent);
    const { result } = setup();
    await waitFor(() => expect(result.current.isFetchingInitial).toBe(false));
    act(() => result.current.setQuery('shoe'));
    await waitFor(() => expect(sent.length).toBeGreaterThan(0));

    expect(sent[0].get('locale')).toBe(navigator.language);
  });

  it('sends the page language when the page names one', async () => {
    const sent: URLSearchParams[] = [];
    captureSearchParams(sent);
    const { result } = setup({ locale: 'nb-NO' });
    await waitFor(() => expect(result.current.isFetchingInitial).toBe(false));
    act(() => result.current.setQuery('shoe'));
    await waitFor(() => expect(sent.length).toBeGreaterThan(0));

    expect(sent[0].get('locale')).toBe('nb-NO');
  });
});

describe('source and count', () => {
  it('sends neither by default, so a plain page counts with no surface named', async () => {
    const sent: URLSearchParams[] = [];
    captureSearchParams(sent);
    const { result } = setup();
    await waitFor(() => expect(result.current.isFetchingInitial).toBe(false));
    act(() => result.current.setQuery('shoe'));
    await waitFor(() => expect(sent.length).toBeGreaterThan(0));

    expect(sent[0].get('source')).toBeNull();
    expect(sent[0].get('count')).toBeNull();
    expect(sent[0].get('session')).toBeTruthy();
  });

  it('names the surface on every search', async () => {
    const sent: URLSearchParams[] = [];
    captureSearchParams(sent);
    const { result } = setup({ source: 'header' });
    await waitFor(() => expect(result.current.isFetchingInitial).toBe(false));
    act(() => result.current.setQuery('shoe'));
    await waitFor(() => expect(sent.length).toBeGreaterThan(0));

    expect(sent[0].get('source')).toBe('header');
    expect(sent[0].get('count')).toBeNull();
  });

  it('with count off, sends count=false on searches and on the select', async () => {
    const sent: URLSearchParams[] = [];
    captureSearchParams(sent);
    let select: unknown = null;
    server.use(http.post(`${DS_BASE}/events/select`, async ({ request }) => {
      select = await request.json();
      return new HttpResponse(null, { status: 202 });
    }));
    const { result } = setup({ source: 'observr', count: false });
    await waitFor(() => expect(result.current.isFetchingInitial).toBe(false));
    act(() => result.current.setQuery('shoe'));
    await waitFor(() => expect(result.current.state.queryId).toBe('q-1'));

    expect(sent[0].get('source')).toBe('observr');
    expect(sent[0].get('count')).toBe('false');
    const first = result.current.state.results![0];
    await act(() => result.current.selectResult!(first));
    expect(select).toEqual({ queryId: 'q-1', documentKey: first.documentKey, position: 1, count: false });
  });
});

describe('selectResult', () => {
  it('numbers the results by the position the visitor saw', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.isFetchingInitial).toBe(false));
    act(() => result.current.setQuery('shoe'));
    await waitFor(() => expect(result.current.state.results?.length).toBeGreaterThan(0));

    expect(result.current.state.results!.map(r => r.position)).toEqual(
      result.current.state.results!.map((_, i) => i + 1));
  });

  it('reports the chosen result with the queryId of its search', async () => {
    let sent: unknown = null;
    server.use(
      http.post(`${DS_BASE}/search`, () =>
        HttpResponse.json(SEARCH_RESPONSE, { headers: { 'Indx-Query-Id': 'q-123' } })),
      http.post(`${DS_BASE}/events/select`, async ({ request }) => {
        sent = await request.json();
        return new HttpResponse(null, { status: 202 });
      }),
    );

    const { result } = setup();
    await waitFor(() => expect(result.current.isFetchingInitial).toBe(false));
    act(() => result.current.setQuery('shoe'));
    await waitFor(() => expect(result.current.state.queryId).toBe('q-123'));

    const second = result.current.state.results![1];
    await act(() => result.current.selectResult!(second));

    expect(sent).toEqual({ queryId: 'q-123', documentKey: second.documentKey, position: 2 });
  });

  it('never throws when the event cannot be recorded', async () => {
    server.use(http.post(`${DS_BASE}/events/select`, () =>
      HttpResponse.json({ code: 'statisticsDisabled' }, { status: 404 })));

    const { result } = setup();
    await waitFor(() => expect(result.current.isFetchingInitial).toBe(false));
    act(() => result.current.setQuery('shoe'));
    await waitFor(() => expect(result.current.state.results?.length).toBeGreaterThan(0));

    await expect(result.current.selectResult!(result.current.state.results![0])).resolves.toBeUndefined();
  });
});

describe('convertResult', () => {
  it('credits a conversion to the search the document was chosen from, not the latest one', async () => {
    let n = 0;
    let sent: unknown = null;
    server.use(
      http.post(`${DS_BASE}/search`, async ({ request }) => {
        const body = await request.clone().json() as { text?: string };
        return HttpResponse.json(SEARCH_RESPONSE, { headers: { 'Indx-Query-Id': body.text ? `q-${++n}` : 'q-blank' } });
      }),
      http.post(`${DS_BASE}/events/select`, () => new HttpResponse(null, { status: 202 })),
      http.post(`${DS_BASE}/events/convert`, async ({ request }) => {
        sent = await request.json();
        return new HttpResponse(null, { status: 202 });
      }),
    );

    const { result } = setup();
    await waitFor(() => expect(result.current.isFetchingInitial).toBe(false));
    act(() => result.current.setQuery('shoe'));
    await waitFor(() => expect(result.current.state.queryId).toBe('q-1'));
    const chosen = result.current.state.results![0];
    await act(() => result.current.selectResult!(chosen));

    act(() => result.current.setQuery('boot'));
    await waitFor(() => expect(result.current.state.queryId).toBe('q-2'));
    await act(() => result.current.convertResult!(chosen.documentKey, 'order', { quantity: 2 }));

    expect(sent).toEqual({ queryId: 'q-1', documentKey: chosen.documentKey, type: 'order', quantity: 2 });
  });

  it('never throws when the event cannot be recorded', async () => {
    server.use(http.post(`${DS_BASE}/events/convert`, () =>
      HttpResponse.json({ code: 'statisticsDisabled' }, { status: 404 })));

    const { result } = setup();
    await waitFor(() => expect(result.current.isFetchingInitial).toBe(false));
    await expect(result.current.convertResult!(1, 'order')).resolves.toBeUndefined();
  });
});

describe('text keys', () => {
  // A text key is held under a number past what a JavaScript number holds exactly (6.0): the
  // client looks it up and reports it by its key as text; a number key goes as before.
  const TEXT_KEYED = {
    records: [
      { documentKey: -5123456789012345678, key: 'sku-007', score: 90 },
      { documentKey: 2, key: '2', score: 80 },
    ],
    facets: {},
    isFallback: false,
  };

  it('looks up and reports a text key by its text, a number key by its number', async () => {
    let looked: unknown = null;
    let selected: unknown = null;
    let converted: unknown = null;
    server.use(
      http.post(`${DS_BASE}/search`, () => HttpResponse.json(TEXT_KEYED, { headers: { 'Indx-Query-Id': 'q-t' } })),
      http.post(`${DS_BASE}/documents/lookup`, async ({ request }) => {
        looked = await request.json();
        return HttpResponse.json([{ id: 'sku-007', title: 'Shoe A' }, { id: 2, title: 'Shoe B' }]);
      }),
      http.post(`${DS_BASE}/events/select`, async ({ request }) => {
        selected = await request.json();
        return new HttpResponse(null, { status: 202 });
      }),
      http.post(`${DS_BASE}/events/convert`, async ({ request }) => {
        converted = await request.json();
        return new HttpResponse(null, { status: 202 });
      }),
    );

    const { result } = setup();
    await waitFor(() => expect(result.current.isFetchingInitial).toBe(false));
    act(() => result.current.setQuery('shoe'));
    await waitFor(() => expect(result.current.state.queryId).toBe('q-t'));
    await waitFor(() => expect(result.current.state.results?.length).toBe(2));

    expect(looked).toEqual(['sku-007', 2]);
    const [first, second] = result.current.state.results!;
    expect(first.key).toBe('sku-007');
    await act(() => result.current.selectResult!(first));
    expect(selected).toEqual({ queryId: 'q-t', key: 'sku-007', position: 1 });
    await act(() => result.current.convertResult!('sku-007', 'order'));
    expect(converted).toEqual({ queryId: 'q-t', key: 'sku-007', type: 'order' });
    await act(() => result.current.selectResult!(second));
    expect(selected).toEqual({ queryId: 'q-t', documentKey: 2, position: 2 });
  });
});
