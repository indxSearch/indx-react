import '@indxsearch/intrface/styles.css';
import type { ReactNode } from 'react';
import { SearchPagination, SearchPerPage } from '@indxsearch/intrface';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import { Paged, Results } from '../search-pagination/page';
import styles from './page.module.css';

function Demo({ heading, rows, children }: { heading: ReactNode; rows: number; children: ReactNode }) {
  return (
    <MockSearchProvider>
      <Paged total={137} rows={rows}>
        <div className={styles.demo}>
          <h2 className={styles.heading}>{heading}</h2>
          {children}
          <Results />
          <SearchPagination />
        </div>
      </Paged>
    </MockSearchProvider>
  );
}

export default function SearchPerPagePage() {
  return (
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.title}>SearchPerPage</h1>
        <p className={styles.desc}>
          How many results a page holds, chosen by the visitor. A choice searches again from the first page, and with{' '}
          <code>routing</code> it is kept in the address as <code>per</code>, unless it is the provider's own{' '}
          <code>maxResults</code>, which is always offered. With numbered pages, <code>SearchResults</code> with{' '}
          <code>loadMore={'{false}'}</code> shows a page at the chosen size.
        </p>
        <p className={styles.note}>The lists here stand in for the server; each demo has its own.</p>
      </div>

      <div className={styles.grid}>
        <Demo heading="137 results, 10 a page (default sizes)" rows={10}>
          <SearchPerPage />
        </Demo>
        <Demo heading={<>Own sizes and words, a bordered field</>} rows={12}>
          <SearchPerPage options={[12, 24, 48]} format={n => `Show ${n}`} variant="default" />
        </Demo>
      </div>
    </main>
  );
}
