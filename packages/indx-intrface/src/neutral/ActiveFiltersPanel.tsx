// The filters in use in the neutral look, intrface's default (27 Nov 2026): a chip per filter, a cross
// that takes it away, and Clear all. Built from the parts over useActiveFilters. Indx's look is
// @indxsearch/intrface/indx.
import React from 'react';
import styles from './neutral.module.css';
import { Panel } from './Panel';
import { useActiveFilters, type ActiveFiltersPanelProps } from '../hooks/useActiveFilters';
import { ActiveFilters, ActiveFiltersChip, ActiveFiltersChips, ActiveFiltersClear } from '../parts/ActiveFilters';

export type { ActiveFiltersPanelProps } from '../hooks/useActiveFilters';

export function ActiveFiltersPanel({ labels, layout = 'panel', title = 'Active filters', clearLabel = 'Clear all' }: ActiveFiltersPanelProps = {}) {
  const model = useActiveFilters({ labels });
  if (model.chips.length === 0) return null;

  const chips = (
    <ActiveFilters model={model} aria-label={title} className={layout === 'row' ? `${styles.list} ${styles.scope}` : styles.list}>
      <ActiveFiltersChips className={styles.grid} aria-label={layout === 'row' ? title : undefined}>{chip => (
        <ActiveFiltersChip value={chip.key} className={`${styles.chip} ${styles.removable}`}>
          <span className={styles.chipLabel}>{chip.text}</span><span className={styles.cross} aria-hidden="true" />
        </ActiveFiltersChip>
      )}</ActiveFiltersChips>
      <ActiveFiltersClear className={styles.more}>{clearLabel}</ActiveFiltersClear>
    </ActiveFilters>
  );

  return layout === 'row' ? chips : <Panel title={title}>{chips}</Panel>;
}
