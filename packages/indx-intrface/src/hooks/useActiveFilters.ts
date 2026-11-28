// The filters in use as data (27 Nov 2026): ActiveFiltersPanel's recipes draw from it, and so can a
// page's own chips. No markup, no CSS, no systm.
import { useMemo } from 'react';
import { useSearchContext } from '../context/SearchContext';
import { activeFilters, type ActiveFilter } from '../core/activeFilters';

export interface ActiveFiltersPanelProps {
  /**
   * The name a chip gives a field. Left out, the name its filter panel shows (the panel's `label`),
   * else the field's own name. A function gets the field and returns the name.
   */
  labels?: Record<string, string> | ((field: string) => string | undefined);
  /** `panel` (default): in a filter panel with a title, among the others. `row`: the chips alone,
   *  for a row above the results. */
  layout?: 'panel' | 'row';
  /** The panel's title. Default "Active filters". */
  title?: string;
  /** The button that takes every filter away. Default "Clear all". */
  clearLabel?: string;
}

/** A filter in use, with what takes it away. */
export type ActiveFilterChip = ActiveFilter & { remove: () => void };

export interface ActiveFiltersModel {
  chips: ActiveFilterChip[];
  /** Takes every filter away. */
  clear: () => void;
}

export function useActiveFilters({ labels }: Pick<ActiveFiltersPanelProps, 'labels'> = {}): ActiveFiltersModel {
  const {
    state: { filters, rangeFilters, bucketFilters, filterDescriptions },
    resetFilters, resetSingleFilter, resetRangeFilter, resetBucketFilter,
  } = useSearchContext();
  const chips = useMemo<ActiveFilterChip[]>(() => activeFilters({ filters, rangeFilters, bucketFilters, filterDescriptions, labels })
    .map(f => ({
      ...f,
      remove: f.kind === 'value' ? () => resetSingleFilter(f.field, f.value)
        : f.kind === 'range' ? () => resetRangeFilter(f.field)
        : () => resetBucketFilter(f.field, f.range),
    })), [filters, rangeFilters, bucketFilters, filterDescriptions, labels, resetSingleFilter, resetRangeFilter, resetBucketFilter]);
  return { chips, clear: resetFilters };
}
