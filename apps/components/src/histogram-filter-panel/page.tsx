import '@indxsearch/intrface/styles.css';
import * as neutralLook from '@indxsearch/intrface';
import * as indxLook from '@indxsearch/intrface/indx';
import { LookContext, pick, useLook } from '../mock/useLook';
import { ActiveFiltersPanel } from '@indxsearch/intrface/indx';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import styles from './page.module.css';

const HistogramFilterPanel = pick(neutralLook.HistogramFilterPanel, indxLook.HistogramFilterPanel);

export default function HistogramFilterPanelPage() {
  const { look, switcher } = useLook();
  return (
    <LookContext.Provider value={look}>
    <MockSearchProvider>
      <main className={styles.main}>
        <div className={styles.section}>
          <h1 className={styles.title}>HistogramFilterPanel</h1>
          <p className={styles.desc}>
            A number field's counts as at most ten bars, as nb.no draws its dates. A click on a bar filters to it and cuts
            it into bars again, 50 years, then 5, then 1; the trail goes back up, and the boxes take a range typed. The
            levels are made from the numbers: nothing to set up. The filter is a range filter, the counts the field's
            facet, counted without its own range so the bars beside the pick keep theirs. The field must be Filterable and
            Facetable.
          </p>
          {switcher}
          <p className={styles.note}>
            The mock provider holds the range but runs no search, so the counts stay at their unfiltered values, as the
            panel's own counts are.
          </p>
        </div>

        <div className={styles.section}><ActiveFiltersPanel /></div>

        <div className={styles.grid}>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Newest first: <code>order="descending"</code></h2>
            <HistogramFilterPanel field="year" label="Year" order="descending" collapsible={false} />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Oldest first, the default</h2>
            <HistogramFilterPanel field="year" label="Year" collapsible={false} />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Bars only: <code>showInputs={'{false}'}</code>, at most 5</h2>
            <HistogramFilterPanel field="speed" label="Speed" most={5} showInputs={false} collapsible={false} />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>With its own words: <code>format</code></h2>
            <HistogramFilterPanel field="hp" label="HP" format={v => `${v} hp`} showActivePanel />
          </div>
        </div>

        <div className={styles.section} style={{ marginTop: '3rem' }}>
          <h2 className={styles.title} style={{ fontSize: '1.25rem' }}>Loading, and a field without its roles</h2>
        </div>
        <div className={styles.grid}>
          <MockSearchProvider isFetchingInitial>
            <div className={styles.demo}><HistogramFilterPanel field="year" label="Year" /></div>
          </MockSearchProvider>
          <MockSearchProvider facetableFields={[]}>
            <div className={styles.demo}><HistogramFilterPanel field="year" label="Year" /></div>
          </MockSearchProvider>
        </div>
      </main>
    </MockSearchProvider>
    </LookContext.Provider>
  );
}
