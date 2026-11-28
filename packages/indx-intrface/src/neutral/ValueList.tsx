// The neutral look's list of values with counts (27 Nov 2026): the facet list's and the bucket filter's,
// drawn the same way from the facet list's parts. A value may be named apart from its key (a bucket is
// keyed by its range and read by its label).
import React from 'react';
import styles from './neutral.module.css';
import type { FacetControl } from '../core/facetValues';
import type { FacetListModel } from '../hooks/useFacetList';
import {
  FacetList, FacetListChip, FacetListControl, FacetListCount, FacetListEmpty, FacetListItem, FacetListItems,
  FacetListMore, FacetListSearch,
} from '../parts/FacetList';

type ListModel = Extract<FacetListModel, { status: 'list' }>;

export function ValueList({ model, control, layout = 'list', showCount = true, name, label, nameOf = v => v }: {
  model: ListModel;
  control: FacetControl;
  layout?: 'list' | 'grid';
  showCount?: boolean;
  /** The radios' group name. */
  name: string;
  /** What the list is called: the panel's title. */
  label: string;
  /** What a value reads as. */
  nameOf?: (value: string) => string;
}) {
  const grid = layout === 'grid';
  return (
    <FacetList model={model} control={control} name={name} label={label} className={styles.list}>
      <FacetListSearch className={styles.search} aria-label={`Search ${label}`} />
      <FacetListEmpty className={styles.note} />
      {!(model.search.answer && model.entries.length === 0) && (
        <FacetListItems className={grid ? styles.grid : styles.items}>{item => (
          <FacetListItem value={item.value} className={styles.item}>
            {control === 'button' ? (
              <FacetListChip className={styles.chip} title={nameOf(item.value)}>
                <span className={styles.chipLabel}>{nameOf(item.value)}</span>
                {grid && showCount && <FacetListCount className={styles.count} />}
              </FacetListChip>
            ) : (
              <label className={styles.label}><FacetListControl className={styles.control} /> <span className={styles.name}>{nameOf(item.value)}</span></label>
            )}
            {!(grid && control === 'button') && showCount && <FacetListCount className={styles.count} />}
          </FacetListItem>
        )}</FacetListItems>
      )}
      <FacetListMore className={styles.more} />
    </FacetList>
  );
}
