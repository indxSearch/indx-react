import React, { useMemo } from 'react';
import { useSearchContext } from '../context/SearchContext';
import { planFilters, type FilterPlanOptions, type PlannedFilter } from '../core/filterPlan';
import { ValueFilterPanel } from './ValueFilterPanel';
import { RangeFilterPanel } from './RangeFilterPanel';
import { HierarchicalFilterPanel } from './HierarchicalFilterPanel';
import { FilterPanelSkeleton } from './FilterPanelSkeleton';

export interface AutoFiltersProps extends FilterPlanOptions {
  /** A panel of the page's own for a filter; return undefined to keep the one AutoFilters draws. */
  render?: (filter: PlannedFilter) => React.ReactNode | undefined;
  /** Panels after the first this many start collapsed. Default: none collapsed. */
  openFirst?: number;
  /** Values listed in a value panel before "Show more". Default 10. */
  limit?: number;
}

/**
 * Filter panels for every field a dataset can filter and count, chosen from the dataset itself
 * (InstantSearch's dynamic widgets): a list of values for text, a range for numbers, a list for a
 * number with few values, a switch for true and false, the category menu for `hierarchy`. A field
 * with one value or (text) more than `maxValues` is left out. The panels follow the dataset's field
 * order unless `fields` gives one, and are named from the field names unless `labels` does. The
 * plan is `planFilters` from `@indxsearch/intrface/core`, for a page that draws its own panels
 * (26 Nov 2026).
 */
export const AutoFilters: React.FC<AutoFiltersProps> = ({ render, openFirst, limit = 10, ...options }) => {
  const { state, datasetFacets, isFetchingInitial, authError } = useSearchContext();
  const { filterableFields, facetableFields, fieldTypes } = state;
  // The options by value: a page passes new objects on every render.
  const optionsKey = JSON.stringify(options, (_, v) => (typeof v === 'function' ? String(v) : v));
  const plan = useMemo(
    () => planFilters({ filterableFields, facetableFields, fieldTypes, facets: datasetFacets ?? {} }, options),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filterableFields, facetableFields, fieldTypes, datasetFacets, optionsKey],
  );

  if (authError) return null;
  if (isFetchingInitial) return <>{[0, 1, 2].map(i => <FilterPanelSkeleton key={i} rows={4} />)}</>;

  return (
    <>
      {plan.map((filter, i) => {
        const own = render?.(filter);
        if (own !== undefined) return <React.Fragment key={filter.field}>{own}</React.Fragment>;
        const startCollapsed = openFirst !== undefined && i >= openFirst;
        switch (filter.kind) {
          case 'hierarchy':
            return <HierarchicalFilterPanel key={filter.field} fields={filter.levels!} label={filter.label} limit={limit} startCollapsed={startCollapsed} />;
          case 'range':
            return <RangeFilterPanel key={filter.field} field={filter.field} label={filter.label} startCollapsed={startCollapsed} />;
          case 'toggle':
            return <ValueFilterPanel key={filter.field} field={filter.field} label={filter.label} control="toggle" />;
          default:
            return <ValueFilterPanel key={filter.field} field={filter.field} label={filter.label} limit={limit} startCollapsed={startCollapsed} />;
        }
      })}
    </>
  );
};
