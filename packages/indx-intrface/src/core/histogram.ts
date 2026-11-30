// A histogram you zoom into (30 Nov 2026), as nb.no's "Dato": a number field's counts as at most ten
// bars, and a click on a bar both filters to it and cuts it into bars again, down to single values.
// The levels are made from the numbers, not stored: each is its span cut into the roundest step (1, 2,
// 5, 10, 20, 25, 50 ... of the field's unit) that gives no more than ten bars, aligned to the step so
// the edges read as numbers people use (1950, 1955; 500 kr). The filter is a range filter; the counts
// are the field's value facet, summed per bar. No React.

export interface Span { from: number; to: number }
export interface Bar extends Span { count: number }

const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000, 100000];

/** The step a span is cut by: the roundest giving at most `most` bars. */
export function stepFor(span: Span, unit: number, most = 10): number {
  return STEPS.map(s => s * unit).find(s => Math.floor(span.to / s) - Math.floor(span.from / s) + 1 <= most)
    ?? STEPS[STEPS.length - 1] * unit;
}

/** The whole field, its low end rounded down to the top level's step (1700, not 1749). */
export function wholeSpan(min: number, max: number, unit: number, most = 10): Span {
  const step = stepFor({ from: min, to: max }, unit, most);
  return { from: Math.floor(min / step) * step, to: max };
}

/** How many records a span holds, from [value, count] pairs. */
export function countIn(values: [number, number][], span: Span): number {
  let n = 0;
  for (const [v, c] of values) if (v >= span.from && v <= span.to) n += c;
  return n;
}

/** One level: the span in bars, each with its count. */
export function barsOf(values: [number, number][], span: Span, unit: number, most = 10): Bar[] {
  const step = stepFor(span, unit, most);
  const bars: Bar[] = [];
  const round = (v: number) => Number(v.toFixed(10));
  for (let at = Math.floor(span.from / step) * step; at <= span.to; at = round(at + step)) {
    const s = { from: Math.max(at, span.from), to: Math.min(round(at + step - unit), span.to) };
    bars.push({ ...s, count: countIn(values, s) });
  }
  return bars;
}

export const isLeaf = (s: Span) => s.from === s.to;
export const sameSpan = (a: Span | null | undefined, b: Span | null | undefined) => !!a && !!b && a.from === b.from && a.to === b.to;
export const meets = (a: Span, b: Span) => a.from <= b.to && a.to >= b.from;
const within = (inner: Span, outer: Span) => inner.from >= outer.from && inner.to <= outer.to;

/** The levels a range sits in, from the top: each bar that holds it whole, down to the tightest. A
 *  range that is a bar ends the path on itself; one that is not lands on the tightest bar around it. */
export function pathFor(whole: Span, range: Span, unit: number, most = 10): Span[] {
  const path: Span[] = [];
  let at = whole;
  for (let guard = 0; guard < 40; guard++) {
    const step = stepFor(at, unit, most);
    const start = Math.floor(range.from / step) * step;
    const bar = { from: Math.max(start, at.from), to: Math.min(start + step - unit, at.to) };
    if (!within(range, bar) || isLeaf(bar)) return path;
    path.push(bar);
    if (sameSpan(bar, range)) return path;
    at = bar;
  }
  return path;
}

/** The smallest step a field's numbers need: 1 for whole numbers, 0.1 for one decimal, and so on. */
export function unitOf(values: number[]): number {
  let decimals = 0;
  for (const v of values) {
    const text = String(v);
    const dot = text.indexOf('.');
    if (dot >= 0) decimals = Math.max(decimals, text.length - dot - 1);
  }
  return decimals === 0 ? 1 : Number((10 ** -Math.min(decimals, 6)).toFixed(Math.min(decimals, 6)));
}
