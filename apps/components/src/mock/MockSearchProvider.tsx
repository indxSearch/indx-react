
import React, { useState, ReactNode } from 'react';
import { SearchContext } from '@indxsearch/intrface';
import type { SearchContextType, NumericRange, SearchErrorInfo } from '@indxsearch/intrface';
import { SearchMode } from '@indxsearch/indx-types';

// Numeric facets for range filter / histogram demos
const numericFacets = {
  hp: [
    { key: '10', value: 2 }, { key: '30', value: 8 }, { key: '45', value: 25 },
    { key: '60', value: 40 }, { key: '75', value: 35 }, { key: '90', value: 28 },
    { key: '105', value: 18 }, { key: '120', value: 12 }, { key: '150', value: 6 },
    { key: '180', value: 3 }, { key: '250', value: 1 },
  ],
  attack: [
    { key: '5', value: 3 }, { key: '20', value: 10 }, { key: '40', value: 22 },
    { key: '55', value: 38 }, { key: '70', value: 42 }, { key: '85', value: 30 },
    { key: '100', value: 20 }, { key: '120', value: 14 }, { key: '150', value: 8 },
    { key: '190', value: 2 },
  ],
  speed: [
    { key: '5', value: 4 }, { key: '25', value: 12 }, { key: '45', value: 30 },
    { key: '65', value: 45 }, { key: '80', value: 38 }, { key: '100', value: 25 },
    { key: '115', value: 15 }, { key: '130', value: 8 }, { key: '150', value: 4 },
    { key: '200', value: 1 },
  ],
};

// Sheet music by year, 1700 to 2026, few before 1900 and most after 1950: the histogram's demo.
const yearFacet = Array.from({ length: 327 }, (_, i) => 1700 + i).map(y => {
  const base = y < 1800 ? 0.4 : y < 1900 ? 2 : y < 1950 ? 9 : y < 2000 ? 18 : 6;
  const n = Math.round(base * (0.6 + 0.8 * Math.abs(Math.sin(y * 12.9898) * 43758.5453 % 1)));
  return { key: String(y), value: n };
}).filter(f => f.value > 0);

/** Made-up shops around Oslo, with a point each, for the near filter and the distances. */
export const MOCK_SHOPS = [
  ['Sentrum Sykkel', 59.9127, 10.7461], ['Grünerløkka Bike', 59.9233, 10.7590], ['Majorstuen Hjul', 59.9295, 10.7155],
  ['Bjørvika Cycles', 59.9076, 10.7580], ['Nydalen Bike Lab', 59.9490, 10.7650], ['Lysaker Cycle', 59.9130, 10.6380],
  ['Sandvika Sykkelsenter', 59.8890, 10.5240], ['Lillestrøm Hjul', 59.9560, 11.0500], ['Drammen Sykkel', 59.7440, 10.2040],
].map(([name, latitude, longitude], i) => ({
  documentKey: i, score: 1, position: i + 1,
  document: { name: name as string, location: { latitude: latitude as number, longitude: longitude as number } },
}));

const categoryFacets = {
  type: [
    { key: 'water', value: 45 }, { key: 'fire', value: 32 }, { key: 'grass', value: 28 },
    { key: 'electric', value: 15 }, { key: 'psychic', value: 12 }, { key: 'dragon', value: 8 },
  ],
  rarity: [
    { key: 'common', value: 85 }, { key: 'uncommon', value: 42 },
    { key: 'rare', value: 18 }, { key: 'legendary', value: 5 },
  ],
  is_legendary: [
    { key: 'true', value: 20 }, { key: 'false', value: 130 },
  ],
};

const rangeBounds = {
  year:   { min: 1700, max: 2026 },
  hp:     { min: 10, max: 250 },
  attack: { min: 5,  max: 190 },
  defense:{ min: 5,  max: 230 },
  speed:  { min: 5,  max: 200 },
};

const noop = () => {};
const noopFetch = () => Promise.resolve(new Response());

export interface MockSearchProviderProps {
  children: ReactNode;
  isFetchingInitial?: boolean;
  /** Narrows a field's live (reachable) range, as another active filter would. */
  facetStats?: Record<string, { min: number; max: number }>;
  /** Start in a given state, for pages that show one state per demo. */
  initialQuery?: string;
  initialFilters?: Record<string, string[]>;
  initialRangeFilters?: Record<string, { min: number; max: number }>;
  /** The results themselves, when a page needs records with content (the near filter's dots). */
  results?: SearchContextType['state']['results'];
  /** Number of results the last search returned; null for no search yet. */
  resultCount?: number | null;
  /** As the server reports it (6.0): no record held every query word, so the list is the fallback. */
  isFallback?: boolean;
  /** A failed search, classified as intrface does it (describeSearchError). */
  errorInfo?: SearchErrorInfo;
  /** A failed initialisation (token, dataset, server), classified. */
  authErrorInfo?: SearchErrorInfo;
  /** Results held back, as when the query is empty and empty searches are not allowed. */
  resultsSuppressed?: boolean;
  allowEmptySearch?: boolean;
  /** Override the field roles, to show a panel on a field that lacks one. */
  filterableFields?: string[];
  facetableFields?: string[];
  /** Answers SearchSections' search for the text typed, as the server's search/groups would. */
  answerSections?: (sections: Parameters<NonNullable<SearchContextType['searchSections']>>[0], text: string) => ReturnType<NonNullable<SearchContextType['searchSections']>>;
  /** The page's placeholder. intrface's own default is 'Type to search', which SearchInput turns
   *  into 'Search or ask' while asking is on. */
  placeholderText?: string;
  /** The page sets no search values of its own, so each is the dataset's (SearchSettingsPanel). */
  pageSetsNothing?: boolean;
  /** Answers the requests a component sends itself (Search or ask's settings, intent and ask). */
  authenticatedFetch?: SearchContextType['authenticatedFetch'];
}

export function MockSearchProvider({
  children,
  isFetchingInitial = false,
  facetStats: facetStatsOverride = {},
  initialQuery = '',
  initialFilters = {},
  initialRangeFilters = {},
  resultCount = null,
  results: resultsOverride,
  isFallback,
  errorInfo,
  authErrorInfo,
  resultsSuppressed,
  allowEmptySearch = true,
  filterableFields = ['type', 'rarity', 'is_legendary', 'hp', 'attack', 'defense', 'speed', 'year', 'location.latitude', 'location.longitude'],
  facetableFields = ['type', 'rarity', 'is_legendary', 'hp', 'attack', 'defense', 'speed', 'year'],
  answerSections,
  authenticatedFetch = noopFetch,
  pageSetsNothing = false,
  placeholderText = 'Search…',
}: MockSearchProviderProps) {
  const [query, setQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<Record<string, string[]>>(initialFilters);
  const [rangeFilters, setRangeFiltersState] = useState<Record<string, { min: number; max: number }>>(initialRangeFilters);
  const [bucketFilters, setBucketFilters] = useState<Record<string, NumericRange[]>>({});
  const [positionFilters, setPositionFilters] = useState<NonNullable<SearchContextType['state']['positionFilters']>>({});
  const setPositionFilter: NonNullable<SearchContextType['setPositionFilter']> = (field, position) => setPositionFilters(prev => {
    const next = { ...prev };
    if (position) next[field] = position; else delete next[field];
    return next;
  });
  // What the panels say about their fields, as the core keeps it: ActiveFiltersPanel names its chips by it.
  const [filterDescriptions, setFilterDescriptions] = useState<NonNullable<SearchContextType['state']['filterDescriptions']>>({});
  const describeFilter: SearchContextType['describeFilter'] = (field, description) => {
    setFilterDescriptions(prev => {
      if (JSON.stringify(prev[field]) === JSON.stringify(description)) return prev;
      const next = { ...prev };
      if (description) next[field] = description; else delete next[field];
      return next;
    });
  };
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortAscending, setSortAscending] = useState(true);
  // Kept, so a panel that changes them (SearchSettingsPanel) shows its own changes.
  const [settings, setSettings] = useState<Partial<SearchContextType['state']['searchSettings']>>({});

  const toggleFilter = (field: string, value: string, exclusive = false) => {
    setFilters(prev => {
      const cur = prev[field] ?? [];
      const next = cur.includes(value) ? cur.filter(v => v !== value) : exclusive ? [value] : [...cur, value];
      if (next.length === 0) { const { [field]: _, ...rest } = prev; return rest; }
      return { ...prev, [field]: next };
    });
  };

  const setRangeFilter = (field: string, min: number, max: number) => {
    setRangeFiltersState(prev => ({ ...prev, [field]: { min, max } }));
  };

  const resetRangeFilter = (field: string) => {
    setRangeFiltersState(prev => { const { [field]: _, ...rest } = prev; return rest; });
  };

  const sameRange = (a: NumericRange, b: NumericRange) => a.min === b.min && a.max === b.max;
  const toggleBucketFilter = (field: string, range: NumericRange, exclusive = false) => {
    setBucketFilters(prev => {
      const cur = prev[field] ?? [];
      const next = cur.some(r => sameRange(r, range)) ? cur.filter(r => !sameRange(r, range)) : exclusive ? [range] : [...cur, range];
      if (next.length === 0) { const { [field]: _, ...rest } = prev; return rest; }
      return { ...prev, [field]: next };
    });
  };
  const resetBucketFilter = (field: string, range?: NumericRange) => {
    setBucketFilters(prev => {
      const next = range ? (prev[field] ?? []).filter(r => !sameRange(r, range)) : [];
      if (next.length === 0) { const { [field]: _, ...rest } = prev; return rest; }
      return { ...prev, [field]: next };
    });
  };

  const resetFilters = () => { setFilters({}); setRangeFiltersState({}); setBucketFilters({}); setPositionFilters({}); };
  // The assistant's picks, with the field's text they were for, as SearchProvider keeps them.
  const [picked, setPicked] = useState<{ picks: NonNullable<SearchContextType['picks']>; query: string } | null>(null);

  const value: SearchContextType = {
    state: {
      query,
      results: resultsOverride !== undefined ? resultsOverride : resultCount === null ? null : Array.from({ length: resultCount }, (_, i) => ({ documentKey: i, score: 100 - i, position: i + 1, document: {} })),
      isFallback,
      error: errorInfo?.message,
      errorInfo,
      resultsSuppressed,
      isLoading: false,
      filters,
      valueMatch: {},
      // Empty: the viewer has no server to read fields/configuration from, and with no types every
      // selection stays a value filter, which is the same fallback intrface uses against a server
      // that will not answer that call.
      fieldTypes: {},
      rangeFilters,
      bucketFilters,
      positionFilters,
      filterDescriptions,
      // A size set through setSearchSettings (SearchPerPage) is the visitor's choice.
      pageSize: settings.maxNumberOfRecordsToReturn,
      filterRevision: 0,
      fieldsSeeded: true,
      rangeBounds,
      facets: { ...categoryFacets, ...numericFacets, year: yearFacet },
      facetStats: {
        hp:     { min: 10, max: 250 },
        attack: { min: 5,  max: 190 },
        defense:{ min: 5,  max: 230 },
        speed:  { min: 5,  max: 200 },
        ...facetStatsOverride,
      },
      facetDebounceDelayMillis: 300,
      filterableFields,
      facetableFields,
      sortableFields:   ['name', 'hp', 'attack', 'defense', 'speed'],
      sortBy: sortBy ?? undefined,
      sortAscending,
      searchSettings: {
        maxNumberOfRecordsToReturn: 30,
        match: {},
        candidates: {},
        ranking: {},
        minimumScore: 0,
        showScore: false,
        placeholderText,
        ...settings,
      } as SearchContextType['state']['searchSettings'],
    },
    isFetchingInitial,
    authError: authErrorInfo?.message,
    authErrorInfo,
    retry: () => {},
    allowEmptySearch,
    url: '',
    team: 'mock',
    dataset: 'mock',
    authenticatedFetch,
    setQuery,
    toggleFilter,
    setValueMatch: () => {},
    describeFilter,
    defaultPageSize: 30,
    setRangeFilter,
    resetRangeFilter,
    toggleBucketFilter,
    resetBucketFilter,
    setPositionFilter,
    setOwnRangeCounting: () => {},
    searchSections: answerSections ? sections => answerSections(sections, query) : undefined,
    resetFilters,
    resetSingleFilter: (field, value) => {
      if (value !== undefined) toggleFilter(field, value);
      else resetRangeFilter(field);
    },
    setSort: (field, ascending) => { setSortBy(field); setSortAscending(ascending); },
    setSearchSettings: next => setSettings(prev => ({
      ...prev, ...next,
      match: 'match' in next ? (next.match ? { ...(prev.match ?? {}), ...next.match } : {}) : prev.match,
      candidates: 'candidates' in next ? (next.candidates ? { ...(prev.candidates ?? {}), ...next.candidates } : {}) : prev.candidates,
      ranking: 'ranking' in next ? (next.ranking ? { ...(prev.ranking ?? {}), ...next.ranking } : {}) : prev.ranking,
    })),
    // No facet search and no dataset bounds in a mock; intrface asks for both since its Search or ask filters (8fc98e04).
    facetsEnabled: false,
    datasetBounds: {},
    // The dataset's values, as the start's blank search gives them: what AutoFilters plans from.
    datasetFacets: { ...categoryFacets, ...numericFacets },
    fetchMoreResults: noop,
    picks: picked && picked.query === query ? picked.picks : null,
    showPicks: p => setPicked(p ? { picks: p, query } : null),
  };

  return (
    <SearchContext.Provider value={value}>
      {children}
    </SearchContext.Provider>
  );
}
