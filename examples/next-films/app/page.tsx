import { loadSearchState, routeFromParams } from '@indxsearch/intrface/core';
import { FilmSearch } from './FilmSearch';
import { search } from './search';

// The search the address asks for is run here, on the server: the page arrives with its results, its
// filters and its counts, and the browser asks for nothing until the visitor changes something.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    for (const v of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(key, v);
  }
  const serverState = await loadSearchState({ ...search, route: routeFromParams(params), highlight: true });
  return <FilmSearch serverState={serverState} />;
}
