// The histogram filter as data (30 Nov 2026): where the visitor is in the levels, the bars of this one
// with their counts, the numbers. HistogramFilterPanel's two looks draw from it, and so can a page.
// See core/histogram.ts for the levels.
import { useEffect, useMemo, useState } from 'react';
import { useSearchContext } from '../context/SearchContext';
import { useDescribeFilter } from './useDescribeFilter';
import { barsOf, isLeaf, meets, pathFor, sameSpan, unitOf, wholeSpan, type Span } from '../core/histogram';

export interface HistogramFilterPanelProps {
  field: string;
  label?: string;
  /** The smallest step: 1 for a year, 10 for prices by ten. From the numbers when left out. */
  unit?: number;
  /** The most bars a level shows. Default 10. */
  most?: number;
  /** `descending` lists the largest first (the newest year), as nb.no does. Default ascending. */
  order?: 'ascending' | 'descending';
  /** How a number reads: `v => \`${v} kr\``. */
  format?: (value: number) => string;
  /** The from and to boxes under the bars. Default on. */
  showInputs?: boolean;
  showActivePanel?: boolean;
  collapsible?: boolean;
  startCollapsed?: boolean;
}

export interface HistogramBarRow {
  key: string;
  label: string;
  count: number;
  /** Its length beside the longest bar, 0 to 1. */
  share: number;
  /** In the range picked. */
  selected: boolean;
  /** A single value outside the range picked. */
  dim: boolean;
  /** One value: a click picks it, it does not zoom. */
  leaf: boolean;
  click: () => void;
}

export type HistogramFilterModel =
  | { status: 'hidden' }
  | { status: 'loading'; rows: number }
  | { status: 'misconfigured'; missing: string[] }
  | {
      status: 'list';
      /** The levels clicked into, from the top; empty at the top. The last is where the bars are. */
      trail: { key: string; label: string; current: boolean; go: () => void }[];
      bars: HistogramBarRow[];
      /** Every bar a single value. */
      leafLevel: boolean;
      range: Span | null;
      clear: () => void;
      /** From and to as typed: lands on the tightest level that holds the range. */
      setRange: (from: number | null, to: number | null) => void;
      whole: Span;
      unit: number;
      format: (v: number) => string;
    };

export function useHistogramFilter({
  field, label, unit: unitProp, most = 10, order = 'ascending', format: formatProp,
}: HistogramFilterPanelProps): HistogramFilterModel {
  const {
    state: { facets, filterableFields, facetableFields, rangeFilters, rangeBounds, query },
    setRangeFilter, resetRangeFilter, setOwnRangeCounting, authError, isFetchingInitial, allowEmptySearch,
  } = useSearchContext();
  // Grouped digits read wrong on a year ("1,950"): whole numbers of four digits or fewer stay plain.
  const format = formatProp ?? ((v: number) => (Number.isInteger(v) && Math.abs(v) < 10000 ? String(v) : v.toLocaleString()));
  const spanLabel = (s: Span) => (s.from === s.to ? format(s.from) : `${format(s.from)}–${format(s.to)}`);
  useDescribeFilter(field, { label });

  // Counted without its own range, so the bars beside the pick keep their counts.
  useEffect(() => {
    setOwnRangeCounting?.(field, true);
    return () => setOwnRangeCounting?.(field, false);
  }, [field, setOwnRangeCounting]);

  const raw: { key: string; value: number | null }[] | undefined = facets?.[field];
  const values = useMemo<[number, number][]>(() => (Array.isArray(raw) ? raw : [])
    .map(f => [Number(f.key), f.value ?? 0] as [number, number])
    .filter(([v, n]) => Number.isFinite(v) && n > 0)
    .sort((a, b) => a[0] - b[0]), [raw]);
  const unit = useMemo(() => unitProp ?? unitOf(values.map(([v]) => v)), [unitProp, values]);
  const bounds = rangeBounds?.[field] ?? (values.length ? { min: values[0][0], max: values[values.length - 1][0] } : null);
  const whole = useMemo(() => (bounds ? wholeSpan(bounds.min, bounds.max, unit, most) : null), [bounds?.min, bounds?.max, unit, most]); // eslint-disable-line react-hooks/exhaustive-deps

  // The levels clicked into. The range filter is the truth: taken away elsewhere (a chip, a new
  // search), the levels go with it; set elsewhere (an address), they are rebuilt from it.
  const range = rangeFilters?.[field] ? { from: rangeFilters[field].min, to: rangeFilters[field].max } : null;
  const [path, setPath] = useState<Span[]>([]);
  useEffect(() => {
    if (!range) { if (path.length) setPath([]); return; }
    if (!whole) return;
    const last = path[path.length - 1];
    if (last && (sameSpan(last, range) || (meets(last, range) && range.from >= last.from && range.to <= last.to))) return;
    setPath(pathFor(whole, range, unit, most));
  }, [range?.from, range?.to, whole?.from, whole?.to]); // eslint-disable-line react-hooks/exhaustive-deps

  if (authError) return { status: 'hidden' };
  if (isFetchingInitial || !facets) return { status: 'loading', rows: 6 };
  if (!allowEmptySearch && !query) return { status: 'hidden' };
  const missing = [
    ...(filterableFields?.includes(field) ? [] : ['filterable']),
    ...(facetableFields?.includes(field) ? [] : ['facetable']),
  ];
  if (missing.length) return { status: 'misconfigured', missing };
  if (!whole || values.length === 0) return { status: 'hidden' };

  const level = path[path.length - 1] ?? whole;
  const pick = (s: Span | null) => (s ? setRangeFilter(field, s.from, s.to) : resetRangeFilter(field));
  const bars = barsOf(values, level, unit, most).filter(b => b.count > 0);
  const longest = Math.max(1, ...bars.map(b => b.count));
  const rows: HistogramBarRow[] = bars.map(b => {
    const leaf = isLeaf(b);
    const lit = range != null && meets(b, range);
    return {
      key: `${b.from}-${b.to}`, label: spanLabel(b), count: b.count, share: b.count / longest,
      selected: lit, dim: range != null && !lit && leaf, leaf,
      click: () => {
        // A bar zooms in and filters to it; a single value is picked, or let go of.
        if (leaf) { pick(sameSpan(range, b) ? (path.length ? path[path.length - 1] : null) : b); return; }
        setPath([...path, { from: b.from, to: b.to }]);
        pick(b);
      },
    };
  });
  if (order === 'descending') rows.reverse();

  const trail = path.map((s, i) => ({
    key: `${s.from}-${s.to}`, label: spanLabel(s), current: i === path.length - 1 && sameSpan(range, s),
    go: () => { setPath(path.slice(0, i + 1)); pick(s); },
  }));

  return {
    status: 'list', trail, bars: rows, leafLevel: bars.every(isLeaf), range, whole, unit, format,
    clear: () => { setPath([]); pick(null); },
    setRange: (from, to) => {
      if (from == null && to == null) { setPath([]); pick(null); return; }
      const snap = (v: number) => Math.min(whole.to, Math.max(whole.from, Math.round(v / unit) * unit));
      const a = snap(from ?? whole.from), b = snap(to ?? whole.to);
      const r = { from: Math.min(a, b), to: Math.max(a, b) };
      setPath(pathFor(whole, r, unit, most));
      pick(r);
    },
  };
}

/** The from and to boxes: what is typed stays until Enter or leaving the box, then becomes the range
 *  (an empty box is the field's end); both empty takes the range away. They follow every click. */
export function useHistogramInputs(range: Span | null, setRange: (from: number | null, to: number | null) => void) {
  const [draft, setDraft] = useState<{ from: string; to: string } | null>(null);
  const from = draft?.from ?? (range ? String(range.from) : '');
  const to = draft?.to ?? (range ? String(range.to) : '');
  const commit = () => {
    if (!draft) return;
    setDraft(null);
    const a = draft.from.trim() === '' ? null : Number(draft.from), b = draft.to.trim() === '' ? null : Number(draft.to);
    if ((a != null && !Number.isFinite(a)) || (b != null && !Number.isFinite(b))) return;
    setRange(a, b);
  };
  return { from, to, setFrom: (v: string) => setDraft({ from: v, to }), setTo: (v: string) => setDraft({ from, to: v }), commit };
}
