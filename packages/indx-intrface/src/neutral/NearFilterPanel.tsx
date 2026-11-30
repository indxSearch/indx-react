// The near filter in the neutral look, intrface's default (30 Nov 2026): Near me or a place, then how
// far, as chips in the page's font and theme. The model is useNearFilter's.
import React from 'react';
import base from './neutral.module.css';
import { Misconfigured, Panel, Skeleton } from './Panel';
import { useNearFilter, type NearFilterPanelProps } from '../hooks/useNearFilter';
import { NearMap } from '../components/NearMap';
import styles from './NearFilterPanel.module.css';

export type { NearFilterPanelProps, NearPlace } from '../hooks/useNearFilter';

const km = (n: number) => `${n.toLocaleString()} km`;

export const NearFilterPanel: React.FC<NearFilterPanelProps> = (props) => {
  const { field, label, showActivePanel = false, collapsible = true, startCollapsed = false, showMap = true, outline } = props;
  const model = useNearFilter(props);

  if (model.status === 'hidden') return null;
  if (model.status === 'loading') return <Panel title={label} collapsible={collapsible} startCollapsed={startCollapsed} busy><Skeleton rows={model.rows} /></Panel>;
  if (model.status === 'misconfigured') return <Misconfigured field={`${field}.latitude, ${field}.longitude`} label={label} missing={model.missing} />;

  const { from, distance } = model;
  const mine = !!from && model.places.every(p => p.label !== from.label);
  return (
    <Panel title={label} collapsible={collapsible} startCollapsed={startCollapsed} active={showActivePanel && !!from}>
      <div data-slot="near-filter" className={base.list}>
        {showMap && <NearMap field={field} outline={outline} classes={{ root: styles.map, dot: styles.dot, dotIn: styles.dotIn, ring: styles.ring, point: styles.point, water: styles.water, label: styles.label }} />}
        <div className={base.grid}>
          {model.myLocation && (
            <button type="button" className={base.chip} aria-pressed={mine} onClick={model.useMyLocation} disabled={model.locating}>
              {model.locating ? 'Finding you' : 'Near me'}
            </button>
          )}
          {model.places.map(p => (
            <button key={p.label} type="button" className={base.chip} aria-pressed={from?.label === p.label} onClick={() => model.choosePlace(p)}>{p.label}</button>
          ))}
          {from && <button type="button" className={base.more} onClick={model.clear}>Anywhere</button>}
        </div>
        <div className={base.grid} role="group" aria-label={`${label ?? field}: within`}>
          {model.distances.map(d => (
            <button key={d} type="button" className={base.chip} aria-pressed={distance === d} onClick={() => model.chooseDistance(d)}>{km(d)}</button>
          ))}
        </div>
        {from && distance != null && <span className={base.count}>Within {km(distance)} of {from.label}</span>}
        {model.locationError && <span className={base.count} role="status">{model.locationError}</span>}
      </div>
    </Panel>
  );
};
