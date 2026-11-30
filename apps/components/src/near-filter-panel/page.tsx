import '@indxsearch/intrface/styles.css';
import * as neutralLook from '@indxsearch/intrface';
import * as indxLook from '@indxsearch/intrface/indx';
import { formatDistance, useDistance, useSearchContext } from '@indxsearch/intrface';
import { LookContext, pick, useLook } from '../mock/useLook';
import { ActiveFiltersPanel } from '@indxsearch/intrface/indx';
import { MockSearchProvider, MOCK_SHOPS } from '../mock/MockSearchProvider';
import styles from './page.module.css';

const NearFilterPanel = pick(neutralLook.NearFilterPanel, indxLook.NearFilterPanel);

/** The Oslofjord and the Drammensfjord, roughly, from a few coordinates: the page's own silhouette,
 *  as in the near filter mockup. */
const OSLOFJORD = {
  water: [
    [[59.910, 10.735], [59.905, 10.700], [59.895, 10.660], [59.915, 10.630], [59.895, 10.560], [59.885, 10.520],
     [59.850, 10.500], [59.820, 10.460], [59.770, 10.480], [59.720, 10.520], [59.680, 10.560], [59.650, 10.590], [59.500, 10.600],
     [59.500, 10.660], [59.660, 10.640], [59.700, 10.620], [59.780, 10.600], [59.850, 10.640], [59.870, 10.660], [59.850, 10.690],
     [59.800, 10.690], [59.760, 10.720], [59.790, 10.760], [59.850, 10.770], [59.890, 10.780], [59.905, 10.760]],
    [[59.500, 10.430], [59.660, 10.390], [59.700, 10.330], [59.735, 10.240], [59.742, 10.205],
     [59.732, 10.222], [59.690, 10.320], [59.650, 10.380], [59.500, 10.410]],
  ] as [number, number][][],
  labels: [
    { text: 'Oslo', latitude: 59.925, longitude: 10.75 }, { text: 'Drammen', latitude: 59.755, longitude: 10.21 },
    { text: 'Lillestrøm', latitude: 59.968, longitude: 11.05 }, { text: 'Sandvika', latitude: 59.9, longitude: 10.51 },
  ],
};

const PLACES = [
  { label: 'Oslo sentrum', latitude: 59.9127, longitude: 10.7461 },
  { label: 'Sandvika', latitude: 59.889, longitude: 10.524 },
  { label: 'Drammen', latitude: 59.744, longitude: 10.204 },
];

/** A result line with its distance, as a page draws one with useDistance. */
function Shop({ shop }: { shop: (typeof MOCK_SHOPS)[number] }) {
  const km = useDistance(shop, 'location');
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '6px 0', borderBottom: '0.5px solid var(--lv2)', font: 'var(--indx-text-sm)' }}>
      <span>{shop.document.name}</span>
      {km != null && <span style={{ color: 'var(--lv5)', fontVariantNumeric: 'tabular-nums' }}>{formatDistance(km)}</span>}
    </div>
  );
}

/** The shops within the filter, nearest first: the mock runs no search, so the page measures. */
function Shops() {
  const { state } = useSearchContext();
  const held = state.positionFilters?.location;
  const dist = (s: (typeof MOCK_SHOPS)[number]) => (held ? Math.hypot(
    (s.document.location.latitude - held.latitude) * 111, (s.document.location.longitude - held.longitude) * 55.6) : 0);
  const shown = MOCK_SHOPS.filter(s => !held || dist(s) <= held.meters / 1000).sort((a, b) => dist(a) - dist(b));
  return <div>{shown.map(s => <Shop key={s.documentKey} shop={s} />)}{shown.length === 0 && <span style={{ color: 'var(--lv5)' }}>No shop that close.</span>}</div>;
}

export default function NearFilterPanelPage() {
  const { look, switcher } = useLook();
  return (
    <LookContext.Provider value={look}>
    <MockSearchProvider results={MOCK_SHOPS}>
      <main className={styles.main}>
        <div className={styles.section}>
          <h1 className={styles.title}>NearFilterPanel</h1>
          <p className={styles.desc}>
            Records within a distance of a point, over the server's position filter. The point is the visitor's ("Near me",
            the browser's location, asked for only when clicked) or one of the page's places; the distance one of a few.
            The field holds an object of <code>latitude</code> and <code>longitude</code>, both Filterable. The filter stays
            when the visitor types. <code>useDistance</code> and <code>formatDistance</code> give each result its distance.
          </p>
          {switcher}
          <p className={styles.note}>
            The mock provider runs no search: the list below is filtered on the page, nearest first, and the drawing's dots
            are the page's shops. A real list over many pages cannot be sorted by distance yet. Under the drawing, the page's own
            <code>outline</code>: the water as rings of coordinates and a few names, here the Oslofjord drawn by hand.
          </p>
        </div>

        <div className={styles.section}><ActiveFiltersPanel /></div>

        <div className={styles.grid}>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Near me, or a place</h2>
            <NearFilterPanel field="location" label="Near" places={PLACES} outline={OSLOFJORD} collapsible={false} />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>The shops it leaves</h2>
            <Shops />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Places only, other distances</h2>
            <NearFilterPanel field="location" label="Near a store" places={PLACES} myLocation={false} distances={[3, 10, 30, 100]} collapsible={false} />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>No outline: the circle and the squares alone</h2>
            <NearFilterPanel field="location" label="Near" places={PLACES} myLocation={false} collapsible={false} />
          </div>
          <MockSearchProvider filterableFields={[]}>
            <div className={styles.demo}>
              <h2 className={styles.heading}>The two numbers not Filterable</h2>
              <NearFilterPanel field="location" label="Near" />
            </div>
          </MockSearchProvider>
        </div>
      </main>
    </MockSearchProvider>
    </LookContext.Provider>
  );
}
