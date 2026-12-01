import '@indxsearch/intrface/styles.css';
import type { ReactNode } from 'react';
import { useSearchContext } from '@indxsearch/intrface';
import * as neutralLook from '@indxsearch/intrface';
import * as indxLook from '@indxsearch/intrface/indx';
import { LookContext, pick, useLook } from '../mock/useLook';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import { Catalogue, NAMES, PATHS, Results } from '../hierarchical-filter-panel/page';
import styles from '../hierarchical-filter-panel/page.module.css';

// The look the page's switch is on (Indx's or neutral), for every place it is drawn.
const Breadcrumb = pick(neutralLook.Breadcrumb, indxLook.Breadcrumb);

/** Buttons that choose a path, standing in for a menu, a link from elsewhere or an agent. */
function Paths({ fields, paths }: { fields: string[]; paths: string[][] }) {
  const { setHierarchy } = useSearchContext();
  return (
    <p className={styles.note}>
      Go to{' '}
      {paths.map((p, i) => (
        <span key={i}>{i > 0 && ', '}<a href="#" onClick={e => { e.preventDefault(); setHierarchy?.(fields, p); }}>{p[p.length - 1].split(' > ').pop()}</a></span>
      ))}
    </p>
  );
}

function Demo({ heading, children, fields, paths }: { heading: ReactNode; children: ReactNode; fields: string[]; paths: string[][] }) {
  return (
    <MockSearchProvider>
      <Catalogue>
        <div className={styles.demo}>
          <h2 className={styles.heading}>{heading}</h2>
          <Paths fields={fields} paths={paths} />
          {children}
          <Results />
        </div>
      </Catalogue>
    </MockSearchProvider>
  );
}

const RUNNING = ['Clothing', 'Shoes', 'Running'];
const TENTS = ['Outdoor', 'Camping', 'Tents'];

export default function BreadcrumbPage() {
  const { look, switcher } = useLook();
  return (
    <LookContext.Provider value={look}>
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.title}>Breadcrumb</h1>
        <p className={styles.desc}>
          The chosen path of a category hierarchy, over the same <code>fields</code> as HierarchicalFilterPanel.
          A step goes back up to it; the first clears the hierarchy. It reads the filters, so it follows the menu,
          the URL and an agent alike, and works without a menu on the page. Hidden while nothing is chosen, unless <code>showEmpty</code>.
        </p>
        {switcher}
      </div>

      <div className={styles.grid}>
        <Demo heading="Each level its own name" fields={NAMES} paths={[RUNNING, TENTS]}>
          <Breadcrumb fields={NAMES} />
        </Demo>
        <Demo heading={<>Whole paths: <code>separator=" &gt; "</code></>} fields={PATHS}
              paths={[['Clothing', 'Clothing > Shoes', 'Clothing > Shoes > Running'], ['Outdoor', 'Outdoor > Camping']]}>
          <Breadcrumb fields={PATHS} separator=" > " />
        </Demo>
        <Demo heading={<><code>showEmpty</code>, <code>rootLabel="All products"</code></>} fields={NAMES} paths={[TENTS]}>
          <Breadcrumb fields={NAMES} showEmpty rootLabel="All products" />
        </Demo>
      </div>
    </main>
    </LookContext.Provider>
  );
}
