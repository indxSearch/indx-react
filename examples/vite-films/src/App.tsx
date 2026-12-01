import {
  ActiveFiltersPanel,
  Highlight,
  RangeFilterPanel,
  SearchInput,
  SearchPagination,
  SearchProvider,
  SearchResults,
  SortByPanel,
  ValueFilterPanel,
} from '@indxsearch/intrface';

const env = import.meta.env;
const PAGE = 20;

/** A film as the films dataset holds it. */
interface Film {
  id: number;
  title: string;
  originalTitle?: string;
  year?: number;
  description?: string;
  directors?: string[];
  cast?: string[];
  genres?: string[];
  durationMinutes?: number;
}

export function App() {
  return (
    <SearchProvider
      url={env.VITE_INDX_URL}
      preAuthenticatedToken={env.VITE_INDX_TOKEN}
      team={env.VITE_INDX_TEAM}
      dataset={env.VITE_INDX_DATASET ?? 'films'}
      allowEmptySearch
      maxResults={PAGE}
      routing
    >
      <div className="page">
        <header className="header">
          <h1>Films</h1>
          <SearchInput placeholder="Search 25,000 films, directors and actors" />
        </header>

        <aside className="filters">
          <SortByPanel
            noneLabel="Relevance"
            options={[
              { field: 'year', ascending: false, label: 'Newest' },
              { field: 'year', ascending: true, label: 'Oldest' },
              { field: 'durationMinutes', ascending: true, label: 'Shortest' },
            ]}
          />
          <ValueFilterPanel field="genres" label="Genre" limit={8} />
          <RangeFilterPanel field="year" label="Year" control="slider" expectedMin={1900} expectedMax={2026} showHistogram />
          <ValueFilterPanel field="countries" label="Country" limit={6} startCollapsed />
          <ValueFilterPanel field="languages" label="Language" limit={6} startCollapsed />
        </aside>

        <main className="results">
          <ActiveFiltersPanel />
          <SearchResults fields={['title', 'originalTitle', 'year', 'description', 'directors', 'cast', 'genres', 'durationMinutes']}
                         resultsPerPage={PAGE} loadMore={false}>
            {(item, { result, select }) => { const film = item as Film; return (
              <article className="film">
                <h2>
                  <a href={`https://www.wikidata.org/wiki/Q${film.id}`} target="_blank" rel="noreferrer" onClick={() => select()}>
                    <Highlight result={result} field="title" />
                  </a>
                  {film.year && <span className="year">{film.year}</span>}
                </h2>
                {film.directors?.length ? <p className="people">By <Highlight result={result} field="directors" /></p> : null}
                {film.cast?.length ? <p className="people">With {film.cast.slice(0, 4).join(', ')}</p> : null}
                <p className="meta">
                  {[film.genres?.join(', '), film.durationMinutes && `${film.durationMinutes} min`].filter(Boolean).join('  /  ')}
                </p>
              </article>
            ); }}
          </SearchResults>
          <SearchPagination onPageChange={() => window.scrollTo({ top: 0 })} />
        </main>
      </div>
    </SearchProvider>
  );
}
