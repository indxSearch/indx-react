// @indxsearch/intrface/core: the search with no framework (25 Nov 2026). createSearch holds the
// state and decides when to search; an adapter subscribes and renders. React's adapter is
// SearchProvider in the main entry; this entry imports no React and no CSS, so a Vue, Svelte or
// plain-page integration can use it alone.
export { createSearch } from './createSearch';
export type { SearchController, SearchOptions, LiveSearchOptions, SearchSnapshot, SearchServerState } from './createSearch';
export { loadSearchState } from './serverState';
export type { LoadSearchStateOptions } from './serverState';
export { initializeDataset } from './initializeDataset';
export { planFilters, fieldLabel } from './filterPlan';
export { highlightParts, wordsInField } from './highlight';
export { snippetParts } from './snippet';
export { barsOf, pathFor, stepFor, wholeSpan, unitOf } from './histogram';
export type { Span, Bar } from './histogram';
export { distanceKm, formatDistance, pointOf, circleView, worldPixel, metresPerPixel } from './geo';
export type { GeoPoint } from './geo';
export type { Snippet } from './snippet';
export { appliesOf, arriving, applies, APPLIES_FROM, JUMP_FROM, ONE_VALUE_FROM } from './panelsApply';
export type { Applies, AppliesRule } from './panelsApply';
export type { HighlightPart, MatchedWord, WordMatchHow } from './highlight';
export type { FilterKind, FilterDisplay, PlannedFilter, FilterPlanOptions, FilterPlanDataset } from './filterPlan';
export { connectRouting, routeOf, routeToParams, routeFromParams, isRouteParam } from './routing';
export type { SearchRoute, RoutingOptions } from './routing';
export type { DatasetInfo, InitializeOptions } from './initializeDataset';
export { DEFAULT_PLACEHOLDER, hierarchyKey, hierarchyPath, pageCount, resultCount, MAX_PAGEABLE } from './types';
export type {
  SearchState, SearchSettings, SearchResult, FacetPick, FacetValueHit, NumericRange, ValueMatch,
  AskPick, AskPicks, AskFilters, FilterDescription,
} from './types';
export { IndxApiError } from '../context/IndxApiError';
export { describeSearchError, SearchSetupError } from '../context/searchError';
export type { SearchErrorInfo, SearchErrorKind } from '../context/searchError';
