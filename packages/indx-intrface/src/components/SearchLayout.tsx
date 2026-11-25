import React, { useEffect, useRef, useState } from 'react';
import { Base, Button } from '@indxsearch/systm';
import { Sliders_horizontal } from '@indxsearch/pixl';
import { useSearchContext } from '../context/SearchContext';
import { SearchInput } from './SearchInput';
import { useNarrow } from './SearchOrAsk';
import styles from './SearchLayout.module.css';

/** How the search is arranged: in a Base inside someone else's page, as a page of its own, or as a
 *  search box in a site's header. */
export type SearchLayoutRecipe = 'component' | 'page' | 'micro';

/** The layout's own words. */
export interface SearchLayoutLabels {
  filters: string;
  allResults: (query: string) => string;
}

const LABELS: SearchLayoutLabels = {
  filters: 'Filters',
  allResults: query => `See all results for "${query}"`,
};

export interface SearchLayoutProps {
  /** `component` (default): in a systm Base, the filters column on the right, for a search inside
   *  another page. `page`: a page of its own, no background, the filters on the left. `micro`: a
   *  search box for a site's header, its results in a panel under it. */
  recipe?: SearchLayoutRecipe;
  /** The search field. Default: intrface's SearchInput, at the micro size in `micro`. */
  field?: React.ReactNode;
  /** The results, e.g. `<SearchResults>…</SearchResults>`; in `micro`, a few of them. */
  results: React.ReactNode;
  /** The filter panels, sort among them as a panel (`<SortByPanel startCollapsed />`). Not in `micro`. */
  filters?: React.ReactNode;
  /** Between the field and the results: the active filters, Search or ask's AskOffer. */
  above?: React.ReactNode;
  /** Beside the field in `component`'s header: a logo, a link. */
  meta?: React.ReactNode;
  /** Over the `page` recipe: the catalogue's name. */
  title?: React.ReactNode;
  /** `micro`: the way to all the results, usually the search page with the query. Without it, no
   *  "See all" is offered. */
  onAllResults?: (query: string) => void;
  /** Under this width (px) the filters fold behind a Filters button. Default 800. */
  narrowBelow?: number;
  labels?: Partial<SearchLayoutLabels>;
  className?: string;
}

/**
 * A search page put together from intrface's parts, or your own (26 Nov 2026, Anders' guidelines from
 * the mockup /composing-search). One component, three recipes: the same parts and search state,
 * arranged for where the search lives. Each recipe also sets how filter panels and result rows are
 * drawn on its ground (FilterPanelBase's `--filter-panel-*`, SearchResult's `--result-row-*`):
 * cards on a Base, sections between hairlines on a page, tight rows in a header's panel. Every area
 * takes any content, so a part can be swapped for one of your own.
 *
 * ```tsx
 * <SearchProvider ...>
 *   <SearchLayout
 *     filters={<><ValueFilterPanel field="genres" label="Genres" /><SortByPanel startCollapsed /></>}
 *     results={<SearchResults>{film => <h3>{film.title}</h3>}</SearchResults>} />
 * </SearchProvider>
 * ```
 */
export function SearchLayout({
  recipe = 'component', field, results, filters, above, meta, title, onAllResults,
  narrowBelow = 800, labels, className = '',
}: SearchLayoutProps) {
  const said = { ...LABELS, ...labels };
  if (recipe === 'micro')
    return <Micro field={field} results={results} above={above} onAllResults={onAllResults} said={said} className={className} />;
  return <Framed recipe={recipe} field={field} results={results} filters={filters} above={above} meta={meta}
                 title={title} narrowBelow={narrowBelow} said={said} className={className} />;
}

function Framed({ recipe, field, results, filters, above, meta, title, narrowBelow, said, className }: {
  recipe: 'component' | 'page'; field?: React.ReactNode; results: React.ReactNode; filters?: React.ReactNode;
  above?: React.ReactNode; meta?: React.ReactNode; title?: React.ReactNode; narrowBelow: number;
  said: SearchLayoutLabels; className: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(ref, narrowBelow);
  const [open, setOpen] = useState(false);
  const { state } = useSearchContext();
  useEffect(() => { if (!narrow) setOpen(false); }, [narrow]);
  const filtering = Object.keys(state.filters).length > 0 || Object.keys(state.rangeFilters).length > 0;

  const column = filters && !narrow ? <aside className={styles.filters}>{filters}</aside> : null;
  const main = (
    <section className={styles.main}>
      <div className={styles.header}>
        <div className={styles.field}>{field ?? <SearchInput showFocus={false} />}</div>
        {(meta || (narrow && filters)) && (
          <div className={styles.meta}>
            {narrow && filters && (
              <Button variant={filtering || open ? 'secondary' : 'ghost'} size="micro" aria-expanded={open}
                      iconLeft={<Sliders_horizontal />} onClick={() => setOpen(o => !o)}>{said.filters}</Button>
            )}
            {meta}
          </div>
        )}
      </div>
      {narrow && open && filters && <div className={styles.folded}>{filters}</div>}
      {above}
      <div className={styles.results}>{results}</div>
    </section>
  );

  const frame = (
    <div className={`${styles.frame} ${column ? '' : styles.single}`}>
      {recipe === 'page' ? <>{column}{main}</> : <>{main}{column}</>}
    </div>
  );
  return (
    <div ref={ref} className={`${styles.layout} ${styles[recipe]} ${className}`} data-recipe={recipe}>
      {recipe === 'page' && title && <div className={styles.title}>{title}</div>}
      {/* The component's ground is systm's Base itself, so it follows Base wherever Base goes. */}
      {recipe === 'component' ? <Base>{frame}</Base> : frame}
    </div>
  );
}

function Micro({ field, results, above, onAllResults, said, className }: {
  field?: React.ReactNode; results: React.ReactNode; above?: React.ReactNode;
  onAllResults?: (query: string) => void; said: SearchLayoutLabels; className: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { state } = useSearchContext();
  const query = state.query.trim();
  const [open, setOpen] = useState(false);
  // Typing opens it; a new text after Escape opens it again.
  useEffect(() => { setOpen(query.length > 0); }, [query]);
  // A click outside or Escape closes it; the text stays.
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);

  return (
    <div ref={ref} className={`${styles.layout} ${styles.micro} ${className}`} data-recipe="micro">
      {field ?? <SearchInput showFocus={false} inputSize="micro" />}
      {open && (
        <div className={styles.panel} role="region" aria-label="Search results">
          {above}
          <div className={styles.panelResults}>{results}</div>
          {onAllResults && (
            <div className={styles.allResults}>
              <Button variant="ghost" size="micro" onClick={() => { setOpen(false); onAllResults(state.query); }}>{said.allResults(state.query)}</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
