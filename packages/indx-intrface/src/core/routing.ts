// The search in the page's address (26 Nov 2026): what the visitor searched, filtered, sorted and
// which page they were on, as a query string that reads as what it is, so Back and Forward step
// through searches, a reload keeps the place and a link opens the same search.
//
//   ?q=pikachu&f.type1=water&f.type1=fire&r.base_total=300..600&b.price=0..50&sort=-attack&page=3&per=50
//
// q the text; f.<field> a value filter, once per value; r.<field> a range, min..max; b.<field> a
// bucket, once per bucket; sort the field, "-" in front for descending; page from 2; per the page
// size the visitor chose, when it is not the page's own. A field name
// is written as it is (dots and all): URLSearchParams escapes what needs it.
//
// The pure half (routeOf, routeToParams, routeFromParams, applyRoute on the controller) is for a
// page with a router of its own (Next.js, Vue Router); connectRouting keeps window.history itself.
import type { SearchController } from './createSearch';
import type { NumericRange, SearchState } from './types';

/** The part of a search that belongs in the address. A member left out is empty or the default. */
export interface SearchRoute {
  query?: string;
  filters?: Record<string, string[]>;
  ranges?: Record<string, NumericRange>;
  buckets?: Record<string, NumericRange[]>;
  sort?: { field: string; ascending: boolean };
  /** From 2; page 1 is left out. */
  page?: number;
  /** The page size the visitor chose; left out, the page's own (maxResults). */
  perPage?: number;
}

export interface RoutingOptions {
  /** Put in front of every name, for two searches on one page ("s1." gives s1.q, s1.f.type1). */
  prefix?: string;
  /** 'push' (default): a filter, an order or a page is a step Back goes to; typing replaces the step it
   *  started, so Back goes to before the typing, not one letter back. 'replace': the address follows
   *  the search and Back leaves the page. */
  history?: 'push' | 'replace';
}

const RANGE = '..';
/** The largest page size an address may ask for. */
const MAX_PER_PAGE = 1000;

/** The route of a search's state. */
export function routeOf(state: Pick<SearchState, 'query' | 'filters' | 'rangeFilters' | 'bucketFilters' | 'sortBy' | 'sortAscending' | 'page' | 'pageSize'>): SearchRoute {
  const route: SearchRoute = {};
  if (state.query) route.query = state.query;
  if (Object.keys(state.filters).length) route.filters = state.filters;
  if (Object.keys(state.rangeFilters).length) route.ranges = state.rangeFilters;
  if (Object.keys(state.bucketFilters).length) route.buckets = state.bucketFilters;
  if (state.sortBy) route.sort = { field: state.sortBy, ascending: state.sortAscending ?? true };
  if (state.page && state.page > 1) route.page = state.page;
  if (state.pageSize) route.perPage = state.pageSize;
  return route;
}

/** The route as query-string parameters, in a fixed order, so one search is one string. */
export function routeToParams(route: SearchRoute, prefix = ''): URLSearchParams {
  const p = new URLSearchParams();
  const sorted = <T,>(o: Record<string, T> | undefined) => Object.entries(o ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  if (route.query) p.append(`${prefix}q`, route.query);
  for (const [field, values] of sorted(route.filters)) for (const v of values) p.append(`${prefix}f.${field}`, v);
  for (const [field, r] of sorted(route.ranges)) p.append(`${prefix}r.${field}`, `${r.min}${RANGE}${r.max}`);
  for (const [field, rs] of sorted(route.buckets)) for (const r of rs) p.append(`${prefix}b.${field}`, `${r.min}${RANGE}${r.max}`);
  if (route.sort) p.append(`${prefix}sort`, `${route.sort.ascending ? '' : '-'}${route.sort.field}`);
  if (route.page && route.page > 1) p.append(`${prefix}page`, String(route.page));
  if (route.perPage) p.append(`${prefix}per`, String(route.perPage));
  return p;
}

/** Whether a parameter is one routeToParams writes, so a page's own parameters are left alone. */
export function isRouteParam(name: string, prefix = ''): boolean {
  if (!name.startsWith(prefix)) return false;
  const n = name.slice(prefix.length);
  return n === 'q' || n === 'sort' || n === 'page' || n === 'per' || /^[frb]\..+/.test(n);
}

function parseRange(text: string): NumericRange | null {
  // The first ".." after the first character, so a negative max ("-5..-1") reads right.
  const at = text.indexOf(RANGE, 1);
  if (at < 0) return null;
  const min = Number(text.slice(0, at));
  const max = Number(text.slice(at + RANGE.length));
  return Number.isFinite(min) && Number.isFinite(max) && text.slice(0, at) !== '' && text.slice(at + RANGE.length) !== '' && min <= max ? { min, max } : null;
}

/** The route in query-string parameters. What it cannot read (a range that is no range, a page that
 *  is no number) is left out, never thrown: an address is typed by people. */
export function routeFromParams(params: URLSearchParams, prefix = ''): SearchRoute {
  const route: SearchRoute = {};
  for (const [name, value] of params) {
    if (!isRouteParam(name, prefix)) continue;
    const n = name.slice(prefix.length);
    if (n === 'q') { if (value) route.query = value; continue; }
    if (n === 'sort') {
      const desc = value.startsWith('-');
      const field = desc ? value.slice(1) : value;
      if (field) route.sort = { field, ascending: !desc };
      continue;
    }
    if (n === 'page') {
      const page = Math.floor(Number(value));
      if (Number.isFinite(page) && page > 1) route.page = page;
      continue;
    }
    if (n === 'per') {
      // A size someone typed is held to what a page can sensibly ask for.
      const per = Math.floor(Number(value));
      if (Number.isFinite(per) && per >= 1 && per <= MAX_PER_PAGE) route.perPage = per;
      continue;
    }
    const field = n.slice(2);
    if (n[0] === 'f') {
      const values = (route.filters ??= {})[field] ??= [];
      if (!values.includes(value)) values.push(value);
    } else {
      const r = parseRange(value);
      if (!r) continue;
      if (n[0] === 'r') (route.ranges ??= {})[field] = r;
      else (route.buckets ??= {})[field] = [...((route.buckets ??= {})[field] ?? []), r];
    }
  }
  return route;
}

/** One string per route, to tell two apart. */
export const routeKey = (route: SearchRoute, prefix = '') => routeToParams(route, prefix).toString();

/**
 * Keeps the search and the page's address in step: reads the address now and on Back and Forward,
 * and writes each change of the search to it. Parameters that are not the search's are left as they
 * are. Returns the function that stops it. Off the browser (server rendering) it does nothing.
 */
export function connectRouting(search: Pick<SearchController, 'applyRoute' | 'getSnapshot' | 'subscribe'>, options: RoutingOptions = {}): () => void {
  if (typeof window === 'undefined' || !window.history) return () => {};
  const prefix = options.prefix ?? '';
  const fromAddress = () => routeFromParams(new URLSearchParams(window.location.search), prefix);

  search.applyRoute(fromAddress());
  let shown = routeOf(search.getSnapshot().state);
  let shownKey = routeKey(shown, prefix);
  // Whether the step in the history is one typing made: the next letter replaces it.
  let typed = false;

  const write = () => {
    const route = routeOf(search.getSnapshot().state);
    const key = routeKey(route, prefix);
    if (key === shownKey) return;
    // The text moved: typing (a first letter clears the filters with it, and is typing too).
    const typing = (route.query ?? '') !== (shown.query ?? '');
    const url = new URL(window.location.href);
    for (const name of [...url.searchParams.keys()]) if (isRouteParam(name, prefix)) url.searchParams.delete(name);
    for (const [name, value] of routeToParams(route, prefix)) url.searchParams.append(name, value);
    const replace = options.history === 'replace' || (typing && typed);
    if (replace) window.history.replaceState(window.history.state, '', url);
    else window.history.pushState(window.history.state, '', url);
    typed = typing;
    shown = route;
    shownKey = key;
  };
  const unsubscribe = search.subscribe(write);

  const onPop = () => {
    const route = fromAddress();
    shown = route;
    shownKey = routeKey(route, prefix);
    typed = false;
    search.applyRoute(route);
  };
  window.addEventListener('popstate', onPop);

  return () => {
    unsubscribe();
    window.removeEventListener('popstate', onPop);
  };
}
