// The first search on the server (29 Nov 2026): open the dataset and run the search a page's address
// asks for, anywhere JavaScript runs (Next.js, Remix, Astro, Express, a worker), and hand the page the
// answer as plain data. The page's SearchProvider starts from it (`serverState`): its first render
// holds the results and the filters, and nothing is asked again until the visitor changes something.
// No React here and no browser: the same createSearch the page runs, started and awaited.
import { createSearch, type SearchOptions, type SearchServerState } from './createSearch';
import type { SearchRoute } from './routing';

export interface LoadSearchStateOptions extends SearchOptions {
  /** The bearer token (a Search key): the server's own, and the page's too. Required. */
  preAuthenticatedToken: string;
  /** The search to run: what the page's address holds (`routeFromParams`). Left out, the empty one. */
  route?: SearchRoute;
  /** The page shows Highlights: the first answer carries their marks, and the page need not search again. */
  highlight?: boolean;
  /** The longest the search may take before it gives up, in ms. Default 10 000. */
  timeoutMs?: number;
}

/**
 * Opens the dataset and runs the route's search, then gives the search as plain data for
 * `<SearchProvider serverState>`. Rejects when the dataset cannot be opened (a wrong key, an unknown
 * dataset, the server unreachable) or the search fails, so the page can answer as it would to any
 * failed call. The search is recorded in the dataset's statistics as the page's first search.
 */
export async function loadSearchState(options: LoadSearchStateOptions): Promise<SearchServerState> {
  const { route, highlight = false, timeoutMs = 10_000, ...searchOptions } = options;
  const search = createSearch(searchOptions);
  if (route) search.applyRoute(route);
  if (highlight) search.wantHighlights(true);
  const blocked = () => !search.allowEmptySearch && search.searchText().trim() === '';
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => { stop(); reject(new Error(`The search took longer than ${timeoutMs} ms.`)); }, timeoutMs);
      const check = () => {
        const s = search.getSnapshot();
        if (s.authError) { stop(); reject(new Error(s.authError)); return; }
        if (s.isFetchingInitial || s.state.isLoading) return;
        if (s.state.error) { stop(); reject(new Error(s.state.error)); return; }
        // Done when the first search has answered, or when there is none to run (an empty text a
        // page does not search).
        if (s.state.results !== null || blocked()) { stop(); resolve(); }
      };
      const unsubscribe = search.subscribe(check);
      function stop() { clearTimeout(timer); unsubscribe(); }
      search.start();
      check();
    });
    return search.serverState();
  } finally {
    search.stop();
  }
}
