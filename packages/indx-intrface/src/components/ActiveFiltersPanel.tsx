import React from 'react';
import styles from './ActiveFiltersPanel.module.css';
import { FilterPanelBase, Button } from '@indxsearch/systm';
import { X_or_error } from '@indxsearch/pixl';
import { useActiveFilters, type ActiveFiltersPanelProps } from '../hooks/useActiveFilters';

export type { ActiveFiltersPanelProps } from '../hooks/useActiveFilters';

/** The chips of every filter in use, each one taking itself away, and a button that takes them all, in
 *  Indx's own look (`@indxsearch/intrface/indx`). The chips are `useActiveFilters`'s, shared with the
 *  neutral recipe; this file is only the drawing, the same markup as before (27 Nov 2026). */
export function ActiveFiltersPanel({ labels, layout = 'panel', title = 'Active filters', clearLabel = 'Clear all' }: ActiveFiltersPanelProps = {}) {
  const { chips, clear } = useActiveFilters({ labels });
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
        <Button onClick={clear} size='micro' variant='ghost'>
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
