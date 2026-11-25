import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import type { AskPicks } from '../hooks/useAsk';
import { SearchMode } from '@indxsearch/indx-types';
import type { MatchSetup, CandidateSetup, RankingProxy, ToleranceCounts, PageFill, Tolerance } from '@indxsearch/indx-types';
import type { SearchErrorInfo } from './searchError';
import { useIndxAuth } from './useIndxAuth';
import { useSearchExecution } from './useSearchExecution';
import type { ValueMatch, NumericRange } from './buildFilterProxy';
import { keyBody, recordKey } from '../utils/keys';

export type { ValueMatch, NumericRange };

/**
 * What every search from this provider is asked with: the query's mode and its three parts, as
 * the server takes them (6.0). The mode, or a member of a part, left out is the dataset's on the
 * server (its query parameters), else the engine default, so a page sets only what it means to
 * decide itself: every value it sends wins over the dataset's.
 */
export interface SearchSettings {
  maxNumberOfRecordsToReturn: number;
  /** Left out: the dataset's mode, else EditDistance. */
  mode?: SearchMode;
  /** What counts as a hit: tolerance, rungs, the word being typed. */
  match: MatchSetup;
  /** Who comes in: the bound on the candidates, the fallback. */
  candidates: CandidateSetup;
  /** The order: the blend, field weights and boosts, boosts and buries. */
  ranking: RankingProxy;
  /** Ask the server to order a search no record holds every word of by the rarest words the records
   *  hold (`?refocus=true`). useSearchOrAsk sets it while the judge reads a question or a description. */
  refocus?: boolean;
  minimumScore: number;
  showScore: boolean;
  placeholderText: string;
}

export interface SearchResult {
  document: any; // The actual document
  documentKey: number; // The document key
  key?: string; // The key as text (6.0); a text key's documentKey is past what a number holds exactly
  score: number; // The search score
  position: number; // 1-based place in the list the visitor saw; what selectResult reports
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

export interface SearchState {
  query: string; // The current search query text entered by the user
  results: SearchResult[] | null; // The array of search results, or null if no search has been performed yet
  isLoading: boolean; // Whether a search is currently in progress
  resultsSuppressed?: boolean; // Whether results should be hidden (e.g. when query is empty and allowEmptySearch is false)
  facetDebounceDelayMillis?: number; // The delay in milliseconds before performing a faceted search after typing stops
  error?: string; // Any error message that occurred during the last search
  errorInfo?: SearchErrorInfo; // The same failure, classified: its kind, whether retrying can help, and a technical line
  facets?: any | null; // The current facet counts and values for each facetable field
  filterableFields: string[]; // List of fields that can be used for filtering
  facetableFields: string[]; // List of fields that can be used for faceting
  sortableFields: string[]; // List of fields that can be used for sorting results
  fieldTypes: Record<string, string>; // Each field's JSON type from fields/configuration ('String', 'Number', ...); decides whether a selected value becomes a value filter or a range with equal limits
  filters: Record<string, string[]>; // Current active filters, mapping field names to arrays of selected values
  valueMatch: Record<string, ValueMatch>; // Per field: 'all' (AND the selected values, default) or 'any' (OR them). Registered by ValueFilterPanel's `match` prop
  rangeFilters: Record<string, { min: number; max: number }>; // Current active range filters, mapping field names to min/max values
  bucketFilters: Record<string, NumericRange[]>; // Selected buckets per field (BucketFilterPanel). Disjoint ranges, ORed within the field
  fieldsSeeded: boolean; // True once the field lists and initial bounds from initialisation have been copied into this state. isFetchingInitial stays true until then, so no panel validates a field against an empty list for the one render in between
  filterRevision: number; // Bumped in the same state update as every user-initiated filter change; the search trigger keys on it, so a programmatic change (isUserAction false) never searches and a user change always searches with its own state
  facetStats?: Record<string, { min: number; max: number }>; // Current facet statistics (min/max values) for numeric fields, updated with each search
  rangeBounds: Record<string, { min: number; max: number }>; // Range bounds for numeric fields, updated when query or auth data changes
  sortBy?: string; // The field currently being used to sort results
  sortAscending?: boolean; // Whether the current sort is ascending (true) or descending (false)
  searchSettings: SearchSettings;
  countedTotal?: number; // The records the search counted, all of them, beyond the rows returned too; undefined when it counted nothing (the fallback) or in Bm25f mode. Until 6.0 truncationIndex
  isFallback?: boolean; // Nothing held every query word: the results are the most words, then pattern matches
  toleranceCounts?: ToleranceCounts | null; // The counted records by typo level, each with those before it ("140 results, 45 with a typo"); null in Bm25f mode
  countedTolerance?: Tolerance | null; // The typo level the list was taken from; null when nothing was counted
  ranked?: number; // How many of the counted records were ranked; below countedTotal when the candidate bound was reached
  reranked?: boolean; // Whether the reranker ordered the list
  fill?: PageFill | null; // How many listed records fill a short page from further typo levels (nextRungs) and from the most words (mostWords), below the counted
  totalDocumentCount?: number; // Total number of documents in the dataset
  queryId?: string; // The Indx-Query-Id of the search behind `results`; selectResult sends it back
  pick?: FacetPick; // The value just ticked from its facet's search, sent with the search that tick makes (its filterRevision) and with no other
}

/** A value ticked from its facet's own search field: the statistics' Journeys show it as a step,
 *  with what was typed, a near match marked (server 6.0, Nov 2026). */
export interface FacetPick {
  field: string;
  value: string;
  /** What was typed into the facet's search field. */
  text: string;
  /** The answer was the fallback: no value held every word typed, and the visitor knew this one. */
  fallback: boolean;
  /** The filterRevision of the tick: only the search it makes carries the pick. */
  revision: number;
}

export interface SearchContextType {
  state: SearchState; // The current search state containing all search-related data
  isFetchingInitial: boolean; // Whether the initial data (fields, facets) is still being loaded
  authError?: string; // Set when initialization failed (bad token, unknown dataset, unreachable server)
  authErrorInfo?: SearchErrorInfo; // The same failure, classified
  retry?: () => void; // Tries again after a failure: initialisation when that failed, otherwise the last search. Optional so a hand-built context stays valid
  allowEmptySearch: boolean; // Whether empty searches are allowed
  facetsEnabled: boolean; // Whether this page fetches facets (the debounced facet search)
  datasetBounds: Record<string, { min: number; max: number }>; // Min and max per numeric field over the whole dataset; rangeBounds follows the query
  url: string;
  team: string;
  dataset: string;
  authenticatedFetch: (url: string, options?: RequestInit) => Promise<Response>;
  setQuery: (query: string) => void; // Updates the search query text
  toggleFilter: (field: string, value: string, exclusive?: boolean, pickedFrom?: { text: string; fallback: boolean }) => void; // Toggles a value on a field. `exclusive` makes it single-select: the value replaces the selection, and clicking the selected value clears it. `pickedFrom`: the value was found by typing into the facet's own search field (ValueFilterPanel), reported with the search the tick makes
  setValueMatch: (field: string, match: ValueMatch) => void; // How several selected values on one field combine: 'all' (AND) or 'any' (OR)
  setRangeFilter: (field: string, min: number, max: number) => void; // Sets min/max values for a range filter
  resetFilters: () => void; // Clears all active filters and range filters
  resetSingleFilter: (field: string, value: string, isUserAction?: boolean) => void; // Removes a specific value from a value filter
  resetRangeFilter: (field: string, isUserAction?: boolean) => void; // Removes a range filter for a field
  toggleBucketFilter: (field: string, range: NumericRange, exclusive?: boolean) => void; // Selects or deselects one bucket on a field. `exclusive` makes it single-select
  resetBucketFilter: (field: string, range?: NumericRange, isUserAction?: boolean) => void; // Removes one bucket, or every bucket on the field when no range is given
  setSort: (field: string | null, ascending: boolean) => void; // Sets the sort field and direction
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
}

/** A value a facet search found, with how many records hold it. */
export interface FacetValueHit {
  value: string;
  count: number;
}

/** The field's placeholder unless the page sets one. SearchInput says "Search or ask" instead
 *  while asking is on, so it must know this one from a page's own. */
export const DEFAULT_PLACEHOLDER = 'Type to search';

// Create the search context
export const SearchContext = createContext<SearchContextType | undefined>(undefined);

// SearchProvider component that manages the search state and provides the search context
export const SearchProvider: React.FC<{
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
}> = ({
  children,
  url,
  team,
  dataset,
  allowEmptySearch = false,
  maxResults = 10,
  facetDebounceDelayMillis = 500, // with facetTiming 'debounce', and the range sliders
  facetTiming = 'inFlight',
  enableFacets = true,
  mode,
  match = {},
  candidates = {},
  ranking = {},
  enableDebugLogs = false,
  preAuthenticatedToken,
  source,
  locale,
  count = true,
  searchTextOf,
}) => {
  const shouldFetchMore = useRef(false);
  const sessionId = useRef(newSessionId()).current;
  // What the search runs on: the prop's text, else the typed text; and the one typed text the
  // visitor asked to have searched as typed.
  const [asTyped, setAsTyped] = useState<string | null>(null);
  // The assistant's picks, with the field's text they were for.
  const [picked, setPicked] = useState<{ picks: AskPicks; query: string } | null>(null);
  const textOf = useCallback((typed: string) =>
    !searchTextOf || typed === asTyped ? typed : searchTextOf(typed), [searchTextOf, asTyped]);
  // The page size the user wants. Starts at the maxResults prop and follows
  // setSearchSettings({ maxNumberOfRecordsToReturn }); a new query resets the
  // "load more" expansion back to this value rather than to the prop.
  const userMaxResultsRef = useRef(maxResults);

  const [state, setState] = useState<SearchState>({
    query: '',
    results: null,
    isLoading: false,
    resultsSuppressed: !allowEmptySearch,
    facetDebounceDelayMillis,
    filterableFields: [],
    facetableFields: [],
    sortableFields: [],
    fieldTypes: {},
    filters: {},
    valueMatch: {},
    rangeFilters: {},
    bucketFilters: {},
    filterRevision: 0,
    fieldsSeeded: false,
    facetStats: {},
    rangeBounds: {},
    searchSettings: {
      maxNumberOfRecordsToReturn: maxResults,
      mode,
      match,
      candidates,
      ranking,
      minimumScore: 0,
      showScore: true,
      placeholderText: DEFAULT_PLACEHOLDER,
    },
  });

  useEffect(() => {
    if (enableDebugLogs) {
      console.log("SearchContext mounted on client");
    }
  }, [enableDebugLogs]);

  useEffect(() => {
    setState(prev => ({
      ...prev,
      facetDebounceDelayMillis,
    }));
  }, [facetDebounceDelayMillis]);

  const [facetsEnabled] = useState(enableFacets);

  const auth = useIndxAuth({ url, team, dataset, preAuthenticatedToken, enableDebugLogs });

  // Authenticated fetch wrapper
  const authenticatedFetch = useCallback((url: string, options: RequestInit = {}) => {
    if (!auth.token) {
      throw new Error('No authentication token available');
    }
    return fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        'Authorization': `Bearer ${auth.token}`,
      },
    });
  }, [auth.token]);

  // Agents' searches: whether they are marked, and when an agent's change last left its mark (below).
  const agentMarkingRef = useRef(false);
  const agentMarkRef = useRef(0);
  const { retrySearch } = useSearchExecution({
    state,
    setState,
    authenticatedFetch,
    auth,
    url,
    team,
    dataset,
    allowEmptySearch,
    facetsEnabled,
    enableDebugLogs,
    shouldFetchMore,
    sessionId,
    source,
    locale,
    count,
    searchTextOf: textOf,
    facetTiming,
    agentMarkRef,
  });

  // Reports a chosen result to the dataset's statistics: the queryId of the search it came from,
  // the document and its position. Fire-and-forget for the caller - statistics must never break
  // a search page - so a failure (statistics switched off, a network error) is only logged.
  const queryIdRef = useRef<string | undefined>(undefined);
  queryIdRef.current = state.queryId;
  // The search each document was last chosen from, so a conversion later in the visit (an add to
  // cart, an order) is credited to that search rather than to whatever was searched since.
  const chosenFromRef = useRef(new Map<number | string, string | undefined>());
  const selectResult = useCallback(async (result: SearchResult) => {
    if (!auth.token) return;
    chosenFromRef.current.set(recordKey(result), queryIdRef.current);
    try {
      const response = await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/events/select`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryId: queryIdRef.current,
          ...keyBody(recordKey(result)),
          position: result.position,
          // The server also leaves uncounted a select on an uncounted search; saying so here
          // covers a select whose search it cannot find.
          ...(count ? {} : { count: false }),
        }),
      });
      if (enableDebugLogs) {
        if (response.ok) console.log(`[select] document ${recordKey(result)} at position ${result.position}`);
        else console.warn(`[select] not recorded: ${response.status}`);
      }
    } catch (error) {
      if (enableDebugLogs) console.warn('[select] failed:', error);
    }
  }, [auth.token, authenticatedFetch, url, team, dataset, enableDebugLogs, count]);

  // Reports a conversion to the dataset's statistics: the document, the customer's own name for
  // what happened, and the search it was chosen from (or the queryId given). A count, never a value:
  // statistics hold no order values. Fire-and-forget, as selectResult.
  const convertResult = useCallback(async (documentKey: number | string, type: string, options?: { queryId?: string; quantity?: number }) => {
    if (!auth.token || !type.trim()) return;
    const queryId = options?.queryId ?? chosenFromRef.current.get(documentKey) ?? queryIdRef.current;
    try {
      const response = await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/events/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryId,
          ...keyBody(documentKey),
          type: type.trim(),
          ...(options?.quantity != null ? { quantity: options.quantity } : {}),
          ...(count ? {} : { count: false }),
        }),
      });
      if (enableDebugLogs) {
        if (response.ok) console.log(`[convert] ${type} on document ${documentKey}`);
        else console.warn(`[convert] not recorded: ${response.status}`);
      }
    } catch (error) {
      if (enableDebugLogs) console.warn('[convert] failed:', error);
    }
  }, [auth.token, authenticatedFetch, url, team, dataset, enableDebugLogs, count]);

  // Function to update the search query text
  const setQuery = useCallback((query: string) => {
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
          maxNumberOfRecordsToReturn: userMaxResultsRef.current,
        },
      };
    });
  }, []);

  // Function to update the debounce delay for faceted searches
  const setDebounceDelay = useCallback((ms: number) => {
    setState(prev => ({
      ...prev,
      facetDebounceDelayMillis: ms,
    }));
  }, []);

  const setSearchSettings = useCallback((settings: Partial<SearchSettings>) => {
    if (typeof settings.maxNumberOfRecordsToReturn === 'number') {
      userMaxResultsRef.current = settings.maxNumberOfRecordsToReturn;
    }
    setState(prev => {
      const newSettings = { ...prev.searchSettings, ...settings };

      // A part given is merged into the one there, member by member; one not mentioned keeps its
      // reference, so the search effect does not run for nothing; one given as undefined is cleared,
      // so the dataset decides every member of it again.
      const part = <K extends 'match' | 'candidates' | 'ranking'>(key: K) =>
        !(key in settings) ? prev.searchSettings[key]
          : settings[key] === undefined ? {}
          : { ...prev.searchSettings[key], ...settings[key] };
      newSettings.match = part('match');
      newSettings.candidates = part('candidates');
      newSettings.ranking = part('ranking');

      return {
        ...prev,
        searchSettings: newSettings,
      };
    });
  }, []);

  const fetchMoreResults = useCallback((newMax: number) => {
    shouldFetchMore.current = true;
    setState(prev => ({
      ...prev,
      searchSettings: {
        ...prev.searchSettings,
        maxNumberOfRecordsToReturn: newMax,
      },
    }));
  }, []);

  // Function to toggle a value filter on/off for a given field
  const toggleFilter = useCallback((field: string, value: string, exclusive: boolean = false, pickedFrom?: { text: string; fallback: boolean }) => {
    setState(prev => {
      const updatedFilters = { ...prev.filters };
      const currentValues = updatedFilters[field] || [];
      const ticked = !currentValues.includes(value);
      const newValues = !ticked
        ? currentValues.filter(v => v !== value)
        : exclusive ? [value] : [...currentValues, value];

      if (newValues.length) {
        updatedFilters[field] = newValues;
      } else {
        delete updatedFilters[field];
      }

      return {
        ...prev,
        filters: updatedFilters,
        filterRevision: prev.filterRevision + 1,
        // A pick is a value ticked on, never off: taking a filter away is no pick.
        pick: ticked && pickedFrom ? { field, value, ...pickedFrom, revision: prev.filterRevision + 1 } : undefined,
      };
    });
  }, []);

  const setValueMatch = useCallback((field: string, match: ValueMatch) => {
    setState(prev => {
      if (prev.valueMatch[field] === match) return prev;
      return { ...prev, valueMatch: { ...prev.valueMatch, [field]: match } };
    });
  }, []);

  // Function to set min/max values for a range filter
  const setRangeFilter = useCallback((field: string, min: number, max: number) => {
    setState(prev => ({
      ...prev,
      rangeFilters: {
        ...prev.rangeFilters,
        [field]: { min, max },
      },
      filterRevision: prev.filterRevision + 1,
    }));
  }, []);

  // Function to clear all active filters and range filters
  const resetFilters = useCallback(() => {
    setState(prev => ({
      ...prev,
      filters: {},
      rangeFilters: {},
      bucketFilters: {},
      filterRevision: prev.filterRevision + 1,
    }));
  }, []);

  const resetSingleFilter = useCallback((field: string, value: string, isUserAction: boolean = true) => {
    setState(prev => {
      const updatedFilters = { ...prev.filters };
      const newValues = (updatedFilters[field] || []).filter(v => v !== value);
      if (newValues.length > 0) {
        updatedFilters[field] = newValues;
      } else {
        delete updatedFilters[field];
      }
      return { ...prev, filters: updatedFilters, filterRevision: prev.filterRevision + (isUserAction ? 1 : 0) };
    });
  }, []);

  const resetRangeFilter = useCallback((field: string, isUserAction: boolean = true) => {
    setState(prev => {
      if (!(field in prev.rangeFilters)) return prev; // nothing to remove, nothing to search for
      const updatedRangeFilters = { ...prev.rangeFilters };
      delete updatedRangeFilters[field];
      return { ...prev, rangeFilters: updatedRangeFilters, filterRevision: prev.filterRevision + (isUserAction ? 1 : 0) };
    });
  }, []);

  const sameRange = (a: NumericRange, b: NumericRange) => a.min === b.min && a.max === b.max;

  const toggleBucketFilter = useCallback((field: string, range: NumericRange, exclusive: boolean = false) => {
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
  }, []);

  const resetBucketFilter = useCallback((field: string, range?: NumericRange, isUserAction: boolean = true) => {
    setState(prev => {
      const bucketFilters = { ...prev.bucketFilters };
      const next = range ? (bucketFilters[field] ?? []).filter(r => !sameRange(r, range)) : [];
      if (next.length > 0) bucketFilters[field] = next;
      else delete bucketFilters[field];
      return { ...prev, bucketFilters, filterRevision: prev.filterRevision + (isUserAction ? 1 : 0) };
    });
  }, []);

  // A facet's own search field (ValueFilterPanel): the panel names the values it holds, and keeps its
  // own counts, so the server only matches (14 Nov 2026).
  const searchFacetValues = useCallback(async (field: string, text: string, rows: number, among?: string[]) => {
    const response = await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/facets/${encodeURIComponent(field)}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, rows, ...(among ? { values: among } : {}) }),
    });
    if (!response.ok) return null;
    const body = await response.json() as { values?: FacetValueHit[]; fallback?: boolean };
    return { values: body.values ?? [], fallback: body.fallback === true };
  }, [url, team, dataset, authenticatedFetch]);

  // Function to set the sort field and direction
  // Agents' searches (25 Nov 2026): off unless SearchAgent's `mark` turns it on. An agent's change
  // leaves a mark for the search it causes; the search takes it (useSearchExecution), so a person's
  // change after it searches unmarked. A mark no search takes within a second lapses.
  const runAsAgent = useCallback((change: () => void) => {
    if (agentMarkingRef.current) agentMarkRef.current = Date.now();
    change();
  }, []);
  const setAgentMarking = useCallback((on: boolean) => { agentMarkingRef.current = on; }, []);

  const setSort = useCallback((field: string | null, ascending: boolean) => {
    setState(prev => ({
      ...prev,
      sortBy: field || undefined,
      sortAscending: field ? ascending : undefined,
    }));
  }, []);

  return (
    <SearchContext.Provider
      value={{
        state,
        isFetchingInitial: auth.isFetchingInitial || !state.fieldsSeeded,
        authError: auth.authError ?? undefined,
        authErrorInfo: auth.authErrorInfo ?? undefined,
        retry: auth.authError ? auth.retry : retrySearch,
        allowEmptySearch,
        facetsEnabled,
        datasetBounds: auth.initialFacetStats,
        url,
        team,
        dataset,
        authenticatedFetch,
        setQuery,
        toggleFilter,
        setValueMatch,
        setRangeFilter,
        resetFilters,
        resetSingleFilter,
        resetRangeFilter,
        toggleBucketFilter,
        resetBucketFilter,
        setSort,
        runAsAgent,
        setAgentMarking,
        setDebounceDelay,
        setSearchSettings,
        fetchMoreResults,
        selectResult,
        convertResult,
        sessionId,
        source,
        count,
        searchText: textOf(state.query),
        picks: picked && picked.query === state.query ? picked.picks : null,
        showPicks: (p: AskPicks | null) => setPicked(p ? { picks: p, query: state.query } : null),
        searchAsTyped: () => setAsTyped(state.query),
        searchFacetValues,
      }}
    >
      {children}
    </SearchContext.Provider>
  );
};

export const useSearchContext = () => {
  const context = useContext(SearchContext);
  if (!context) {
    throw new Error('useSearchContext must be used within a SearchProvider');
  }
  return context;
};