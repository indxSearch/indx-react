// The sections' parts with the look left to the caller (30 Nov 2026): the Indx look and the neutral one
// each pass their classes and their "See all" control. See hooks/useSearchSections for the search.
import React, { useRef, type ReactNode } from 'react';
import { SearchSectionsProvider, useSearchSection, useSearchSectionsEmpty } from '../hooks/useSearchSections';
import type { SearchResult } from '../core/types';

export interface SearchSectionsProps {
  children: ReactNode;
  /** Shown in place of the sections when every one of them has answered with nothing. */
  empty?: ReactNode;
  className?: string;
}

export interface SearchSectionProps {
  /** The section's name: its key in the search, unique on the page. */
  name: string;
  /** Its heading; the name when left out. */
  heading?: ReactNode;
  /** A filter expression that makes the section (`type = "guide"`); none: the whole dataset. */
  filter?: string;
  /** Count by this filter instead: list what is in stock, count it all. */
  countFilter?: string;
  /** Show the closest records when none holds the words. Off: the section leaves instead. */
  fallback?: boolean;
  /** How many results it lists. Default 4. */
  rows?: number;
  /** How the results sit: rows (default), a grid of cards, or chips in a line. */
  layout?: 'rows' | 'grid' | 'chips';
  /** The narrowest a card may be in a grid, in px. Default 160. */
  minCardWidth?: number;
  /** "See all": a link, or what to do. Shown when the section holds more than it lists. */
  seeAll?: string | (() => void);
  /** The words of the See all control. Default "See all". */
  seeAllLabel?: string;
  /** Shown while the section has nothing to list and others have: off by default, the section leaves. */
  emptyText?: ReactNode;
  /** One result. */
  children: (result: SearchResult) => ReactNode;
  className?: string;
}

export interface SectionClasses {
  root?: string; section?: string; head?: string; heading?: string; count?: string; list?: string; item?: string; empty?: string; error?: string;
}

/** Arrow keys walk every section's results in turn; Enter opens the one focused. */
function onKeys(e: React.KeyboardEvent<HTMLElement>, root: HTMLElement | null) {
  if (!root || !['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
  const items = [...root.querySelectorAll<HTMLElement>('[data-slot="search-section-item"]')];
  const at = items.findIndex(i => i === document.activeElement || i.contains(document.activeElement));
  if (e.key === 'Enter') {
    if (at >= 0 && items[at] === document.activeElement) {
      e.preventDefault();
      items[at].querySelector<HTMLElement>('a[href], button')?.click();
    }
    return;
  }
  if (items.length === 0) return;
  e.preventDefault();
  const next = e.key === 'ArrowDown' ? Math.min(items.length - 1, at + 1) : Math.max(0, at - 1);
  items[next].focus();
}

function SectionsBody({ children, empty, className, classes }: SearchSectionsProps & { classes: SectionClasses }) {
  const ref = useRef<HTMLDivElement>(null);
  const nothing = useSearchSectionsEmpty();
  return (
    <div ref={ref} data-slot="search-sections" className={[classes.root, className].filter(Boolean).join(' ')} onKeyDown={e => onKeys(e, ref.current)}>
      {nothing && empty != null && <div data-slot="search-sections-empty" className={classes.empty}>{empty}</div>}
      {/* Kept mounted while the empty state shows: the sections stay registered and search on. */}
      <div style={{ display: nothing && empty != null ? 'none' : 'contents' }}>{children}</div>
    </div>
  );
}

export function SearchSectionsBase(props: SearchSectionsProps & { classes: SectionClasses }) {
  return <SearchSectionsProvider><SectionsBody {...props} /></SearchSectionsProvider>;
}

export function SearchSectionBase({
  name, heading, filter, countFilter, fallback, rows = 4, layout = 'rows', minCardWidth = 160, seeAll, seeAllLabel = 'See all', emptyText,
  children, className, classes, renderSeeAll,
}: SearchSectionProps & { classes: SectionClasses; renderSeeAll: (label: string, seeAll: string | (() => void)) => ReactNode }) {
  const model = useSearchSection({ name, filter, rows, countFilter, fallback });
  if (model.status === 'idle') return null;
  if (model.status === 'ready' && model.count === 0 && emptyText == null) return null;
  return (
    <section data-slot="search-section" data-section={name} aria-label={typeof heading === 'string' ? heading : name}
      aria-busy={model.status === 'loading' || model.updating || undefined} className={[classes.section, className].filter(Boolean).join(' ')}>
      <div data-slot="search-section-head" className={classes.head}>
        <span data-slot="search-section-heading" className={classes.heading}>
          {heading ?? name}
          {model.status === 'ready' && <span data-slot="search-section-count" className={classes.count}>{model.count.toLocaleString()}</span>}
        </span>
        {seeAll != null && model.count > model.results.length && renderSeeAll(seeAllLabel, seeAll)}
      </div>
      {model.status === 'error' && <div data-slot="search-section-error" role="alert" className={classes.error}>{model.error}</div>}
      {model.status === 'ready' && model.count === 0 && <div data-slot="search-section-empty" className={classes.empty}>{emptyText}</div>}
      {model.results.length > 0 && (
        <div data-slot="search-section-list" data-layout={layout} className={classes.list}
          style={layout === 'grid' ? { gridTemplateColumns: `repeat(auto-fill, minmax(${minCardWidth}px, 1fr))` } : undefined}>
          {model.results.map(r => (
            <div key={String(r.key ?? r.documentKey)} data-slot="search-section-item" tabIndex={-1} className={classes.item}>{children(r)}</div>
          ))}
        </div>
      )}
    </section>
  );
}
