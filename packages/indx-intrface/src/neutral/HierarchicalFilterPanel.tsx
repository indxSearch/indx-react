// The category menu in the neutral look, intrface's default (27 Nov 2026): a navigation of rows, the
// chosen path opened onto its children, in the page's font and theme. The tree is useHierarchy's, as in
// Indx's look (@indxsearch/intrface/indx).
import React from 'react';
import styles from './neutral.module.css';
import { Misconfigured, Panel, Skeleton } from './Panel';
import { useHierarchy, type HierarchicalFilterPanelProps, type HierarchyLevel } from '../hooks/useHierarchy';

export type { HierarchicalFilterPanelProps } from '../hooks/useHierarchy';

export const HierarchicalFilterPanel: React.FC<HierarchicalFilterPanelProps> = (props) => {
  const { label, limit = 10, showCount = true, collapsible = true, startCollapsed = false } = props;
  const model = useHierarchy(props);

  if (model.status === 'hidden') return null;
  if (model.status === 'loading') {
    return <Panel title={label} collapsible={collapsible} startCollapsed={startCollapsed} busy><Skeleton rows={Math.min(limit, 6)} /></Panel>;
  }
  if (model.status === 'misconfigured') return <Misconfigured field={model.field} label={label} missing={model.missing} />;

  const level = (l: HierarchyLevel, depth: number): React.ReactNode => (
    <ul data-slot="hierarchy-level" className={depth > 0 ? `${styles.tree} ${styles.treeChildren}` : styles.tree}>
      {l.nodes.map(node => (
        <li key={node.key} data-slot="hierarchy-item">
          <button type="button" data-slot="hierarchy-choice" className={styles.treeRow} title={node.key} onClick={node.choose}
                  aria-current={node.current ? 'true' : undefined} aria-expanded={node.deeper ? node.current : undefined}>
            <span className={styles.treeChevron} data-open={node.current ? '' : undefined} data-leaf={node.deeper ? undefined : ''} aria-hidden="true" />
            <span className={styles.name}>{node.name}</span>
            {showCount && node.count != null && node.count > 0 && <span className={styles.count}>{node.count}</span>}
          </button>
          {node.children && level(node.children, depth + 1)}
        </li>
      ))}
      {l.more > 0 && (
        <li><button type="button" className={styles.more} onClick={l.showMore}>{`Show ${l.more} more of ${l.total} total`}</button></li>
      )}
    </ul>
  );

  return (
    <Panel title={label} collapsible={collapsible} startCollapsed={startCollapsed}>
      <nav aria-label={label ?? 'Categories'}>{level(model.root, 0)}</nav>
    </Panel>
  );
};
