// @vitest-environment node
// The search with no framework and no DOM (25 Nov 2026): createSearch driven directly, as a Vue,
// Svelte or plain-page adapter would drive it. Node, not jsdom, so nothing here can lean on a
// browser, and no React is imported.
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { createSearch } from '../core';
import { server } from './mocks/server';
import { SEARCH_RESPONSE } from './mocks/fixtures';

const DS_BASE = 'http://localhost/api/teams/team/datasets/test';

function open(options: Partial<Parameters<typeof createSearch>[0]> = {}) {
  return createSearch({ url: 'http://localhost', team: 'team', dataset: 'test', preAuthenticatedToken: 'test-token', ...options });
}

/** Resolves when the snapshot satisfies the condition, checking at every change. */
function until(search: ReturnType<typeof createSearch>, ok: () => boolean, ms = 2000): Promise<void> {
  return new Promise((resolve, reject) => {
    if (ok()) return resolve();
    const timer = setTimeout(() => { stop(); reject(new Error('timed out')); }, ms);
    const stop = search.subscribe(() => { if (ok()) { clearTimeout(timer); stop(); resolve(); } });
  });
}

/** The search requests sent, with their bodies. */
function recordSearches() {
  const sent: any[] = [];
  server.use(http.post(`${DS_BASE}/search`, async ({ request }) => {
    sent.push(await request.json());
    return HttpResponse.json(SEARCH_RESPONSE);
  }));
  return sent;
}

describe('createSearch, without a framework', () => {
  it('opens the dataset, reads its fields and searches what is typed', async () => {
    const search = open({ enableFacets: false });
    expect(search.getSnapshot().isFetchingInitial).toBe(true);
    search.start();
    await until(search, () => !search.getSnapshot().isFetchingInitial);
    expect(search.getSnapshot().state.filterableFields).toEqual(['price', 'category']);
    expect(search.getSnapshot().state.fieldTypes.price).toBe('Number');

    search.setQuery('shoe');
    await until(search, () => (search.getSnapshot().state.results?.length ?? 0) > 0);
    const { results, resultsSuppressed } = search.getSnapshot().state;
    expect(resultsSuppressed).toBe(false);
    expect(results![0].position).toBe(1);
  });

  it('changes made together are searched with all of them', async () => {
    const sent = recordSearches();
    const search = open({ enableFacets: false });
    search.start();
    await until(search, () => !search.getSnapshot().isFetchingInitial);
    search.setQuery('shoe');
    await until(search, () => search.getSnapshot().state.results !== null);
    sent.length = 0;

    // A filter and a sort in the same tick. As the hooks' effects did in one commit, the filter and
    // the sort each search (the first answer is superseded), and each search carries both.
    search.toggleFilter('category', 'running');
    search.setSort('price', true);
    expect(sent).toHaveLength(0); // nothing goes inside the tick
    await until(search, () => !search.getSnapshot().state.isLoading && sent.length === 2);
    for (const body of sent) {
      expect(body.sortBy).toBe('price');
      expect(body.filter).toBeDefined();
    }
  });

  // A sort the visitor chose is the field's order: no reranker and no boost rules, which would
  // order the list before it; the bury rules stay. The page's own order (defaultSort) is a
  // tie-break within relevance and leaves both on (1 Dec 2026).
  it("the visitor's sort leaves the reranker and the boost rules out", async () => {
    const sent = recordSearches();
    const search = open({ enableFacets: false, ranking: { share: 0.3 } });
    search.start();
    await until(search, () => !search.getSnapshot().isFetchingInitial);
    search.setQuery('shoe');
    await until(search, () => search.getSnapshot().state.results !== null);
    expect(sent.at(-1).ranking).toEqual({ share: 0.3 });
    expect(sent.at(-1).sortBy).toBeUndefined();

    sent.length = 0;
    search.setSort('price', true);
    await until(search, () => !search.getSnapshot().state.isLoading && sent.length > 0);
    const body = sent.at(-1);
    expect(body.sortBy).toBe('price');
    expect(body.sortAscending).toBe(true);
    expect(body.ranking).toEqual({ share: 0.3, rerank: false, boostRules: false });
    expect(body.ranking.buryRules).toBeUndefined();

    sent.length = 0;
    search.setSort(null, true);
    await until(search, () => !search.getSnapshot().state.isLoading && sent.length > 0);
    expect(sent.at(-1).sortBy).toBeUndefined();
    expect(sent.at(-1).ranking).toEqual({ share: 0.3 });
  });

  it("the page's own order is sent within relevance, until the visitor chooses one", async () => {
    const sent = recordSearches();
    const search = open({ enableFacets: false, defaultSort: { field: 'price', ascending: false } });
    search.start();
    await until(search, () => !search.getSnapshot().isFetchingInitial);
    search.setQuery('shoe');
    await until(search, () => search.getSnapshot().state.results !== null);
    const page = sent.at(-1);
    expect(page.sortBy).toBe('price');
    expect(page.sortAscending).toBe(false);
    expect(page.ranking?.rerank).toBeUndefined();
    expect(page.ranking?.boostRules).toBeUndefined();
    expect(search.getSnapshot().state.sortBy).toBeUndefined(); // not shown as the visitor's

    sent.length = 0;
    search.setSort('price', true);
    await until(search, () => !search.getSnapshot().state.isLoading && sent.length > 0);
    expect(sent.at(-1).sortAscending).toBe(true);
    expect(sent.at(-1).ranking).toMatchObject({ rerank: false, boostRules: false });
  });

  it("in Bm25f mode the visitor's sort keeps the reranker, which sorts every candidate", async () => {
    const sent = recordSearches();
    const search = open({ enableFacets: false, mode: 'Bm25f' as any });
    search.start();
    await until(search, () => !search.getSnapshot().isFetchingInitial);
    search.setQuery('shoe');
    search.setSort('price', true);
    await until(search, () => !search.getSnapshot().state.isLoading && sent.some(b => b.sortBy === 'price'));
    const body = sent.filter(b => b.sortBy === 'price').at(-1);
    expect(body.ranking.rerank).toBeUndefined();
    expect(body.ranking.boostRules).toBe(false);
  });

  it('a cleared field drops what is on its way and suppresses the results', async () => {
    const search = open({ enableFacets: false });
    search.start();
    await until(search, () => !search.getSnapshot().isFetchingInitial);
    search.setQuery('shoe');
    search.setQuery('');
    await new Promise(r => setTimeout(r, 100));
    const { state } = search.getSnapshot();
    expect(state.resultsSuppressed).toBe(true);
    expect(state.isLoading).toBe(false);
    expect(state.results).toBeNull();
  });

  it('keeps a failed setup as its error, and retry opens the dataset again', async () => {
    server.use(http.get(`${DS_BASE}/status`, () => HttpResponse.json({}, { status: 404 }), { once: true }));
    const errors = console.error;
    console.error = () => {};
    try {
      const search = open();
      search.start();
      await until(search, () => !!search.getSnapshot().authError);
      expect(search.getSnapshot().authErrorInfo).toBeDefined();
      search.retry();
      await until(search, () => !search.getSnapshot().isFetchingInitial && !search.getSnapshot().authError);
      expect(search.getSnapshot().state.facetableFields).toEqual(['price', 'category']);
    } finally {
      console.error = errors;
    }
  });

  it('gives one snapshot between changes and a new one after each', async () => {
    const search = open();
    const first = search.getSnapshot();
    expect(search.getSnapshot()).toBe(first);
    let told = 0;
    search.subscribe(() => { told++; });
    search.setQuery('x');
    expect(told).toBe(1);
    expect(search.getSnapshot()).not.toBe(first);
    expect(search.getSnapshot().state.query).toBe('x');
  });
});
