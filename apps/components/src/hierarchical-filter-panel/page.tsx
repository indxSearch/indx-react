import '@indxsearch/intrface/styles.css';
import { useMemo, type ReactNode } from 'react';
import { SearchContext, hierarchyPath, useSearchContext } from '@indxsearch/intrface';
import * as neutralLook from '@indxsearch/intrface';
import * as indxLook from '@indxsearch/intrface/indx';
import { LookContext, pick, useLook } from '../mock/useLook';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import styles from './page.module.css';

// The look the page's switch is on (Indx's or neutral), for every place it is drawn.
const ActiveFiltersPanel = pick(neutralLook.ActiveFiltersPanel, indxLook.ActiveFiltersPanel);
const HierarchicalFilterPanel = pick(neutralLook.HierarchicalFilterPanel, indxLook.HierarchicalFilterPanel);
const Breadcrumb = pick(neutralLook.Breadcrumb, indxLook.Breadcrumb);

// A small catalogue with three category levels, each level holding its own name (a supplier's
// kat1, kat2, kat3), and the same with whole paths (Algolia's lvl0, lvl1, lvl2).
const ROWS: [string, string, string, string][] = [
  ['Trail runner', 'Clothing', 'Shoes', 'Running'],
  ['Road runner', 'Clothing', 'Shoes', 'Running'],
  ['Track spike', 'Clothing', 'Shoes', 'Running'],
  ['Hiking boot', 'Clothing', 'Shoes', 'Hiking'],
  ['Approach shoe', 'Clothing', 'Shoes', 'Hiking'],
  ['Wool hat', 'Clothing', 'Hats', 'Winter'],
  ['Sun cap', 'Clothing', 'Hats', 'Summer'],
  ['Rain shell', 'Clothing', 'Jackets', 'Rain'],
  ['Down jacket', 'Clothing', 'Jackets', 'Insulated'],
  ['Two-person tent', 'Outdoor', 'Camping', 'Tents'],
  ['Tarp', 'Outdoor', 'Camping', 'Tents'],
  ['Gas stove', 'Outdoor', 'Camping', 'Cooking'],
  ['Headlamp', 'Outdoor', 'Lights', 'Headlamps'],
  ['Day pack', 'Outdoor', 'Bags', 'Backpacks'],
  ['Duffel', 'Outdoor', 'Bags', 'Travel'],
];
export const NAMES = ['kat1', 'kat2', 'kat3'];
export const PATHS = ['lvl0', 'lvl1', 'lvl2'];
const CATALOGUE = ROWS.map(([title, a, b, c]) => ({
  title, kat1: a, kat2: b, kat3: c, lvl0: a, lvl1: `${a} > ${b}`, lvl2: `${a} > ${b} > ${c}`,
})) as Record<string, string>[];

/**
 * Over the mock provider: filters the catalogue by the chosen paths and counts each level as the
 * search does (a chosen level's siblings counted without it and the levels below it), so the menu
 * moves as it does against a server. The mock alone holds fixed facets.
 */
export function Catalogue({ children }: { children: ReactNode }) {
  const base = useSearchContext();
  const filters = base.state.filters;
  const value = useMemo(() => {
    const held = (f: Record<string, string[]>) => CATALOGUE.filter(r => Object.entries(f).every(([k, v]) => !(k in r) || v.includes(r[k])));
    const count = (rows: Record<string, string>[], field: string) => {
      const m = new Map<string, number>();
      for (const r of rows) m.set(r[field], (m.get(r[field]) ?? 0) + 1);
      return [...m].map(([key, n]) => ({ key, value: n }));
    };
    const facets: Record<string, { key: string; value: number }[]> = {};
    for (const levels of [NAMES, PATHS]) {
      const depth = hierarchyPath({ filters }, levels).length;
      levels.forEach((field, i) => {
        const without = { ...filters };
        if (i < depth) for (const below of levels.slice(i)) delete without[below];
        facets[field] = count(held(without), field);
      });
    }
    const setHierarchy = (fields: string[], path: string[]) => {
      fields.forEach((field, i) => {
        const now = filters[field]?.[0];
        if (now !== undefined && now !== path[i]) base.toggleFilter(field, now);
        if (i < path.length && now !== path[i]) base.toggleFilter(field, path[i]);
      });
    };
    return {
      ...base,
      state: {
        ...base.state,
        facets,
        filterableFields: [...NAMES, ...PATHS],
        facetableFields: [...NAMES, ...PATHS],
        results: held(filters).map((document, i) => ({ document, documentKey: i, score: 1, position: i + 1 })),
      },
      setHierarchy,
    };
  }, [base, filters]);
  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

export function Results() {
  const { state } = useSearchContext();
  return (
    <ol className={styles.results}>
      {(state.results ?? []).map(r => <li key={r.document.title}>{r.document.title}</li>)}
    </ol>
  );
}

/** One demo: its own search over the catalogue, so one menu's choice does not narrow another's. */
function Demo({ heading, trail, children }: { heading: ReactNode; trail: string[]; children: ReactNode }) {
  return (
    <MockSearchProvider>
      <Catalogue>
        <div className={styles.demo}>
          <h2 className={styles.heading}>{heading}</h2>
          {children}
          <Breadcrumb fields={trail} separator=" > " />
          <ActiveFiltersPanel />
          <Results />
        </div>
      </Catalogue>
    </MockSearchProvider>
  );
}

export default function HierarchicalFilterPanelPage() {
  const { look, switcher } = useLook();
  return (
    <LookContext.Provider value={look}>
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.title}>HierarchicalFilterPanel</h1>
        <p className={styles.desc}>
          A category menu over one field per level, from the top: <code>fields={'{[\'kat1\', \'kat2\', \'kat3\']}'}</code>.
          Choosing a category filters to it and opens its children; choosing it again goes back to its parent.
          Each level along the way keeps its other categories with their counts, so the visitor can move sideways.
          The trail over the results is <code>Breadcrumb</code> with the same fields.
        </p>
        {switcher}
        <p className={styles.note}>
          A small catalogue in the page stands in for the server and counts as the search does. Each demo has its own search.
        </p>
      </div>

      <div className={styles.grid}>
        <Demo heading="Each level its own name" trail={NAMES}>
          <HierarchicalFilterPanel label="Category" fields={NAMES} />
        </Demo>
        <Demo trail={PATHS} heading={<>Whole paths: <code>separator=" &gt; "</code>, by name</>}>
          <HierarchicalFilterPanel label="Category" fields={PATHS} separator=" > " sortBy="name" />
        </Demo>
        <Demo heading="Three at a level, without counts" trail={NAMES}>
          <HierarchicalFilterPanel label="Category" fields={NAMES} limit={3} showCount={false} />
        </Demo>
      </div>
    </main>
    </LookContext.Provider>
  );
}
