import { useState, type CSSProperties } from 'react';
import { Base, Chip, SegmentedControl, Tabs } from '@indxsearch/systm';
import { ActiveFiltersPanel, RangeFilterPanel, SearchInput, SearchResults, SortByPanel, ValueFilterPanel } from '@indxsearch/intrface';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import styles from './page.module.css';

// A mockup (26 Nov 2026): composing a search page from intrface's parts. Two grounds, a plain page or
// a systm Base, and one anatomy for both. "As now" is the parts as they ship; "Proposed" sets the
// ground's custom properties (FilterPanelBase's --filter-panel-*, SearchResult's --result-row-*),
// which default to what they always were, so nothing changes until a layout sets them.

type Ground = 'page' | 'base';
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
  base: {
    '--result-row-padding': '18px 20px 18px 35px',
  } as CSSProperties,
};

const ABOUT: Record<Ground, string> = {
  page: 'No background of its own: the page is the frame. As now the filter cards are lv0 on an lv0 page, so they vanish but keep their padding, the rows divide with lv0 (invisible) and the chips lose their pills. Proposed: each filter is a section between hairlines, the rows divide with lv2 and their text lines up with the field\'s.',
  base: 'Inside a systm Base (lv2, lv1 in dark): the parts were drawn for this, lv0 cards on the ground. Proposed changes only the rows, whose text lines up with the field\'s.',
};

export default function ComposingSearchMockup() {
  const [ground, setGround] = useState<Ground>('page');
  const [look, setLook] = useState<Look>('proposed');
  const vars = look === 'proposed' ? GROUND[ground] : undefined;
  const page = <SearchPageShape />;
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
            {ground === 'base' ? <Base>{page}</Base> : page}
          </div>
        </MockSearchProvider>
      </div>

      <Guidelines />
    </main>
  );
}

/** The anatomy, the same on both grounds: the field over the results only, the filters in their
 *  column, a toolbar (count, sort), the active filters, the results, the footer. */
function SearchPageShape() {
  return (
    <div className={styles.shape}>
      <aside className={styles.filters}>
        <ValueFilterPanel field="type" label="Type" />
        <ValueFilterPanel field="rarity" label="Rarity" />
        <RangeFilterPanel field="hp" label="HP" control="slider" />
      </aside>
      <section className={styles.main}>
        <SearchInput showFocus={false} />
        <div className={styles.toolbar}>
          <span className={styles.count}>5 results</span>
          <SortByPanel control="select" />
        </div>
        <ActiveFiltersPanel />
        <SearchResults>
          {(_, { result }) => (
            <div className={styles.result}>
              <span className={styles.resultTitle}>Result {result.position}</span>
              <span className={styles.resultLine}>A short description of the record, one line of it.</span>
              <span className={styles.resultChips}><Chip>fire</Chip><Chip>rare</Chip></span>
            </div>
          )}
        </SearchResults>
      </section>
    </div>
  );
}

function Guidelines() {
  return (
    <section className={styles.guide}>
      <h2 className={styles.guideTitle}>Proposed guidelines</h2>
      <ol className={styles.rules}>
        <li><strong>Choose a ground.</strong> A plain page (the page's own background, no frame), or a systm <code>Base</code>
          (a framed component in someone else's page). The parts take their shape from it; you do not style them one by one.</li>
        <li><strong>One anatomy.</strong> Filters in a column on the left, 240px. The main column: the search field, then a
          toolbar (the count on the left, sort on the right), the active filters, the results, and a footer (load more or pages).</li>
        <li><strong>The field is as wide as the results,</strong> never across the filters' column.</li>
        <li><strong>One text line.</strong> A result's text starts where the field's text starts (35px in), so the eye runs
          down one line from what was typed to what was found.</li>
        <li><strong>On a page, sections, not cards.</strong> A filter panel is a section between hairlines (lv2); in a Base it
          is an lv0 card on the ground.</li>
        <li><strong>Narrow screens.</strong> Under 800px the filters fold behind a Filters button under the field, and the
          main column takes the width.</li>
      </ol>
      <p className={styles.next}>
        If this reads right, the next step is a layout component, <code>SearchLayout ground="page" | "base"</code>, that sets
        the ground and gives these areas by name, so a page is put together rather than styled.
      </p>
    </section>
  );
}
