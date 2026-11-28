// @indxsearch/intrface/parts (27 Nov 2026): intrface's parts, unstyled, over UI SDK primitives. Each
// part is one element with a data-slot and its state as data attributes; compose them with your own
// components and style them as you like. An agent sees them through UI SDK's bridge. The facet list,
// the sort menu and the active filters so far; the other components follow.
export { facetList } from './facetListPrimitive';
export type { FacetListItem as FacetListItemData, FacetListOptions } from './facetListPrimitive';
export {
  FacetList, FacetListSearch, FacetListItems, FacetListItem, FacetListControl, FacetListChip,
  FacetListCount, FacetListMore, FacetListEmpty, useFacetListItem, useFacetListModel,
} from './FacetList';
export type { FacetListProps, FacetListValue } from './FacetList';
export { useFacetList } from '../hooks/useFacetList';
export type { FacetListModel, FacetListSearch as FacetListSearchModel, FacetValueAnswer, ValueFilterPanelProps } from '../hooks/useFacetList';
export type { FacetControl, FacetEntry, FacetSortBy } from '../core/facetValues';

export { sortChoice } from './sortChoicePrimitive';
export type { SortChoiceOptions } from './sortChoicePrimitive';
export { SortChoice, SortChoiceSelect, SortChoiceOption, SortChoiceRadios, SortChoiceRadio, useSortChoiceModel } from './SortChoice';
export type { SortChoiceProps, SortChoiceValue } from './SortChoice';
export { useSortChoice } from '../hooks/useSortChoice';
export type { SortChoiceModel, SortByPanelProps } from '../hooks/useSortChoice';
export type { SortOption, SortChoice as SortChoiceData } from '../core/sortChoices';

export { activeFiltersList } from './activeFiltersPrimitive';
export type { ActiveFiltersOptions, ActiveFiltersChipData } from './activeFiltersPrimitive';
export { ActiveFilters, ActiveFiltersChips, ActiveFiltersChip, ActiveFiltersClear, useActiveFiltersModel } from './ActiveFilters';
export type { ActiveFiltersProps } from './ActiveFilters';
export { useActiveFilters } from '../hooks/useActiveFilters';
export type { ActiveFiltersModel, ActiveFilterChip, ActiveFiltersPanelProps } from '../hooks/useActiveFilters';
export type { ActiveFilter } from '../core/activeFilters';

// The range and the buckets have no parts of their own: the range is UI SDK's slider over useRangeFilter,
// the buckets the facet list's parts over useBucketFilter (one value per bucket).
export { useRangeFilter } from '../hooks/useRangeFilter';
export type { RangeFilterModel } from '../hooks/useRangeFilter';
export { useBucketFilter } from '../hooks/useBucketFilter';
export type { BucketFilterModel, BucketRow } from '../hooks/useBucketFilter';
