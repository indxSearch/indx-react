// A value facet's list as data (27 Nov 2026, the facet list pilot): everything ValueFilterPanel knew
// except how it looks. Its recipes, Indx's and the neutral one, draw from this, and a page with its own
// components can too. No markup, no CSS, no systm.
import { useEffect, useRef, useState } from 'react';
import { useSearchContext } from '../context/SearchContext';
import { useDescribeFilter } from './useDescribeFilter';
import { entry, facetView, preservedCounts, type FacetControl, type FacetEntry, type FacetSortBy } from '../core/facetValues';

export type { FacetControl, FacetEntry, FacetSortBy } from '../core/facetValues';

export interface ValueFilterPanelProps {
  field: string;
  label?: string;
  /** Values stay listed, at 0, once a search no longer holds them. */
  preserveBlankFacetState?: boolean;
  /** Keep the order the values first came in, whatever their counts become. */
  preserveBlankFacetStateOrder?: boolean;
  sortFacetsBy?: FacetSortBy;
  /** How many values are listed before Show more. */
  limit?: number;
  /** Whether the panel can be folded. */
  collapsible?: boolean;
  startCollapsed?: boolean;
  /**
   * The control each value renders as. `radio` is single-select: a click replaces
   * the selection, and the field's other values keep their counts so the user can
   * switch. `toggle` is for boolean fields.
   */
  control?: FacetControl;
  /** @deprecated Use `control`. */
  displayType?: 'checkbox' | 'button' | 'toggle';
  layout?: 'list' | 'grid';
  /** Tint the panel while it has a selection. */
  showActivePanel?: boolean;
  /** Show the document count per value. */
  showCount?: boolean;
  /** List the `null` value too. */
  showNull?: boolean;
  /**
   * How several selected values combine. `'all'` (default) requires a document to
   * carry every selected value: right for multi-valued fields such as genres,
   * where each click narrows the results. `'any'` matches documents with at least
   * one of them: use it on scalar fields, where a document can only hold one value
   * and AND would always return nothing.
   */
  match?: 'all' | 'any';
  displayIfEmptyQuery?: boolean;
  /**
   * A search field at the top of the panel, for a field with more values than it lists (actors,
   * authors, brands). What is typed is matched on the server with Indx's own matching, typos and
   * the start of a word included, and the values that match are listed with their counts in the
   * current search, the most first; what is ticked stays at the top. `'auto'` (default) shows it
   * when the field has more values than `limit` and at least 50: a list of nineteen genres is
   * scanned faster than searched.
   */
  searchable?: boolean | 'auto';
  /** The search field's placeholder; default "Type to search". */
  searchPlaceholder?: string;
  /**
   * The field's values are asked for by this panel as needed, not counted in every search of the
   * page (29 Nov 2026): for a field of tens of thousands of values (a cast, authors), whose counts
   * would otherwise come back on every keystroke. The panel asks the server for the commonest
   * `limit` in the visitor's search, and for what is typed in its search field, which it always
   * has; what is ticked stays at the top. Default false.
   */
  valuesOnDemand?: boolean;
  displayCondition?: (context: { query: string; filters: Record<string, string[]>; facets: any }) => boolean;
}

/** What the panel's own search field found: shown while it holds text. */
export interface FacetValueAnswer {
  text: string;
  /** Matches outside the current search, when none is inside it (10 means "more"). */
  outside: number;
  /** No value held every word: closest first. */
  fallback: boolean;
}

export interface FacetListSearch {
  /** Whether the panel has its own search field. */
  shown: boolean;
  text: string;
  setText: (text: string) => void;
  /** Builds the field's value index on the server, so the first letter does not wait. */
  warm: () => void;
  placeholder: string;
  /** The last answer, while the field holds text; it stays until the next arrives. */
  answer: FacetValueAnswer | null;
}

export type FacetListModel =
  | { status: 'hidden' }
  | { status: 'loading'; rows: number }
  /** The field lacks a role the panel needs. */
  | { status: 'misconfigured'; missing: string[] }
  | { status: 'toggleUnavailable' }
  | { status: 'toggle'; on: boolean; count: number | null; disabled: boolean; flip: () => void }
  | {
      status: 'list';
      /** The values to draw now: the first `limit` and those shown more, or the search's answer. */
      entries: FacetEntry[];
      total: number;
      /** How many the next Show more adds (0: none hidden), and of how many. */
      more: number;
      showMore: () => void;
      /** Ticks or unticks a value, as a person's click does. */
      toggle: (value: string) => void;
      selected: string[];
      search: FacetListSearch;
    };

/** The values from which `searchable: 'auto'` gives a panel its search field. */
const AUTO_SEARCH_FROM = 50;
/** How many values each Show more adds. */
const MORE_STEP = 50;

export interface FacetListOptions extends ValueFilterPanelProps {}

export function useFacetList({
  field, label, preserveBlankFacetState = false, preserveBlankFacetStateOrder = false, sortFacetsBy = 'histogram',
  limit = 10, control: controlProp, displayType, showNull = false, match = 'all', displayIfEmptyQuery = true,
  searchable = 'auto', searchPlaceholder, displayCondition = () => true, valuesOnDemand = false,
}: FacetListOptions): FacetListModel {
  const {
    state: { facets, filterableFields, facetableFields, filters, query },
    toggleFilter, setValueMatch, authError, isFetchingInitial, allowEmptySearch, searchFacetValues,
    setValuesOnDemand, searchFacetValuesInSearch,
  } = useSearchContext();
  // On demand only where the context can ask for the values in the search (a mock may not).
  const onDemand = valuesOnDemand && !!searchFacetValuesInSearch && !!setValuesOnDemand;
  useEffect(() => {
    if (!onDemand) return;
    setValuesOnDemand!(field, true);
    return () => setValuesOnDemand!(field, false);
  }, [field, onDemand, setValuesOnDemand]);

  const control: FacetControl = controlProp ?? displayType ?? 'checkbox';
  // A radio can only ever hold one value, so its counts must come from a search that leaves this
  // field out, which is what 'any' buys.
  const effectiveMatch = control === 'radio' ? 'any' : match;
  useEffect(() => { setValueMatch(field, effectiveMatch); }, [field, effectiveMatch, setValueMatch]);
  useDescribeFilter(field, { label, toggle: control === 'toggle' || undefined });

  const preserved = useRef<Record<string, number | null> | null>(null);
  const [visibleCount, setVisibleCount] = useState(limit);
  // A new search or filter lists from the top again.
  useEffect(() => { setVisibleCount(limit); }, [facets?.[field], limit]);

  // On demand: the commonest `limit` in the visitor's search, asked again with each search's answer.
  const [top, setTop] = useState<[string, number][] | null>(null);
  const askedTop = useRef(0);
  // A field that is not Facetable is the panel's 'misconfigured': the server would refuse each request.
  const isFacetable = facetableFields?.includes(field) ?? false;
  useEffect(() => {
    if (!onDemand || isFetchingInitial || !isFacetable) return;
    if (limit <= 0) { setTop([]); return; }
    const id = ++askedTop.current;
    searchFacetValuesInSearch!(field, '', Math.min(limit, 100))
      .then(served => { if (id === askedTop.current) setTop(served ? served.values.map(v => [v.value, v.count] as [string, number]) : []); })
      .catch(() => { if (id === askedTop.current) setTop([]); });
  }, [onDemand, isFetchingInitial, isFacetable, field, limit, facets, filters, query, searchFacetValuesInSearch]);

  // The panel's own search field: the server matches with Indx's matching among the values this panel
  // holds for the current search, and the panel shows its own counts; where the context has no facet
  // search (a mock) or the server no route, the values held that contain the text. No debounce: every
  // keystroke asks, and an answer overtaken by a newer one is dropped.
  const [valueText, setValueText] = useState('');
  const [found, setFound] = useState<{ text: string; values: [string, number][]; outside: number; fallback: boolean } | null>(null);
  const asked = useRef(0);
  useEffect(() => {
    const text = valueText.trim();
    if (!text) { setFound(null); return; }
    const id = ++asked.current;
    const held = new Map<string, number>();
    for (const f of (Array.isArray(facets?.[field]) ? facets[field] : []) as any[])
      if (typeof f.key === 'string' && (f.value ?? 0) > 0) held.set(f.key, f.value);
    const among = held.size > 0 && held.size <= 3000 ? Array.from(held.keys()) : undefined;
    (async () => {
      // On demand the panel holds no counts: the server counts the matches in the visitor's search.
      if (onDemand) {
        const inSearch = await searchFacetValuesInSearch!(field, text, Math.min(Math.max(limit, 10), 100)).catch(() => null);
        if (id !== asked.current) return;
        const values = (inSearch?.values ?? []).map(v => [v.value, v.count] as [string, number]);
        if (!inSearch?.fallback) values.sort((a, b) => b[1] - a[1]);
        setFound({ text, values, outside: 0, fallback: inSearch?.fallback ?? false });
        return;
      }
      const served = searchFacetValues ? await searchFacetValues(field, text, among ? Math.max(limit, 10) : 100, among) : null;
      if (id !== asked.current) return;
      let values: [string, number][];
      let outside = 0;
      if (served) {
        const here = served.values.filter(v => held.has(v.value));
        values = here.map(v => [v.value, held.get(v.value)!] as [string, number]);
        // Most records first, unless no value held every word: then closest first, as served.
        if (!served.fallback) values.sort((a, b) => b[1] - a[1]);
        outside = served.values.length - here.length;
        // Nothing here: shown at once, then whether records outside this search hold it.
        if (values.length === 0 && among) {
          setFound({ text, values, outside: 0, fallback: false });
          outside = (await searchFacetValues!(field, text, 10))?.values.length ?? 0;
          if (id !== asked.current) return;
        }
      } else {
        const needle = text.toLowerCase();
        values = Array.from(held.entries()).filter(([k]) => k.toLowerCase().includes(needle));
      }
      setFound({ text, values: values.slice(0, Math.max(limit, 10)), outside, fallback: served?.fallback ?? false });
    })();
  }, [valueText, field, limit, searchFacetValues, facets?.[field], onDemand, searchFacetValuesInSearch, filters, query]);

  if (!allowEmptySearch && !query) return { status: 'hidden' };
  // Startup failed: no search will run, so the facets never arrive. SearchResults explains the failure, once.
  if (authError) return { status: 'hidden' };
  if (isFetchingInitial || !facets) return { status: 'loading', rows: control === 'toggle' ? 1 : Math.min(limit, 6) };
  if (!displayCondition({ query: query ?? '', filters, facets })) return { status: 'hidden' };
  if (!displayIfEmptyQuery && !query && Object.keys(filters).length < 1) return { status: 'hidden' };

  if (!filterableFields?.includes(field) || !facetableFields?.includes(field)) {
    const missing: string[] = [];
    if (!filterableFields?.includes(field)) missing.push('filterable');
    if (!facetableFields?.includes(field)) missing.push('facetable');
    return { status: 'misconfigured', missing };
  }

  if (onDemand && control !== 'toggle') {
    const selected: string[] = filters?.[field] ?? [];
    const known = new Map<string, number>([...(top ?? []), ...(found?.values ?? [])]);
    const typed = valueText.trim();
    const answer = typed && found ? found : null;
    const search: FacetListSearch = {
      shown: true, text: valueText, setText: setValueText,
      warm: () => { void searchFacetValues?.(field, '', 1); },
      placeholder: searchPlaceholder ?? 'Type to search',
      answer: answer && { text: answer.text, outside: answer.outside, fallback: answer.fallback },
    };
    const toggle = (value: string) => toggleFilter(field, value, control === 'radio',
      answer ? { text: answer.text, fallback: answer.fallback } : undefined);
    const rest = (answer ? answer.values : top ?? []).filter(([v]) => !selected.includes(v));
    // The ticked first, with the counts the last answers gave them; then what was found, or the commonest.
    const entries = [...selected.map(v => entry(v, known.get(v) ?? null, selected)), ...rest.map(([v, c]) => entry(v, c, selected))];
    return { status: 'list', entries, total: entries.length, more: 0, showMore: () => {}, toggle, selected, search };
  }

  // A toggle whose filter is on may get no facet entry back at all; it keeps rendering so it can be
  // switched off again.
  const facet = facets?.[field] ?? (control === 'toggle' ? [] : undefined);
  if (!facet || !Array.isArray(facet)) return { status: 'hidden' };
  const selected: string[] = filters?.[field] ?? [];

  if (preserveBlankFacetState && !preserved.current) preserved.current = preservedCounts(facet);

  const view = facetView({ facet, selected, control, preserved: preserved.current, preserveBlankFacetState,
    preserveBlankFacetStateOrder, sortFacetsBy, showNull });
  if (view.kind === 'none') return { status: 'hidden' };
  if (view.kind === 'toggleUnavailable') return { status: 'toggleUnavailable' };
  if (view.kind === 'toggle') return { status: 'toggle', on: view.on, count: view.count, disabled: view.disabled, flip: () => toggleFilter(field, 'true') };

  const all = view.entries;
  const counts = new Map(all.map(e => [e.value, e.count] as const));
  // Nothing listed before typing (limit 0): the search field is the panel, unless turned off.
  const showSearch = searchable === true || (searchable !== false && limit === 0)
    || (searchable === 'auto' && all.length > limit && all.length >= AUTO_SEARCH_FROM);
  const typed = showSearch ? valueText.trim() : '';
  // The last answer stays until the next arrives: between keystrokes the list would otherwise jump
  // back to the facet's own values and then to the new answer.
  const answer = typed && found ? found : null;
  const search: FacetListSearch = {
    shown: showSearch, text: valueText, setText: setValueText,
    warm: () => { void searchFacetValues?.(field, '', 1); },
    placeholder: searchPlaceholder ?? 'Type to search',
    answer: answer && { text: answer.text, outside: answer.outside, fallback: answer.fallback },
  };
  // A tick on a value the search field found is reported as a pick from it.
  const toggle = (value: string) => toggleFilter(field, value, control === 'radio',
    answer ? { text: answer.text, fallback: answer.fallback } : undefined);

  if (answer) {
    // The ticked values first, then the rest of what was found.
    const entries = [
      ...selected.map(v => entry(v, counts.get(v) ?? null, selected)),
      ...answer.values.filter(([v]) => !selected.includes(v)).map(([v, c]) => entry(v, c, selected)),
    ];
    return { status: 'list', entries, total: all.length, more: 0, showMore: () => {}, toggle, selected, search };
  }

  // Nothing listed before typing: the ticked values alone, and no Show more.
  if (limit === 0) {
    const entries = all.filter(e => e.selected);
    return { status: 'list', entries, total: all.length, more: 0, showMore: () => {}, toggle, selected, search };
  }
  const collapses = typeof limit === 'number' && all.length > limit;
  const entries = collapses ? all.slice(0, visibleCount) : all;
  const hidden = collapses ? all.length - visibleCount : 0;
  return {
    status: 'list', entries, total: all.length, more: hidden > 0 ? Math.min(MORE_STEP, hidden) : 0,
    showMore: () => setVisibleCount(n => n + MORE_STEP), toggle, selected, search,
  };
}
