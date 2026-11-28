import React from 'react';
import { Button, FilterPanelBase } from '@indxsearch/systm';
import { Chevron_down, Chevron_right } from '@indxsearch/pixl';
import styles from './HierarchicalFilterPanel.module.css';
import { useHierarchy, type HierarchicalFilterPanelProps, type HierarchyLevel } from '../hooks/useHierarchy';
import { FilterPanelSkeleton } from './FilterPanelSkeleton';
import { FilterPanelNotice } from './FilterPanelNotice';

export type { HierarchicalFilterPanelProps } from '../hooks/useHierarchy';

/**
 * A category menu over level fields, as InstantSearch's hierarchicalMenu, in Indx's own look
 * (`@indxsearch/intrface/indx`). The tree is `useHierarchy`'s, shared with the neutral recipe; this file
 * is only the drawing, the same markup as before (27 Nov 2026).
 */
export const HierarchicalFilterPanel: React.FC<HierarchicalFilterPanelProps> = (props) => {
  const { label, limit = 10, showCount = true, collapsible = true, startCollapsed = false } = props;
  const model = useHierarchy(props);

  if (model.status === 'hidden') return null;
  if (model.status === 'loading') {
    return <FilterPanelSkeleton title={label} rows={Math.min(limit, 6)} collapsible={collapsible} startCollapsed={startCollapsed} />;
  }
  if (model.status === 'misconfigured') return <FilterPanelNotice label={label} field={model.field} missing={model.missing} />;

  const renderLevel = (level: HierarchyLevel): React.ReactNode => (
    <ul className={styles.list}>
      {level.nodes.map(node => (
        <li key={node.key}>
          <Button
            variant="ghost"
            size="micro"
            className={`${styles.row} ${node.current ? styles.current : ''}`}
            aria-current={node.current ? 'true' : undefined}
            aria-expanded={node.deeper ? node.current : undefined}
            onClick={node.choose}
            title={node.key}
          >
            <span className={styles.chevron} aria-hidden="true">
              {node.deeper && (node.current ? <Chevron_down size={14} color="currentColor" /> : <Chevron_right size={14} color="currentColor" />)}
            </span>
            <span className={styles.name}>{node.name}</span>
            {showCount && node.count != null && node.count > 0 && <span className={styles.count}>{node.count}</span>}
          </Button>
          {node.children && <div className={styles.children}>{renderLevel(node.children)}</div>}
        </li>
      ))}
      {level.more > 0 && (
        <li>
          <Button variant="ghost" size="micro" onClick={level.showMore}>
            {`Show ${level.more} more of ${level.total} total`}
          </Button>
        </li>
      )}
    </ul>
  );

  return (
    <FilterPanelBase title={label} collapsible={collapsible} collapsed={startCollapsed}>
      <nav aria-label={label ?? 'Categories'}>{renderLevel(model.root)}</nav>
    </FilterPanelBase>
  );
};
