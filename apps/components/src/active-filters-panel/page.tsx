import '@indxsearch/intrface/styles.css';
import { ActiveFiltersPanel, BucketFilterPanel, RangeFilterPanel, ValueFilterPanel } from '@indxsearch/intrface';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import styles from './page.module.css';

export default function ActiveFiltersPanelPage() {
  return (
    <MockSearchProvider initialFilters={{ type: ['water', 'fire'], is_legendary: ['true'] }} initialRangeFilters={{ attack: { min: 40, max: 120 } }}>
      <main className={styles.main}>
        <div className={styles.section}>
          <h1 className={styles.title}>ActiveFiltersPanel</h1>
          <p className={styles.desc}>
            A chip for every filter in use, each one taking itself away, and Clear all. A chip names the
            field as its filter panel does, a bucket by its name and a toggle by the field alone. Pass{' '}
            <code>labels</code> for a field no panel names.
          </p>
          <p className={styles.note}>
            The mock provider holds the selection but runs no search, so counts stay at their unfiltered values.
          </p>
        </div>

        <div className={styles.section}>
          <h2 className={styles.heading}>A row above the results: <code>layout="row"</code></h2>
          <ActiveFiltersPanel layout="row" labels={{ speed: 'Speed' }} />
        </div>

        <div className={styles.grid}>
          <div className={styles.demo}>
            <h2 className={styles.heading}>In the filter column (default)</h2>
            <ActiveFiltersPanel labels={{ speed: 'Speed' }} />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>The panels it reads its names from</h2>
            <ValueFilterPanel field="is_legendary" label="Legendary" control="toggle" />
            <ValueFilterPanel field="type" label="Type" />
            <BucketFilterPanel
              field="hp"
              label="HP"
              buckets={[
                { label: 'Fragile', max: 45 },
                { label: 'Sturdy', min: 46, max: 105 },
                { label: 'Tank', min: 106 },
              ]}
            />
            <RangeFilterPanel field="attack" label="Attack" />
            <RangeFilterPanel field="speed" />
          </div>
        </div>
      </main>
    </MockSearchProvider>
  );
}
