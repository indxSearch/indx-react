import { useState } from 'react';
import { Chip, Tabs } from '@indxsearch/systm';
import { ActiveFiltersPanel, RangeFilterPanel, SearchLayout, SearchResults, SortByPanel, ValueFilterPanel, type SearchLayoutRecipe } from '@indxsearch/intrface';
import { Indx } from '@indxsearch/pixl';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import styles from './page.module.css';

// SearchLayout (26 Nov 2026): a search page put together from intrface's parts, three recipes on one
// anatomy, in the shapes the working pages already had (the website's demos, the democenter,
// SearchOrAsk, SearchPage). Until then each of them wrote the same shell in its own CSS. Mock data.

const ABOUT: Record<SearchLayoutRecipe, string> = {
  component: 'A search inside someone else\'s page, on a systm Base: the field in a header with its meta (a logo here), the results under it, the filters column on the right with sort as a collapsed panel among them. The parts\' own look, lv0 cards on the ground.',
  page: 'A search page of its own: no background, the page is the frame. A title, the filters on the left as sections between hairlines, the field over the results, the rows dividing on the page\'s ground.',
  micro: 'A search box for a site\'s header. Typing opens a panel under it with the top results, the rows tightened, and the way to all of them on the search page. No filters: they belong to the page. Type in the box to open it.',
};

export default function ComposingSearchMockup() {
  const [recipe, setRecipe] = useState<SearchLayoutRecipe>('component');
  return (
    <main className={styles.mockup}>
      <div className={styles.intro}>
        <h1 className={styles.title}>SearchLayout</h1>
        <p className={styles.desc}>
          One component, three recipes: the same intrface parts and search state, arranged for where the search lives. Each
          recipe also decides how filter panels and result rows are drawn on its ground. Every area takes any content, so a part
          can be swapped for one of your own. Mock data.
        </p>
        <Tabs value={recipe} onValueChange={v => setRecipe(v as SearchLayoutRecipe)} items={[
          { label: 'Component', value: 'component' },
          { label: 'Page', value: 'page' },
          { label: 'Micro', value: 'micro' },
        ]} />
        <p className={styles.note}>{ABOUT[recipe]}</p>
      </div>

      <div className={styles.stage}>
        <MockSearchProvider placeholderText="Search Pokémon" resultCount={recipe === 'micro' ? 4 : 5}>
          {recipe === 'micro' ? (
            <div className={styles.site}>
              <header className={styles.siteHeader}>
                <span className={styles.siteName}><Indx size={22} color="var(--lv8)" /> Pokédex</span>
                <nav className={styles.siteNav}><span>Types</span><span>Regions</span><span>About</span></nav>
                <div className={styles.micro}>
                  <SearchLayout recipe="micro" results={<Results tight />} onAllResults={() => setRecipe('page')} />
                </div>
              </header>
              <div className={styles.siteBody}>The site's own page, under its header.</div>
            </div>
          ) : (
            <div className={recipe === 'component' ? styles.component : undefined}>
              <SearchLayout
                recipe={recipe}
                title={recipe === 'page' ? 'Pokédex' : undefined}
                meta={recipe === 'component' ? <Indx size={28} color="var(--lv4)" /> : undefined}
                filters={<Filters />}
                above={<ActiveFiltersPanel />}
                results={<Results />}
              />
            </div>
          )}
        </MockSearchProvider>
      </div>

      <Guidelines />
    </main>
  );
}

/** The filters column's panels: the facets, then sort as a collapsed panel among them. */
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

function Results({ tight = false }: { tight?: boolean }) {
  return (
    <SearchResults>
      {(_, { result }) => (
        <div className={styles.result}>
          <span className={styles.resultTitle}>Result {result.position}</span>
          {!tight && <span className={styles.resultLine}>A short description of the record, one line of it.</span>}
          <span className={styles.resultChips}><Chip>fire</Chip>{!tight && <Chip>rare</Chip>}</span>
        </div>
      )}
    </SearchResults>
  );
}

function Guidelines() {
  return (
    <section className={styles.guide}>
      <h2 className={styles.guideTitle}>Guidelines</h2>
      <ol className={styles.rules}>
        <li><strong>Choose a recipe.</strong> <code>component</code> for a search inside someone else's page (on a systm
          Base), <code>page</code> for a search page of its own, <code>micro</code> for a search box in a site's header. The
          parts take their shape from it; you do not style them one by one.</li>
        <li><strong>component: the filters column on the right,</strong> 250px. The field in a header with its meta (the
          Filters button when narrow, a logo if any), the results under it.</li>
        <li><strong>page: the filters on the left,</strong> 240px, the field over the results, the page's title above.</li>
        <li><strong>micro: a panel under the field</strong> with the top few results (4 to 6) and the way to all of them
          (<code>onAllResults</code>, usually the search page with the query). No filters there.</li>
        <li><strong>Sort is a panel in the filters column,</strong> collapsed by default, not a toolbar.</li>
        <li><strong>The field is as wide as the results,</strong> never across the filters' column, and a result's text
          starts where the field's does.</li>
        <li><strong>Between the field and the results</strong> (<code>above</code>): the active filters, Search or ask's
          AskOffer.</li>
        <li><strong>Narrow screens.</strong> Under 800px the filters fold behind a Filters button by the field.</li>
      </ol>
    </section>
  );
}
