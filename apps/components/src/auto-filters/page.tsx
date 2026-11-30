import '@indxsearch/intrface/styles.css';
import { planFilters, useSearchContext } from '@indxsearch/intrface';
// Indx's own look, beside the other systm-drawn parts on this page; the main entry's is the neutral one.
import { ActiveFiltersPanel, AutoFilters } from '@indxsearch/intrface/indx';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import styles from './page.module.css';

/** The plan itself, as a page without intrface's panels would read it. */
function Plan() {
  const { state, datasetFacets } = useSearchContext();
  const plan = planFilters({ ...state, facets: datasetFacets ?? {} });
  return (
    <pre className={styles.state}>
      {plan.map(f => `${f.kind.padEnd(7)} ${f.label.padEnd(14)} ${f.field}, ${f.valueCount} values`).join('\n')}
    </pre>
  );
}

export default function AutoFiltersPage() {
  return (
    <MockSearchProvider>
      <main className={styles.main}>
        <div className={styles.section}>
          <h1 className={styles.title}>AutoFilters</h1>
          <p className={styles.desc}>
            Filter panels for every field the dataset can filter and count, chosen from the dataset itself: a list for text,
            a range for numbers, a list for a number with few values, a switch for true and false. A field with one value, or
            text with more than <code>maxValues</code> (200), is left out. The panels follow the dataset's field order and are
            named from the field names, unless <code>fields</code> and <code>labels</code> say otherwise.
          </p>
          <p className={styles.note}>
            The panels are planned from the dataset's values at the start, never from the last search, so a search that comes
            back without facets does not take them away. The plan is <code>planFilters</code> in{' '}
            <code>@indxsearch/intrface/core</code>, for a page that draws its own panels.
          </p>
        </div>

        <div className={styles.grid}>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Default: <code>{'<AutoFilters />'}</code></h2>
            <ActiveFiltersPanel />
            <AutoFilters />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Chosen fields, order, names and a panel: <code>kinds</code></h2>
            <AutoFilters fields={['is_legendary', 'type', 'hp']} labels={{ is_legendary: 'Legendary', hp: 'HP' }} kinds={{ hp: 'range' }} />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>A range with its histogram, inputs only, and without inputs: <code>display</code></h2>
            <AutoFilters fields={['hp', 'attack', 'speed']} labels={{ hp: 'HP' }} kinds={{ hp: 'range', attack: 'range', speed: 'range' }}
              display={{ hp: { histogram: true }, attack: { slider: false }, speed: { inputs: false } }} />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Lists: radio, buttons, three shown, no counts: <code>display</code>, <code>valueDisplay</code></h2>
            <AutoFilters fields={['type', 'rarity', 'is_legendary']} kinds={{ is_legendary: 'values' }} valueDisplay={{ counts: false }}
              display={{ type: { shown: 3 }, rarity: { control: 'buttons' }, is_legendary: { control: 'radio' } }} />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Order and how ticks combine: <code>sort</code>, <code>match</code>, <code>keepOrder</code></h2>
            <AutoFilters fields={['type', 'rarity']}
              display={{ type: { sort: 'alphabetical', match: 'any' }, rarity: { sort: 'count', keepOrder: true } }} />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Panels that arrive when they apply: <code>when</code>, <code>arrive</code></h2>
            {/* A panel for a field few records have arrives when a good share of the results have it; with
                unfold it is there folded until then. The mock's counts do not follow the filters, so here
                it is there or not from the start. */}
            <AutoFilters fields={['type', 'rarity', 'is_legendary']} kinds={{ is_legendary: 'values' }}
              display={{ rarity: { when: 'applies', arrive: 'unfold' }, is_legendary: { when: 'applies' } }} />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Some panels folded: <code>{"startCollapsed={['rarity', 'hp']}"}</code></h2>
            <AutoFilters fields={['type', 'rarity', 'hp']} labels={{ hp: 'HP' }} kinds={{ hp: 'range' }} startCollapsed={['rarity', 'hp']} />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Every panel folded: <code>startCollapsed</code></h2>
            <AutoFilters fields={['type', 'rarity', 'hp']} labels={{ hp: 'HP' }} kinds={{ hp: 'range' }} startCollapsed />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>The plan, for your own panels</h2>
            <Plan />
          </div>
        </div>
      </main>
    </MockSearchProvider>
  );
}
