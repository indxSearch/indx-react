// The neutral look's frame, shared by its components (27 Nov 2026): a panel with a title that folds it,
// the loading skeleton, and the notice for a field that lacks a role. Styles in neutral.module.css.
import React, { useEffect, useId, useState, type ReactNode } from 'react';
import styles from './neutral.module.css';

export function Panel({ title, collapsible = false, startCollapsed = false, active = false, busy = false, children }: {
  title?: string; collapsible?: boolean; startCollapsed?: boolean; active?: boolean; busy?: boolean; children: ReactNode;
}) {
  const [open, setOpen] = useState(!(collapsible && startCollapsed));
  const id = useId();
  return (
    <section data-slot="filter-panel" className={styles.panel} data-active={active ? '' : undefined} aria-busy={busy || undefined}>
      {title !== undefined && (collapsible ? (
        <button type="button" className={styles.header} aria-expanded={open} aria-controls={id} onClick={() => setOpen(o => !o)}>
          <span>{title}</span><span className={styles.chevron} data-open={open ? '' : undefined} aria-hidden="true" />
        </button>
      ) : (
        <div className={styles.header}><span>{title}</span></div>
      ))}
      {open && <div id={id} className={styles.body}>{children}</div>}
    </section>
  );
}

/** Rows of grey while the first search is on its way: the one place the neutral look moves. */
export function Skeleton({ rows }: { rows: number }) {
  return (
    <div className={styles.skeleton} aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => <span key={i} style={{ width: `${[65, 80, 55, 72, 60, 75][i % 6]}%` }} />)}
    </div>
  );
}

export function Misconfigured({ field, label, missing }: { field: string; label?: string; missing: string[] }) {
  const roles = missing.map(r => r[0].toUpperCase() + r.slice(1)).join(' and ');
  useEffect(() => {
    console.warn(`[intrface] The panel for "${field}" is hidden: the field is not ${roles}. `
      + `Mark it ${roles} in the dataset's field configuration (web console → Fields).`);
  }, [field, roles]);
  return (
    <Panel title={label ?? field}>
      <p className={styles.note}>Not available <code className={styles.code}>{field}: not {roles}</code></p>
    </Panel>
  );
}
