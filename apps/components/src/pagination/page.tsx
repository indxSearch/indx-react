import { useState } from 'react';
import { Pagination } from '@indxsearch/systm';
import styles from './page.module.css';

function Demo({ pages, start = 1, ...rest }: { pages: number; start?: number } & Partial<React.ComponentProps<typeof Pagination>>) {
  const [page, setPage] = useState(start);
  return (
    <div className={styles.stack}>
      <Pagination page={page} pageCount={pages} onPageChange={setPage} {...rest} />
      <p className={styles.active} role="status">Page {page} of {pages}</p>
    </div>
  );
}

export default function PaginationPage() {
  return (
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.title}>Pagination</h1>
        <p className={styles.desc}>
          Numbered pages: previous, the first and the last, the current page with its neighbours, and next.
          The current page is the secondary button, as a current tab; the rest are ghost.
          A gap of one page shows that page instead of an ellipsis, as it takes the same room.
        </p>
      </div>
      <div className={styles.section}>
        <h2 className={styles.heading}>Few pages</h2>
        <Demo pages={5} />
      </div>
      <div className={styles.section}>
        <h2 className={styles.heading}>Many pages, in the middle</h2>
        <Demo pages={500} start={42} />
      </div>
      <div className={styles.section}>
        <h2 className={styles.heading}>Two neighbours each side</h2>
        <Demo pages={40} start={20} siblings={2} />
      </div>
      <div className={styles.section}>
        <h2 className={styles.heading}>Default size</h2>
        <Demo pages={12} start={3} size="default" />
      </div>
      <div className={styles.section}>
        <h2 className={styles.heading}>Disabled</h2>
        <Demo pages={12} start={3} disabled />
      </div>
      <div className={styles.section}>
        <h2 className={styles.heading}>Usage</h2>
        <p className={styles.desc}>
          Controlled: pass <code>page</code> (from 1), <code>pageCount</code> and <code>onPageChange</code>.
          Nothing is drawn below two pages. <code>labels</code> sets the screen-reader names of the arrows and pages.
          For a search list, intrface's <code>SearchPagination</code> wires it to the search.
        </p>
      </div>
    </main>
  );
}
