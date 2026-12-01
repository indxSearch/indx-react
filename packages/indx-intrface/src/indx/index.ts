// @indxsearch/intrface/indx (27 Nov 2026): intrface in Indx's own look, drawn with @indxsearch/systm. The
// main entry's components are the neutral recipes, which take the page's font and theme; these are the
// same components, the same props and behaviour, as Indx draws them on indx.co and in its console.
// Every component that is drawn neutral in the main entry, here in Indx's look (27 Nov 2026).
import '@indxsearch/systm/styles.css';
// The provider and the hooks, as the main entry has them (1 Dec 2026): a page switches look by changing
// the one import path, '@indxsearch/intrface' to '@indxsearch/intrface/indx'.
export * from '../react';
export { ValueFilterPanel } from '../components/ValueFilterPanel';
export type { ValueFilterPanelProps } from '../hooks/useFacetList';
export { SortByPanel } from '../components/SortByPanel';
export type { SortOption, SortByPanelProps } from '../hooks/useSortChoice';
export { ActiveFiltersPanel } from '../components/ActiveFiltersPanel';
export type { ActiveFiltersPanelProps } from '../hooks/useActiveFilters';
export { RangeFilterPanel } from '../components/RangeFilterPanel';
export type { RangeFilterPanelProps } from '../hooks/useRangeFilter';
export { BucketFilterPanel } from '../components/BucketFilterPanel';
export type { BucketFilterPanelProps, BucketSpec } from '../hooks/useBucketFilter';
// The compositions, Indx's look by design: they put the parts together on systm's surfaces.
export { SearchLayout } from '../components/SearchLayout';
export type { SearchLayoutProps, SearchLayoutRecipe, SearchLayoutLabels } from '../components/SearchLayout';
export { SearchPage } from '../components/SearchPage';
export type { SearchPageProps, SearchPageLabels } from '../components/SearchPage';
export { SearchOrAsk } from '../components/SearchOrAsk';
export type { SearchOrAskProps, SearchOrAskLabels } from '../components/SearchOrAsk';
export { AskChat } from '../components/AskChat';
export type { AskChatProps } from '../components/AskChat';
export { AutoFilters } from '../components/AutoFilters';
export type { AutoFiltersProps } from '../components/AutoFilters';
export { SearchSettingsPanel } from '../components/SearchSettingsPanel';
export { FilterPanelSkeleton } from '../components/FilterPanelSkeleton';
export type { FilterPanelSkeletonProps } from '../components/FilterPanelSkeleton';
export { AskPanel } from '../components/AskPanel';
export type { AskPanelProps } from '../hooks/useAskPanel';
export { AskOffer, defaultOfferWords } from '../components/AskOffer';
export type { AskOfferProps, AskOfferData, AskOfferWords } from '../hooks/useAskOffer';
export { QuickAnswer } from '../components/QuickAnswer';
export type { QuickAnswerProps } from '../components/QuickAnswer';
export { SearchInput } from '../components/SearchInput';
export type { SearchInputProps } from '../hooks/useSearchInput';
export { HierarchicalFilterPanel } from '../components/HierarchicalFilterPanel';
export type { HierarchicalFilterPanelProps } from '../hooks/useHierarchy';
export { Breadcrumb } from '../components/Breadcrumb';
export type { BreadcrumbProps } from '../hooks/useBreadcrumb';
export { SearchResults } from '../components/SearchResults';
export type { SearchResultsProps, SearchResultMeta } from '../hooks/useSearchResults';
export { SearchResult } from '../components/SearchResult';
export type { SearchResultProps } from '../components/SearchResult';
export { SearchResultRow } from '../components/SearchResultRow';
export type { SearchResultRowProps } from '../components/SearchResultRow';
export { SearchResultsSkeleton } from '../components/SearchResultsSkeleton';
export type { SearchResultsSkeletonProps } from '../components/SearchResultsSkeleton';
export { SearchResultsMessage } from '../components/SearchResultsMessage';
export type { SearchResultsMessageProps } from '../components/SearchResultsMessage';
export { SearchPagination } from '../components/SearchPagination';
export type { SearchPaginationProps } from '../components/SearchPagination';
export { SearchPerPage } from '../components/SearchPerPage';
export { Highlight, Snippet } from '../components/Highlight';
export { HistogramFilterPanel } from '../components/HistogramFilterPanel';
export type { HistogramFilterPanelProps } from '../components/HistogramFilterPanel';
export { NearFilterPanel } from '../components/NearFilterPanel';
export type { NearFilterPanelProps, NearPlace } from '../components/NearFilterPanel';
export { useHistogramFilter, useHistogramInputs } from '../hooks/useHistogramFilter';
export { useNearFilter, useDistance } from '../hooks/useNearFilter';
export { distanceKm, formatDistance } from '../core/geo';
export { SearchSections, SearchSection } from '../components/SearchSections';
export type { SearchSectionsProps, SearchSectionProps } from '../components/SearchSections';
export { useSearchSection, useSearchSectionsEmpty, SearchSectionsProvider } from '../hooks/useSearchSections';
export type { SearchSectionModel, SectionQuery, SectionAnswer } from '../hooks/useSearchSections';
export type { HighlightProps, SnippetProps } from '../components/Highlight';
export { useHighlight, useSnippet } from '../hooks/useHighlight';
export type { SearchPerPageProps } from '../components/SearchPerPage';
