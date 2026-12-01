// The result list as data (27 Nov 2026): what SearchResults knew apart from how it looks. The rows to
// draw, each with its document as the render prop gets it and the click that reports it; Load more; the
// assistant's picks in place of the search, looked up by key; and the states around the list (loading,
// a failure, nothing found). SearchResults' recipes draw from it, and so can a page's own list.
import { useEffect, useRef, useState } from 'react';
import { useSearchContext } from '../context/SearchContext';
import type { SearchResult as SearchResultData } from '../context/SearchContext';
import type { SearchErrorInfo } from '../context/searchError';
import type { SearchOrAskState } from './useSearchOrAsk';
import type { AskPicks } from './useAsk';
import { useFilterSuggestion } from './useFilterSuggestion';
import { keyBody, recordKey } from '../utils/keys';

export interface SearchResultMeta {
  result: SearchResultData;
  select: () => Promise<void>;
}

export interface SearchResultsProps<T extends object = Record<string, any>> {
  fields?: string[];
  /** Rows shown, and added by each Load more. Default 30. With `loadMore` off, a page size the
   *  visitor chose (SearchPerPage) takes its place. */
  resultsPerPage?: number;
  /** The Load more button under the list. Default true; false where SearchPagination pages the
   *  list instead, so the two do not both offer the next records. */
  loadMore?: boolean;
  /**
   * Convert string fields that hold a serialised list (JSON `["a","b"]` or Python-style
   * `['a', 'b']`) into a real string[] before they reach the render prop. Off by default: any other
   * string, including ones that merely start with '[' such as "[Draft] Report", is passed through.
   */
  parseArrayStrings?: boolean;
  /**
   * Renders one result. The second argument is the result itself (key, score, 1-based position)
   * and `select`, which reports that the visitor chose it: call it from the click that opens the
   * result, so the dataset's statistics get click-through and click position.
   *
   * The item is the record's fields as `Record<string, any>`, or your own type: `<SearchResults<Film>>`.
   * The type is your word for what the dataset holds; nothing checks it at runtime.
   */
  children: (item: T, meta: SearchResultMeta) => React.ReactNode;
  /**
   * The offer, when the page runs `useSearchOrAsk`: under the full offer to a question whose
   * answer the judge reads as not in the results (`notFound`), the list is dimmed with a line
   * above it, so the offer is what the visitor reads first. The list itself is never cut.
   */
  searchOrAsk?: SearchOrAskState;
  /** The line above a dimmed list, for a page in another language. */
  notFoundLabel?: string;
  /**
   * The records the assistant picked. Left out, the provider's: `AskPanel` puts them there, and
   * while they stand the list is those, in the assistant's order and numbered as its answer cites
   * them, each with why it was picked, in place of the search. They stand for the field's text as it
   * was when they came: once the visitor types or clears the field, the list is the search again.
   * Given, these instead; null never lists picks.
   */
  picks?: AskPicks | null;
  /** The way back to the search over the picks: "Show all 45 found" when the picks came with a
   *  search, "Show the search instead" otherwise. Left out, it does that itself: applies the
   *  picks' search when there is one, and gives the list back. */
  onShowSearch?: () => void;
  /** The heading over the picks. Default "Picked by the assistant". */
  picksLabel?: string;
  /**
   * Shows each result's score beside it. Given, it wins over the `showScore` search setting (the
   * toggle in SearchSettingsPanel); left out, that setting decides, and it is on by default.
   */
  showScore?: boolean;
  /** Each result's place in the list (1, 2, 3...) left of it. Default true. */
  showIndex?: boolean;
}

/** One row to draw: the document as the render prop gets it, or null when it is not JSON. */
export interface ResultRow {
  key: number | string;
  display: Record<string, any> | null;
  meta: SearchResultMeta;
  /** Its place in the whole list, from 1, unless numbers are off. */
  index?: number;
  score?: number;
}

/** One of the assistant's picks: its number as the answer cites it, the document, and why. */
export interface PickRow {
  key: number | string;
  n: number;
  display: Record<string, any>;
  meta: SearchResultMeta;
  why?: string;
}

export type SearchResultsModel =
  /** The first search is on its way: skeleton rows, or the idle mark where empty searches are off. */
  | { status: 'loading'; rows: number; idle: boolean }
  /** No search yet (or held back): the idle mark. */
  | { status: 'idle' }
  | { status: 'error'; error: SearchErrorInfo; retry?: () => void }
  /** Nothing found: SearchInput's No results chip says so; the list draws nothing. */
  | { status: 'empty' }
  | {
      status: 'picks';
      label: string;
      count: number;
      /** "Show all 45 found", or "Show the search instead". */
      showSearchLabel: string;
      showSearch: () => void;
      /** Null while the documents are being looked up. */
      rows: PickRow[] | null;
    }
  | {
      status: 'list';
      rows: ResultRow[];
      showScore: boolean;
      /** What the list searched, when other than what was typed, and the way back. */
      rewritten: string | null;
      searchAsTyped?: () => void;
      /** Under the full offer to a question the list may not answer: dimmed, with this line. */
      dimmed: string | null;
      /** Null when there is nothing more to load. */
      loadMore: { label: string; load: () => void } | null;
    };

// Python-style list literal of single-quoted items: ['a', 'b c', ...] or [].
const PYTHON_LIST = /^\[\s*(?:'[^']*'(?:\s*,\s*'[^']*')*)?\s*\]$/;

/** Returns the list a string encodes, or undefined when it is not a list literal. */
export function parseArrayString(value: string): string[] | undefined {
  const trimmed = value.trim();
  if (!trimmed.startsWith('[') || !trimmed.endsWith(']')) return undefined;
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) return parsed.map(item => String(item));
  } catch {
    // not JSON: try the Python shape below
  }
  if (!PYTHON_LIST.test(trimmed)) return undefined;
  const items: string[] = [];
  const itemPattern = /'([^']*)'/g;
  let match: RegExpExecArray | null;
  while ((match = itemPattern.exec(trimmed)) !== null) items.push(match[1]);
  return items;
}

/** A document as a result row's render prop gets it: parsed, cut to `fields`, lists read. Null
 *  when it is not JSON. */
export function displayOf(rawItem: unknown, fields: string[] | undefined, parseArrayStrings: boolean): Record<string, any> | null {
  let parsed: Record<string, any>;
  try {
    parsed = typeof rawItem === 'string' ? JSON.parse(rawItem) : (rawItem as Record<string, any>);
  } catch {
    return null;
  }
  let displayData: Record<string, any>;
  if (fields && fields.length > 0) {
    displayData = {};
    for (const key of fields) if (key in parsed) displayData[key] = parsed[key];
  } else {
    displayData = { ...parsed };
  }
  if (parseArrayStrings) {
    for (const key in displayData) {
      const val = displayData[key];
      if (typeof val === 'string') {
        const list = parseArrayString(val);
        if (list) displayData[key] = list;
      }
    }
  }
  return displayData;
}

/** The picks' documents, looked up by key while they are shown; null until they are back. */
function usePickedDocuments(picks: AskPicks | null) {
  const { url, team, dataset, authenticatedFetch } = useSearchContext();
  const [docs, setDocs] = useState<Map<number | string, unknown> | null>(null);
  useEffect(() => {
    if (!picks) return;
    let gone = false;
    setDocs(null);
    const keys = picks.picks.map(p => recordKey(p));
    (async () => {
      try {
        const res = await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/documents/lookup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(keys),
        });
        const list = res.ok ? await res.json() as unknown[] : [];
        if (!gone) setDocs(new Map(keys.map((k, i) => [k, list[i]])));
      } catch {
        if (!gone) setDocs(new Map());
      }
    })();
    return () => { gone = true; };
  }, [picks, url, team, dataset, authenticatedFetch]);
  return docs;
}

export function useSearchResults({
  fields, resultsPerPage, loadMore = true, parseArrayStrings = false, searchOrAsk,
  notFoundLabel = 'These results may not hold what you are asking about',
  picks: picksProp, onShowSearch, picksLabel = 'Picked by the assistant', showScore, showIndex = true,
}: Omit<SearchResultsProps, 'children'>): SearchResultsModel {
  const {
    state: { results, resultsSuppressed, searchSettings, countedTotal: recordsTotal, distinctBy, distinctTotal, query, error, errorInfo, pageSize: chosenPageSize },
    isFetchingInitial, authError, authErrorInfo, retry, allowEmptySearch, fetchMoreResults, selectResult,
    searchText, searchAsTyped, picks: providerPicks, showPicks, url, team, dataset, authenticatedFetch, count,
  } = useSearchContext();
  const { apply } = useFilterSuggestion();
  const picks = picksProp === undefined ? providerPicks : picksProp;
  const showSearch = onShowSearch ?? (() => {
    if (picks?.search) apply(picks.search);
    showPicks?.(null);
  });

  // The picks stand for the text in the field when they came; typing or Clear brings the search back.
  const picksFor = useRef<{ picks: AskPicks; query: string } | null>(null);
  if (picks && picksFor.current?.picks !== picks) picksFor.current = { picks, query };
  const picksShown = !!picks && picksFor.current?.query === query && !isFetchingInitial && !authError;
  const pickedDocs = usePickedDocuments(picksShown ? picks : null);

  // Numbered pages show a page whole, at the size the visitor chose; Load more steps by its own.
  const pageSize = (!loadMore ? chosenPageSize : undefined) ?? resultsPerPage ?? 30;
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const previousResultsLength = useRef<number>(0);
  const previousQuery = useRef<string>('');
  useEffect(() => {
    const queryChanged = query !== previousQuery.current;
    if (!results || (results.length < previousResultsLength.current) || queryChanged) setVisibleCount(pageSize);
    previousResultsLength.current = results?.length ?? 0;
    previousQuery.current = query;
  }, [results, pageSize, query]);

  if (picks && picksShown) {
    // A pick opened is a cited source opened: a select naming the answer, at the pick's number.
    const select = (key: number | string, n: number) => async () => {
      if (!picks.askId) return;
      try {
        await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/events/select`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ queryId: picks.askId, ...keyBody(key), position: n, ...(count === false ? { count: false } : {}) }),
        });
      } catch {
        // Not recorded; nothing else changes.
      }
    };
    const search = picks.search;
    const rows = pickedDocs === null ? null : picks.picks.flatMap(p => {
      const key = recordKey(p);
      const doc = pickedDocs.get(key);
      const display = doc == null ? null : displayOf(doc, fields, parseArrayStrings);
      if (!display) return [];
      const result: SearchResultData = { document: doc, documentKey: p.documentKey, ...(p.key != null ? { key: p.key } : {}), score: 0, position: p.n };
      return [{ key, n: p.n, display, why: p.why, meta: { result, select: select(key, p.n) } }];
    });
    return {
      status: 'picks', label: picksLabel, count: picks.picks.length, rows, showSearch,
      showSearchLabel: search ? `Show all ${search.found}${search.more ? '+' : ''} found` : 'Show the search instead',
    };
  }

  if (isFetchingInitial) return { status: 'loading', rows: pageSize, idle: !allowEmptySearch };

  // Initialisation failures (bad token, unknown dataset) and failed searches are stored in context
  // rather than thrown, so they show here. A context built by hand may carry only the message.
  const errorMessage = authError ?? error;
  if (errorMessage) {
    const info: SearchErrorInfo = (authError ? authErrorInfo : errorInfo) ??
      { kind: 'unknown', message: errorMessage, technical: errorMessage, retryable: false };
    return { status: 'error', error: info, retry };
  }
  if (resultsSuppressed || results === null) return { status: 'idle' };
  const shown = results ?? [];
  if (shown.length === 0) return { status: 'empty' };
  // With distinct the groups are the list: their count when it has come, else not known yet.
  const countedTotal = distinctBy?.length ? distinctTotal : recordsTotal;

  // The server may hold more than came back when the batch filled what was asked for and the counted
  // set does not end inside it.
  const serverMayHaveMore = !!results && results.length >= searchSettings.maxNumberOfRecordsToReturn
    && (countedTotal === undefined || countedTotal > results.length);
  const canLoadMore = loadMore && !!results && (shown.length > visibleCount || serverMayHaveMore);
  const load = () => {
    const next = visibleCount + pageSize;
    setVisibleCount(next);
    if (results && next >= results.length && serverMayHaveMore) fetchMoreResults(results.length + pageSize);
  };
  // The rows the click shows: up to what is held, or, when it fetches more, up to the count. Until
  // 27 Nov 2026 it was always what was held, so a list of 3 of 240 offered "Load results 4-3 of 240".
  const reach = serverMayHaveMore ? countedTotal ?? Infinity : shown.length;
  const loadLabel = query.trim() === '' || countedTotal === undefined || countedTotal <= 0
    ? 'Load more'
    : `Load results ${visibleCount + 1}-${Math.min(visibleCount + pageSize, reach, countedTotal)} of ${countedTotal}`;

  return {
    status: 'list',
    // Without Load more the list is one page, at the size asked for now.
    rows: shown.slice(0, loadMore ? visibleCount : pageSize).map((result, idx) => ({
      key: idx,
      display: displayOf(result.document, fields, parseArrayStrings),
      // Its place in the whole list, from 1: on page 3 of 20 the first is 41.
      index: showIndex ? result.position : undefined,
      score: result.score,
      meta: { result, select: () => selectResult?.(result) ?? Promise.resolve() },
    })),
    showScore: showScore ?? searchSettings.showScore,
    rewritten: searchText != null && searchText.trim() !== query.trim() ? searchText : null,
    searchAsTyped,
    dimmed: searchOrAsk?.notFound ? notFoundLabel : null,
    loadMore: canLoadMore ? { label: loadLabel, load } : null,
  };
}
