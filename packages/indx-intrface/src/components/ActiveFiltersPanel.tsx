import React, { useMemo } from "react";
import styles from './ActiveFiltersPanel.module.css';
import { useSearchContext } from '../context/SearchContext';
import type { FilterDescription, NumericRange } from '../core/types';
import { FilterPanelBase } from '@indxsearch/systm';
import { Button } from '@indxsearch/systm';
import { X_or_error } from '@indxsearch/pixl';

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

interface Chip {
  key: string;
  text: string;
  remove: () => void;
}

const sameRange = (a: NumericRange, b: NumericRange) => a.min === b.min && a.max === b.max;

/** The chips of every filter in use, each one taking itself away, and a button that takes them all. */
export function ActiveFiltersPanel({ labels, layout = 'panel', title = 'Active filters', clearLabel = 'Clear all' }: ActiveFiltersPanelProps = {}) {
  const {
    state: { filters, rangeFilters, bucketFilters, filterDescriptions },
    resetFilters,
    resetSingleFilter,
    resetRangeFilter,
    resetBucketFilter,
  } = useSearchContext();

  const chips = useMemo<Chip[]>(() => {
    const described = (field: string): FilterDescription => filterDescriptions?.[field] ?? {};
    const nameOf = (field: string) =>
      (typeof labels === 'function' ? labels(field) : labels?.[field]) ?? described(field).label ?? field;
    const out: Chip[] = [];
    for (const [field, values] of Object.entries(filters)) {
      for (const value of values) {
        // A toggle is on or off: its name says it all.
        const text = described(field).toggle && value === 'true' ? nameOf(field) : `${nameOf(field)}: ${value}`;
        out.push({ key: `v:${field}:${value}`, text, remove: () => resetSingleFilter(field, value) });
      }
    }
    for (const [field, { min, max }] of Object.entries(rangeFilters)) {
      out.push({ key: `r:${field}`, text: `${nameOf(field)}: ${min} to ${max}`, remove: () => resetRangeFilter(field) });
    }
    for (const [field, ranges] of Object.entries(bucketFilters)) {
      for (const range of ranges) {
        // The bucket's name as its panel shows it ("Under 50"), else its limits.
        const named = described(field).buckets?.find(b => sameRange(b, range))?.label;
        out.push({
          key: `b:${field}:${range.min}:${range.max}`,
          text: `${nameOf(field)}: ${named ?? `${range.min} to ${range.max}`}`,
          remove: () => resetBucketFilter(field, range),
        });
      }
    }
    return out;
  }, [filters, rangeFilters, bucketFilters, filterDescriptions, labels, resetSingleFilter, resetRangeFilter, resetBucketFilter]);

  if (chips.length === 0) return null;

  const list = (
    <ul className={styles.grid} aria-label={layout === 'row' ? title : undefined}>
      {chips.map(chip => (
        <li key={chip.key}>
          <Button
            onClick={chip.remove}
            iconRight={<X_or_error />}
            variant='primary'
            size='micro'
            className={styles.chip}
            title={chip.text}
            aria-label={`Remove ${chip.text}`}
          >
            <span className={styles.chipLabel}>{chip.text}</span>
          </Button>
        </li>
      ))}
      <li>
        <Button onClick={resetFilters} size='micro' variant='ghost'>
          {clearLabel}
        </Button>
      </li>
    </ul>
  );

  if (layout === 'row') return list;
  return (
    <FilterPanelBase collapsible={false} title={title}>
      {list}
    </FilterPanelBase>
  );
}
