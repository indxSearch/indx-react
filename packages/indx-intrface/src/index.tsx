// The main entry: the components in the neutral look, and everything of /react beside them. It loads
// nothing of systm: systm's stylesheet sets --indx-radius, --indx-spacing and a font on :root, the very names a
// shadcn or Tailwind page uses, and on a shadcn page it made Tailwind's spacing 5px a step and shadcn's
// radius 1px (27 Nov 2026). Indx's look, the compositions (SearchLayout, SearchPage, AutoFilters,
// SearchOrAsk, AskChat) and FilterPanelSkeleton are @indxsearch/intrface/indx, which brings systm's
// styles. A page
// with its own UI imports @indxsearch/intrface/react, which brings no CSS (27 Nov 2026).
export * from './react';

export type { SearchResultMeta, SearchResultsProps } from './hooks/useSearchResults';
export { SearchInput } from './neutral/SearchInput';
export type { SearchInputProps } from './hooks/useSearchInput';
// The result list and its rows, messages and skeleton: the neutral look (27 Nov 2026).
export { SearchResultsMessage, SearchResult, SearchResultRow, SearchResultsSkeleton } from './neutral/SearchResult';
export type { SearchResultsMessageProps, SearchResultProps, SearchResultRowProps, SearchResultsSkeletonProps } from './neutral/SearchResult';
export { SearchResults } from './neutral/SearchResults';
// The neutral look, the default since 27 Nov 2026: the facet list, the sort menu, the active filters, the
// range and the buckets.
// Indx's look is @indxsearch/intrface/indx.
export { ValueFilterPanel } from './neutral/ValueFilterPanel';
export { RangeFilterPanel } from './neutral/RangeFilterPanel';
export type { RangeFilterPanelProps } from './hooks/useRangeFilter';
export { BucketFilterPanel } from './neutral/BucketFilterPanel';
export type { BucketFilterPanelProps, BucketSpec } from './hooks/useBucketFilter';
export { HierarchicalFilterPanel } from './neutral/HierarchicalFilterPanel';
export type { HierarchicalFilterPanelProps } from './hooks/useHierarchy';
export { Breadcrumb } from './neutral/Breadcrumb';
export type { BreadcrumbProps } from './hooks/useBreadcrumb';
export { SearchPagination } from './neutral/SearchPagination';
export type { SearchPaginationProps } from './neutral/SearchPagination';
export { SearchPerPage } from './neutral/SearchPerPage';
export { Highlight, Snippet } from './neutral/Highlight';
export { HistogramFilterPanel } from './neutral/HistogramFilterPanel';
export type { HistogramFilterPanelProps } from './neutral/HistogramFilterPanel';
export { NearFilterPanel } from './neutral/NearFilterPanel';
export type { NearFilterPanelProps, NearPlace } from './neutral/NearFilterPanel';
export { useHistogramFilter, useHistogramInputs } from './hooks/useHistogramFilter';
export type { HistogramFilterModel, HistogramBarRow } from './hooks/useHistogramFilter';
export { useNearFilter, useDistance } from './hooks/useNearFilter';
export type { NearFilterModel } from './hooks/useNearFilter';
export { distanceKm, formatDistance } from './core/geo';
export { SearchSections, SearchSection } from './neutral/SearchSections';
export type { SearchSectionsProps, SearchSectionProps } from './neutral/SearchSections';
export { useSearchSection, useSearchSectionsEmpty, SearchSectionsProvider } from './hooks/useSearchSections';
export type { SearchSectionModel, SectionQuery, SectionAnswer } from './hooks/useSearchSections';
export type { HighlightProps, SnippetProps } from './neutral/Highlight';
export { useHighlight, useSnippet } from './hooks/useHighlight';
export type { SearchPerPageProps } from './neutral/SearchPerPage';
export { ActiveFiltersPanel } from './neutral/ActiveFiltersPanel';
export type { ActiveFiltersPanelProps } from './hooks/useActiveFilters';
export { SortByPanel } from './neutral/SortByPanel';
export type { SortOption, SortByPanelProps } from './hooks/useSortChoice';
export { SearchErrorBoundary } from './components/SearchErrorBoundary';
// Search or ask's answer and offer: the neutral look (27 Nov 2026). Its compositions (SearchOrAsk,
// SearchPage, AskChat) are Indx's look by design.
export { AskPanel } from './neutral/AskPanel';
export type { AskPanelProps } from './hooks/useAskPanel';
export { AskOffer, defaultOfferWords } from './neutral/AskOffer';
export type { AskOfferProps, AskOfferData, AskOfferWords } from './hooks/useAskOffer';
export { QuickAnswer } from './neutral/AskOffer';
export type { QuickAnswerProps } from './neutral/AskOffer';
