import { useState, type CSSProperties } from 'react';
import { Base, Button, Chip, SegmentedControl, Tabs } from '@indxsearch/systm';
import { ActiveFiltersPanel, RangeFilterPanel, SearchInput, SearchResults, SortByPanel, ValueFilterPanel, useSearchContext } from '@indxsearch/intrface';
import { Indx } from '@indxsearch/pixl';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import styles from './page.module.css';

// A mockup (26 Nov 2026): composing a search page from intrface's parts. Two grounds, a plain page or
// a systm Base, each in the shape the working pages already have: in a Base the website's demos,
// the democenter and SearchOrAsk (the field in a header, the results, the filters column on the
// right with sort as a collapsed panel in it); on a page SearchPage (the filters on the left). "As now" is the parts as they ship; "Proposed" sets the
// ground's custom properties (FilterPanelBase's --filter-panel-*, SearchResult's --result-row-*),
// which default to what they always were, so nothing changes until a layout sets them.

type Ground = 'page' | 'base' | 'micro';
type Look = 'now' | 'proposed';

/** What each ground sets, proposed. On a page: panels are sections between hairlines, rows divide
 *  with --lv2 and line up with the field's text; on a Base: cards as now, rows lined up likewise. */
const GROUND: Record<Ground, CSSProperties> = {
  page: {
    '--filter-panel-background': 'transparent',
    '--filter-panel-radius': '0',
    '--filter-panel-padding': '14px 0',
    '--filter-panel-gap': '0',
    '--filter-panel-divider': '1px solid var(--lv2)',
    '--result-row-padding': '18px 0 18px 35px',
    '--result-row-divider': 'var(--lv2)',
    '--result-chip-background': 'var(--lv1)',
  } as CSSProperties,
  micro: {
    '--result-row-padding': '10px 14px',
    '--result-row-divider': 'var(--lv2)',
    '--result-chip-background': 'var(--lv2)',
  } as CSSProperties,
  base: {
    // The shell's body is padded var(--spacing): the row makes up the rest, so its text starts 35px in, as the field's.
    '--result-row-padding': '18px 20px 18px calc(35px - var(--spacing))',
  } as CSSProperties,
};

const ABOUT: Record<Ground, string> = {
  micro: 'A search box in a site\'s header or nav. Typing opens a panel under it with the top few results and the way to all of them on the search page; no filters. The same parts and search state as the other recipes, at the micro size, the rows tightened. Type in the box to open it.',
  page: 'No background of its own: the page is the frame. As now the filter cards are lv0 on an lv0 page, so they vanish but keep their padding, the rows divide with lv0 (invisible) and the chips lose their pills. Proposed: each filter is a section between hairlines, the rows divide with lv2 and their text lines up with the field\'s.',
  base: 'Inside a systm Base (lv2, lv1 in dark): the parts were drawn for this, lv0 cards on the ground. Proposed changes only the rows, whose text lines up with the field\'s.',
};

export default function ComposingSearchMockup() {
  const [ground, setGround] = useState<Ground>('page');
  const [look, setLook] = useState<Look>('proposed');
  const vars = look === 'proposed' ? GROUND[ground] : undefined;
  const page = <SearchPageShape ground={ground} />;
  return (
    <main className={styles.mockup}>
      <div className={styles.intro}>
        <h1 className={styles.title}>Composing a search page</h1>
        <p className={styles.desc}>
          One anatomy, two grounds. The same intrface parts on a plain page and inside a Base, as they ship and as proposed, where
          the ground decides how a filter panel and a result row are drawn. Mock data.
        </p>
        <Tabs value={ground} onValueChange={v => setGround(v as Ground)} items={[
          { label: 'On a page', value: 'page' },
          { label: 'In a Base', value: 'base' },
          { label: 'Micro', value: 'micro' },
        ]} />
        <div className={styles.controls}>
          <SegmentedControl<Look> size="micro" value={look} onChange={setLook} items={[
            { value: 'now', label: 'As now' }, { value: 'proposed', label: 'Proposed' },
          ]} />
        </div>
        <p className={styles.note}>{ABOUT[ground]}</p>
      </div>

      <div className={styles.stage}>
        <MockSearchProvider placeholderText="Search Pokémon" resultCount={5}>
          <div style={vars}>
            {ground === 'base' ? <Base>{page}</Base> : ground === 'micro' ? <MicroShape /> : page}
          </div>
        </MockSearchProvider>
      </div>

      <Guidelines />
    </main>
  );
}

/** The filters column's panels: the facets, then sort as a collapsed panel among them, as the
 *  website and the democenter have it. */
function Filters() {
  return (
    <>
      <ValueFilterPanel field="type" label="Type" />
      <ValueFilterPanel field="rarity" label="Rarity" />
      <RangeFilterPanel field="hp" label="HP" control="slider" />
      <SortByPanel control="select" startCollapsed />
    </>
  );
}

function Results() {
  return (
    <SearchResults>
      {(_, { result }) => (
        <div className={styles.result}>
          <span className={styles.resultTitle}>Result {result.position}</span>
          <span className={styles.resultLine}>A short description of the record, one line of it.</span>
          <span className={styles.resultChips}><Chip>fire</Chip><Chip>rare</Chip></span>
        </div>
      )}
    </SearchResults>
  );
}

/** In a Base: the shell the working pages share. A header (the field, and the meta: a logo here, the
 *  Filters button when narrow), the results under it, the filters column on the right.
 *  On a page: SearchPage's shape, the filters on the left, the field over the results. */
function SearchPageShape({ ground }: { ground: Ground }) {
  if (ground === 'base')
    return (
      <div className={styles.component}>
        <section className={styles.mainContent}>
          <div className={styles.header}>
            <div className={styles.searchInput}><SearchInput showFocus={false} /></div>
            <span className={styles.meta}><Indx size={28} color="var(--lv4)" /></span>
          </div>
          <ActiveFiltersPanel />
          <div className={styles.body}><Results /></div>
        </section>
        <aside className={styles.filtersColumn}><Filters /></aside>
      </div>
    );
  return (
    <div className={styles.pageShape}>
      <aside className={styles.pageFilters}><Filters /></aside>
      <section className={styles.pageMain}>
        <SearchInput showFocus={false} />
        <ActiveFiltersPanel />
        <Results />
      </section>
    </div>
  );
}

/** Micro: a site's header with the search box at its end. Typing opens the panel under it: the top
 *  results, tightened, and the way to all of them on the search page. */
function MicroShape() {
  const { state, setQuery } = useSearchContext();
  const open = state.query.trim().length > 0;
  return (
    <div className={styles.site}>
      <header className={styles.siteHeader}>
        <span className={styles.siteName}><Indx size={22} color="var(--lv8)" /> Pokédex</span>
        <nav className={styles.siteNav}><span>Types</span><span>Regions</span><span>About</span></nav>
        <div className={styles.micro}>
          <SearchInput showFocus={false} inputSize="micro" />
          {open && (
            <div className={styles.microPanel} role="region" aria-label="Search results">
              <SearchResults resultsPerPage={4}>
                {(_, { result }) => (
                  <div className={styles.microResult}>
                    <span className={styles.resultTitle}>Result {result.position}</span>
                    <span className={styles.resultChips}><Chip>fire</Chip></span>
                  </div>
                )}
              </SearchResults>
              <div className={styles.microAll}>
                <Button variant="ghost" size="micro" onClick={() => setQuery(state.query)}>See all results for "{state.query}"</Button>
              </div>
            </div>
          )}
        </div>
      </header>
      <div className={styles.siteBody}>The site's own page, under its header.</div>
    </div>
  );
}

function Guidelines() {
  return (
    <section className={styles.guide}>
      <h2 className={styles.guideTitle}>Proposed guidelines</h2>
      <ol className={styles.rules}>
        <li><strong>Choose a ground.</strong> In a systm <code>Base</code> for a search component inside someone else's page (the
          website's demos, the democenter, <code>SearchOrAsk</code>); on the page itself for a search page (<code>SearchPage</code>).
          The parts take their shape from the ground; you do not style them one by one.</li>
        <li><strong>In a Base: the filters column on the right,</strong> 250px, wider (340px) when it also holds the assistant.
          The main column: a header with the field and its meta (the Filters button when narrow, a logo if any), then the
          results.</li>
        <li><strong>On a page: the filters on the left,</strong> 240px, the field over the results, the page's title above.</li>
        <li><strong>Sort is a panel in the filters column,</strong> collapsed by default, not a toolbar: the column is where
          the visitor shapes the list.</li>
        <li><strong>The field is as wide as the results,</strong> never across the filters' column.</li>
        <li><strong>On a page, sections, not cards.</strong> A filter panel is a section between hairlines and the rows divide
          with lv2; in a Base, lv0 cards on the ground, as now.</li>
        <li><strong>Micro: a search box in a header.</strong> The micro field; typing opens a panel under it with the top
          few results (4 to 6, rows tightened) and the way to all of them, which is the search page. No filters there:
          they belong to the page. With Search or ask, the field's quiet Ask; the answer opens on the search page.</li>
        <li><strong>Narrow screens.</strong> The column folds behind a Filters button by the field (with Search or ask, a
          Filters / Assistant bar under it).</li>
      </ol>
      <p className={styles.next}>
        Today each of these pages writes the same shell in its own CSS (wrapper, component, main content, header, body, filters
        column). If this reads right, the next step is that shell as one component, <code>SearchLayout ground="base" | "page"</code>,
        with the header, results and filters as named areas, so a page is put together rather than styled.
      </p>
    </section>
  );
}
