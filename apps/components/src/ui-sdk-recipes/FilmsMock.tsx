import { useMemo, type ReactNode } from 'react';
import { SearchContext, useSearchContext } from '@indxsearch/intrface';
import { MockSearchProvider } from '../mock/MockSearchProvider';

// A small film search for the recipes' page: filtered, counted and listed on the page itself, so the
// recipes have something to work on. It matches text as it is written; an Indx server also finds typos.

export interface Film { title: string; year: number; genre: string; country: string; cast: string[] }

const FILMS: Film[] = ([
  ['Pulp Fiction', 1994, 'Crime', 'USA', ['John Travolta', 'Samuel L. Jackson', 'Uma Thurman']],
  ['Jackie Brown', 1997, 'Crime', 'USA', ['Pam Grier', 'Samuel L. Jackson', 'Robert De Niro']],
  ['Goodfellas', 1990, 'Crime', 'USA', ['Robert De Niro', 'Ray Liotta', 'Joe Pesci']],
  ['Heat', 1995, 'Crime', 'USA', ['Al Pacino', 'Robert De Niro', 'Val Kilmer']],
  ['The Godfather', 1972, 'Crime', 'USA', ['Marlon Brando', 'Al Pacino', 'James Caan']],
  ['Fargo', 1996, 'Crime', 'USA', ['Frances McDormand', 'William H. Macy', 'Steve Buscemi']],
  ['Reservoir Dogs', 1992, 'Crime', 'USA', ['Harvey Keitel', 'Tim Roth', 'Steve Buscemi']],
  ['Léon', 1994, 'Crime', 'France', ['Jean Reno', 'Gary Oldman', 'Natalie Portman']],
  ['La Haine', 1995, 'Drama', 'France', ['Vincent Cassel', 'Hubert Koundé', 'Saïd Taghmaoui']],
  ['Amélie', 2001, 'Comedy', 'France', ['Audrey Tautou', 'Mathieu Kassovitz']],
  ['Taxi Driver', 1976, 'Drama', 'USA', ['Robert De Niro', 'Jodie Foster', 'Harvey Keitel']],
  ['The Silence of the Lambs', 1991, 'Thriller', 'USA', ['Jodie Foster', 'Anthony Hopkins']],
  ['Black Swan', 2010, 'Thriller', 'USA', ['Natalie Portman', 'Mila Kunis', 'Vincent Cassel']],
  ['Trainspotting', 1996, 'Drama', 'UK', ['Ewan McGregor', 'Ewen Bremner', 'Robert Carlyle']],
  ['Notting Hill', 1999, 'Comedy', 'UK', ['Julia Roberts', 'Hugh Grant']],
  ['Four Weddings and a Funeral', 1994, 'Comedy', 'UK', ['Hugh Grant', 'Andie MacDowell']],
  ['Groundhog Day', 1993, 'Comedy', 'USA', ['Bill Murray', 'Andie MacDowell']],
  ['Lost in Translation', 2003, 'Drama', 'USA', ['Bill Murray', 'Scarlett Johansson']],
  ['The Big Lebowski', 1998, 'Comedy', 'USA', ['Jeff Bridges', 'John Goodman', 'Steve Buscemi']],
  ['The Worst Person in the World', 2021, 'Drama', 'Norway', ['Renate Reinsve', 'Herbert Nordrum']],
  ['Elling', 2001, 'Comedy', 'Norway', ['Per Christian Ellefsen', 'Sven Nordin']],
  ['Headhunters', 2011, 'Thriller', 'Norway', ['Aksel Hennie', 'Nikolaj Coster-Waldau']],
] as [string, number, string, string, string[]][]).map(([title, year, genre, country, cast]) => ({ title, year, genre, country, cast }));

const FIELDS = ['genre', 'country', 'cast', 'year'];
const YEARS = { year: { min: Math.min(...FILMS.map(f => f.year)), max: Math.max(...FILMS.map(f => f.year)) } };
const values = (film: Film, field: string) => [film[field as keyof Film]].flat().map(String);

function Films({ children }: { children: ReactNode }) {
  const ctx = useSearchContext();
  const value = useMemo(() => {
    const { state } = ctx;
    const text = state.query.trim().toLowerCase();
    const range = state.rangeFilters.year;
    // `except`: a field of one value is counted without its own filter, as the server does for match="any".
    const within = (except?: string) => FILMS.filter(f =>
      [f.title, ...f.cast].some(t => t.toLowerCase().includes(text))
      && Object.entries(state.filters).every(([field, set]) => field === except || (field === 'cast' ? set.every(v => values(f, field).includes(v)) : set.some(v => values(f, field).includes(v))))
      && (!range || (f.year >= range.min && f.year <= range.max)));
    const found = within();
    const facet = (field: string) => {
      const counts = new Map<string, number>();
      for (const v of within(field === 'cast' ? undefined : field).flatMap(f => values(f, field))) counts.set(v, (counts.get(v) ?? 0) + 1);
      return [...counts].map(([key, value]) => ({ key, value })).sort((a, b) => b.value - a.value || a.key.localeCompare(b.key));
    };
    const facets = Object.fromEntries(FIELDS.map(field => [field, facet(field)]));
    return {
      ...ctx,
      state: {
        ...state, facets, rangeBounds: YEARS, facetStats: YEARS, countedTotal: found.length,
        results: found.map((document, i) => ({ documentKey: FILMS.indexOf(document), score: 100 - i, position: i + 1, document })),
      },
    };
  }, [ctx]);
  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

export function FilmsMock({ children }: { children: ReactNode }) {
  return <MockSearchProvider filterableFields={FIELDS} facetableFields={FIELDS}><Films>{children}</Films></MockSearchProvider>;
}
