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
            <h2 className={styles.heading}>The plan, for your own panels</h2>
            <Plan />
          </div>
        </div>
      </main>
    </MockSearchProvider>
  );
}
