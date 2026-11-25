import { useState, useCallback, useEffect, useRef } from 'react';
import type { SearchState, FacetPick } from './SearchContext';
import type { IndxAuthResult } from './useIndxAuth';
import { buildFilterProxy } from './buildFilterProxy';
import { IndxApiError } from './IndxApiError';
import { describeSearchError } from './searchError';
import { recordKey } from '../utils/keys';

function debounce<F extends (...args: any[]) => void>(fn: F, delay: number) {
  let timer: ReturnType<typeof setTimeout>;
  const debounced = (...args: Parameters<F>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

export interface UseSearchExecutionOptions {
  state: SearchState;
  setState: React.Dispatch<React.SetStateAction<SearchState>>;
  authenticatedFetch: (url: string, options?: RequestInit) => Promise<Response>;
  auth: IndxAuthResult;
  url: string;
  team: string;
  dataset: string;
  allowEmptySearch: boolean;
  facetsEnabled: boolean;
  enableDebugLogs: boolean;
  shouldFetchMore: React.MutableRefObject<boolean>;
  sessionId: string;
  source?: string;
  /** The page's language, sent as `locale`; absent, the document's `lang`, else the browser's. */
  locale?: string;
  count: boolean;
  /** The text to search for what is typed (SearchProvider's `searchTextOf`). Absent: the typed text. */
  searchTextOf?: (typed: string) => string;
  /** How the facet counts follow typing (SearchProvider's `facetTiming`). Default `inFlight`. */
  facetTiming?: 'inFlight' | 'debounce';
  /** When an AI agent's change last left its mark (SearchProvider's runAsAgent), 0 for none. */
  agentMarkRef?: React.MutableRefObject<number>;
}

export interface UseSearchExecutionResult {
  /** Runs the last search again, after a failure. */
  retrySearch: () => void;
}

export function useSearchExecution({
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
  searchTextOf,
  facetTiming = 'inFlight',
  agentMarkRef,
}: UseSearchExecutionOptions): UseSearchExecutionResult {
  // What is searched: the typed text, or what the page makes of it. Everything below reads this
  // and keys on it, so a change of the searched text alone (the visitor asking for their exact
  // words back) searches again, and an unchanged one does not.
  const query = searchTextOf ? searchTextOf(state.query) : state.query;
  // What was typed, read when a search is sent: the statistics fold a visitor's keystrokes into one
  // search by the typing, which the searched text leaves when `searchTextOf` changes it.
  const typedRef = useRef(state.query);
  typedRef.current = state.query;
  const latestRequestId = useRef(0);
  const performSearchRef = useRef<((options: { enableFacets: boolean; pick?: FacetPick; facetsOnly?: boolean }) => Promise<void>) | undefined>(undefined);
  // The facet counts' own order (facets in flight, 18 Nov 2026). A facets-only search does not take
  // a request id, so it never makes the keystroke's search stale; it is dropped instead when a search
  // that carried authoritative facets (a filter, a sort, an empty search) or a cleared field came
  // after it was sent (the epoch), or when a later facets-only answer has already been shown.
  const facetEpoch = useRef(0);
  // Whether the last search was an agent's: its facets-only follow-ups go marked as it did.
  const lastByAgent = useRef(false);
  const facetSent = useRef(0);
  const facetShown = useRef(0);
  const hasInitialized = useRef(false);

  const [fixedFacetStats, setFixedFacetStats] = useState<Record<string, { min: number; max: number }>>({});
  const [lastQueryText, setLastQueryText] = useState<string>('');
  const [lastRangeBoundsQuery, setLastRangeBoundsQuery] = useState<string>('');

  // Seed all auth-derived state once initialisation completes
  useEffect(() => {
    if (!auth.isFetchingInitial) {
      setState(prev => ({
        ...prev,
        facetStats: auth.initialFacetStats,
        rangeBounds: auth.initialFacetStats,
        totalDocumentCount: auth.totalDocumentCount,
        filterableFields: auth.filterableFields,
        facetableFields: auth.facetableFields,
        sortableFields: auth.sortableFields,
        fieldTypes: auth.fieldTypes,
        fieldsSeeded: true,
      }));
    }
  }, [
    auth.isFetchingInitial,
    auth.initialFacetStats,
    auth.totalDocumentCount,
    auth.filterableFields,
    auth.facetableFields,
    auth.sortableFields,
    setState,
  ]);

  // Extract primitives from state to keep the dep arrays stable
  const settingsMaxResults = state.searchSettings.maxNumberOfRecordsToReturn;
  const settingsMode = state.searchSettings.mode;
  const settingsRefocus = state.searchSettings.refocus;
  const settingsMatch = state.searchSettings.match;
  const settingsCandidates = state.searchSettings.candidates;
  const settingsRanking = state.searchSettings.ranking;
  const settingsMinimumScore = state.searchSettings.minimumScore;
  const sortBy = state.sortBy;
  const sortAscending = state.sortAscending;

  const performSearch = useCallback(
    async ({ enableFacets, pick, facetsOnly = false }: { enableFacets: boolean; pick?: FacetPick; facetsOnly?: boolean }) => {
      if (!auth.token) return;
      // Before the request id and the loading flag: a search that is not sent must not leave
      // isLoading on, nor make the search in flight look superseded.
      const isEmptyQuery = query.trim() === '';
      if (isEmptyQuery && !allowEmptySearch) return;
      // A facets-only search leaves the results' order alone: no request id, no loading flag.
      const currentRequestId = facetsOnly ? latestRequestId.current : ++latestRequestId.current;
      const facetNumber = facetsOnly ? ++facetSent.current : 0;
      if (facetsOnly) enableFacets = true;
      else setState(prev => ({ ...prev, isLoading: true }));

      // Backend rejects empty text + enableFacets=false
      if (isEmptyQuery) enableFacets = true;
      // A search bringing its own facets makes the facets-only ones sent before it stale.
      const epoch = facetsOnly || !enableFacets ? facetEpoch.current : ++facetEpoch.current;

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
        const orFields = enableFacets
          ? Array.from(new Set([
              ...Object.keys(state.filters).filter(
                field => state.valueMatch[field] === 'any' && (state.filters[field]?.length ?? 0) > 0
              ),
              ...Object.keys(state.bucketFilters).filter(field => (state.bucketFilters[field]?.length ?? 0) > 0),
            ]))
          : [];
        const [filterProxy, ...orFilterProxies] = await Promise.all([
          buildFilterProxy(state.filters, state.rangeFilters, url, team, dataset, authenticatedFetch, state.valueMatch, state.bucketFilters, state.fieldTypes),
          ...orFields.map(field =>
            buildFilterProxy(
              { ...state.filters, [field]: [] }, state.rangeFilters, url, team, dataset, authenticatedFetch, state.valueMatch,
              { ...state.bucketFilters, [field]: [] }, state.fieldTypes
            )
          ),
        ]);

        // 2) Determine if we should fetch results
        // Facets only: no records, so the answer is the counts alone.
        const shouldFetchResults = !facetsOnly && (allowEmptySearch || query.trim() !== '');
        const commonBody = {
          text: query,
          mode: settingsMode,
          match: settingsMatch,
          candidates: settingsCandidates,
          ranking: settingsRanking,
        };
        const searchBody = {
          ...commonBody,
          maxNumberOfRecordsToReturn: shouldFetchResults ? settingsMaxResults : 0,
          enableFacets,
          // The records' JSON in the search's own answer (6.0, 11 Nov 2026): one call per
          // keystroke instead of a search and a documents/lookup. An older server ignores it.
          ...(shouldFetchResults ? { includeDocuments: true } : {}),
          ...(filterProxy ? { filter: filterProxy } : {}),
          ...(sortBy ? { sortBy } : {}),
          ...(sortAscending !== undefined ? { sortAscending } : {}),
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
        if (settingsRefocus) searchParams.set('refocus', 'true');
        // An AI agent's search (25 Nov 2026, opt-in): one an agent's change caused within the last
        // second takes its mark; a facets-only follow-up goes as its search went.
        let byAgent = lastByAgent.current;
        if (!facetsOnly) {
          byAgent = !!agentMarkRef && agentMarkRef.current > 0 && Date.now() - agentMarkRef.current < 1000;
          if (agentMarkRef) agentMarkRef.current = 0;
          lastByAgent.current = byAgent;
        }
        if (byAgent) searchParams.set('actor', 'agent');
        if (typedRef.current.trim() !== query.trim()) searchParams.set('typed', typedRef.current);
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
        const [searchResponse, ...orResponses] = await Promise.all([
          postSearch(searchBody),
          ...orFilterProxies.map(proxy =>
            postSearch({
              ...commonBody,
              maxNumberOfRecordsToReturn: 0,
              enableFacets: true,
              ...(proxy ? { filter: proxy } : {}),
            })
          ),
        ]);
        if (!searchResponse.ok) {
          throw await IndxApiError.fromResponse('Search', searchResponse);
        }
        const searchData = await searchResponse.json();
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

        // The OR fields' own panels read their counts from the excluded-field
        // responses; everything else, including facetStats and so the range
        // sliders' active region, keeps reading the fully filtered facets. A
        // slider on a bucketed field then narrows to the selected bucket, the
        // same way it narrows for a filter on any other field.
        const panelFacetOverrides: Record<string, unknown> = {};
        for (let i = 0; i < orFields.length; i++) {
          const field = orFields[i];
          if (!orResponses[i].ok) {
            throw await IndxApiError.fromResponse(`Facets for '${field}'`, orResponses[i]);
          }
          const orData = await orResponses[i].json();
          if (orData.facets?.[field] !== undefined) {
            panelFacetOverrides[field] = orData.facets[field];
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
          combinedResults = documentsData.map((doc: any, idx: number) => ({
            document: doc,
            documentKey: records[idx].documentKey,
            ...(records[idx].key != null ? { key: records[idx].key } : {}),
            score: scores[idx],
          }));
        }

        // 5) Build live facetStats (min/max under current filters)
        let newFacetStats: Record<string, { min: number; max: number }> = {};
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
          if (epoch !== facetEpoch.current || facetNumber < facetShown.current) return;
          facetShown.current = facetNumber;
          if (currentRequestId !== latestRequestId.current) {
            const counts = Object.keys(panelFacetOverrides).length > 0
              ? { ...(searchData.facets ?? {}), ...panelFacetOverrides }
              : searchData.facets;
            if (counts && Object.keys(counts).length > 0) setState(prev => ({ ...prev, facets: counts }));
            return;
          }
        } else if (currentRequestId !== latestRequestId.current) return;

        // 7) Determine if query changed
        const queryChanged = query !== lastQueryText;
        const rangeBoundsNeedsUpdate = query !== lastRangeBoundsQuery;

        // 8) Merge facetStats: global bounds layer + live narrowed stats on top
        let mergedFacetStats = state.facetStats ?? {};
        if (queryChanged) {
          mergedFacetStats = { ...auth.initialFacetStats, ...newFacetStats };
          setFixedFacetStats(mergedFacetStats);
          setLastQueryText(query);
        } else {
          mergedFacetStats = { ...fixedFacetStats, ...newFacetStats };
        }

        // 9) Update rangeBounds when query changes
        if (rangeBoundsNeedsUpdate && enableFacets) {
          const updatedBounds = { ...state.rangeBounds };
          for (const [field, stats] of Object.entries(newFacetStats)) {
            updatedBounds[field] = stats;
          }
          setState(prev => ({ ...prev, rangeBounds: updatedBounds }));
          setLastRangeBoundsQuery(query);
        }

        // 10) Prepare displayFacets (fallback to initial keys for non-coverage fields)
        let displayFacets: any = Object.keys(panelFacetOverrides).length > 0
          ? { ...(searchData.facets ?? {}), ...panelFacetOverrides }
          : searchData.facets;
        if (enableFacets && (!displayFacets || Object.keys(displayFacets).length === 0)) {
          displayFacets = {};
          for (const [field, fieldKeys] of Object.entries(auth.initialFacetKeys)) {
            displayFacets[field] = (fieldKeys as string[]).map(key => ({ key, value: null }));
          }
        }

        // 11) Final state update

        const filteredResults = combinedResults.filter(result => {
          const searched = query.trim();
          if (searched === '' || searched.length === 1) return true;
          return result.score >= settingsMinimumScore;
        }).map((result, idx) => ({ ...result, position: idx + 1 }));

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
        }));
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
        if (facetsOnly || currentRequestId !== latestRequestId.current) return;
        setState(prev => ({
          ...prev,
          results: null,
          isLoading: false,
          resultsSuppressed: false,
          error: error instanceof Error ? error.message : 'Search failed',
          errorInfo: describeSearchError(error, { team, dataset }),
        }));
      }
    },
    [
      query,
      state.filters,
      state.valueMatch,
      state.rangeFilters,
      state.bucketFilters,
      state.facetStats,
      sortBy,
      sortAscending,
      settingsMaxResults,
      settingsMode,
      settingsRefocus,
      settingsMatch,
      settingsCandidates,
      settingsRanking,
      settingsMinimumScore,
      authenticatedFetch,
      auth.initialFacetStats,
      auth.initialFacetKeys,
      auth.token,
      fixedFacetStats,
      lastQueryText,
      lastRangeBoundsQuery,
      state.rangeBounds,
      url,
      team,
      dataset,
      allowEmptySearch,
      enableDebugLogs,
      setState,
      sessionId,
      source,
      locale,
      count,
    ]
  );

  // Keep ref in sync with latest performSearch
  useEffect(() => {
    performSearchRef.current = performSearch;
  }, [performSearch]);

  // Debounced facet search — recreated only when delay changes
  const searchWithFacetsDebounced = useRef<ReturnType<typeof debounce> | null>(null);
  useEffect(() => {
    searchWithFacetsDebounced.current?.cancel();
    searchWithFacetsDebounced.current = debounce(() => {
      if (enableDebugLogs) console.log('Debounced searchWithFacets fired');
      performSearchRef.current?.({ enableFacets: true });
    }, state.facetDebounceDelayMillis ?? 500);
    return () => { searchWithFacetsDebounced.current?.cancel(); };
  }, [state.facetDebounceDelayMillis]); // enableDebugLogs intentionally omitted

  // Facets in flight: at most one facets-only search on its way; when it lands and the text has
  // moved on, the next goes at once. The counts follow typing a round trip behind, with no timer.
  const facetInFlight = useRef(false);
  const facetAgain = useRef(false);
  const facetsInFlight = useRef<() => void>(() => {});
  facetsInFlight.current = () => {
    if (facetInFlight.current) { facetAgain.current = true; return; }
    facetInFlight.current = true;
    facetAgain.current = false;
    void (performSearchRef.current?.({ enableFacets: true, facetsOnly: true }) ?? Promise.resolve()).finally(() => {
      facetInFlight.current = false;
      if (facetAgain.current) facetsInFlight.current();
    });
  };
  const followFacets = () => {
    if (facetTiming === 'debounce') searchWithFacetsDebounced.current?.();
    else facetsInFlight.current();
  };
  const dropFacetFollowUp = () => {
    searchWithFacetsDebounced.current?.cancel();
    facetAgain.current = false;
    facetEpoch.current++;
  };

  // Trigger: initial search after auth completes. The query trigger waits for this, so text
  // typed while the page was starting is searched here too; until Nov 2026 it was searched only
  // when empty searches were allowed, and a visitor quick off the mark had to type again.
  useEffect(() => {
    if (!auth.isFetchingInitial && auth.token && !hasInitialized.current) {
      if (allowEmptySearch || query.trim() !== '') {
        performSearchRef.current?.({ enableFacets: facetsEnabled });
      }
      hasInitialized.current = true;
    }
  }, [auth.isFetchingInitial, auth.token, allowEmptySearch, facetsEnabled]);

  // Trigger: query changes
  useEffect(() => {
    if (!auth.token) return;
    if (!hasInitialized.current) return;

    const trimmedQuery = query.trim();
    const isEmptySearch = trimmedQuery === '' && allowEmptySearch;
    const shouldSkipEmptySearch = trimmedQuery === '' && !allowEmptySearch;

    if (shouldSkipEmptySearch) {
      // Cleared: what is still on its way was for text that is gone. A new request id makes a
      // pending search drop its answer, success or failure, which otherwise brought the old
      // results back under an empty field; the debounced facet search goes with it.
      latestRequestId.current++;
      dropFacetFollowUp();
      setState(prev => (prev.resultsSuppressed && !prev.isLoading ? prev : { ...prev, resultsSuppressed: true, isLoading: false }));
      return;
    }

    if (isEmptySearch) {
      dropFacetFollowUp();
      performSearchRef.current?.({ enableFacets: facetsEnabled });
    } else if (facetsEnabled) {
      if (enableDebugLogs) console.log('Search fired');
      performSearchRef.current?.({ enableFacets: false });
      followFacets();
    } else {
      performSearchRef.current?.({ enableFacets: false });
    }

    return () => { searchWithFacetsDebounced.current?.cancel(); };
  }, [query, allowEmptySearch, facetsEnabled]);

  // Trigger: user-initiated filter changes. Keyed on filterRevision, which the
  // context bumps inside the same state update as the change, so the search
  // runs in the commit that carries the new filters. A flag read by "whichever
  // effect runs next" used to do this, and a programmatic range reset landing
  // first could consume it and search with the previous filters instead.
  useEffect(() => {
    if (!hasInitialized.current || !auth.token) return;
    if (state.filterRevision === 0) return;

    const trimmedQuery = query.trim();
    const shouldSkipSearch = !allowEmptySearch && trimmedQuery === '';
    if (!shouldSkipSearch) {
      const pick = state.pick?.revision === state.filterRevision ? state.pick : undefined;
      performSearchRef.current?.({ enableFacets: facetsEnabled, pick });
    }
  }, [state.filterRevision]);

  // Trigger: sort changes
  useEffect(() => {
    if (!hasInitialized.current || !auth.token) return;
    const trimmedQuery = query.trim();
    const shouldSkipSearch = !allowEmptySearch && trimmedQuery === '';
    if (!shouldSkipSearch) {
      performSearchRef.current?.({ enableFacets: facetsEnabled });
    }
  }, [sortBy, sortAscending]);

  // Trigger: search-affecting settings changed (SearchSettingsPanel or
  // setSearchSettings), or fetchMore raised maxNumberOfRecordsToReturn.
  // Display-only settings (showScore, placeholderText) are deliberately not deps.
  const isFirstSettingsRun = useRef(true);
  const settingsQueryRef = useRef(query);
  useEffect(() => {
    if (isFirstSettingsRun.current) {
      isFirstSettingsRun.current = false;
      return;
    }
    // setQuery resets maxNumberOfRecordsToReturn in the same commit that changes
    // the query; the query trigger owns that search, so don't fire a second one.
    if (settingsQueryRef.current !== query) return;
    if (!hasInitialized.current || !auth.token) return;

    if (shouldFetchMore.current) {
      shouldFetchMore.current = false;
      performSearchRef.current?.({ enableFacets: false });
      return;
    }

    const trimmedQuery = query.trim();
    const shouldSkipSearch = !allowEmptySearch && trimmedQuery === '';
    if (!shouldSkipSearch) {
      performSearchRef.current?.({ enableFacets: facetsEnabled });
    }
  }, [
    settingsMaxResults,
    settingsMode,
    settingsRefocus,
    settingsMatch,
    settingsCandidates,
    settingsRanking,
    settingsMinimumScore,
  ]);
  // Declared after the settings trigger so that, within one commit, the trigger
  // still sees the previous query and can tell a query-driven reset apart.
  useEffect(() => {
    settingsQueryRef.current = query;
  }, [query]);


  const retrySearch = useCallback(() => {
    performSearchRef.current?.({ enableFacets: facetsEnabled });
  }, [facetsEnabled]);

  return { retrySearch };
}

/** The document's lang, else the browser's preferred language; undefined off the browser. */
function pageLanguage(): string | undefined {
  if (typeof document !== 'undefined' && document.documentElement.lang) return document.documentElement.lang;
  if (typeof navigator !== 'undefined' && navigator.language) return navigator.language;
  return undefined;
}
