// The near filter in Indx's look (30 Nov 2026): where to measure from (Near me, or a place), then how
// far, as chips. The model is useNearFilter's, shared with the neutral look.
import React from 'react';
import { Button, Chip, FilterPanelBase } from '@indxsearch/systm';
import styles from './NearFilterPanel.module.css';
import { FilterPanelSkeleton } from './FilterPanelSkeleton';
import { FilterPanelNotice } from './FilterPanelNotice';
import { useNearFilter, type NearFilterPanelProps } from '../hooks/useNearFilter';
import { NearMap } from './NearMap';

export type { NearFilterPanelProps, NearPlace } from '../hooks/useNearFilter';

const km = (n: number) => `${n.toLocaleString()} km`;

export const NearFilterPanel: React.FC<NearFilterPanelProps> = (props) => {
  const { field, label, showActivePanel = false, collapsible = true, startCollapsed = false, showMap = true, outline } = props;
  const model = useNearFilter(props);

  if (model.status === 'hidden') return null;
  if (model.status === 'loading') return <FilterPanelSkeleton title={label} rows={model.rows} collapsible={collapsible} startCollapsed={startCollapsed} />;
  if (model.status === 'misconfigured') return <FilterPanelNotice label={label} field={`${field}.latitude, ${field}.longitude`} missing={model.missing} />;

  const { from, distance } = model;
  return (
    <FilterPanelBase title={label} collapsible={collapsible} collapsed={collapsible ? startCollapsed : false}
      className={showActivePanel && from ? styles.active : undefined}>
      <div data-slot="near-filter" className={styles.panel}>
        {showMap && <NearMap field={field} outline={outline} classes={{ root: styles.map, dot: styles.dot, dotIn: styles.dotIn, ring: styles.ring, point: styles.point, water: styles.water, label: styles.label }} />}
        <div className={styles.from}>
          {model.myLocation && (
            <Button size="micro" variant={from && model.places.every(p => p.label !== from.label) ? 'secondary' : 'ghost'}
              onClick={model.useMyLocation} disabled={model.locating} aria-busy={model.locating || undefined}>
              {model.locating ? 'Finding you' : 'Near me'}
            </Button>
          )}
          {model.places.map(p => (
            <Button key={p.label} size="micro" variant={from?.label === p.label ? 'secondary' : 'ghost'} onClick={() => model.choosePlace(p)}>{p.label}</Button>
          ))}
          {from && <Button size="micro" variant="ghost" onClick={model.clear}>Anywhere</Button>}
        </div>
        <div className={styles.chips} role="group" aria-label={`${label ?? field}: within`}>
          {model.distances.map(d => (
            <Chip key={d} selected={distance === d} onClick={() => model.chooseDistance(d)}>{km(d)}</Chip>
          ))}
        </div>
        {from && distance != null && <span className={styles.note}>Within {km(distance)} of {from.label}</span>}
        {model.locationError && <span className={styles.error} role="status">{model.locationError}</span>}
      </div>
    </FilterPanelBase>
  );
};
