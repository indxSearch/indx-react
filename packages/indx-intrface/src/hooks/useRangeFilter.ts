// A numeric range filter as data (27 Nov 2026): everything RangeFilterPanel knew except how it looks.
// The slider's values on its step grid, the Min and Max boxes committed on blur or Enter, the debounced
// filter, and the histogram's bars with where its three tones are clipped, as fractions of the track,
// so each look draws them with its own padding. The rules are the panel's, moved here unchanged.
import React from 'react';
import { useSearchContext } from '../context/SearchContext';
import { useDescribeFilter } from './useDescribeFilter';
import { decimalsOf, roundTo } from '../utils/numeric';

export interface RangeFilterPanelProps {
  field: string;
  label?: string;
  /** A two-thumb slider with inputs beneath, or the inputs alone. */
  control?: 'slider' | 'input';
  /** @deprecated Use `control`. */
  displayType?: 'slider' | 'input';
  showActivePanel?: boolean; // Tint the panel while it has a selection
  expectedMin?: number;
  expectedMax?: number;
  collapsible?: boolean; // If filter panel should be able to be collapsed
  startCollapsed?: boolean; // If filter should display as collapsed from init
  showHistogram?: boolean; // Show a histogram above the slider (requires field to be facetable)
  /** Min and Max beneath the slider. Default true; with `control: 'input'` they are the panel and always shown (28 Nov 2026). */
  showInputs?: boolean;
  resolution?: number; // Value-range per histogram bucket (e.g. 200 → 5 bars over 0–1000). Auto-derived if omitted (~20 bars)
  step?: number; // Slider step. Derived from the precision of the field's values if omitted (1 for integers, 0.1 for one decimal, …)
  /** Draw a bar at every step of the slider: in a row below the track, or across it. Only drawn at 50
   *  steps or fewer, so pair it with a coarse `step`. Indx's look only (systm's StepMarks). */
  stepMarks?: 'inline' | 'below';
}

/** A Min or Max box: the text typed, committed to the slider on blur or Enter. */
export interface RangeInput {
  text: string;
  setText: (text: string) => void;
  commit: () => void;
  /** Commits on Enter. */
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  min: number;
  max: number;
  /** The value can't be used, shown after a short pause. */
  invalid: boolean;
}

/** A histogram bar: the values it holds, how many records, its width on the value axis and height. */
export interface RangeBar {
  bucketStart: number;
  /** Its last value, inclusive. */
  last: number;
  count: number;
  /** Width on the value axis, a flex weight, so bar edges sit where their cells sit on the track. */
  span: number;
  /** 1 to 20 px. */
  height: number;
  /** The other filters leave none of it reachable, or the field has one value. */
  disabled: boolean;
  /** Moves both thumbs onto the bar; on the bar that set the filter, back to the whole range. */
  select: () => void;
}

/** The histogram, as fractions of the track (0 at its start, 1 at its end). */
export interface RangeHistogram {
  /** No facets yet: keep the box, empty, so the panel does not grow when they land. */
  pending: boolean;
  bars: RangeBar[];
  /** The lit tone, the selection: its inset from the left and from the right. */
  lit: { left: number; right: number };
  /** The muted tone, what the other filters leave reachable. */
  live: { left: number; right: number };
  /** The 1px separators between bars, as positions. */
  separators: number[];
}

export type RangeFilterModel =
  | { status: 'hidden' }
  | { status: 'loading' }
  | { status: 'misconfigured'; missing: string[] }
  | {
      status: 'ready';
      control: 'slider' | 'input';
      /** All results have one value: nothing to adjust. */
      disabled: boolean;
      queryMin: number;
      queryMax: number;
      step: number;
      /** A filter of this panel's is on. */
      active: boolean;
      slider: {
        min: number;
        max: number;
        /** The thumbs, on the step grid (the upper one at the end of its value's cell). */
        value: [number, number];
        onChange: (values: number[]) => void;
        onCommit: (values: number[]) => void;
        /** The reachable span, for the track's overlay. */
        activeMin: number;
        activeMax: number;
        /** Other filters narrow what is reachable. */
        isFaceted: boolean;
      };
      min: RangeInput;
      max: RangeInput;
      /** Both boxes' width: the widest value they can hold. */
      inputWidth: string;
      /** Null without showHistogram. */
      histogram: RangeHistogram | null;
    };

/** Snaps `value` onto the `min + k·step` grid a slider expects. */
function snapToStep(value: number, min: number, step: number): number {
  const snapped = min + Math.round((value - min) / step) * step;
  return Number(snapped.toFixed(decimalsOf(step)));
}

/** The first point of the `min + k·step` grid at or above `value`. The slider's own max has to
 *  sit on the grid too: react-range throws when a snapped value lands past it, and a `step`
 *  that does not divide the data's range (ratings 5.3 to 8.7 with step 0.5) put the upper
 *  thumb at 9.3 against a max of 9.2, which took the whole page down. */
function gridCeil(value: number, min: number, step: number): number {
  const cells = Math.ceil(Number(((value - min) / step).toFixed(6)));
  return Number((min + cells * step).toFixed(decimalsOf(step)));
}

export function useRangeFilter({
  field, label, expectedMin = 0, expectedMax = 1000, control: controlProp, displayType,
  showHistogram = false, resolution, step: stepProp,
}: RangeFilterPanelProps): RangeFilterModel {
  const {
    state: { rangeFilters, rangeBounds, facetStats, facets, filterableFields, facetableFields, query, facetDebounceDelayMillis },
    setRangeFilter, resetRangeFilter, allowEmptySearch, authError, isFetchingInitial,
  } = useSearchContext();

  const control = controlProp ?? displayType ?? 'input';
  useDescribeFilter(field, { label });

  // 1) Query-specific bounds (update only when the query text changes).
  const hasRealBounds = rangeBounds?.[field] !== undefined;
  const queryBounds = rangeBounds?.[field] ?? { min: expectedMin, max: expectedMax };
  const queryMin = queryBounds.min;
  const queryMax = queryBounds.max;

  // 2) Live data bounds (reflect every active filter), clamped to the query's: facetStats and
  // rangeBounds can briefly diverge after a query change, and the overlay must not pass the track.
  const rawLiveBounds = facetStats?.[field] ?? queryBounds;
  const liveDataMin = Math.max(queryMin, Math.min(queryMax, rawLiveBounds.min));
  const liveDataMax = Math.max(queryMin, Math.min(queryMax, rawLiveBounds.max));

  // The step, from the precision of the bounds and the facet keys: a slider warns when a value is
  // off its grid, so fractional fields (ratings, prices) need a fractional step.
  const step = React.useMemo(() => {
    if (stepProp) return stepProp;
    let decimals = Math.max(decimalsOf(queryMin), decimalsOf(queryMax));
    const keys = facets?.[field];
    if (Array.isArray(keys)) for (const f of keys) decimals = Math.max(decimals, decimalsOf(Number(f.key)));
    return decimals === 0 ? 1 : Number((10 ** -decimals).toFixed(decimals));
  }, [stepProp, queryMin, queryMax, facets, field]);

  // 3) Equal bounds: nothing to filter. Only with real bounds, not the defaults.
  const isDisabled = hasRealBounds && queryMin === queryMax;
  // A slider can't run from a value to itself: the expected range stands in, for show.
  const displayQueryMin = isDisabled ? expectedMin : queryMin;
  const displayQueryMax = isDisabled ? expectedMax : queryMax;

  // The slider runs one cell past the max (see fromThumbs), ending on the step grid, and every
  // value handed to it stays inside its ends.
  const sliderMax = gridCeil(displayQueryMax + step, displayQueryMin, step);
  const onSlider = (v: number) => Math.min(sliderMax, Math.max(displayQueryMin, v));

  const intended = rangeFilters?.[field];
  const displayMin = intended ? intended.min : queryMin;
  const displayMax = intended ? intended.max : queryMax;
  const isFaceted = liveDataMin !== queryMin || liveDataMax !== queryMax;

  // The thumbs' values, local until let go.
  const [sliderValue, setSliderValue] = React.useState<[number, number]>([displayMin, displayMax]);
  // Invalid states, shown after a delay.
  const [isMinInvalid, setIsMinInvalid] = React.useState(false);
  const [isMaxInvalid, setIsMaxInvalid] = React.useState(false);
  // What is typed in Min and Max, raw, so a cleared box or a half-typed number is not clamped on
  // every keystroke; parsed and committed on blur or Enter.
  const [minText, setMinText] = React.useState(String(displayMin));
  const [maxText, setMaxText] = React.useState(String(displayMax));

  // A number input sizes itself from its min and max, so a noisy bound like 7.712999999999999 made
  // one box 100px and its neighbour 33px: both are sized to the widest value they can hold.
  const inputWidth = React.useMemo(() => {
    const decimals = decimalsOf(step);
    const chars = Math.max(3, queryMin.toFixed(decimals).length, queryMax.toFixed(decimals).length, minText.length, maxText.length);
    return `calc(${chars + 1}ch + 20px)`;
  }, [step, queryMin, queryMax, minText, maxText]);
  React.useEffect(() => {
    setMinText(String(sliderValue[0]));
    setMaxText(String(sliderValue[1]));
  }, [sliderValue]);

  // Clamped to the query's bounds, not the live ones.
  const { finalMin, finalMax, isValidMin, isValidMax } = React.useMemo(() => {
    const [min, max] = sliderValue;
    const clampedMin = Math.max(queryMin, Math.min(queryMax, min));
    const clampedMax = Math.max(queryMin, Math.min(queryMax, max));
    const finalMin = Math.min(clampedMin, clampedMax);
    const finalMax = Math.max(clampedMin, clampedMax);
    // Bounds are inclusive on the server, so min == max is a valid range: a bar whose reachable
    // part is one value selects exactly that.
    return { finalMin, finalMax, isValidMin: finalMin >= queryMin && finalMin <= finalMax, isValidMax: finalMax <= queryMax && finalMax >= finalMin };
  }, [sliderValue, queryMin, queryMax]);

  // The invalid state after 300 ms, the filter after the context's debounce.
  React.useEffect(() => {
    if (isDisabled) return; // no red flash during transitions
    if (sliderValue[0] === queryMin && sliderValue[1] === queryMax) {
      setIsMinInvalid(false);
      setIsMaxInvalid(false);
      return;
    }
    const debounceDelay = facetDebounceDelayMillis ?? 500;
    const invalidTimer = setTimeout(() => { setIsMinInvalid(!isValidMin); setIsMaxInvalid(!isValidMax); }, 300);
    const filterTimer = setTimeout(() => {
      if (isValidMin && isValidMax) {
        if (finalMin === queryMin && finalMax === queryMax) resetRangeFilter(field, false); // the whole range: no filter, not a user action
        else setRangeFilter(field, finalMin, finalMax);
      }
    }, debounceDelay);
    return () => { clearTimeout(invalidTimer); clearTimeout(filterTimer); };
  }, [finalMin, finalMax, isValidMin, isValidMax, queryMin, queryMax, field, resetRangeFilter, setRangeFilter, facetDebounceDelayMillis, isDisabled]);

  // The thumbs follow the filter, the query's bounds and the field.
  React.useEffect(() => {
    setSliderValue([displayMin, displayMax]);
    setIsMinInvalid(false);
    setIsMaxInvalid(false);
  }, [displayMin, displayMax, field]);

  // Each value owns a cell one step wide, [v, v + step), like a day on a calendar. The lower thumb sits
  // at the start of its value's cell and the upper at the end of its own, so the slider runs to
  // max + step: a selection covers whole cells, a bar's edges are where the thumbs land when it is
  // clicked, and bars touch.
  const fromThumbs = React.useCallback((values: number[]): [number, number] => {
    const lower = roundTo(Math.min(values[0], values[1] - step), step);
    const upper = roundTo(Math.max(values[1] - step, lower), step);
    return [lower, upper];
  }, [step]);

  // Min clamped to [queryMin, liveDataMax], max to [liveDataMin, queryMax].
  const onChange = React.useCallback((values: number[]) => {
    if (isDisabled) return;
    const [lower, upper] = fromThumbs(values);
    setSliderValue([Math.max(queryMin, Math.min(liveDataMax, lower)), Math.max(liveDataMin, Math.min(queryMax, upper))]);
  }, [isDisabled, fromThumbs, queryMin, queryMax, liveDataMin, liveDataMax]);

  const onCommit = React.useCallback((values: number[]) => {
    if (isDisabled) return;
    const [lower, upper] = fromThumbs(values);
    const clampedMin = Math.max(queryMin, Math.min(liveDataMax, lower));
    const clampedMax = Math.max(liveDataMin, Math.min(queryMax, upper));
    // Dragged to the whole range: the filter goes at once (a user action).
    if (clampedMin === queryMin && clampedMax === queryMax) {
      setSliderValue([queryMin, queryMax]);
      resetRangeFilter(field, true);
    } else {
      setSliderValue([clampedMin, clampedMax]);
    }
  }, [isDisabled, fromThumbs, queryMin, queryMax, liveDataMin, liveDataMax, field, resetRangeFilter]);

  // A bar is a range: a click moves both thumbs onto it, and the debounced effect commits it. A second
  // click on the bar that set the filter returns to the whole range. The bar is remembered rather than
  // recomputed: once the filter applies, the facets narrow and the bar's clamped extent shifts.
  const clickedBucketRef = React.useRef<{ start: number; last: number } | null>(null);
  const selectBucket = React.useCallback((bucketStart: number, bucketLast: number) => {
    if (isDisabled) return;
    const clicked = clickedBucketRef.current;
    if (intended && clicked && clicked.start === bucketStart && clicked.last === bucketLast) {
      clickedBucketRef.current = null;
      setSliderValue([queryMin, queryMax]);
      resetRangeFilter(field, true);
      return;
    }
    // Clamped to what the other filters leave reachable, so a partly reachable bar selects that part.
    const start = snapToStep(Math.max(queryMin, liveDataMin, bucketStart), queryMin, step);
    const end = Math.max(start, snapToStep(Math.min(queryMax, liveDataMax, bucketLast), queryMin, step));
    clickedBucketRef.current = { start: bucketStart, last: bucketLast };
    setSliderValue([start, end]);
  }, [isDisabled, intended, queryMin, queryMax, liveDataMin, liveDataMax, step, field, resetRangeFilter]);

  // The boxes: typing changes the text; blur or Enter commits it. Min can't pass liveDataMax (nothing
  // exists above it), Max can't go under liveDataMin.
  const commitMin = React.useCallback(() => {
    if (isDisabled) return;
    const trimmed = minText.trim();
    const value = trimmed === '' ? NaN : Number(trimmed);
    if (isNaN(value)) { setMinText(String(sliderValue[0])); return; }
    const clamped = Math.max(queryMin, Math.min(liveDataMax, value));
    setSliderValue(clamped < sliderValue[1] ? [clamped, sliderValue[1]] : [queryMin, sliderValue[1]]);
    setMinText(String(clamped < sliderValue[1] ? clamped : queryMin));
  }, [isDisabled, minText, sliderValue, queryMin, liveDataMax]);

  const commitMax = React.useCallback(() => {
    if (isDisabled) return;
    const trimmed = maxText.trim();
    const value = trimmed === '' ? NaN : Number(trimmed);
    if (isNaN(value)) { setMaxText(String(sliderValue[1])); return; }
    const clamped = Math.max(liveDataMin, Math.min(queryMax, value));
    setSliderValue(clamped > sliderValue[0] ? [sliderValue[0], clamped] : [sliderValue[0], queryMax]);
    setMaxText(String(clamped > sliderValue[0] ? clamped : queryMax));
  }, [isDisabled, maxText, sliderValue, liveDataMin, queryMax]);

  // The histogram is a snapshot of the facets per query (keyed on its bounds), and for the blank
  // search's first facets, whose bounds stay at the expected ones.
  const [histogramSnapshot, setHistogramSnapshot] = React.useState<Array<{ key: string; value: number }> | null>(null);
  const snapshotBoundsRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!showHistogram) return;
    const boundsKey = `${queryMin}:${queryMax}`;
    // The same bounds with a snapshot already: a filter changed, not the query.
    if (boundsKey === snapshotBoundsRef.current) return;
    const rawFacets = facets?.[field];
    if (!Array.isArray(rawFacets) || rawFacets.length === 0) return;
    const snapshot = rawFacets
      .filter((f: any) => f.value != null && !isNaN(Number(f.key)))
      .map((f: any) => ({ key: f.key as string, value: f.value as number }));
    if (snapshot.length > 0) {
      snapshotBoundsRef.current = boundsKey;
      setHistogramSnapshot(snapshot);
    }
  }, [queryMin, queryMax, facets, field, showHistogram]); // eslint-disable-line react-hooks/exhaustive-deps

  const histogramBuckets = React.useMemo(() => {
    if (!showHistogram || !histogramSnapshot || histogramSnapshot.length === 0) return [];
    const range = queryMax - queryMin;
    if (range <= 0) return [];
    // About twenty bars, each a whole number of steps wide, so bar edges fall on the cells the thumbs
    // move between.
    const effectiveResolution = resolution ?? Math.max(step, roundTo(Math.ceil(range / 20 / step) * step, step));
    const numBars = Math.ceil(range / effectiveResolution);
    return Array.from({ length: numBars }, (_, i) => {
      const bucketStart = queryMin + i * effectiveResolution;
      const bucketEnd = queryMin + (i + 1) * effectiveResolution;
      const isLast = i === numBars - 1;
      // The last bar is cut at the field's max and takes the max itself.
      const count = histogramSnapshot
        .filter(f => { const v = Number(f.key); return v >= bucketStart && (v < bucketEnd || (isLast && v <= queryMax)); })
        .reduce((sum, f) => sum + f.value, 0);
      // Inclusive last value: one step under the next bar, or the field's max.
      const last = isLast ? queryMax : roundTo(bucketEnd - step, step);
      // The bar covers its values' cells, to the next bar's first cell, so bars touch.
      const barEnd = roundTo(last + step, step);
      return { bucketStart, bucketEnd, count, last, barEnd };
    }).map((bucket, i, all) => ({
      ...bucket,
      // Taken to the next bar's start, so the weights add up to the whole axis; the last bar to the
      // slider's end, which can lie past its last cell when a step does not divide the range.
      span: (i + 1 < all.length ? all[i + 1].bucketStart : Math.max(bucket.barEnd, sliderMax)) - bucket.bucketStart,
    }));
  }, [showHistogram, histogramSnapshot, queryMin, queryMax, resolution, step, sliderMax]);

  const histogramMaxCount = React.useMemo(() => Math.max(...histogramBuckets.map(b => b.count), 1), [histogramBuckets]);

  if (showHistogram && !isFetchingInitial && !facetableFields?.includes(field)) {
    console.warn(`RangeFilterPanel: showHistogram=true but field "${field}" is not facetable. Add .Facetable = true to this field.`);
  }

  // Startup failed: no search will run; SearchResults explains it, once.
  if (authError) return { status: 'hidden' };
  if (isFetchingInitial) return { status: 'loading' };
  if (!allowEmptySearch && !query) return { status: 'hidden' };
  // /filters/range refuses a field that is not filterable: say so rather than show a slider that can't apply.
  if (!filterableFields?.includes(field)) return { status: 'misconfigured', missing: ['filterable'] };

  let histogram: RangeHistogram | null = null;
  if (showHistogram) {
    // Three tones, each a full set of bars clipped on the value axis: dim (everything), muted (what the
    // other filters leave reachable) and lit (the selection, within that), so a bar a thumb sits in is
    // lit up to the thumb and no further.
    const hasLiveOverlay = liveDataMax > liveDataMin && (liveDataMin > queryMin || liveDataMax < queryMax);
    const [liveFrom, liveTo] = hasLiveOverlay ? [liveDataMin, liveDataMax] : [displayQueryMin, displayQueryMax];
    const litFrom = Math.max(finalMin, liveFrom);
    const litTo = Math.min(finalMax, liveTo);
    // The axis runs over whole cells, to the slider's end, so the lit edges stay under the thumbs.
    const span = sliderMax - displayQueryMin || 1;
    const fracFrom = (v: number) => Math.max(0, Math.min(1, (v - displayQueryMin) / span));
    // A selection that reaches the max lights to the end of the track.
    const fracTo = (v: number) => v >= displayQueryMax ? 0 : Math.max(0, Math.min(1, (sliderMax - (v + step)) / span));
    const left = fracFrom(litFrom);
    const unreachable = (b: { bucketStart: number; last: number }) => b.last < liveFrom || b.bucketStart > liveTo;
    histogram = {
      pending: histogramBuckets.length === 0,
      bars: histogramBuckets.map(b => ({
        bucketStart: b.bucketStart, last: b.last, count: b.count, span: b.span,
        height: Math.max(1, Math.ceil((b.count / histogramMaxCount) * 20)),
        disabled: isDisabled || unreachable(b),
        select: () => selectBucket(b.bucketStart, b.last),
      })),
      lit: { left, right: litTo < litFrom ? 1 - left : fracTo(litTo) },
      live: { left: fracFrom(liveFrom), right: fracTo(liveTo) },
      separators: histogramBuckets.slice(1).map(b => (b.bucketStart - displayQueryMin) / span),
    };
  }

  const input = (which: 'min' | 'max'): RangeInput => which === 'min'
    ? {
        text: isDisabled ? String(queryMin) : minText, setText: setMinText, commit: commitMin,
        onKeyDown: e => { if (e.key === 'Enter') commitMin(); },
        min: queryMin, max: roundTo(Math.min(liveDataMax, sliderValue[1] - step), step), invalid: !isDisabled && isMinInvalid,
      }
    : {
        text: isDisabled ? String(queryMax) : maxText, setText: setMaxText, commit: commitMax,
        onKeyDown: e => { if (e.key === 'Enter') commitMax(); },
        min: roundTo(Math.max(liveDataMin, sliderValue[0] + step), step), max: queryMax, invalid: !isDisabled && isMaxInvalid,
      };

  return {
    status: 'ready', control, disabled: isDisabled, queryMin, queryMax, step, active: intended !== undefined,
    slider: {
      min: displayQueryMin, max: sliderMax,
      value: isDisabled
        ? [displayQueryMin, sliderMax]
        : [onSlider(snapToStep(finalMin, displayQueryMin, step)), onSlider(snapToStep(finalMax + step, displayQueryMin, step))],
      onChange, onCommit,
      activeMin: liveDataMin, activeMax: onSlider(roundTo(liveDataMax + step, step)), isFaceted,
    },
    min: input('min'), max: input('max'), inputWidth, histogram,
  };
}
