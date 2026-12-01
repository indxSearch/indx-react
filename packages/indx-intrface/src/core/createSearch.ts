// The search, with no framework in it (25 Nov 2026). Everything a search page holds and does lives
// here: the state, the actions that change it, when a change searches, the requests and the order
// their answers are taken in. An adapter subscribes to it and renders: React's SearchProvider is
// one, and a Vue, Svelte or plain-DOM one is the same thin layer. Until then this was SearchProvider,
// useSearchExecution and useIndxAuth, written as hooks; the behaviour is theirs, kept as it was.
//
// When a change searches: an action changes the state at once and schedules a flush in a microtask.
// The flush compares what a search depends on with what it saw last, in the order the hooks' effects
// ran (setup, text, filters, sort, settings), so several changes made together search once, with all
// of them, as a React commit did.
import type { SearchMode } from '@indxsearch/types';
import type { MatchSetup, CandidateSetup, RankingProxy } from '@indxsearch/types';
import { buildFilterProxy } from '../context/buildFilterProxy';
import { IndxApiError } from '../context/IndxApiError';
import { describeSearchError, SearchSetupError, type SearchErrorInfo } from '../context/searchError';
import { keyBody, recordKey } from '../utils/keys';
import { initializeDataset, type DatasetInfo } from './initializeDataset';
import { routeKey, routeOf, type SearchRoute } from './routing';
import type { PlannedFilter } from './filterPlan';
import {
  DEFAULT_PLACEHOLDER,
  hierarchyKey,
  hierarchyPath,
  type AskPicks,
  type FacetPick,
  type FacetValueHit,
  type FilterDescription,
  type NumericRange,
  type PositionFilter,
  type SearchResult,
  type SearchSettings,
  type SearchState,
  type ValueMatch,
} from './types';

/** The options a search may change while it runs (an adapter passes its props on every render). */
export interface LiveSearchOptions {
  allowEmptySearch?: boolean;
  /** Read when initialisation runs (at start, or a retry after a failure). */
  preAuthenticatedToken?: string;
  facetDebounceDelayMillis?: number;
  /** How the facet counts follow typing. `inFlight` (default, 18 Nov 2026): one facets-only search
   *  always on its way, the next sent as soon as it lands. `debounce`: one search with facets once
   *  typing pauses for `facetDebounceDelayMillis`. */
  facetTiming?: 'inFlight' | 'debounce';
  enableDebugLogs?: boolean;
  /** Names this search surface in the statistics: a search box, an app ("header", "app"). */
  source?: string;
  /** The page's language for the statistics, a BCP 47 tag. Absent, the document's `lang`, else the browser's. */
  locale?: string;
  /** false: searches and selects from here are stored but not counted (a test page, an agent). */
  count?: boolean;
  /** The text to search for what is typed, when it is not the typed text itself. */
  searchTextOf?: (typed: string) => string;
}

export interface SearchOptions extends LiveSearchOptions {
  url: string;
  team: string;
  dataset: string;
  maxResults?: number;
  /** Fixed for the search's life. */
  enableFacets?: boolean;
  /** One result per value of this field (or these fields), the best ranked of each: one card per
   *  product where the records are its variants, one per title where they are editions (30 Nov
   *  2026; the server's collapseBy, InstantSearch's distinct). The field must have a role and hold one
   *  value per record. The count and the facets are still of every record. Fixed for the search's life. */
  distinct?: string | string[];
  mode?: SearchMode;
  match?: MatchSetup;
  candidates?: CandidateSetup;
  ranking?: RankingProxy;
  /** The page's own order, a field and a direction: within relevance, the reranker and the
   *  dataset's boost rules deciding first and the field breaking their ties. Sent while the visitor
   *  has chosen no order of their own (setSort), and not shown as one. Fixed for the search's life
   *  (1 Dec 2026). */
  defaultSort?: { field: string; ascending: boolean };
  /** The search as the server left it (loadSearchState, 29 Nov 2026): the page starts from it, with
   *  its results, facets and fields, and asks the server nothing until the visitor changes something.
   *  Needs `preAuthenticatedToken`. */
  serverState?: SearchServerState;
}

/** A search run on the server, to start the page from: plain data, safe to pass from a server
 *  component to a client one or to write into the HTML. Made by `loadSearchState`. */
export interface SearchServerState {
  version: 1;
  /** What opening the dataset found: its fields, their types, its values over every record. */
  info: DatasetInfo;
  /** The search: its text, filters, order and page, and what it found. */
  state: SearchState;
}

/** What an adapter renders from. A new object on every change, the same one between changes. */
export interface SearchSnapshot {
  state: SearchState;
  /** True until the dataset has answered and its fields are in the state. */
  isFetchingInitial: boolean;
  /** Set when initialisation failed (bad token, unknown dataset, unreachable server). */
  authError?: string;
  authErrorInfo?: SearchErrorInfo;
  /** Min and max per numeric field over the whole dataset; `state.rangeBounds` follows the query. */
  datasetBounds: Record<string, { min: number; max: number }>;
  /** Every facetable field's values over the whole dataset, with counts: the start's blank search.
   *  Empty until it has answered, or when it failed. */
  datasetFacets: Record<string, { key: string; value: number | null }[]>;
  /** The dataset's filters as its owner set them in the console; null on a server without them. */
  datasetFilterPlan: PlannedFilter[] | null;
  /** The assistant's picks, while they are the list (for the text they were shown for). */
  picks: AskPicks | null;
  /** Moves each time the bearer token is set. React's hooks key their requests on authenticatedFetch,
   *  so its adapter hands out a new one when this moves: a request made before the token was there
   *  is made again once it is. */
  tokenVersion: number;
}

export interface SearchController {
  readonly url: string;
  readonly team: string;
  readonly dataset: string;
  readonly sessionId: string;
  readonly facetsEnabled: boolean;
  readonly allowEmptySearch: boolean;
  readonly source: string | undefined;
  readonly count: boolean;

  getSnapshot(): SearchSnapshot;
  subscribe(listener: () => void): () => void;
  /** Opens the dataset and runs the first search. Idempotent. */
  start(): void;
  /** Stops the timers. A later start() picks up again (React's StrictMode stops and starts once). */
  stop(): void;
  setOptions(options: LiveSearchOptions): void;
  /** What the search runs on: the typed text, or what `searchTextOf` makes of it. */
  searchText(): string;

  authenticatedFetch(url: string, options?: RequestInit): Promise<Response>;
  setQuery(query: string): void;
  toggleFilter(field: string, value: string, exclusive?: boolean, pickedFrom?: { text: string; fallback: boolean }): void;
  setValueMatch(field: string, match: ValueMatch): void;
  /** A field's values asked for by its panel as needed, not counted in every search (29 Nov 2026). */
  setValuesOnDemand(field: string, on: boolean): void;
  /** The search as it stands, as plain data to start another page from (see `loadSearchState`). */
  serverState(): SearchServerState;
  /** A Highlight came onto the page (true) or left it: while any is there, searches carry the match report. */
  wantHighlights(on: boolean): void;
  /** How a panel names its field's filters (the chips of ActiveFiltersPanel); undefined takes the
   *  description away. Never searches. */
  describeFilter(field: string, description: FilterDescription | undefined): void;
  setRangeFilter(field: string, min: number, max: number): void;
  /** Records within a distance of a point on a field of latitude and longitude; null takes it away. */
  setPositionFilter(field: string, position: PositionFilter | null): void;
  /** A field's facet counted without its own range filter (on), as a histogram shows the bars beside its pick. */
  setOwnRangeCounting(field: string, on: boolean): void;
  resetFilters(): void;
  resetSingleFilter(field: string, value: string, isUserAction?: boolean): void;
  resetRangeFilter(field: string, isUserAction?: boolean): void;
  toggleBucketFilter(field: string, range: NumericRange, exclusive?: boolean): void;
  resetBucketFilter(field: string, range?: NumericRange, isUserAction?: boolean): void;
  /** The order the visitor chose ("Price: low to high"), null for none: the matching records by the
   *  field, the nearest typo level first. The reranker and the dataset's boost rules are left out
   *  while it holds (ranking.rerank and ranking.boostRules false), since they would order the list
   *  before the field; the bury rules stay. A page's own order is `defaultSort` (1 Dec 2026). */
  setSort(field: string | null, ascending: boolean): void;
  /** Chooses a path in a hierarchy (`fields`, its levels from the top): each level is filtered to
   *  its value and the levels below it cleared. An empty path clears the hierarchy. */
  setHierarchy(fields: string[], path: string[]): void;
  /** Shows a numbered page, from 1, of searchSettings.maxNumberOfRecordsToReturn records. Searches
   *  for the records alone: the count and the facets are the same on every page. A new query,
   *  filter, sort or setting goes back to the first page. */
  setPage(page: number): void;
  /** The page size the search was created with (maxResults): what SearchPerPage shows until the
   *  visitor chooses another, and what the address leaves out. */
  readonly defaultPageSize: number;
  /** Sets the query, filters, order and page at once, as an address holds them (routing.ts): what
   *  the route leaves out is cleared. One search, on the route's page. The same route again does
   *  nothing. */
  applyRoute(route: SearchRoute): void;
  setDebounceDelay(ms: number): void;
  setSearchSettings(settings: Partial<SearchSettings>): void;
  fetchMoreResults(newMax: number): void;
  /** Tries again after a failure: initialisation when that failed, otherwise the last search. */
  retry(): void;
  selectResult(result: SearchResult): Promise<void>;
  convertResult(documentKey: number | string, type: string, options?: { queryId?: string; quantity?: number }): Promise<void>;
  searchFacetValues(field: string, text: string, rows: number, among?: string[]): Promise<{ values: FacetValueHit[]; fallback: boolean } | null>;
  /** A field's values that match what was typed (its commonest with no text), counted in the
   *  visitor's search as its facet would count them: for a field whose values are on demand. */
  searchFacetValuesInSearch(field: string, text: string, rows: number): Promise<{ values: FacetValueHit[]; fallback: boolean } | null>;
  /** The page's sections (SearchSections, 30 Nov 2026): the visitor's text in named sections of the
   *  dataset, each its own filter, rows and count, in one search/groups call. Not in the statistics:
   *  the page's own search is the visitor's. Null before sign-in. */
  searchSections(sections: SectionQuery[]): Promise<Record<string, SectionAnswer> | null>;
  runAsAgent(change: () => void): void;
  setAgentMarking(on: boolean): void;
  showPicks(picks: AskPicks | null): void;
  searchAsTyped(): void;
}

/**
 * A random id for this page load, sent as `?session=` on every search. It identifies no one and
 * is kept only in memory; it lets the server count the search a visitor settled on rather than
 * every keystroke and every re-send (a facet refresh, a new sort, load more).
 */
function newSessionId(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** The document's lang, else the browser's preferred language; undefined off the browser. */
function pageLanguage(): string | undefined {
  if (typeof document !== 'undefined' && document.documentElement.lang) return document.documentElement.lang;
  if (typeof navigator !== 'undefined' && navigator.language) return navigator.language;
  return undefined;
}

/** One section of a sectioned search: its name, a filter expression for it (`type = "guide"`), how many
 *  records it lists and, optionally, a filter to count by instead. */
export interface SectionQuery {
  name: string; filter?: string; rows: number; countFilter?: string;
  /** Whether the section shows the closest records when none holds the words (the fallback). Off by
   *  default: beside the other sections it is noise ("regnjakke" listed 37 categories of spare parts). */
  fallback?: boolean;
}
/** A section's answer: its records with their JSON, and how many it holds; or why it failed. */
export type SectionAnswer = { results: SearchResult[]; count: number; error?: undefined } | { results: []; count: 0; error: string };

/** The most groups distinct's count reads; more is said as "at least" (30 Nov 2026). */
const DISTINCT_COUNT_LIMIT = 1000;

const sameRange = (a: NumericRange, b: NumericRange) => a.min === b.min && a.max === b.max;

const EMPTY_INFO: DatasetInfo = {
  initialFacetStats: {},
  initialFacetKeys: {},
  initialFacets: {},
  filterPlan: null,
  filterableFields: [],
  facetableFields: [],
  sortableFields: [],
  fieldTypes: {},
  totalDocumentCount: 0,
};

/** What a search depends on, as the flush last saw it. */
interface Seen {
  query: string;
  allowEmptySearch: boolean;
  filterRevision: number;
  sortBy: string | undefined;
  sortAscending: boolean | undefined;
  maxResults: number;
  mode: SearchMode | undefined;
  refocus: boolean | undefined;
  match: MatchSetup;
  candidates: CandidateSetup;
  ranking: RankingProxy;
  minimumScore: number;
  debounceDelay: number | undefined;
  page: number;
}

export function createSearch(options: SearchOptions): SearchController {
  const { url, team, dataset } = options;
  const facetsEnabled = options.enableFacets ?? true;
  const collapseBy = options.distinct == null ? [] : [options.distinct].flat().filter(f => f.length > 0);
  const sessionId = newSessionId();
  const live = liveOptions(options);

  // ---- State -----------------------------------------------------------------------------------

  const maxResults = options.maxResults ?? 10;
  const defaultSort = options.defaultSort;
  /** How many Highlights are on the page: the report is asked for while there is one. */
  let highlightCount = 0;
  let state: SearchState = {
    query: '',
    results: null,
    isLoading: false,
    resultsSuppressed: !live.allowEmptySearch,
    facetDebounceDelayMillis: options.facetDebounceDelayMillis ?? 500,
    filterableFields: [],
    facetableFields: [],
    sortableFields: [],
    fieldTypes: {},
    filters: {},
    valueMatch: {},
    rangeFilters: {},
    bucketFilters: {},
    positionFilters: {},
    filterRevision: 0,
    fieldsSeeded: false,
    distinctBy: options.distinct == null ? undefined : [options.distinct].flat().filter(f => f.length > 0),
    facetStats: {},
    rangeBounds: {},
    searchSettings: {
      maxNumberOfRecordsToReturn: maxResults,
      mode: options.mode,
      match: options.match ?? {},
      candidates: options.candidates ?? {},
      ranking: options.ranking ?? {},
      minimumScore: 0,
      showScore: true,
      placeholderText: DEFAULT_PLACEHOLDER,
    },
  };

  // Initialisation (was useIndxAuth).
  let token: string | null = null;
  let tokenVersion = 0;
  let isFetchingInitial = true;
  let authError: string | null = null;
  let authErrorInfo: SearchErrorInfo | null = null;
  let info: DatasetInfo = EMPTY_INFO;
  let initAttempt = 0;
  let started = false;

  // The typed text the visitor asked to have searched as typed, and the assistant's picks with the
  // text they were for.
  let asTyped: string | null = null;
  let picked: { picks: AskPicks; query: string } | null = null;

  // The page size the user wants. Starts at maxResults and follows setSearchSettings; a new query
  // resets the "load more" expansion back to this value rather than to the option.
  let userMaxResults = maxResults;
  let shouldFetchMore = false;

  // Started from a search the server ran: its dataset, its fields and its answer, nothing to fetch.
  const seeded = options.serverState?.version === 1 ? options.serverState : undefined;
  if (seeded) {
    info = seeded.info;
    state = { ...state, ...seeded.state, isLoading: false, fieldsSeeded: true };
    isFetchingInitial = false;
    userMaxResults = seeded.state.pageSize ?? maxResults;
  }
  // A route sets the page with the rest: the flush keeps it instead of going back to the first.
  let keepPage = false;

  // Agents' searches: whether they are marked, and when an agent's change last left its mark.
  let agentMarking = false;
  let agentMark = 0;

  const listeners = new Set<() => void>();
  let snapshot: SearchSnapshot | null = null;

  function notify() {
    snapshot = null;
    for (const listener of [...listeners]) listener();
  }

  function setState(update: (prev: SearchState) => SearchState) {
    const next = update(state);
    if (next === state) return;
    state = next;
    notify();
    scheduleFlush();
  }

  function getSnapshot(): SearchSnapshot {
    snapshot ??= {
      state,
      isFetchingInitial: isFetchingInitial || !state.fieldsSeeded,
      authError: authError ?? undefined,
      authErrorInfo: authErrorInfo ?? undefined,
      datasetBounds: info.initialFacetStats,
      datasetFacets: info.initialFacets,
      datasetFilterPlan: info.filterPlan,
      picks: picked && picked.query === state.query ? picked.picks : null,
      tokenVersion,
    };
    return snapshot;
  }

  function textOf(typed: string): string {
    return !live.searchTextOf || typed === asTyped ? typed : live.searchTextOf(typed);
  }

  const log = (...args: unknown[]) => { if (live.enableDebugLogs) console.log(...args); };

  // ---- Requests --------------------------------------------------------------------------------

  function authenticatedFetch(fetchUrl: string, init: RequestInit = {}): Promise<Response> {
    if (!token) {
      throw new Error('No authentication token available');
    }
    return fetch(fetchUrl, {
      ...init,
      headers: {
        ...init.headers,
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async function initialize() {
    const attempt = ++initAttempt;
    authError = null;
    authErrorInfo = null;
    isFetchingInitial = true;
    notify();
    try {
      const result = await initializeDataset({
        url,
        team,
        dataset,
        preAuthenticatedToken: live.preAuthenticatedToken,
        enableDebugLogs: live.enableDebugLogs,
        onToken: t => {
          if (attempt !== initAttempt) return;
          token = t;
          tokenVersion++;
          notify();
        },
      });
      if (attempt !== initAttempt) return;
      info = result;
    } catch (err) {
      if (attempt !== initAttempt) return;
      // Kept, not rethrown: nobody awaits initialisation, so a rethrow is an unhandled rejection.
      // authError is the supported signal.
      authError = err instanceof Error ? err.message : String(err);
      authErrorInfo = describeSearchError(err, { team, dataset });
    }
    isFetchingInitial = false;
    // Seed what initialisation found (on a failure too, empty, so no panel waits for ever).
    setState(prev => ({
      ...prev,
      facetStats: info.initialFacetStats,
      rangeBounds: info.initialFacetStats,
      totalDocumentCount: info.totalDocumentCount,
      filterableFields: info.filterableFields,
      facetableFields: info.facetableFields,
      sortableFields: info.sortableFields,
      fieldTypes: info.fieldTypes,
      listFields: info.listFields ?? [],
      fieldsSeeded: true,
    }));
  }

  // What performSearch keeps between searches.
  let latestRequestId = 0;
  // The facet counts' own order (facets in flight, 18 Nov 2026). A facets-only search does not take
  // a request id, so it never makes the keystroke's search stale; it is dropped instead when a search
  // that carried authoritative facets (a filter, a sort, an empty search) or a cleared field came
  // after it was sent (the epoch), or when a later facets-only answer has already been shown.
  let facetEpoch = 0;
  // Whether the last search was an agent's: its facets-only follow-ups go marked as it did.
  let lastByAgent = false;
  let facetSent = 0;
  let facetShown = 0;
  // A search from the server has had its first search.
  let hasInitialized = !!seeded;
  let fixedFacetStats: Record<string, { min: number; max: number }> = {};
  let lastQueryText = '';
  let lastRangeBoundsQuery = '';

  async function performSearch({ enableFacets, pick, facetsOnly = false }: { enableFacets: boolean; pick?: FacetPick; facetsOnly?: boolean }): Promise<void> {
    if (!token) return;
    // What the search was sent with: the answer is read against it, never against later changes.
    const s = state;
    const query = textOf(s.query);
    const typed = s.query;
    const sentFixedFacetStats = fixedFacetStats;
    const sentLastQueryText = lastQueryText;
    const sentLastRangeBoundsQuery = lastRangeBoundsQuery;
    const { allowEmptySearch, source, locale, count, enableDebugLogs } = live;
    const settings = s.searchSettings;
    const pageSize = userMaxResults;

    // Before the request id and the loading flag: a search that is not sent must not leave
    // isLoading on, nor make the search in flight look superseded.
    const isEmptyQuery = query.trim() === '';
    if (isEmptyQuery && !allowEmptySearch) return;
    // A facets-only search leaves the results' order alone: no request id, no loading flag.
    const currentRequestId = facetsOnly ? latestRequestId : ++latestRequestId;
    const facetNumber = facetsOnly ? ++facetSent : 0;
    if (facetsOnly) enableFacets = true;
    else setState(prev => ({ ...prev, isLoading: true }));

    // Backend rejects empty text + enableFacets=false
    if (isEmptyQuery) enableFacets = true;
    // A search bringing its own facets makes the facets-only ones sent before it stale.
    const epoch = facetsOnly || !enableFacets ? facetEpoch : ++facetEpoch;

    try {
      // 1) Build the combined filter proxy, plus one per OR field with a selection.
      //    Facet counts come from the documents the filter admits, so a field whose
      //    values are ORed cannot take its counts from the main search: on a scalar
      //    field, selecting "red" leaves only red in the result set, and every other
      //    value drops out of the panel before the user can add it. Each such field
      //    gets a facets-only search whose filter leaves that field out, and the
      //    panel reads that field's counts from there instead. Built and sent in
      //    parallel with the main search, so latency stays one round trip.
      //    Buckets are disjoint ranges, so a field with selected buckets is an OR
      //    field by construction and gets the same treatment.
      //    A hierarchy is the same in steps: each chosen level is counted with the filter on it
      //    and every level below it left out, so the menu keeps the level's siblings (the other
      //    categories beside the one chosen), and the level below the path comes from the main
      //    search, the chosen category's children.
      const sides: { field: string; filters: Record<string, string[]>; buckets: Record<string, NumericRange[]>; ranges?: Record<string, NumericRange> }[] = [];
      if (enableFacets) {
        const orFields = new Set([
          ...Object.keys(s.filters).filter(field => s.valueMatch[field] === 'any' && (s.filters[field]?.length ?? 0) > 0),
          ...Object.keys(s.bucketFilters).filter(field => (s.bucketFilters[field]?.length ?? 0) > 0),
        ]);
        for (const field of orFields) {
          if (s.onDemandFields?.includes(field)) continue;
          sides.push({ field, filters: { ...s.filters, [field]: [] }, buckets: { ...s.bucketFilters, [field]: [] } });
        }
        for (const levels of Object.values(s.hierarchies ?? {})) {
          const depth = hierarchyPath(s, levels).length;
          for (let i = 0; i < depth; i++) {
            if (orFields.has(levels[i])) continue;
            const filters = { ...s.filters };
            for (const below of levels.slice(i)) delete filters[below];
            sides.push({ field: levels[i], filters, buckets: s.bucketFilters });
          }
        }
        // A histogram's field counted without its own range: the bars beside the one picked.
        for (const field of s.ownRangeFields ?? []) {
          if (!s.rangeFilters[field] || orFields.has(field)) continue;
          const ranges = { ...s.rangeFilters };
          delete ranges[field];
          sides.push({ field, filters: s.filters, buckets: s.bucketFilters, ranges });
        }
      }
      const [filterProxy, ...sideProxies] = await Promise.all([
        buildFilterProxy(s.filters, s.rangeFilters, url, team, dataset, authenticatedFetch, s.valueMatch, s.bucketFilters, s.fieldTypes, s.positionFilters),
        ...sides.map(side =>
          buildFilterProxy(side.filters, side.ranges ?? s.rangeFilters, url, team, dataset, authenticatedFetch, s.valueMatch, side.buckets, s.fieldTypes, s.positionFilters)
        ),
      ]);

      // 2) Determine if we should fetch results
      // Facets only: no records, so the answer is the counts alone.
      const shouldFetchResults = !facetsOnly && (allowEmptySearch || query.trim() !== '');
      // A numbered page starts after the pages before it, each of the page size the visitor chose
      // (load more grows the rows from there).
      const offset = shouldFetchResults ? ((s.page ?? 1) - 1) * pageSize : 0;
      // The visitor's order is the field's (1 Dec 2026): no reranker and no boost rules, which
      // would order the list before it. In Bm25f mode without the reranker only the page asked for
      // is sorted, so the reranker stays there. The page's own order is a tie-break, sent as it is.
      const chosen = !!s.sortBy;
      const sort = chosen ? { field: s.sortBy!, ascending: !!s.sortAscending } : defaultSort;
      const commonBody = {
        text: query,
        mode: settings.mode,
        match: settings.match,
        candidates: settings.candidates,
        ranking: chosen
          ? { ...settings.ranking, ...((settings.mode as string | undefined) === 'Bm25f' ? {} : { rerank: false }), boostRules: false }
          : settings.ranking,
      };
      const searchBody = {
        ...commonBody,
        maxNumberOfRecordsToReturn: shouldFetchResults ? settings.maxNumberOfRecordsToReturn : 0,
        ...(offset > 0 ? { offset } : {}),
        enableFacets,
        // One result per value of the distinct fields.
        ...(collapseBy.length > 0 && shouldFetchResults ? { collapseBy } : {}),
        // How each word was met in each record, for the page's Highlights; only while one is there.
        ...(s.highlights && shouldFetchResults ? { enableMatchReport: true } : {}),
        // A field whose values are on demand is not counted here: its panel asks for them (29 Nov 2026).
        ...(enableFacets ? countedFields(s) : {}),
        // The records' JSON in the search's own answer (6.0, 11 Nov 2026): one call per
        // keystroke instead of a search and a documents/lookup. An older server ignores it.
        ...(shouldFetchResults ? { includeDocuments: true } : {}),
        ...(filterProxy ? { filter: filterProxy } : {}),
        ...(sort ? { sortBy: sort.field, sortAscending: sort.ascending } : {}),
      };

      if (enableDebugLogs) {
        console.log('[performSearch] request body:', JSON.stringify(searchBody, null, 2));
      }

      // 3) Execute the search and the OR-field facet searches together
      // Every search carries the session, the facets-only ones too: the server counts one
      // search per visitor's settled query, whatever this page sends to get there. The surface
      // (`source`) and `count=false` go along when the page set them.
      const searchParams = new URLSearchParams({ session: sessionId });
      if (source) searchParams.set('source', source);
      // The language of the page, for "which languages do people search in": what the page
      // says it is, else what the browser prefers. Never where the visitor is.
      const lang = locale ?? pageLanguage();
      if (lang) searchParams.set('locale', lang);
      if (!count) searchParams.set('count', 'false');
      if (settings.refocus) searchParams.set('refocus', 'true');
      // An AI agent's search (25 Nov 2026, opt-in): one an agent's change caused within the last
      // second takes its mark; a facets-only follow-up goes as its search went.
      let byAgent = lastByAgent;
      if (!facetsOnly) {
        byAgent = agentMark > 0 && Date.now() - agentMark < 1000;
        agentMark = 0;
        lastByAgent = byAgent;
      }
      if (byAgent) searchParams.set('actor', 'agent');
      if (typed.trim() !== query.trim()) searchParams.set('typed', typed);
      // The value this search's tick picked from its facet's search: a step of the visit's journey.
      if (pick) {
        searchParams.set('pickField', pick.field);
        searchParams.set('pickValue', pick.value);
        searchParams.set('pickText', pick.text);
        if (pick.fallback) searchParams.set('pickFallback', 'true');
      }
      const postSearch = (body: unknown) =>
        authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/search?${searchParams}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      const [searchResponse, ...sideResponses] = await Promise.all([
        postSearch(searchBody),
        ...sideProxies.map(proxy =>
          postSearch({
            ...commonBody,
            maxNumberOfRecordsToReturn: 0,
            enableFacets: true,
            ...countedFields(s),
            ...(proxy ? { filter: proxy } : {}),
          })
        ),
      ]);
      if (!searchResponse.ok) {
        throw await IndxApiError.fromResponse('Search', searchResponse);
      }
      const searchData = await searchResponse.json();
      // A search the engine refused (a field distinct cannot use, a text too long) answers 200 with its
      // reason and no records; a genuine miss has none. An error, so the page says why (30 Nov 2026).
      if (searchData.reason?.message && !(searchData.records?.length > 0)) {
        throw new SearchSetupError(`The search was refused: ${searchData.reason.message}`);
      }
      // The id the server minted for this search; a click on one of its results sends it back.
      const queryId = searchResponse.headers.get('Indx-Query-Id') ?? undefined;
      // How many records answer the search (Result.count, 2 Nov 2026; until 6.0 the truncation
      // index): the counted rung in EditDistance, every record scored in Bm25f. Undefined in a fallback.
      const countedTotal: number | undefined = searchData.isFallback ? undefined : searchData.count;
      const isFallback = searchData.isFallback === true;
      // The rest of what the search says about itself (6.0): by typo level, the bound, the fill.
      const toleranceCounts = searchData.toleranceCounts ?? null;
      const countedTolerance = searchData.countedTolerance ?? null;
      const ranked: number | undefined = searchData.ranked;
      const reranked: boolean | undefined = searchData.reranked;
      const fill = searchData.fill ?? null;

      // The OR fields' and the chosen hierarchy levels' own panels read their counts from
      // the side responses; everything else, including facetStats and so the range
      // sliders' active region, keeps reading the fully filtered facets. A
      // slider on a bucketed field then narrows to the selected bucket, the
      // same way it narrows for a filter on any other field.
      const panelFacetOverrides: Record<string, unknown> = {};
      for (let i = 0; i < sides.length; i++) {
        const field = sides[i].field;
        if (!sideResponses[i].ok) {
          throw await IndxApiError.fromResponse(`Facets for '${field}'`, sideResponses[i]);
        }
        const sideData = await sideResponses[i].json();
        if (sideData.facets?.[field] !== undefined) {
          panelFacetOverrides[field] = sideData.facets[field];
        }
      }

      // 4) Fetch actual documents if needed
      const records = searchData.records || [];
      const keys = records.map((record: any) => recordKey(record));
      const scores = records.map((record: any) => record.score);

      let combinedResults: any[] = [];
      if (shouldFetchResults && keys.length > 0) {
        // A server that sent the records with the search needs no lookup; one that did not
        // (before 6.0) is asked for them as before.
        let documentsData: any[];
        if (Array.isArray(searchData.documents) && searchData.documents.length === keys.length) {
          documentsData = searchData.documents;
        } else {
          const jsonResponse = await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/documents/lookup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(keys),
          });
          if (!jsonResponse.ok) {
            throw await IndxApiError.fromResponse('Document lookup', jsonResponse);
          }
          documentsData = await jsonResponse.json();
        }
        // The match report, in the records' order: each record's words, the fields that met them and how.
        const matches: any[] | undefined = searchData.matchReport?.matches;
        combinedResults = documentsData.map((doc: any, idx: number) => ({
          document: doc,
          documentKey: records[idx].documentKey,
          ...(records[idx].key != null ? { key: records[idx].key } : {}),
          score: scores[idx],
          ...(matches?.[idx]?.words ? { match: matches[idx].words.map((w: any) => ({ word: w.word, fields: w.fields ?? [] })) } : {}),
        }));
      }

      // 5) Build live facetStats (min/max under current filters)
      const newFacetStats: Record<string, { min: number; max: number }> = {};
      if (enableFacets && searchData.facets) {
        for (const [field, values] of Object.entries(searchData.facets)) {
          if (Array.isArray(values) && values.length > 0) {
            const numericValues = (values as any[])
              .map(v => Number(v.key))
              .filter((v: number) => !isNaN(v));
            if (numericValues.length > 0) {
              newFacetStats[field] = {
                min: Math.min(...numericValues),
                max: Math.max(...numericValues),
              };
            }
          }
        }
      }

      // 6) Discard if a newer request has arrived. This must come before any
      //    state write below: a slow, superseded response must not leave the
      //    range rails or the per-query bounds layer at its own (older) query.
      //    Facets in flight: counts for a slightly older text are shown while typing goes on,
      //    the panels moving with it, unless something newer about the facets came first.
      if (facetsOnly) {
        if (epoch !== facetEpoch || facetNumber < facetShown) return;
        facetShown = facetNumber;
        if (currentRequestId !== latestRequestId) {
          const counts = Object.keys(panelFacetOverrides).length > 0
            ? { ...(searchData.facets ?? {}), ...panelFacetOverrides }
            : searchData.facets;
          if (counts && Object.keys(counts).length > 0) setState(prev => ({ ...prev, facets: counts }));
          return;
        }
      } else if (currentRequestId !== latestRequestId) return;

      // 7) Determine if query changed
      const queryChanged = query !== sentLastQueryText;
      const rangeBoundsNeedsUpdate = query !== sentLastRangeBoundsQuery;

      // 8) Merge facetStats: global bounds layer + live narrowed stats on top
      let mergedFacetStats: Record<string, { min: number; max: number }>;
      if (queryChanged) {
        mergedFacetStats = { ...info.initialFacetStats, ...newFacetStats };
        fixedFacetStats = mergedFacetStats;
        lastQueryText = query;
      } else {
        mergedFacetStats = { ...sentFixedFacetStats, ...newFacetStats };
      }

      // 9) Update rangeBounds when query changes
      if (rangeBoundsNeedsUpdate && enableFacets) {
        const updatedBounds = { ...s.rangeBounds };
        for (const [field, stats] of Object.entries(newFacetStats)) {
          updatedBounds[field] = stats;
        }
        setState(prev => ({ ...prev, rangeBounds: updatedBounds }));
        lastRangeBoundsQuery = query;
      }

      // 10) Prepare displayFacets (fallback to initial keys for non-coverage fields)
      let displayFacets: any = Object.keys(panelFacetOverrides).length > 0
        ? { ...(searchData.facets ?? {}), ...panelFacetOverrides }
        : searchData.facets;
      if (enableFacets && (!displayFacets || Object.keys(displayFacets).length === 0)) {
        displayFacets = {};
        for (const [field, fieldKeys] of Object.entries(info.initialFacetKeys)) {
          displayFacets[field] = (fieldKeys as string[]).map(key => ({ key, value: null }));
        }
      }

      // 11) Final state update
      const filteredResults = combinedResults.filter(result => {
        const searched = query.trim();
        if (searched === '' || searched.length === 1) return true;
        return result.score >= settings.minimumScore;
      }).map((result, idx) => ({ ...result, position: offset + idx + 1 }));

      if (facetsOnly) {
        setState(prev => ({ ...prev, facets: displayFacets, facetStats: mergedFacetStats }));
        return;
      }

      setState(prev => ({
        ...prev,
        results: filteredResults,
        error: undefined,
        errorInfo: undefined,
        resultsSuppressed: !shouldFetchResults,
        ...(enableFacets ? { facets: displayFacets, facetStats: mergedFacetStats } : {}),
        isLoading: false,
        countedTotal,
        isFallback,
        toleranceCounts,
        countedTolerance,
        ranked,
        reranked,
        fill,
        queryId,
        // A new list's groups are counted again, beside it; a page of the same list keeps the count.
        ...(collapseBy.length > 0 && offset === 0 ? { distinctTotal: undefined, distinctTotalAtLeast: undefined } : {}),
      }));
      if (collapseBy.length > 0 && offset === 0 && shouldFetchResults) {
        void countDistinct(currentRequestId, commonBody, filterProxy);
      }
    } catch (error) {
      console.error('[Search] ❌ Search failed:', error);

      if (error instanceof TypeError && error.message.includes('fetch')) {
        console.error('[Search] ❌ Network error - cannot reach INDX server');
        console.error('[Search] 💡 Check if server is running at:', url);
      } else if (error instanceof Error) {
        if (error.message.includes('401')) {
          console.error('[Search] ❌ Authentication failed');
          console.error('[Search] 💡 Your token may have expired. Create or refresh it on the Indx Dashboard.');
        } else if (error.message.includes('404')) {
          console.error('[Search] ❌ Dataset not found');
          console.error('[Search] 💡 Check that dataset "' + dataset + '" exists');
        } else {
          console.error('[Search] 💡 Error:', error.message);
        }
      }

      // A facets-only search that fails leaves the page as it is: the counts catch up with the next.
      if (facetsOnly || currentRequestId !== latestRequestId) return;
      setState(prev => ({
        ...prev,
        results: null,
        isLoading: false,
        resultsSuppressed: false,
        error: error instanceof Error ? error.message : 'Search failed',
        errorInfo: describeSearchError(error, { team, dataset }),
      }));
    }
  }

  // ---- The facets' follow-up -------------------------------------------------------------------

  // Debounced facet search: the delay is read when the timer is set.
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;
  const cancelDebounce = () => { clearTimeout(debounceTimer); debounceTimer = undefined; };
  const searchWithFacetsDebounced = () => {
    cancelDebounce();
    debounceTimer = setTimeout(() => {
      debounceTimer = undefined;
      log('Debounced searchWithFacets fired');
      void performSearch({ enableFacets: true });
    }, state.facetDebounceDelayMillis ?? 500);
  };

  // Facets in flight: at most one facets-only search on its way; when it lands and the text has
  // moved on, the next goes at once. The counts follow typing a round trip behind, with no timer.
  let facetInFlight = false;
  let facetAgain = false;
  const facetsInFlight = () => {
    if (facetInFlight) { facetAgain = true; return; }
    facetInFlight = true;
    facetAgain = false;
    void performSearch({ enableFacets: true, facetsOnly: true }).finally(() => {
      facetInFlight = false;
      if (facetAgain) facetsInFlight();
    });
  };
  const followFacets = () => {
    if (live.facetTiming === 'debounce') searchWithFacetsDebounced();
    else facetsInFlight();
  };
  const dropFacetFollowUp = () => {
    cancelDebounce();
    facetAgain = false;
    facetEpoch++;
  };

  // ---- When a change searches ------------------------------------------------------------------

  const read = (): Seen => ({
    query: textOf(state.query),
    allowEmptySearch: live.allowEmptySearch,
    filterRevision: state.filterRevision,
    sortBy: state.sortBy,
    sortAscending: state.sortAscending,
    maxResults: state.searchSettings.maxNumberOfRecordsToReturn,
    mode: state.searchSettings.mode,
    refocus: state.searchSettings.refocus,
    match: state.searchSettings.match,
    candidates: state.searchSettings.candidates,
    ranking: state.searchSettings.ranking,
    minimumScore: state.searchSettings.minimumScore,
    debounceDelay: state.facetDebounceDelayMillis,
    page: state.page ?? 1,
  });
  let seen = read();
  let flushScheduled = false;

  function scheduleFlush() {
    if (flushScheduled) return;
    flushScheduled = true;
    queueMicrotask(flush);
  }

  function flush() {
    flushScheduled = false;
    const keep = keepPage;
    keepPage = false;
    const now = read();
    const was = seen;
    seen = now;
    const blocked = () => !live.allowEmptySearch && now.query.trim() === '';

    // A new delay drops the follow-up timed by the old one.
    if (now.debounceDelay !== was.debounceDelay) cancelDebounce();

    // Setup done: the first search. Text typed while the page was starting is searched here too;
    // until Nov 2026 it was searched only when empty searches were allowed.
    if (!isFetchingInitial && token && !hasInitialized) {
      if (live.allowEmptySearch || now.query.trim() !== '') {
        void performSearch({ enableFacets: facetsEnabled });
      }
      hasInitialized = true;
      return;
    }
    if (!hasInitialized || !token) return;

    // A setting that shapes the search, or load more. Display-only settings (showScore,
    // placeholderText) are not read.
    const settingsChanged =
      now.maxResults !== was.maxResults || now.mode !== was.mode || now.refocus !== was.refocus ||
      now.match !== was.match || now.candidates !== was.candidates || now.ranking !== was.ranking ||
      now.minimumScore !== was.minimumScore;

    // The numbered page. Anything that makes another list goes back to the first page, in the
    // same flush, so its search is the first page's; a page alone searches for its records only,
    // as the count and the facets are the same on every page.
    const reshaped = now.query !== was.query || now.allowEmptySearch !== was.allowEmptySearch ||
      now.filterRevision !== was.filterRevision || now.sortBy !== was.sortBy ||
      now.sortAscending !== was.sortAscending || (settingsChanged && !shouldFetchMore);
    if (reshaped && now.page !== 1 && !keep) {
      state = { ...state, page: undefined };
      now.page = 1;
      notify();
    } else if (now.page !== was.page && !reshaped && !blocked()) {
      void performSearch({ enableFacets: false });
    }

    // The text searched for (or whether an empty one may be).
    const queryChanged = now.query !== was.query || now.allowEmptySearch !== was.allowEmptySearch;
    if (queryChanged) {
      cancelDebounce();
      const trimmedQuery = now.query.trim();
      if (trimmedQuery === '' && !live.allowEmptySearch) {
        // Cleared: what is still on its way was for text that is gone. A new request id makes a
        // pending search drop its answer, success or failure, which otherwise brought the old
        // results back under an empty field; the facet follow-up goes with it.
        latestRequestId++;
        dropFacetFollowUp();
        setState(prev => (prev.resultsSuppressed && !prev.isLoading ? prev : { ...prev, resultsSuppressed: true, isLoading: false }));
      } else if (trimmedQuery === '') {
        dropFacetFollowUp();
        void performSearch({ enableFacets: facetsEnabled });
      } else if (facetsEnabled) {
        log('Search fired');
        void performSearch({ enableFacets: false });
        followFacets();
      } else {
        void performSearch({ enableFacets: false });
      }
    }

    // A filter the user changed: each such change bumps filterRevision in the same update, so a
    // programmatic one (isUserAction false) never searches and a user's always does.
    if (now.filterRevision !== was.filterRevision && now.filterRevision !== 0 && !blocked()) {
      const pick = state.pick?.revision === now.filterRevision ? state.pick : undefined;
      void performSearch({ enableFacets: facetsEnabled, pick });
    }

    // The order.
    if ((now.sortBy !== was.sortBy || now.sortAscending !== was.sortAscending) && !blocked()) {
      void performSearch({ enableFacets: facetsEnabled });
    }

    // setQuery resets the page size in the same change as the text, and the text's search covers
    // it, so the settings do not search a second time.
    if (settingsChanged && now.query === was.query) {
      if (shouldFetchMore) {
        shouldFetchMore = false;
        void performSearch({ enableFacets: false });
      } else if (!blocked()) {
        void performSearch({ enableFacets: facetsEnabled });
      }
    }
  }

  // ---- Statistics ------------------------------------------------------------------------------

  // The search each document was last chosen from, so a conversion later in the visit (an add to
  // cart, an order) is credited to that search rather than to whatever was searched since.
  const chosenFrom = new Map<number | string, string | undefined>();

  // Reports a chosen result to the dataset's statistics: the queryId of the search it came from,
  // the document and its position. Fire-and-forget for the caller - statistics must never break
  // a search page - so a failure (statistics switched off, a network error) is only logged.
  async function selectResult(result: SearchResult) {
    if (!token) return;
    const queryId = state.queryId;
    chosenFrom.set(recordKey(result), queryId);
    try {
      const response = await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/events/select`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryId,
          ...keyBody(recordKey(result)),
          position: result.position,
          // The server also leaves uncounted a select on an uncounted search; saying so here
          // covers a select whose search it cannot find.
          ...(live.count ? {} : { count: false }),
        }),
      });
      if (live.enableDebugLogs) {
        if (response.ok) console.log(`[select] document ${recordKey(result)} at position ${result.position}`);
        else console.warn(`[select] not recorded: ${response.status}`);
      }
    } catch (error) {
      if (live.enableDebugLogs) console.warn('[select] failed:', error);
    }
  }

  // Reports a conversion to the dataset's statistics: the document, the customer's own name for
  // what happened, and the search it was chosen from (or the queryId given). A count, never a value:
  // statistics hold no order values. Fire-and-forget, as selectResult.
  async function convertResult(documentKey: number | string, type: string, opts?: { queryId?: string; quantity?: number }) {
    if (!token || !type.trim()) return;
    const queryId = opts?.queryId ?? chosenFrom.get(documentKey) ?? state.queryId;
    try {
      const response = await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/events/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryId,
          ...keyBody(documentKey),
          type: type.trim(),
          ...(opts?.quantity != null ? { quantity: opts.quantity } : {}),
          ...(live.count ? {} : { count: false }),
        }),
      });
      if (live.enableDebugLogs) {
        if (response.ok) console.log(`[convert] ${type} on document ${documentKey}`);
        else console.warn(`[convert] not recorded: ${response.status}`);
      }
    } catch (error) {
      if (live.enableDebugLogs) console.warn('[convert] failed:', error);
    }
  }

  // A facet's own search field (ValueFilterPanel): the panel names the values it holds, and keeps its
  // own counts, so the server only matches (14 Nov 2026).
  /** The fields a search counts: every facetable one but those whose values are on demand; nothing
   *  said (the server counts them all) when none is on demand, or when every one is. */
  function countedFields(s: SearchState): { facetFields?: string[] } {
    const off = s.onDemandFields ?? [];
    if (off.length === 0) return {};
    const counted = (s.facetableFields ?? []).filter(f => !off.includes(f));
    return counted.length > 0 ? { facetFields: counted } : {};
  }

  /** The groups distinct keeps, counted beside the search the results came from, never in it: the
   *  distinct field's facet over the same records, up to DISTINCT_COUNT_LIMIT values (more is "at
   *  least"). Dropped when a newer search has come; nothing when the field is not facetable. */
  async function countDistinct(requestId: number, common: object, filter: unknown) {
    try {
      const field = collapseBy[0];
      const response = await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/search?session=${sessionId}&count=false`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...common, maxNumberOfRecordsToReturn: 0, enableFacets: true, facetFields: [field], facetValueLimit: DISTINCT_COUNT_LIMIT,
          ...(filter ? { filter } : {}),
        }),
      });
      if (!response.ok || requestId !== latestRequestId) return;
      const data = await response.json();
      const values = Array.isArray(data.facets?.[field]) ? data.facets[field].filter((v: any) => (v.value ?? 0) > 0) : null;
      if (values == null || requestId !== latestRequestId) return;
      setState(prev => ({ ...prev, distinctTotal: values.length, distinctTotalAtLeast: values.length >= DISTINCT_COUNT_LIMIT }));
    } catch { /* the count is a nicety: the list stands without it */ }
  }

  async function searchFacetValuesInSearch(field: string, text: string, rows: number) {
    // Before sign-in has finished there is nothing to ask with: no answer, as for a refused one.
    if (!token) return null;
    const s = state;
    const settings = s.searchSettings;
    // Counted as the field's facet would be: a field whose ticks are ORed is counted without its own
    // ticks, so the visitor can add another; its ANDed ticks narrow its counts as they narrow the search.
    const filters = s.valueMatch[field] === 'any' ? { ...s.filters, [field]: [] } : s.filters;
    const filter = await buildFilterProxy(filters, s.rangeFilters, url, team, dataset, authenticatedFetch, s.valueMatch, s.bucketFilters, s.fieldTypes, s.positionFilters);
    const search = {
      text: textOf(s.query), mode: settings.mode, match: settings.match, candidates: settings.candidates, ranking: settings.ranking,
      ...(filter ? { filter } : {}),
    };
    const response = await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/facets/${encodeURIComponent(field)}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, rows, search }),
    });
    if (!response.ok) return null;
    const body = await response.json() as { values?: FacetValueHit[]; fallback?: boolean };
    return { values: body.values ?? [], fallback: body.fallback === true };
  }

  async function searchSections(sections: SectionQuery[]): Promise<Record<string, SectionAnswer> | null> {
    if (!token || sections.length === 0) return null;
    const s = state;
    const settings = s.searchSettings;
    const body = {
      text: textOf(s.query), mode: settings.mode, match: settings.match, candidates: settings.candidates, ranking: settings.ranking,
      includeDocuments: true,
      ...(s.highlights ? { enableMatchReport: true } : {}),
      groups: sections.map(x => ({
        name: x.name, rows: x.rows, ...(x.filter ? { filter: x.filter } : {}), ...(x.countFilter ? { countFilter: x.countFilter } : {}),
        // A group's candidates replace the search's whole, so the page's are sent with the fallback set.
        candidates: { ...(settings.candidates ?? {}), fallback: x.fallback === true },
      })),
    };
    const response = await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/search/groups?session=${sessionId}&count=false`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw await IndxApiError.fromResponse('Sections', response);
    const data = await response.json();
    const answers: Record<string, SectionAnswer> = {};
    for (const section of sections) {
      const g = data.groups?.[section.name];
      if (!g || g.error) {
        answers[section.name] = { results: [], count: 0, error: g?.error?.detail ?? g?.error?.title ?? 'The section could not be searched.' };
        continue;
      }
      if (g.reason?.message && !(g.records?.length > 0)) {
        answers[section.name] = { results: [], count: 0, error: `The search was refused: ${g.reason.message}` };
        continue;
      }
      const records: any[] = g.records ?? [];
      const documents: any[] = Array.isArray(g.documents) ? g.documents : [];
      const matches: any[] | undefined = g.matchReport?.matches;
      answers[section.name] = {
        count: g.count ?? records.length,
        results: records.map((r, i) => ({
          document: documents[i] ?? {},
          documentKey: r.documentKey,
          ...(r.key != null ? { key: r.key } : {}),
          score: r.score,
          position: i + 1,
          ...(matches?.[i]?.words ? { match: matches[i].words.map((w: any) => ({ word: w.word, fields: w.fields ?? [] })) } : {}),
        })) as SearchResult[],
      };
    }
    return answers;
  }

  async function searchFacetValues(field: string, text: string, rows: number, among?: string[]) {
    const response = await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/facets/${encodeURIComponent(field)}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, rows, ...(among ? { values: among } : {}) }),
    });
    if (!response.ok) return null;
    const body = await response.json() as { values?: FacetValueHit[]; fallback?: boolean };
    return { values: body.values ?? [], fallback: body.fallback === true };
  }

  // ---- The controller --------------------------------------------------------------------------

  return {
    url,
    team,
    dataset,
    sessionId,
    facetsEnabled,
    defaultPageSize: maxResults,
    get allowEmptySearch() { return live.allowEmptySearch; },
    get source() { return live.source; },
    get count() { return live.count; },

    getSnapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    start() {
      if (started) return;
      started = true;
      log('Search started');
      // From the server's search: the token is all there is to set; the dataset and the first search are in.
      if (seeded && live.preAuthenticatedToken) {
        token = live.preAuthenticatedToken;
        tokenVersion++;
        notify();
        return;
      }
      void initialize();
    },
    stop() {
      cancelDebounce();
    },
    setOptions(next) {
      const before = live.facetDebounceDelayMillis;
      Object.assign(live, liveOptions({ ...live, ...next }));
      // The option moves the delay when the option itself changes, so setDebounceDelay holds
      // until then (an adapter passes every option on every render).
      const ms = live.facetDebounceDelayMillis;
      // In a microtask: an adapter calls this while it renders, and must not be told of a change then.
      if (ms !== undefined && ms !== before) {
        queueMicrotask(() => setState(prev => (prev.facetDebounceDelayMillis === ms ? prev : { ...prev, facetDebounceDelayMillis: ms })));
      }
      // The searched text may have moved with searchTextOf, and the empty search with allowEmptySearch.
      scheduleFlush();
    },
    searchText: () => textOf(state.query),

    authenticatedFetch,
    setQuery(query) {
      setState(prev => {
        // Preserve empty filter references to avoid triggering filter effect unnecessarily
        const hasFilters = Object.keys(prev.filters).length > 0;
        const hasRangeFilters = Object.keys(prev.rangeFilters).length > 0;
        const hasBucketFilters = Object.keys(prev.bucketFilters).length > 0;
        return {
          ...prev,
          query,
          filters: hasFilters ? {} : prev.filters,
          rangeFilters: hasRangeFilters ? {} : prev.rangeFilters,
          bucketFilters: hasBucketFilters ? {} : prev.bucketFilters,
          searchSettings: {
            ...prev.searchSettings,
            maxNumberOfRecordsToReturn: userMaxResults,
          },
        };
      });
    },
    toggleFilter(field, value, exclusive = false, pickedFrom) {
      setState(prev => {
        const updatedFilters = { ...prev.filters };
        const currentValues = updatedFilters[field] || [];
        const ticked = !currentValues.includes(value);
        const newValues = !ticked
          ? currentValues.filter(v => v !== value)
          : exclusive ? [value] : [...currentValues, value];
        if (newValues.length) updatedFilters[field] = newValues;
        else delete updatedFilters[field];
        return {
          ...prev,
          filters: updatedFilters,
          filterRevision: prev.filterRevision + 1,
          // A pick is a value ticked on, never off: taking a filter away is no pick.
          pick: ticked && pickedFrom ? { field, value, ...pickedFrom, revision: prev.filterRevision + 1 } : undefined,
        };
      });
    },
    setValueMatch(field, match) {
      setState(prev => (prev.valueMatch[field] === match ? prev : { ...prev, valueMatch: { ...prev.valueMatch, [field]: match } }));
    },
    serverState() {
      // Plain data: what JSON keeps, so a server component can hand it on and a page can embed it.
      return JSON.parse(JSON.stringify({ version: 1, info, state: { ...state, isLoading: false } })) as SearchServerState;
    },
    wantHighlights(on) {
      highlightCount = Math.max(0, highlightCount + (on ? 1 : -1));
      const want = highlightCount > 0;
      if (want === !!state.highlights) return;
      setState(prev => ({ ...prev, highlights: want }));
      // The list on screen was searched without the report: search it again, once, for its marks.
      if (want && textOf(state.query).trim() !== '') void performSearch({ enableFacets: false });
    },
    setValuesOnDemand(field, on) {
      setState(prev => {
        const held = prev.onDemandFields ?? [];
        if (held.includes(field) === on) return prev;
        return { ...prev, onDemandFields: on ? [...held, field] : held.filter(f => f !== field) };
      });
    },
    describeFilter(field, description) {
      setState(prev => {
        const held = prev.filterDescriptions?.[field];
        if (JSON.stringify(held) === JSON.stringify(description)) return prev;
        const filterDescriptions = { ...prev.filterDescriptions };
        if (description) filterDescriptions[field] = description;
        else delete filterDescriptions[field];
        return { ...prev, filterDescriptions };
      });
    },
    setRangeFilter(field, min, max) {
      // The same range again is no change (RangeFilterPanel sends back a range set from outside).
      const at = state.rangeFilters[field];
      if (at && at.min === min && at.max === max) return;
      setState(prev => ({
        ...prev,
        rangeFilters: { ...prev.rangeFilters, [field]: { min, max } },
        filterRevision: prev.filterRevision + 1,
      }));
    },
    resetFilters() {
      setState(prev => ({ ...prev, filters: {}, rangeFilters: {}, bucketFilters: {}, positionFilters: {}, filterRevision: prev.filterRevision + 1 }));
    },
    setPositionFilter(field, position) {
      setState(prev => {
        const positionFilters = { ...(prev.positionFilters ?? {}) };
        if (position) positionFilters[field] = position;
        else if (field in positionFilters) delete positionFilters[field];
        else return prev;
        return { ...prev, positionFilters, filterRevision: prev.filterRevision + 1 };
      });
    },
    setOwnRangeCounting(field, on) {
      setState(prev => {
        const held = prev.ownRangeFields ?? [];
        if (held.includes(field) === on) return prev;
        return { ...prev, ownRangeFields: on ? [...held, field] : held.filter(f => f !== field) };
      });
    },
    resetSingleFilter(field, value, isUserAction = true) {
      setState(prev => {
        const updatedFilters = { ...prev.filters };
        const newValues = (updatedFilters[field] || []).filter(v => v !== value);
        if (newValues.length > 0) updatedFilters[field] = newValues;
        else delete updatedFilters[field];
        // A hierarchy's level taken away takes the levels below it: they were its children.
        for (const levels of Object.values(prev.hierarchies ?? {})) {
          const at = levels.indexOf(field);
          if (at >= 0 && !updatedFilters[field]) for (const below of levels.slice(at + 1)) delete updatedFilters[below];
        }
        return { ...prev, filters: updatedFilters, filterRevision: prev.filterRevision + (isUserAction ? 1 : 0) };
      });
    },
    resetRangeFilter(field, isUserAction = true) {
      setState(prev => {
        if (!(field in prev.rangeFilters)) return prev; // nothing to remove, nothing to search for
        const updatedRangeFilters = { ...prev.rangeFilters };
        delete updatedRangeFilters[field];
        return { ...prev, rangeFilters: updatedRangeFilters, filterRevision: prev.filterRevision + (isUserAction ? 1 : 0) };
      });
    },
    toggleBucketFilter(field, range, exclusive = false) {
      setState(prev => {
        const current = prev.bucketFilters[field] ?? [];
        const next = current.some(r => sameRange(r, range))
          ? current.filter(r => !sameRange(r, range))
          : exclusive ? [range] : [...current, range];
        const bucketFilters = { ...prev.bucketFilters };
        if (next.length > 0) bucketFilters[field] = next;
        else delete bucketFilters[field];
        return { ...prev, bucketFilters, filterRevision: prev.filterRevision + 1 };
      });
    },
    resetBucketFilter(field, range, isUserAction = true) {
      setState(prev => {
        const bucketFilters = { ...prev.bucketFilters };
        const next = range ? (bucketFilters[field] ?? []).filter(r => !sameRange(r, range)) : [];
        if (next.length > 0) bucketFilters[field] = next;
        else delete bucketFilters[field];
        return { ...prev, bucketFilters, filterRevision: prev.filterRevision + (isUserAction ? 1 : 0) };
      });
    },
    setSort(field, ascending) {
      setState(prev => ({ ...prev, sortBy: field || undefined, sortAscending: field ? ascending : undefined }));
    },
    setHierarchy(fields, path) {
      setState(prev => {
        const key = hierarchyKey(fields);
        const known = prev.hierarchies?.[key];
        const filters = { ...prev.filters };
        fields.forEach((field, i) => {
          if (i < path.length) filters[field] = [path[i]];
          else delete filters[field];
        });
        const same = fields.every(f => (prev.filters[f]?.[0]) === (filters[f]?.[0]) && (prev.filters[f]?.length ?? 0) === (filters[f]?.length ?? 0));
        if (same && known) return prev;
        return {
          ...prev,
          filters,
          hierarchies: known ? prev.hierarchies : { ...prev.hierarchies, [key]: fields },
          filterRevision: prev.filterRevision + (same ? 0 : 1),
        };
      });
    },
    setPage(page) {
      const to = Math.max(1, Math.floor(page));
      setState(prev => ((prev.page ?? 1) === to ? prev : { ...prev, page: to === 1 ? undefined : to }));
    },
    applyRoute(route) {
      if (routeKey(route) === routeKey(routeOf(state))) return;
      // The page size is the route's, else the search's own.
      userMaxResults = route.perPage ?? maxResults;
      setState(prev => {
        const filters = route.filters ?? {};
        const rangeFilters = route.ranges ?? {};
        const bucketFilters = route.buckets ?? {};
        const filtersMoved = JSON.stringify([prev.filters, prev.rangeFilters, prev.bucketFilters]) !== JSON.stringify([filters, rangeFilters, bucketFilters]);
        keepPage = true;
        return {
          ...prev,
          query: route.query ?? '',
          filters,
          rangeFilters,
          bucketFilters,
          // A filter moved searches as the visitor's own change does; the text alone searches as typing.
          filterRevision: prev.filterRevision + (filtersMoved ? 1 : 0),
          pick: undefined,
          sortBy: route.sort?.field,
          sortAscending: route.sort ? route.sort.ascending : undefined,
          page: route.page && route.page > 1 ? route.page : undefined,
          pageSize: userMaxResults === maxResults ? undefined : userMaxResults,
          searchSettings: { ...prev.searchSettings, maxNumberOfRecordsToReturn: userMaxResults },
        };
      });
    },
    setDebounceDelay(ms) {
      setState(prev => ({ ...prev, facetDebounceDelayMillis: ms }));
    },
    setSearchSettings(settings) {
      const sized = typeof settings.maxNumberOfRecordsToReturn === 'number';
      if (sized) userMaxResults = settings.maxNumberOfRecordsToReturn!;
      setState(prev => {
        const pageSize = sized ? (userMaxResults === maxResults ? undefined : userMaxResults) : prev.pageSize;
        const newSettings = { ...prev.searchSettings, ...settings };
        // A part given is merged into the one there, member by member; one not mentioned keeps its
        // reference, so nothing searches for nothing; one given as undefined is cleared, so the
        // dataset decides every member of it again.
        const part = <K extends 'match' | 'candidates' | 'ranking'>(key: K) =>
          !(key in settings) ? prev.searchSettings[key]
            : settings[key] === undefined ? {}
            : { ...prev.searchSettings[key], ...settings[key] };
        newSettings.match = part('match');
        newSettings.candidates = part('candidates');
        newSettings.ranking = part('ranking');
        return { ...prev, searchSettings: newSettings, pageSize };
      });
    },
    fetchMoreResults(newMax) {
      shouldFetchMore = true;
      setState(prev => ({ ...prev, searchSettings: { ...prev.searchSettings, maxNumberOfRecordsToReturn: newMax } }));
    },
    retry() {
      if (authError) void initialize();
      else void performSearch({ enableFacets: facetsEnabled });
    },
    selectResult,
    convertResult,
    searchFacetValues,
    searchFacetValuesInSearch,
    searchSections,
    // Agents' searches (25 Nov 2026): off unless SearchAgent's `mark` turns it on. An agent's change
    // leaves a mark for the search it causes; the search takes it, so a person's change after it
    // searches unmarked. A mark no search takes within a second lapses.
    runAsAgent(change) {
      if (agentMarking) agentMark = Date.now();
      change();
    },
    setAgentMarking(on) { agentMarking = on; },
    showPicks(picks) {
      picked = picks ? { picks, query: state.query } : null;
      notify();
    },
    searchAsTyped() {
      asTyped = state.query;
      notify();
      scheduleFlush();
    },
  };
}

type Live = LiveSearchOptions & Required<Pick<LiveSearchOptions, 'allowEmptySearch' | 'facetTiming' | 'enableDebugLogs' | 'count'>>;

/** The live options with their defaults: an option left out, or given as undefined, is the default. */
function liveOptions(o: LiveSearchOptions): Live {
  return {
    allowEmptySearch: o.allowEmptySearch ?? false,
    preAuthenticatedToken: o.preAuthenticatedToken,
    facetDebounceDelayMillis: o.facetDebounceDelayMillis,
    facetTiming: o.facetTiming ?? 'inFlight',
    enableDebugLogs: o.enableDebugLogs ?? false,
    source: o.source,
    locale: o.locale,
    count: o.count ?? true,
    searchTextOf: o.searchTextOf,
  };
}
