import React, { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { SearchMode } from '@indxsearch/types';
import type { MatchSetup, CandidateSetup, RankingProxy } from '@indxsearch/types';
import type { SearchErrorInfo } from './searchError';
import { createSearch, type SearchController, type SearchServerState, type SectionQuery, type SectionAnswer } from '../core/createSearch';
import { connectRouting, type RoutingOptions, type SearchRoute } from '../core/routing';
import type {
  AskPicks,
  FacetValueHit,
  FilterDescription,
  NumericRange,
  SearchResult,
  SearchSettings,
  SearchState,
  ValueMatch,
  PositionFilter,
} from '../core/types';

// The search's types live in core/types.ts since 25 Nov 2026; they are exported from here as before.
export type { NumericRange, ValueMatch, SearchSettings, SearchResult, SearchState, FacetPick, FacetValueHit } from '../core/types';
export { DEFAULT_PLACEHOLDER, hierarchyKey, hierarchyPath } from '../core/types';

export interface SearchContextType {
  state: SearchState; // The current search state containing all search-related data
  isFetchingInitial: boolean; // Whether the initial data (fields, facets) is still being loaded
  authError?: string; // Set when initialization failed (bad token, unknown dataset, unreachable server)
  authErrorInfo?: SearchErrorInfo; // The same failure, classified
  retry?: () => void; // Tries again after a failure: initialisation when that failed, otherwise the last search. Optional so a hand-built context stays valid
  allowEmptySearch: boolean; // Whether empty searches are allowed
  facetsEnabled: boolean; // Whether this page fetches facets (the debounced facet search)
  datasetBounds: Record<string, { min: number; max: number }>; // Min and max per numeric field over the whole dataset; rangeBounds follows the query
  datasetFacets?: Record<string, { key: string; value: number | null }[]>; // Every facetable field's values over the whole dataset, with counts (AutoFilters plans from them)
  datasetFilterPlan?: import('../core/filterPlan').PlannedFilter[] | null; // The dataset's filters as its owner set them in the console; null on a server without them
  url: string;
  team: string;
  dataset: string;
  authenticatedFetch: (url: string, options?: RequestInit) => Promise<Response>;
  setQuery: (query: string) => void; // Updates the search query text
  toggleFilter: (field: string, value: string, exclusive?: boolean, pickedFrom?: { text: string; fallback: boolean }) => void; // Toggles a value on a field. `exclusive` makes it single-select: the value replaces the selection, and clicking the selected value clears it. `pickedFrom`: the value was found by typing into the facet's own search field (ValueFilterPanel), reported with the search the tick makes
  describeFilter: (field: string, description: FilterDescription | undefined) => void; // How a panel names its field's filters, for ActiveFiltersPanel's chips
  setValueMatch: (field: string, match: ValueMatch) => void;
  /** A field's values asked for by its panel as needed, not counted in every search. */
  setValuesOnDemand?: (field: string, on: boolean) => void;
  /** A Highlight came onto the page or left it: while one is there, searches carry the match report. */
  wantHighlights?: (on: boolean) => void;
  /** The page size the provider was given (maxResults): SearchPerPage shows it until the visitor chooses another. */
  defaultPageSize?: number; // How several selected values on one field combine: 'all' (AND) or 'any' (OR)
  setRangeFilter: (field: string, min: number, max: number) => void; // Sets min/max values for a range filter
  resetFilters: () => void; // Clears all active filters and range filters
  resetSingleFilter: (field: string, value: string, isUserAction?: boolean) => void; // Removes a specific value from a value filter
  resetRangeFilter: (field: string, isUserAction?: boolean) => void; // Removes a range filter for a field
  setPositionFilter?: (field: string, position: PositionFilter | null) => void; // Records within a distance of a point (NearFilterPanel); null takes it away
  setOwnRangeCounting?: (field: string, on: boolean) => void; // A field's facet counted without its own range (HistogramFilterPanel)
  toggleBucketFilter: (field: string, range: NumericRange, exclusive?: boolean) => void; // Selects or deselects one bucket on a field. `exclusive` makes it single-select
  resetBucketFilter: (field: string, range?: NumericRange, isUserAction?: boolean) => void; // Removes one bucket, or every bucket on the field when no range is given
  setSort: (field: string | null, ascending: boolean) => void; // Sets the sort field and direction
  /** Chooses a path in a hierarchy (its level fields from the top): each level filtered to its
   *  value, the levels below cleared; an empty path clears it. Optional so a context built by hand
   *  stays valid; HierarchicalFilterPanel shows nothing without it. */
  setHierarchy?: (fields: string[], path: string[]) => void;
  /** Shows a numbered page, from 1 (SearchPagination). Optional, as setHierarchy, for providers of
   *  their own (a mock); SearchProvider always has it. */
  setPage?: (page: number) => void;
  /** Sets the query, filters, order and page at once, from an address (routing). */
  applyRoute?: (route: SearchRoute) => void;
  /** Runs a change an AI agent made, so the search it causes goes marked as an agent's (actor=agent)
   *  when marking is on (SearchAgent's `mark`, 25 Nov 2026). The bindings call it; a page rarely does. */
  runAsAgent?: (change: () => void) => void;
  /** Switches the marking of agents' searches on or off. SearchAgent's `mark` sets it. */
  setAgentMarking?: (on: boolean) => void;
  setDebounceDelay?: (ms: number) => void; // Optional: Updates the debounce delay for faceted searches
  setSearchSettings: (settings: Partial<SearchSettings>) => void;
  fetchMoreResults: (newMax: number) => void; // Fetches more results by increasing maxNumberOfRecordsToReturn
  // Optional in the type so a context built by hand (a test, a mock provider) stays valid; the
  // SearchProvider always supplies both.
  selectResult?: (result: SearchResult) => Promise<void>; // Reports that the visitor chose this result (events/select). Never throws
  convertResult?: (documentKey: number | string, type: string, options?: { queryId?: string; quantity?: number }) => Promise<void>; // Reports a conversion on a document (events/convert), by its documentKey or its key as text: an order, an add to cart; the type is yours. Tied to the search the document was chosen from. Never throws
  sessionId?: string; // This page load's session id, sent with every search
  source?: string; // The provider's source, sent with every search and with what belongs to it
  count?: boolean; // The provider's count; false leaves everything from this page out of the numbers
  /** What the search runs on: `state.query`, or what the provider's `searchTextOf` made of it. */
  searchText?: string;
  /** The assistant's picks, while they are the list: `AskPanel` puts them here when they come, and
   *  they stand for the text in the field then, so typing or Clear gives the list back to the
   *  search. SearchResults lists them, and SearchInput drops its Nearest and No results chips,
   *  which are about the search. */
  picks?: AskPicks | null;
  /** Makes picks the list, or null to give it back to the search. */
  showPicks?: (picks: AskPicks | null) => void;
  /** Searches the typed text as it is, this once: the way back from a rewrite ("Search for your exact words"). */
  searchAsTyped?: () => void;
  /** The values of a facetable field that match what was typed into its panel's own search field,
   *  with Indx's matching (typos, word starts, any word of the value) (`POST facets/{field}/search`,
   *  server 6.0). `among`: match only among these values, as a panel sends the values its facet holds
   *  for the current search (at most 3,000); left out, among every value of the field. The counts
   *  are over every record: a panel shows its own. `fallback` says no value held every word typed and
   *  the values come closest first. Optional so a context built by hand stays valid; ValueFilterPanel
   *  then matches among the values it holds, as it does when this answers null (a server before 6.0,
   *  without the route). */
  searchFacetValues?: (field: string, text: string, rows: number, among?: string[]) => Promise<{ values: FacetValueHit[]; fallback: boolean } | null>;
  /** A field's values counted in the visitor's search, for a panel whose values are on demand. */
  searchFacetValuesInSearch?: (field: string, text: string, rows: number) => Promise<{ values: FacetValueHit[]; fallback: boolean } | null>;
  searchSections?: (sections: SectionQuery[]) => Promise<Record<string, SectionAnswer> | null>; // The page's sections in one search/groups call (SearchSections)
}

// Create the search context
export const SearchContext = createContext<SearchContextType | undefined>(undefined);

export interface SearchProviderProps {
  children: React.ReactNode;
  url: string;
  team: string;
  dataset: string;
  allowEmptySearch?: boolean;
  maxResults?: number;
  facetDebounceDelayMillis?: number;
  /** How the facet counts follow typing. `inFlight` (default, 18 Nov 2026): one facets-only search
   *  always on its way, the next sent as soon as it lands, so the counts move with the typing a round
   *  trip behind. `debounce`: one search with facets once typing pauses for `facetDebounceDelayMillis`,
   *  fewer requests. */
  facetTiming?: 'inFlight' | 'debounce';
  enableFacets?: boolean;
  mode?: SearchMode; // Left out: the dataset's, else EditDistance. Until 6.0 enableCoverage (false was Bm25f)
  match?: MatchSetup; // Until 6.0 parts of initialCoverageSetup
  candidates?: CandidateSetup; // Until 6.0 coverageDepth (now maxCandidates) and includePatternMatches (now fallback)
  ranking?: RankingProxy;
  /** The page's own order, within relevance: the reranker and the boost rules first, the field
   *  breaking their ties. Sent while the visitor has chosen none (setSort), which is the field's
   *  order alone. Read when the search is made (1 Dec 2026). */
  defaultSort?: { field: string; ascending: boolean };
  enableDebugLogs?: boolean;
  preAuthenticatedToken?: string; // Bearer token used for all requests
  source?: string; // Names this search surface in the statistics: a search box, an app ("header", "app")
  /** The page's language for the statistics, a BCP 47 tag ("nb-NO"). Absent, the document's `lang`, else the browser's. */
  locale?: string;
  count?: boolean; // false: searches and selects from here are stored but not counted (a test page, an agent)
  /** The text to search for what is typed, when it is not the typed text itself: the field keeps
   *  showing what the visitor typed, and the search runs on this ("help me find the movie about the
   *  green ogre" searching "green ogre"). Called on every
   *  render with the typed text; return it unchanged to search it as typed. */
  searchTextOf?: (typed: string) => string;
  /** Keeps the search in the page's address: the query, filters, order and page, so Back and
   *  Forward step through searches, a reload keeps the place and a link opens the same search.
   *  `true`, or the options (a prefix for two searches on one page, 'replace' to keep Back for
   *  leaving the page). Read once when the provider mounts; a page with its own router uses
   *  routeOf and applyRoute from the core instead. */
  routing?: boolean | RoutingOptions;
  /** The search as the server ran it (`loadSearchState` from `@indxsearch/intrface/core`, 29 Nov
   *  2026): the first render holds its results and filters, on the server and in the browser alike,
   *  and nothing is fetched again until the visitor changes something. Needs `preAuthenticatedToken`. */
  serverState?: SearchServerState;
  /** One result per value of this field, the best ranked of each: one card per product where the
   *  records are its variants (30 Nov 2026; InstantSearch's distinct). The count and the facets are
   *  still of every record. */
  distinct?: string | string[];
}

/**
 * The search for the components inside it: React's adapter over createSearch (25 Nov 2026), which
 * holds the state and decides when to search. This renders it and passes the props on. A new url,
 * team or dataset is a new search.
 */
export const SearchProvider: React.FC<SearchProviderProps> = ({
  children,
  url,
  team,
  dataset,
  allowEmptySearch = false,
  maxResults = 10,
  facetDebounceDelayMillis,
  facetTiming = 'inFlight',
  enableFacets = true,
  mode,
  match,
  candidates,
  ranking,
  defaultSort,
  enableDebugLogs = false,
  preAuthenticatedToken,
  source,
  locale,
  count = true,
  searchTextOf,
  routing,
  serverState,
  distinct,
}) => {
  const live = { allowEmptySearch, facetDebounceDelayMillis, facetTiming, enableDebugLogs, preAuthenticatedToken, source, locale, count, searchTextOf };
  const make = () => createSearch({ url, team, dataset, maxResults, enableFacets, mode, match, candidates, ranking, defaultSort, serverState, distinct, ...live });
  const [search, setSearch] = useState<SearchController>(make);
  let controller = search;
  if (controller.url !== url || controller.team !== team || controller.dataset !== dataset) {
    controller = make();
    setSearch(controller);
  }
  // The live options go in as they are rendered, so what is searched and what the context says
  // agree in this render; a change that searches does so in a microtask, never inside the render.
  controller.setOptions(live);

  // Before start: the first search is the address's.
  const routingOn = !!routing;
  const prefix = typeof routing === 'object' ? routing.prefix : undefined;
  const historyMode = typeof routing === 'object' ? routing.history : undefined;
  useEffect(() => {
    if (!routingOn) return;
    return connectRouting(controller, { prefix, history: historyMode });
  }, [controller, routingOn, prefix, historyMode]);

  useEffect(() => {
    if (enableDebugLogs) console.log('SearchContext mounted on client');
    controller.start();
    return () => controller.stop();
  }, [controller]); // eslint-disable-line react-hooks/exhaustive-deps

  const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
  const searchText = controller.searchText();
  // A new authenticatedFetch when the token is set: hooks that key a request on it make it again then.
  const authenticatedFetch = useMemo(
    () => (fetchUrl: string, options?: RequestInit) => controller.authenticatedFetch(fetchUrl, options),
    [controller, snapshot.tokenVersion],
  );

  const value = useMemo<SearchContextType>(() => ({
    state: snapshot.state,
    isFetchingInitial: snapshot.isFetchingInitial,
    authError: snapshot.authError,
    authErrorInfo: snapshot.authErrorInfo,
    retry: controller.retry,
    allowEmptySearch,
    facetsEnabled: controller.facetsEnabled,
    datasetBounds: snapshot.datasetBounds,
    datasetFacets: snapshot.datasetFacets,
    datasetFilterPlan: snapshot.datasetFilterPlan,
    url,
    team,
    dataset,
    authenticatedFetch,
    setQuery: controller.setQuery,
    toggleFilter: controller.toggleFilter,
    setValueMatch: controller.setValueMatch,
    setValuesOnDemand: controller.setValuesOnDemand,
    wantHighlights: controller.wantHighlights,
    describeFilter: controller.describeFilter,
    defaultPageSize: controller.defaultPageSize,
    setRangeFilter: controller.setRangeFilter,
    resetFilters: controller.resetFilters,
    resetSingleFilter: controller.resetSingleFilter,
    resetRangeFilter: controller.resetRangeFilter,
    setPositionFilter: controller.setPositionFilter,
    setOwnRangeCounting: controller.setOwnRangeCounting,
    toggleBucketFilter: controller.toggleBucketFilter,
    resetBucketFilter: controller.resetBucketFilter,
    setSort: controller.setSort,
    setHierarchy: controller.setHierarchy,
    setPage: controller.setPage,
    applyRoute: controller.applyRoute,
    runAsAgent: controller.runAsAgent,
    setAgentMarking: controller.setAgentMarking,
    setDebounceDelay: controller.setDebounceDelay,
    setSearchSettings: controller.setSearchSettings,
    fetchMoreResults: controller.fetchMoreResults,
    selectResult: controller.selectResult,
    convertResult: controller.convertResult,
    sessionId: controller.sessionId,
    source,
    count,
    searchText,
    picks: snapshot.picks,
    showPicks: controller.showPicks,
    searchAsTyped: controller.searchAsTyped,
    searchFacetValues: controller.searchFacetValues,
    searchFacetValuesInSearch: controller.searchFacetValuesInSearch,
    searchSections: controller.searchSections,
  }), [controller, snapshot, searchText, authenticatedFetch, allowEmptySearch, url, team, dataset, source, count]);

  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
};

export const useSearchContext = () => {
  const context = useContext(SearchContext);
  if (!context) {
    throw new Error('useSearchContext must be used within a SearchProvider');
  }
  return context;
};
