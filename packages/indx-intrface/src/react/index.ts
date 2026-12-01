// @indxsearch/intrface/react (27 Nov 2026): the search in React with your own UI. The provider, the
// hooks and the bindings, and nothing that draws: no component, no CSS, no @indxsearch/systm. A page
// that renders its own field, filters and results imports from here and gets no styles on its page.
// The main entry re-exports all of this beside the components, which bring systm's styles with them.
export { SearchProvider, useSearchContext, SearchContext } from '../context/SearchContext';
export type { SearchContextType, SearchState, NumericRange, ValueMatch, FacetValueHit, FacetPick } from '../context/SearchContext';
export type { SearchResult as SearchResultData } from '../context/SearchContext';
// What a server's loadSearchState gives SearchProvider's serverState (29 Nov 2026).
export type { SearchServerState } from '../core/createSearch';
export { describeSearchError, SearchSetupError } from '../context/searchError';
export type { SearchErrorInfo, SearchErrorKind } from '../context/searchError';
export { IndxApiError } from '../context/IndxApiError';
export { useSearch } from '../context/useSearch';

export { hierarchyKey, hierarchyPath, pageCount, resultCount, MAX_PAGEABLE } from '../core/types';
export type { FilterDescription } from '../core/types';
export { planFilters, fieldLabel } from '../core/filterPlan';
export type { FilterKind, PlannedFilter, FilterPlanOptions, FilterPlanDataset } from '../core/filterPlan';
export { connectRouting, routeOf, routeToParams, routeFromParams, isRouteParam } from '../core/routing';
export type { SearchRoute, RoutingOptions } from '../core/routing';

export { useVectorSearch } from '../hooks/useVectorSearch';
export type { EmbeddingResult, UseVectorSearchOptions } from '../hooks/useVectorSearch';
export { useHybridSearch } from '../hooks/useHybridSearch';
export type { UseHybridSearchOptions } from '../hooks/useHybridSearch';
export { useSearchOrAsk } from '../hooks/useSearchOrAsk';
export type { UseSearchOrAskOptions, SearchOrAskState, QuickState, OfferRow, OfferKind } from '../hooks/useSearchOrAsk';
export { useFilterSuggestion, localFilters } from '../hooks/useFilterSuggestion';
export type { UseFilterSuggestionOptions, FilterSuggestion, FilterSuggestionResult } from '../hooks/useFilterSuggestion';
export { useAsk } from '../hooks/useAsk';
export type { AskSource, AskStatus, AskState, AskStep, AskTurn, AskFilters, AskPick, AskPicks } from '../hooks/useAsk';
export { useAskFlow } from '../hooks/useAskFlow';
export { useFacetList } from '../hooks/useFacetList';
export type { FacetListModel, FacetListSearch, FacetValueAnswer, ValueFilterPanelProps } from '../hooks/useFacetList';
export { facetView } from '../core/facetValues';
export type { FacetControl, FacetEntry, FacetSortBy, FacetView } from '../core/facetValues';
export { useSortChoice } from '../hooks/useSortChoice';
export { useHighlight, useSnippet } from '../hooks/useHighlight';
export { useHistogramFilter, useHistogramInputs } from '../hooks/useHistogramFilter';
export type { HistogramFilterModel, HistogramBarRow, HistogramFilterPanelProps } from '../hooks/useHistogramFilter';
export { useNearFilter, useDistance } from '../hooks/useNearFilter';
export type { NearFilterModel, NearFilterPanelProps, NearPlace } from '../hooks/useNearFilter';
export { useSearchSection, useSearchSectionsEmpty, SearchSectionsProvider } from '../hooks/useSearchSections';
export type { SearchSectionModel, SectionQuery, SectionAnswer } from '../hooks/useSearchSections';
export type { SortChoiceModel, SortByPanelProps, SortOption } from '../hooks/useSortChoice';
export { sortChoices, sortValue, parseSort } from '../core/sortChoices';
export { useActiveFilters } from '../hooks/useActiveFilters';
export type { ActiveFiltersModel, ActiveFilterChip, ActiveFiltersPanelProps } from '../hooks/useActiveFilters';
export { activeFilters } from '../core/activeFilters';
export type { ActiveFilter } from '../core/activeFilters';
export { useRangeFilter } from '../hooks/useRangeFilter';
export type { RangeFilterModel, RangeFilterPanelProps, RangeInput, RangeBar, RangeHistogram } from '../hooks/useRangeFilter';
export { useBucketFilter } from '../hooks/useBucketFilter';
export type { BucketFilterModel, BucketFilterPanelProps, BucketRow, BucketSpec } from '../hooks/useBucketFilter';
export { buildBuckets, countIn } from '../core/buckets';
export type { Bucket } from '../core/buckets';
export { useSearchResults, displayOf, parseArrayString } from '../hooks/useSearchResults';
export type { SearchResultsModel, ResultRow, PickRow, SearchResultsProps, SearchResultMeta } from '../hooks/useSearchResults';
export { useSearchPages, useSearchPageSize } from '../hooks/useSearchPages';
export type { SearchPagesModel, SearchPageSizeModel } from '../hooks/useSearchPages';
export { useSearchErrorRetry } from '../hooks/useSearchErrorRetry';
export { useHierarchy } from '../hooks/useHierarchy';
export { useBreadcrumb } from '../hooks/useBreadcrumb';
export type { BreadcrumbProps, BreadcrumbStep } from '../hooks/useBreadcrumb';
export { useSearchInput } from '../hooks/useSearchInput';
export { useAskPanel, defaultFilterLabel } from '../hooks/useAskPanel';
export type { AskPanelModel, AskPanelTurn, AskPanelProps } from '../hooks/useAskPanel';
export { useAskOffer, defaultOfferWords } from '../hooks/useAskOffer';
export type { AskOfferModel, AskOfferData, AskOfferWords, AskOfferProps } from '../hooks/useAskOffer';
export { answerMarkdown, markdownRenderer } from '../utils/answerMarkdown';
export type { MarkdownClasses } from '../utils/answerMarkdown';
export type { SearchInputModel, SearchInputChip, SearchInputProps } from '../hooks/useSearchInput';
export type { HierarchyModel, HierarchyLevel, HierarchyNode, HierarchicalFilterPanelProps } from '../hooks/useHierarchy';
export { searchErrorCopy } from '../core/errorCopy';
export type { AskFlow, UseAskFlowOptions } from '../hooks/useAskFlow';
export { useSearchTextBinding, useFacetBinding, useRangeBinding, useSortBinding, useResultsBinding } from '../hooks/useBindings';
export type { BindingItem } from '../hooks/useBindings';

export { nextOffer, triggers, isIdentifier, pageMode, DEFAULT_THRESHOLDS, STRICT_MATCH } from '../utils/searchOrAsk';
export type { Offer, OfferThresholds, SearchOrAskMode } from '../utils/searchOrAsk';
