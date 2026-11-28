import '@indxsearch/intrface/styles.css';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { SearchContext, useSearchContext } from '@indxsearch/intrface';
import * as neutralLook from '@indxsearch/intrface';
import * as indxLook from '@indxsearch/intrface/indx';
import { LookContext, pick, useLook } from '../mock/useLook';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import styles from './page.module.css';

// The look the page's switch is on (Indx's or neutral), for every place it is drawn.
const SearchPagination = pick(neutralLook.SearchPagination, indxLook.SearchPagination);

/**
 * Over the mock provider: a list of `total` counted records, of which the page shows its own, as
 * the server's offset does. The mock alone holds one fixed list.
 */
export function Paged({ total, rows: ownRows, children }: { total: number; rows: number; children: ReactNode }) {
  const base = useSearchContext();
  const [page, setPage] = useState(1);
  // A size the visitor chose (SearchPerPage) wins over the demo's own, and starts from page 1.
  const rows = base.state.pageSize ?? ownRows;
  useEffect(() => { setPage(1); }, [rows]);
  const value = useMemo(() => {
    const from = (page - 1) * rows;
    const shown = Array.from({ length: Math.max(0, Math.min(rows, Math.min(total, 5000) - from)) }, (_, i) => ({ title: `Record ${from + i + 1}` }));
    return {
      ...base,
      state: {
        ...base.state,
        page: page === 1 ? undefined : page,
        countedTotal: total,
        ranked: Math.min(total, 5000),
        searchSettings: { ...base.state.searchSettings, maxNumberOfRecordsToReturn: rows },
        pageSize: rows === ownRows ? undefined : rows,
        results: shown.map((document, i) => ({ document, documentKey: from + i, score: 1, position: from + i + 1 })),
      },
      setPage,
      defaultPageSize: ownRows,
    };
  }, [base, page, rows, ownRows, total]);
  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

export function Results() {
  const { state } = useSearchContext();
  return (
    <ol className={styles.results} start={state.results?.[0]?.position}>
      {(state.results ?? []).map(r => <li key={r.position}>{r.document.title}</li>)}
    </ol>
  );
}

function Demo({ heading, total, rows, children }: { heading: ReactNode; total: number; rows: number; children?: ReactNode }) {
  return (
    <MockSearchProvider>
      <Paged total={total} rows={rows}>
        <div className={styles.demo}>
          <h2 className={styles.heading}>{heading}</h2>
          <Results />
          {children ?? <SearchPagination />}
        </div>
      </Paged>
    </MockSearchProvider>
  );
}

export default function SearchPaginationPage() {
  const { look, switcher } = useLook();
  return (
    <LookContext.Provider value={look}>
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.title}>SearchPagination</h1>
        <p className={styles.desc}>
          Numbered pages for the result list. Each page is a search for its own records, from where the pages before it end;
          the count and the facets stay as they were. The page size is the provider's <code>maxResults</code>.
          A new query, filter or sort goes back to the first page.
        </p>
        {switcher}
        <p className={styles.note}>
          A search ranks at most 5,000 records, so the pages stop there, and the last page says so when the count is larger.
          The lists here stand in for the server; each demo has its own.
        </p>
      </div>

      <div className={styles.grid}>
        <Demo heading="137 results, 10 a page" total={137} rows={10} />
        <Demo heading="12,000 results: 500 pages" total={12000} rows={10} />
        <Demo heading="8 results: no pages" total={8} rows={10} />
        <Demo heading={<>Default size, <code>siblings={'{2}'}</code></>} total={137} rows={5}>
          <SearchPagination size="default" siblings={2} />
        </Demo>
      </div>
    </main>
    </LookContext.Provider>
  );
}
