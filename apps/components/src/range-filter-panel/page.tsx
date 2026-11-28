import '@indxsearch/intrface/styles.css';
import * as neutralLook from '@indxsearch/intrface';
import * as indxLook from '@indxsearch/intrface/indx';
import { LookContext, pick, useLook } from '../mock/useLook';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import styles from './page.module.css';

// The look the page's switch is on (Indx's or neutral), for every place it is drawn.
const RangeFilterPanel = pick(neutralLook.RangeFilterPanel, indxLook.RangeFilterPanel);

export default function RangeFilterPanelPage() {
  const { look, switcher } = useLook();
  return (
    <LookContext.Provider value={look}>
    <MockSearchProvider>
      <main className={styles.main}>
        <div className={styles.section}>
          <h1 className={styles.title}>RangeFilterPanel</h1>
          <p className={styles.desc}>Numeric range filter with slider, inputs, and optional histogram</p>
        {switcher}
        </div>

        <div className={styles.grid}>

          <div className={styles.demo}>
            <h2 className={styles.heading}>Tinted while active: <code>showActivePanel</code></h2>
            <RangeFilterPanel label="HP" field="hp" control="slider" expectedMin={0} expectedMax={255} showActivePanel />
          </div>

          <div className={styles.demo}>
            <h2 className={styles.heading}>Narrowed by another filter (reachable 35 to 100)</h2>
            <MockSearchProvider facetStats={{ attack: { min: 35, max: 100 } }}>
              <RangeFilterPanel label="Attack" field="attack" control="slider" expectedMin={0} expectedMax={255} showHistogram resolution={10} />
            </MockSearchProvider>
          </div>

          <div className={styles.demo}>
            <h2 className={styles.heading}>Slider — default</h2>
            <RangeFilterPanel
              label="HP"
              field="hp"
              control="slider"
              expectedMin={0}
              expectedMax={255}
            />
          </div>

          <div className={styles.demo}>
            <h2 className={styles.heading}>Slider without Min and Max: <code>{'showInputs={false}'}</code></h2>
            <RangeFilterPanel label="HP" field="hp" control="slider" expectedMin={0} expectedMax={255} showInputs={false} />
          </div>

          <div className={styles.demo}>
            <h2 className={styles.heading}>Stepped (step 20) with marks below: <code>stepMarks="below"</code></h2>
            <RangeFilterPanel
              label="HP"
              field="hp"
              control="slider"
              expectedMin={0}
              expectedMax={255}
              step={20}
              stepMarks="below"
            />
          </div>

          <div className={styles.demo}>
            <h2 className={styles.heading}>Slider + histogram (~20 bars). Click a bar to filter on its bucket</h2>
            <RangeFilterPanel
              label="HP"
              field="hp"
              control="slider"
              expectedMin={0}
              expectedMax={255}
              showHistogram
            />
          </div>

          <div className={styles.demo}>
            <h2 className={styles.heading}>Histogram — coarse resolution (50)</h2>
            <RangeFilterPanel
              label="Attack"
              field="attack"
              control="slider"
              expectedMin={0}
              expectedMax={190}
              showHistogram
              resolution={50}
            />
          </div>

          <div className={styles.demo}>
            <h2 className={styles.heading}>Histogram — fine resolution (10)</h2>
            <RangeFilterPanel
              label="Speed"
              field="speed"
              control="slider"
              expectedMin={0}
              expectedMax={200}
              showHistogram
              resolution={10}
            />
          </div>

          <div className={styles.demo}>
            <h2 className={styles.heading}>Input only (no histogram)</h2>
            <RangeFilterPanel
              label="Defense"
              field="defense"
              control="input"
              expectedMin={0}
              expectedMax={230}
            />
          </div>

          <div className={styles.demo}>
            <h2 className={styles.heading}>Collapsible + starts collapsed</h2>
            <RangeFilterPanel
              label="HP"
              field="hp"
              control="slider"
              expectedMin={0}
              expectedMax={255}
              showHistogram
              collapsible
              startCollapsed
            />
          </div>

        <div className={styles.demo}>
          <h2 className={styles.heading}>Skeleton — expanded</h2>
          <MockSearchProvider isFetchingInitial={true}>
            <RangeFilterPanel label="HP" field="hp" control="slider" expectedMin={0} expectedMax={255} />
          </MockSearchProvider>
        </div>

        <div className={styles.demo}>
          <h2 className={styles.heading}>Skeleton — starts collapsed</h2>
          <MockSearchProvider isFetchingInitial={true}>
            <RangeFilterPanel label="HP" field="hp" control="slider" expectedMin={0} expectedMax={255} startCollapsed />
          </MockSearchProvider>
        </div>

      </div>
      </main>
    </MockSearchProvider>
    </LookContext.Provider>
  );
}
