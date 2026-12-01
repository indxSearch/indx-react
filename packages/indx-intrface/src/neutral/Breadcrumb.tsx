// The trail of a category hierarchy in the neutral look, intrface's default (1 Dec 2026): a navigation
// of the root and the chosen levels in the page's font and theme, each step but the last a button back up
// to it. The trail is useBreadcrumb's, as in Indx's look (@indxsearch/intrface/indx).
import React from 'react';
import styles from './neutral.module.css';
import { useBreadcrumb, type BreadcrumbProps } from '../hooks/useBreadcrumb';

export type { BreadcrumbProps } from '../hooks/useBreadcrumb';

export const Breadcrumb: React.FC<BreadcrumbProps & { className?: string }> = ({ className, ...props }) => {
  const steps = useBreadcrumb(props);
  if (steps.length === 0) return null;
  return (
    <nav aria-label={props.label ?? 'Breadcrumb'} data-slot="breadcrumb" className={`${styles.scope} ${className ?? ''}`}>
      <ol className={styles.crumbs}>
        {steps.map(s => (
          <li key={s.level} data-slot="breadcrumb-item" className={styles.crumb}>
            {s.current
              ? <span data-slot="breadcrumb-current" className={styles.crumbCurrent} aria-current="page">{s.name}</span>
              : <button type="button" data-slot="breadcrumb-step" className={styles.crumbStep} onClick={s.choose}>{s.name}</button>}
          </li>
        ))}
      </ol>
    </nav>
  );
};
