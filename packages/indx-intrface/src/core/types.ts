// The search's types, with no framework in them: the controller (createSearch) and every adapter
// (the React SearchProvider today) share them. Moved here from SearchContext.tsx and useAsk.ts on
// 25 Nov 2026, which re-export them, so no import outside changes.
import { SearchMode } from '@indxsearch/types';
import type { MatchSetup, CandidateSetup, RankingProxy, ToleranceCounts, PageFill, Tolerance } from '@indxsearch/types';
import type { SearchErrorInfo } from '../context/searchError';
import type { ValueMatch, NumericRange } from '../context/buildFilterProxy';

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
  match?: import('./highlight').MatchedWord[]; // How each query word was met in this record, per field, when a Highlight on the page asked for it (29 Nov 2026)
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
  listFields?: string[]; // Fields whose records hold a list of values (isArray in fields/configuration): genres, tags. AutoFilters ANDs their selected values and ORs a single-value field's (29 Nov 2026)
  filters: Record<string, string[]>; // Current active filters, mapping field names to arrays of selected values
  highlights?: boolean; // A Highlight is on the page: searches ask for the match report, and each result carries its `match` (29 Nov 2026)
  onDemandFields?: string[]; // Fields whose values are asked for by their panel as needed, never counted in the page's searches: a cast of tens of thousands (29 Nov 2026). Registered by ValueFilterPanel's `valuesOnDemand`
  valueMatch: Record<string, ValueMatch>; // Per field: 'all' (AND the selected values, default) or 'any' (OR them). Registered by ValueFilterPanel's `match` prop
  rangeFilters: Record<string, { min: number; max: number }>; // Current active range filters, mapping field names to min/max values
  positionFilters?: Record<string, PositionFilter>; // Per field, records within a distance of a point (NearFilterPanel, 30 Nov 2026). Kept when the text changes: where the visitor is does not depend on what they typed
  ownRangeFields?: string[]; // Fields whose facet is counted without their own range filter, so a panel can show the bars beside its pick (HistogramFilterPanel)
  bucketFilters: Record<string, NumericRange[]>; // Selected buckets per field (BucketFilterPanel). Disjoint ranges, ORed within the field
  fieldsSeeded: boolean; // True once the field lists and initial bounds from initialisation have been copied into this state. isFetchingInitial stays true until then, so no panel validates a field against an empty list for the one render in between
  filterRevision: number; // Bumped in the same state update as every user-initiated filter change; the search trigger keys on it, so a programmatic change (isUserAction false) never searches and a user change always searches with its own state
  facetStats?: Record<string, { min: number; max: number }>; // Current facet statistics (min/max values) for numeric fields, updated with each search
  rangeBounds: Record<string, { min: number; max: number }>; // Range bounds for numeric fields, updated when query or auth data changes
  sortBy?: string; // The field the visitor chose to sort by (setSort); the page's own order (defaultSort) is not here
  sortAscending?: boolean; // Whether the current sort is ascending (true) or descending (false)
  searchSettings: SearchSettings;
  distinctBy?: string[]; // The fields distinct keeps one result per value of; undefined without distinct (30 Nov 2026)
  distinctTotal?: number; // With distinct, how many groups the search found, counted beside it; undefined until counted, or when the field is not facetable
  distinctTotalAtLeast?: boolean; // The groups were more than the count reads: distinctTotal is a floor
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
  /** The hierarchies a page shows (HierarchicalFilterPanel), each its level fields from the top,
   *  keyed by hierarchyKey. A level holds one chosen value at most, in `filters`; a chosen level's
   *  siblings are counted apart, so the menu keeps them (25 Nov 2026). */
  hierarchies?: Record<string, string[]>;
  /** The numbered page shown, from 1 (setPage); left out, the first. Its size is the page size the
   *  visitor chose (maxResults, or setSearchSettings'). A new query, filter, sort or setting goes
   *  back to the first (26 Nov 2026). */
  page?: number;
  /** The page size the visitor chose (SearchPerPage, setSearchSettings' maxNumberOfRecordsToReturn),
   *  when it is not the provider's maxResults; left out, maxResults. Load more does not move it
   *  (26 Nov 2026). */
  pageSize?: number;
  /** How the page's filter panels name their fields' filters, for ActiveFiltersPanel's chips:
   *  each panel describes its own field while it is shown (describeFilter). Read by nothing that
   *  searches (26 Nov 2026). */
  filterDescriptions?: Record<string, FilterDescription>;
}

/** What a filter panel says about its field: the name it shows, whether it is a toggle (a chip
 *  is then the name alone), and the names of its buckets with the ranges they filter on. */
export interface FilterDescription {
  label?: string;
  toggle?: boolean;
  buckets?: { min: number; max: number; label: string }[];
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

/** A value a facet search found, with how many records hold it. */
export interface FacetValueHit {
  value: string;
  count: number;
}

/** The key a hierarchy is held under in `SearchState.hierarchies`. */
export function hierarchyKey(fields: string[]): string {
  return fields.join('\u0001');
}

/** The chosen path of a hierarchy: each level's value from the top, while there is one. */
export function hierarchyPath(state: Pick<SearchState, 'filters'>, fields: string[]): string[] {
  const path: string[] = [];
  for (const field of fields) {
    const value = state.filters[field]?.[0];
    if (value === undefined) break;
    path.push(value);
  }
  return path;
}

/** The field's placeholder unless the page sets one. SearchInput says "Search or ask" instead
 *  while asking is on, so it must know this one from a page's own. */
export const DEFAULT_PLACEHOLDER = 'Type to search';

/** A record the assistant picked for the page's list, numbered as the answer cites it ([n]), with
 *  why it was picked. */
export interface AskPick {
  n: number;
  documentKey: number;
  /** The key as text (6.0); look a text key up by it. */
  key?: string;
  title: string;
  why: string;
}

/** On a catalogue, the records the assistant picked by reading them: the page's list while the
 *  conversation is open. `search` is the search behind them when the visitor asked for all of
 *  something (every private school in a town), so the page can offer all it found. `askId` names
 *  the answer, for reporting a pick that is opened. */
export interface AskPicks {
  picks: AskPick[];
  search?: AskFilters | null;
  askId?: string;
}

/** What a catalogue's description was searched with: filters, words no filter covers, and the count. */
export interface AskFilters {
  filters: { field: string; value?: string | null; min?: number | null; max?: number | null }[];
  text: string;
  /** An order the description asked for ("the largest"): a Sortable field. */
  sort?: { field: string; descending: boolean } | null;
  found: number;
  /** True when the count is a cap: there are more. */
  more: boolean;
}

/** The most records a search ranks (the library's candidate roof, SearchEngine.CandidatesRoof): a
 *  page past them comes back empty whatever the count says, so the pages stop there. */
export const MAX_PAGEABLE = 5000;

/** How many numbered pages the last search has, at the page size it was asked with: its count,
 *  else (the fallback, Bm25f mode) what it ranked, up to MAX_PAGEABLE. 0 before a search. */
/** How many results the list holds, and in what: with distinct the groups when counted (a floor when
 *  at least), else the records. For a page's own line ("312 products", "1,000+ products"). */
/** A position filter: within `meters` of a point, on a field that holds `latitude` and `longitude`. */
export interface PositionFilter { latitude: number; longitude: number; meters: number; /** What the point is called ("you", "Oslo"). */ label?: string }

export function resultCount(state: Pick<SearchState, 'countedTotal' | 'ranked' | 'results' | 'distinctBy' | 'distinctTotal' | 'distinctTotalAtLeast'>):
  { count: number | undefined; atLeast: boolean; of: 'groups' | 'records' } {
  if (state.distinctBy?.length) return { count: state.distinctTotal, atLeast: !!state.distinctTotalAtLeast, of: 'groups' };
  return { count: state.countedTotal ?? state.ranked, atLeast: false, of: 'records' };
}

export function pageCount(state: Pick<SearchState, 'countedTotal' | 'ranked' | 'results' | 'searchSettings' | 'page' | 'distinctBy' | 'distinctTotal'>): number {
  const rows = state.searchSettings.maxNumberOfRecordsToReturn;
  if (!state.results || rows <= 0) return 0;
  // With distinct the groups are the list: their count, or until it has come the records held, so no
  // page beyond the last group is offered.
  const total = state.distinctBy?.length ? (state.distinctTotal ?? state.results.length)
    : state.countedTotal ?? state.ranked ?? state.results.length;
  const pages = Math.ceil(Math.min(total, MAX_PAGEABLE) / rows);
  // A page reached keeps its place in the list, even when the count fell under it.
  return Math.max(pages, state.results.length > 0 ? state.page ?? 1 : 1);
}
