import React from 'react';
import { Breadcrumbs } from '@indxsearch/systm';
import styles from './Breadcrumb.module.css';
import { useBreadcrumb, type BreadcrumbProps } from '../hooks/useBreadcrumb';

export type { BreadcrumbProps } from '../hooks/useBreadcrumb';

/**
 * The chosen path of a category hierarchy, as InstantSearch's Breadcrumb, in Indx's own look
 * (`@indxsearch/intrface/indx`): systm's Breadcrumbs, each step but the last going back up to it.
 * The trail is `useBreadcrumb`'s, shared with the neutral recipe (1 Dec 2026).
 */
export const Breadcrumb: React.FC<BreadcrumbProps & { size?: 'micro' | 'default'; className?: string }> = ({ size = 'micro', className, ...props }) => {
  const steps = useBreadcrumb(props);
  if (steps.length === 0) return null;
  const byId = new Map(steps.map(s => [String(s.level), s]));
  return (
    <Breadcrumbs
      size={size}
      className={className}
      aria-label={props.label ?? 'Breadcrumb'}
      // A step with an href is drawn by renderLink, the current one as text.
      items={steps.map(s => ({ id: String(s.level), label: s.name, href: s.current ? undefined : '#' }))}
      renderLink={(item, { href: _href, className: linkClass, title, children }) => (
        <button type="button" className={`${linkClass ?? ''} ${styles.step}`} title={title} data-slot="breadcrumb-step"
                onClick={byId.get(item.id)!.choose}>
          {children}
        </button>
      )}
    />
  );
};
