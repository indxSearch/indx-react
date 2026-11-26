import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { http, HttpResponse, delay } from 'msw';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { SearchMode } from '@indxsearch/indx-types';
import { server } from './mocks/server';
import { DOCUMENTS, SEARCH_RESPONSE } from './mocks/fixtures';

// Renders useSearchContext inside a SearchProvider.
// Uses preAuthenticatedToken to skip the Login call in most tests.
// enableFacets=false removes the debounced second search, keeping assertions simple.
function setup(props: Partial<React.ComponentProps<typeof SearchProvider>> = {}) {
  return renderHook(() => useSearchContext(), {
    wrapper: ({ children }) => (
      <SearchProvider
        url="http://localhost"
        team="team"
        dataset="test"
        preAuthenticatedToken="test-token"
        enableFacets={false}
        {...props}
      >
        {children}
      </SearchProvider>
    ),
  });
}

// ─── Helpers ────────────────────────────────────────────────────────────────

async function waitForAuth(result: ReturnType<typeof setup>['result']) {
  await waitFor(() => expect(result.current.isFetchingInitial).toBe(false));
}

// ─── Initialisation ─────────────────────────────────────────────────────────

describe('missing dataset', () => {
  it('fails on the status 404 and never creates a dataset', async () => {
    // PUT on the dataset route is the create endpoint. A typo'd name must end at the
    // status 404, not in a silently created, empty dataset.
    let putCalls = 0;
    const MISSING = 'http://localhost/api/teams/team/datasets/typo';
    server.use(
      http.get(`${MISSING}/status`, () => new HttpResponse(null, { status: 404 })),
      http.put(MISSING, () => {
        putCalls++;
        return HttpResponse.json({});
      }),
    );

    const { result } = setup({ dataset: 'typo' });
    await waitFor(() => expect(result.current.isFetchingInitial).toBe(false));
    expect(putCalls).toBe(0);
    expect(result.current.authError).toMatch(/404/);
    expect(result.current.authErrorInfo?.kind).toBe('notFound');
  });
});

describe('search-only keys', () => {
  it('starts without calling any endpoint that needs write access', async () => {
    // A Search-level API key can read status and field lists and search, and nothing that
    // writes. Earlier versions sent PUT …/datasets/{name} (create-or-open) on start, which
    // forced every front-end to ship a key that could change data.
    const writes: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method !== 'GET' && !/\/(search|search\/vector|search\/hybrid|documents\/lookup|filters\/[a-z]+)$/.test(new URL(request.url).pathname))
        writes.push(`${request.method} ${new URL(request.url).pathname}`);
    });

    const { result } = setup();
    await waitForAuth(result);
    server.events.removeAllListeners('request:start');
    expect(result.current.authError).toBeFalsy();
    expect(writes).toEqual([]);
  });
});

describe('initialisation', () => {
  it('completes auth and populates field lists', async () => {
    const { result } = setup();
    await waitForAuth(result);

    expect(result.current.state.filterableFields).toEqual(['price', 'category']);
    expect(result.current.state.facetableFields).toEqual(['price', 'category']);
    expect(result.current.state.sortableFields).toEqual(['price', 'title']);
  });

  it('seeds rangeBounds from the blank search facets', async () => {
    const { result } = setup({ enableFacets: true });
    await waitForAuth(result);

    // Blank search returns FACETS: price keys 10..200
    expect(result.current.state.rangeBounds).toEqual({
      price: { min: 10, max: 200 },
    });
  });
});

// ─── Empty search behaviour ──────────────────────────────────────────────────

describe('empty search', () => {
  it('suppresses results initially when allowEmptySearch is false', async () => {
    const { result } = setup({ allowEmptySearch: false });
    await waitForAuth(result);

    expect(result.current.state.resultsSuppressed).toBe(true);
    expect(result.current.state.results).toBeNull();
  });

  it('fires initial search when allowEmptySearch is true', async () => {
    const { result } = setup({ allowEmptySearch: true, enableFacets: false });
    await waitFor(() => expect(result.current.state.results).not.toBeNull());
    expect(result.current.state.results).toHaveLength(2);
  });
});

// ─── Search execution ────────────────────────────────────────────────────────

describe('search', () => {
  it('populates results after setQuery', async () => {
    const { result } = setup();
    await waitForAuth(result);

    act(() => result.current.setQuery('shoes'));

    await waitFor(() => expect(result.current.state.results).toHaveLength(2));
    expect(result.current.state.isLoading).toBe(false);
    expect(result.current.state.results![0].documentKey).toBe(1);
    expect(result.current.state.results![0].document).toEqual(DOCUMENTS[0]);
  });

  it('asks for the records with the search, and looks them up only from a server that did not send them', async () => {
    // 6.0 (11 Nov 2026): includeDocuments puts the records in the search's answer, one call per
    // keystroke. The fixtures' plain search answer is an older server's, which the lookup serves.
    const sent: unknown[] = [];
    let lookups = 0;
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/search', async ({ request }) => {
        const body = await request.json() as { includeDocuments?: boolean };
        sent.push(body.includeDocuments);
        return HttpResponse.json({ ...SEARCH_RESPONSE, documents: [{ id: 1, title: 'Sent along' }, DOCUMENTS[1]] });
      }),
      http.post('http://localhost/api/teams/team/datasets/test/documents/lookup', () => {
        lookups++;
        return HttpResponse.json(DOCUMENTS);
      }),
    );
    const { result } = setup();
    await waitForAuth(result);

    act(() => result.current.setQuery('shoes'));

    await waitFor(() => expect(result.current.state.results).toHaveLength(2));
    expect(sent.at(-1)).toBe(true);
    expect(result.current.state.results![0].document).toEqual({ id: 1, title: 'Sent along' });
    expect(lookups).toBe(0);
  });

  it('shows isLoading while a search is in flight', async () => {
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/search', async () => {
        await delay(50);
        return HttpResponse.json(SEARCH_RESPONSE);
      })
    );

    const { result } = setup();
    await waitForAuth(result);

    act(() => result.current.setQuery('shoes'));
    await waitFor(() => expect(result.current.state.isLoading).toBe(true));
    await waitFor(() => expect(result.current.state.isLoading).toBe(false));
  });

  it('clears active filters when query changes', async () => {
    const { result } = setup();
    await waitForAuth(result);

    act(() => result.current.setQuery('shoes'));
    await waitFor(() => expect(result.current.state.results).not.toBeNull());

    act(() => result.current.toggleFilter('category', 'running'));
    expect(result.current.state.filters).toEqual({ category: ['running'] });

    act(() => result.current.setQuery('boots'));
    expect(result.current.state.filters).toEqual({});
  });

  it('fires a new search when a filter is toggled', async () => {
    let searchCount = 0;
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/search', () => {
        searchCount++;
        return HttpResponse.json(SEARCH_RESPONSE);
      })
    );

    // Need facets enabled so filter effect triggers a search
    const { result } = setup({ enableFacets: true, facetDebounceDelayMillis: 0 });
    await waitForAuth(result);

    act(() => result.current.setQuery('shoes'));
    await waitFor(() => expect(result.current.state.results).not.toBeNull());

    const countBefore = searchCount;
    act(() => result.current.toggleFilter('category', 'running'));
    await waitFor(() => expect(searchCount).toBeGreaterThan(countBefore));
  });
});

// ─── Filters ─────────────────────────────────────────────────────────────────

describe('filters', () => {
  it('resetFilters clears all value and range filters', async () => {
    const { result } = setup();
    await waitForAuth(result);

    act(() => {
      result.current.toggleFilter('category', 'running');
      result.current.setRangeFilter('price', 20, 80);
    });
    expect(Object.keys(result.current.state.filters)).toHaveLength(1);
    expect(Object.keys(result.current.state.rangeFilters)).toHaveLength(1);

    act(() => result.current.resetFilters());
    expect(result.current.state.filters).toEqual({});
    expect(result.current.state.rangeFilters).toEqual({});
  });

  it('resetRangeFilter removes only the targeted range filter', async () => {
    const { result } = setup();
    await waitForAuth(result);

    act(() => {
      result.current.setRangeFilter('price', 20, 80);
      result.current.setRangeFilter('rating', 3, 5);
    });

    act(() => result.current.resetRangeFilter('price'));
    expect(result.current.state.rangeFilters).toEqual({ rating: { min: 3, max: 5 } });
  });

  it('resetSingleFilter removes a single value from a multi-value filter', async () => {
    const { result } = setup();
    await waitForAuth(result);

    act(() => {
      result.current.toggleFilter('category', 'running');
      result.current.toggleFilter('category', 'trail');
    });
    expect(result.current.state.filters.category).toHaveLength(2);

    act(() => result.current.resetSingleFilter('category', 'running'));
    expect(result.current.state.filters.category).toEqual(['trail']);
  });
});

// ─── Race conditions ──────────────────────────────────────────────────────────

describe('race condition protection', () => {
  it('ignores stale response from a superseded search', async () => {
    let unblockSlow!: () => void;
    const slowBlocked = new Promise<void>(r => { unblockSlow = r; });

    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/search', async ({ request }) => {
        const body = await request.json() as { text: string };
        if (body.text === 'slow') {
          await slowBlocked;
          // Would produce documentKey: 99 — should never reach state
          return HttpResponse.json({
            records: [{ documentKey: 99, score: 100 }],
            facets: {},
          });
        }
        return HttpResponse.json(SEARCH_RESPONSE);
      })
    );

    const { result } = setup();
    await waitForAuth(result);

    // Fire the slow query first, then immediately supersede it
    act(() => result.current.setQuery('slow'));
    act(() => result.current.setQuery('fast'));

    // fast response arrives — results should come from it
    await waitFor(() => expect(result.current.state.results).toHaveLength(2));
    expect(result.current.state.results![0].documentKey).toBe(1);

    // Now let the slow response through — state must not change
    await act(async () => {
      unblockSlow();
      await new Promise(r => setTimeout(r, 50));
    });

    expect(result.current.state.results).toHaveLength(2);
    expect(result.current.state.results![0].documentKey).toBe(1);
  });

  it('does not let a stale facet response overwrite range bounds or the facet layer', async () => {
    let unblockSlow!: () => void;
    const slowBlocked = new Promise<void>(r => { unblockSlow = r; });

    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/search', async ({ request }) => {
        const body = await request.json() as { text: string; enableFacets: boolean };
        if (body.text === 'slow' && body.enableFacets) {
          await slowBlocked;
          // Older query with a narrower price range — must never reach rangeBounds
          return HttpResponse.json({
            records: [{ documentKey: 99, score: 100 }],
            facets: { price: [{ key: '500', value: 1 }, { key: '600', value: 1 }] },
            isFallback: false,
          });
        }
        return HttpResponse.json(SEARCH_RESPONSE); // price 10–200
      })
    );

    // Facets on so range bounds are maintained; no debounce so each setQuery is one facet search.
    const { result } = setup({ enableFacets: true, facetDebounceDelayMillis: 0 });
    await waitForAuth(result);

    // Let the debounced facet search for 'slow' actually go out before superseding it.
    await act(async () => {
      result.current.setQuery('slow');
      await new Promise(r => setTimeout(r, 20));
    });
    act(() => result.current.setQuery('fast'));

    await waitFor(() => expect(result.current.state.rangeBounds.price).toEqual({ min: 10, max: 200 }));
    await waitFor(() => expect(result.current.state.results).toHaveLength(2));

    await act(async () => {
      unblockSlow();
      await new Promise(r => setTimeout(r, 50));
    });

    expect(result.current.state.rangeBounds.price).toEqual({ min: 10, max: 200 });
    expect(result.current.state.facetStats?.price).toEqual({ min: 10, max: 200 });

    // A follow-up search for the live query must still see it as the current query:
    // the global layer stays at the query's own bounds, not the stale 500–600.
    act(() => result.current.toggleFilter('category', 'running'));
    await new Promise(r => setTimeout(r, 50));
    expect(result.current.state.rangeBounds.price).toEqual({ min: 10, max: 200 });
  });
});

// ─── fetchMoreResults ─────────────────────────────────────────────────────────

describe('fetchMoreResults', () => {
  it('triggers a new search with an increased maxNumberOfRecordsToReturn', async () => {
    const searchBodies: { maxNumberOfRecordsToReturn: number }[] = [];
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/search', async ({ request }) => {
        const body = await request.json() as { maxNumberOfRecordsToReturn: number };
        searchBodies.push(body);
        return HttpResponse.json(SEARCH_RESPONSE);
      })
    );

    const { result } = setup({ maxResults: 5 });
    await waitForAuth(result);

    act(() => result.current.setQuery('shoes'));
    await waitFor(() => expect(result.current.state.results).not.toBeNull());

    const countBefore = searchBodies.length;
    act(() => result.current.fetchMoreResults(20));

    await waitFor(() => expect(searchBodies.length).toBeGreaterThan(countBefore));
    expect(searchBodies.at(-1)!.maxNumberOfRecordsToReturn).toBe(20);
  });
});

// ─── Errors ──────────────────────────────────────────────────────────────────

describe('errors', () => {
  it('stores a failed search as state.error and clears it on the next success', async () => {
    let fail = true;
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/search', () =>
        fail ? HttpResponse.json({ title: 'boom' }, { status: 500 }) : HttpResponse.json(SEARCH_RESPONSE))
    );

    const { result } = setup();
    await waitForAuth(result);

    act(() => result.current.setQuery('shoes'));
    await waitFor(() => expect(result.current.state.error).toMatch(/HTTP 500/));
    expect(result.current.state.results).toBeNull();

    fail = false;
    act(() => result.current.setQuery('shoes again'));
    await waitFor(() => expect(result.current.state.results).not.toBeNull());
    expect(result.current.state.error).toBeUndefined();
  });

  it('surfaces a failed filter call as an error rather than searching unfiltered', async () => {
    const searchBodies: any[] = [];
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/filters/value', () =>
        HttpResponse.json({ title: 'Invalid argument' }, { status: 400 })),
      http.post('http://localhost/api/teams/team/datasets/test/search', async ({ request }) => {
        searchBodies.push(await request.json());
        return HttpResponse.json(SEARCH_RESPONSE);
      })
    );

    const { result } = setup();
    await waitForAuth(result);
    act(() => result.current.setQuery('shoes'));
    await waitFor(() => expect(result.current.state.results).not.toBeNull());

    const before = searchBodies.length;
    act(() => result.current.toggleFilter('category', 'running'));
    await waitFor(() => expect(result.current.state.error).toMatch(/Value filter 'category' failed: HTTP 400/));
    expect(searchBodies.length).toBe(before); // no unfiltered search went out
  });
});

// ─── Settings ────────────────────────────────────────────────────────────────

describe('search settings', () => {
  it('fires a new search when a search-affecting setting changes', async () => {
    const searchBodies: any[] = [];
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/search', async ({ request }) => {
        searchBodies.push(await request.json());
        return HttpResponse.json(SEARCH_RESPONSE);
      })
    );

    const { result } = setup();
    await waitForAuth(result);
    act(() => result.current.setQuery('shoes'));
    await waitFor(() => expect(result.current.state.results).not.toBeNull());

    const before = searchBodies.length;
    act(() => result.current.setSearchSettings({ mode: SearchMode.Bm25f }));
    await waitFor(() => expect(searchBodies.length).toBe(before + 1));
    expect(searchBodies.at(-1).mode).toBe('Bm25f');
  });

  it('does not fire on display-only settings', async () => {
    let searchCount = 0;
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/search', () => {
        searchCount++;
        return HttpResponse.json(SEARCH_RESPONSE);
      })
    );

    const { result } = setup();
    await waitForAuth(result);
    act(() => result.current.setQuery('shoes'));
    await waitFor(() => expect(result.current.state.results).not.toBeNull());

    const before = searchCount;
    act(() => result.current.setSearchSettings({ showScore: false, placeholderText: 'x' }));
    await new Promise(r => setTimeout(r, 50));
    expect(searchCount).toBe(before);
  });

  it('keeps a user-chosen page size across query changes', async () => {
    const searchBodies: any[] = [];
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/search', async ({ request }) => {
        searchBodies.push(await request.json());
        return HttpResponse.json(SEARCH_RESPONSE);
      })
    );

    const { result } = setup({ maxResults: 10 });
    await waitForAuth(result);
    act(() => result.current.setQuery('shoes'));
    await waitFor(() => expect(result.current.state.results).not.toBeNull());

    act(() => result.current.setSearchSettings({ maxNumberOfRecordsToReturn: 50 }));
    await waitFor(() => expect(searchBodies.at(-1).maxNumberOfRecordsToReturn).toBe(50));

    // "Load more" grows the page, a new query resets to the chosen 50 — not the prop's 10.
    act(() => result.current.fetchMoreResults(80));
    await waitFor(() => expect(searchBodies.at(-1).maxNumberOfRecordsToReturn).toBe(80));

    const before = searchBodies.length;
    act(() => result.current.setQuery('boots'));
    await waitFor(() => expect(searchBodies.length).toBe(before + 1));
    expect(searchBodies.at(-1).maxNumberOfRecordsToReturn).toBe(50);
    expect(result.current.state.searchSettings.maxNumberOfRecordsToReturn).toBe(50);
  });

  it('refreshes results on filter and sort changes even with facets disabled', async () => {
    const searchBodies: any[] = [];
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/search', async ({ request }) => {
        searchBodies.push(await request.json());
        return HttpResponse.json(SEARCH_RESPONSE);
      })
    );

    const { result } = setup({ enableFacets: false });
    await waitForAuth(result);
    act(() => result.current.setQuery('shoes'));
    await waitFor(() => expect(result.current.state.results).not.toBeNull());

    let before = searchBodies.length;
    act(() => result.current.toggleFilter('category', 'running'));
    await waitFor(() => expect(searchBodies.length).toBe(before + 1));
    expect(searchBodies.at(-1).filter?.hashString).toBe('category=running');
    expect(searchBodies.at(-1).enableFacets).toBe(false);

    before = searchBodies.length;
    act(() => result.current.setSort('price', true));
    await waitFor(() => expect(searchBodies.length).toBe(before + 1));
    expect(searchBodies.at(-1).sortBy).toBe('price');
  });
});

describe('initialisation', () => {
  it('reports isFetchingInitial until the field lists are in state', async () => {
    // Panels validate fields once isFetchingInitial is false. The lists are copied
    // into state an effect after auth finishes, so the flag must cover that render
    // or every field reads as "not filterable" for a frame.
    const seen: { fetching: boolean; fields: number }[] = [];
    const { result } = setup();
    await waitFor(() => {
      seen.push({ fetching: result.current.isFetchingInitial, fields: result.current.state.filterableFields.length });
      expect(result.current.isFetchingInitial).toBe(false);
    });
    expect(seen.some(s => !s.fetching && s.fields === 0)).toBe(false);
    expect(result.current.state.filterableFields.length).toBeGreaterThan(0);
  });
});

// ─── Review of 1 Nov 2026 ────────────────────────────────────────────────────

const DS_URL = 'http://localhost/api/teams/team/datasets/test';

describe('clearing the query', () => {
  it('keeps a search still on its way from bringing the old results back', async () => {
    let release!: () => void;
    const held = new Promise<void>(r => { release = r; });
    server.use(http.post(`${DS_URL}/search`, async ({ request }) => {
      // Only the typed search is held; the provider's own blank search at start goes through.
      if ((await request.json() as { text: string }).text === 'shoes') await held;
      return HttpResponse.json(SEARCH_RESPONSE);
    }));

    const { result } = setup({ allowEmptySearch: false });
    await waitForAuth(result);
    act(() => result.current.setQuery('shoes'));
    await waitFor(() => expect(result.current.state.isLoading).toBe(true));
    act(() => result.current.setQuery(''));
    await act(async () => {
      release();
      await new Promise(r => setTimeout(r, 50));
    });

    expect(result.current.state.resultsSuppressed).toBe(true);
    expect(result.current.state.results).toBeNull();
    expect(result.current.state.isLoading).toBe(false);
  });
});

describe('typing before the page is ready', () => {
  it('searches the text once initialisation completes', async () => {
    let release!: () => void;
    const held = new Promise<void>(r => { release = r; });
    const searched: string[] = [];
    server.use(
      // Held, then falls through to the usual status handler.
      http.get(`${DS_URL}/status`, async () => { await held; }),
      http.post(`${DS_URL}/search`, async ({ request }) => {
        searched.push((await request.json() as { text: string }).text);
        return HttpResponse.json(SEARCH_RESPONSE);
      }),
    );

    const { result } = setup({ allowEmptySearch: false });
    act(() => result.current.setQuery('shoes'));
    await act(async () => { release(); });

    await waitFor(() => expect(result.current.state.results).toHaveLength(2));
    expect(searched.filter(t => t === 'shoes')).toHaveLength(1);
  });
});

// ─── Facets in flight ─────────────────────────────────────────────────────────

describe('facets in flight', () => {
  const SEARCH = 'http://localhost/api/teams/team/datasets/test/search';
  type Body = { text: string; enableFacets: boolean; maxNumberOfRecordsToReturn: number; includeDocuments?: boolean };

  /** Records answers at once; a facets-only search answers after `facetMs`, its counts naming its text. */
  function serve(facetMs: number) {
    const facetBodies: Body[] = [];
    let inFlight = 0, mostInFlight = 0;
    server.use(http.post(SEARCH, async ({ request }) => {
      const body = await request.json() as Body;
      if (body.enableFacets && body.maxNumberOfRecordsToReturn === 0) {
        facetBodies.push(body);
        mostInFlight = Math.max(mostInFlight, ++inFlight);
        await delay(facetMs);
        inFlight--;
        return HttpResponse.json({ records: [], facets: { genre: [{ key: body.text, value: 1 }] } });
      }
      return HttpResponse.json(SEARCH_RESPONSE);
    }));
    return { facetBodies, mostInFlight: () => mostInFlight };
  }

  it('keeps one facets-only search on its way while typing, and ends on the last text', async () => {
    const s = serve(60);
    const { result } = setup({ enableFacets: true });
    await waitForAuth(result);

    for (const text of ['t', 'to', 'toy', 'toy s']) {
      act(() => result.current.setQuery(text));
      await new Promise(r => setTimeout(r, 15));
    }
    // The records do not wait for the counts.
    await waitFor(() => expect(result.current.state.results).not.toBeNull());
    await waitFor(() => expect(result.current.state.facets?.genre?.[0]?.key).toBe('toy s'));

    expect(s.mostInFlight()).toBe(1);
    // Fewer than one per keystroke: the ones typed while one was out are folded into the next.
    expect(s.facetBodies.length).toBeLessThan(4);
    expect(s.facetBodies[s.facetBodies.length - 1].text).toBe('toy s');
    // Counts only: no records asked for, none sent.
    expect(s.facetBodies.every(b => b.maxNumberOfRecordsToReturn === 0 && !b.includeDocuments)).toBe(true);
  });

  it('shows the counts for an earlier text while typing goes on', async () => {
    serve(40);
    const { result } = setup({ enableFacets: true });
    await waitForAuth(result);

    act(() => result.current.setQuery('to'));
    await new Promise(r => setTimeout(r, 10));
    act(() => result.current.setQuery('toy'));
    // The answer for "to" lands while "toy" is the text, and is shown rather than dropped.
    await waitFor(() => expect(result.current.state.facets?.genre?.[0]?.key).toBe('to'));
    await waitFor(() => expect(result.current.state.facets?.genre?.[0]?.key).toBe('toy'));
  });

  it('with facetTiming="debounce", one search with facets once typing pauses', async () => {
    const s = serve(0);
    const { result } = setup({ enableFacets: true, facetTiming: 'debounce', facetDebounceDelayMillis: 80 });
    await waitForAuth(result);
    // The provider's own start asks for the facet keys; count what typing sends after it.
    const atStart = s.facetBodies.length;

    for (const text of ['t', 'to', 'toy']) {
      act(() => result.current.setQuery(text));
      await new Promise(r => setTimeout(r, 15));
    }
    await waitFor(() => expect(result.current.state.facets).toBeTruthy());
    await new Promise(r => setTimeout(r, 120));
    // The debounced search is a whole search with facets, not a facets-only one.
    expect(s.facetBodies.length).toBe(atStart);
  });
});

// ─── The adapter (25 Nov 2026) ──────────────────────────────────────────────

describe('SearchProvider over createSearch', () => {
  it('survives StrictMode: opens the dataset once and searches what is typed', async () => {
    let statusCalls = 0;
    server.use(http.get('http://localhost/api/teams/team/datasets/test/status', () => {
      statusCalls++;
      return HttpResponse.json({ systemState: 'Ready', documentCount: 100 });
    }));
    const { result } = renderHook(() => useSearchContext(), {
      wrapper: ({ children }) => (
        <React.StrictMode>
          <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="test-token" enableFacets={false}>
            {children}
          </SearchProvider>
        </React.StrictMode>
      ),
    });
    await waitForAuth(result);
    expect(statusCalls).toBe(1);
    act(() => result.current.setQuery('shoe'));
    await waitFor(() => expect(result.current.state.results?.length).toBeGreaterThan(0));
  });

  it('a new dataset is a new search', async () => {
    const seen: string[] = [];
    server.use(http.get('http://localhost/api/teams/team/datasets/:ds/status', ({ params }) => {
      seen.push(params.ds as string);
      return HttpResponse.json({ systemState: 'Ready', documentCount: 100 });
    }));
    let ds = 'test';
    const { result, rerender } = renderHook(() => useSearchContext(), {
      wrapper: ({ children }) => (
        <SearchProvider url="http://localhost" team="team" dataset={ds} preAuthenticatedToken="test-token" enableFacets={false}>
          {children}
        </SearchProvider>
      ),
    });
    await waitForAuth(result);
    ds = 'other';
    rerender();
    await waitFor(() => expect(seen).toEqual(['test', 'other']));
    expect(result.current.dataset).toBe('other');
  });
});
