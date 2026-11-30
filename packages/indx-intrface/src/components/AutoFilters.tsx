import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FilterPanelBase } from '@indxsearch/systm';
import { useSearchContext } from '../context/SearchContext';
import { planFilters, type FilterDisplay, type FilterPlanOptions, type PlannedFilter } from '../core/filterPlan';
import { ValueFilterPanel } from './ValueFilterPanel';
import { RangeFilterPanel } from './RangeFilterPanel';
import { HierarchicalFilterPanel } from './HierarchicalFilterPanel';
import { BucketFilterPanel } from './BucketFilterPanel';
import { FilterPanelSkeleton } from './FilterPanelSkeleton';
import { APPLIES_FROM, JUMP_FROM, appliesOf, arriving, type AppliesRule } from '../core/panelsApply';

export interface AutoFiltersProps extends FilterPlanOptions {
  /** A panel of the page's own for a filter; return undefined to keep the one AutoFilters draws. */
  render?: (filter: PlannedFilter) => React.ReactNode | undefined;
  /** Panels after the first this many start collapsed. Default: none collapsed. */
  openFirst?: number;
  /** Panels that start collapsed: `true` for every one, or the fields named (a category menu by its
   *  top level). A panel starts collapsed when this or `openFirst` says so. Default: none (28 Nov 2026). */
  startCollapsed?: boolean | string[];
  /** Values listed in a value panel before "Show more". Default 10; `display`'s `shown` wins. */
  limit?: number;
  /** How a range is chosen: the slider (with Min and Max beneath), or the two inputs alone. Kept for
   *  pages written before `rangeDisplay`; 'slider' no longer adds the histogram (28 Nov 2026). */
  rangeControl?: 'slider' | 'input';
  /** How a field's panel is drawn, by field: wins over the owner's setting and the defaults below. */
  display?: Record<string, FilterDisplay>;
  /** How every range is drawn, unless the field's own display says otherwise: histogram, slider,
   *  inputs. Default: the slider and the inputs, no histogram. */
  rangeDisplay?: FilterDisplay;
  /** How every list of values is drawn, unless the field's own display says otherwise: control,
   *  shown, preserve, search, counts. */
  valueDisplay?: FilterDisplay;
  /** How typing waits before the column changes, in ms: a panel that comes to apply arrives once
   *  typing pauses, so prefixes that match other kinds of things do not flash panels past. A tick
   *  changes the column at once. Default 350. */
  settleMs?: number;
}

/** The column changes this long after typing pauses (measured on the mockup: seven changes while
 *  typing "sony headphones" without it, one with it). */
const SETTLE_MS = 350;

const VALUE_CONTROL = { checkboxes: 'checkbox', radio: 'radio', buttons: 'button' } as const;
const VALUE_SORT = { count: 'histogram', alphabetical: 'alphabetical', numeric: 'numeric' } as const;
const isNumber = (key: string) => key.trim() !== '' && Number.isFinite(Number(key));

/**
 * Filter panels for every field a dataset can filter and count, chosen from the dataset itself
 * (InstantSearch's dynamic widgets): a list of values for text, a range for numbers, a list for a
 * number with few values, a switch for true and false, the category menu for `hierarchy`. A field
 * with one value or (text) more than `maxValues` is left out. The panels follow the dataset's field
 * order unless `fields` gives one, and are named from the field names unless `labels` does. The
 * plan is `planFilters` from `@indxsearch/intrface/core`, for a page that draws its own panels
 * (26 Nov 2026). Where the dataset's owner has set its filters in the console (names, order, panels,
 * what is shown), those are the plan, unless the page lists its own `fields`; the page's `labels`,
 * `kinds` and `exclude` still apply on top.
 */
export const AutoFilters: React.FC<AutoFiltersProps> = ({ render, openFirst, startCollapsed: collapse, limit = 10, rangeControl,
  display, rangeDisplay, valueDisplay, settleMs = SETTLE_MS, ...options }) => {
  const { state, datasetFacets, datasetFilterPlan, isFetchingInitial, authError } = useSearchContext();
  const { filterableFields, facetableFields, fieldTypes, listFields } = state;
  // The options by value: a page passes new objects on every render.
  const optionsKey = JSON.stringify(options, (_, v) => (typeof v === 'function' ? String(v) : v));
  const plan = useMemo(() => {
    const own = (field: string) => (typeof options.labels === 'function' ? options.labels(field) : options.labels?.[field]);
    // The owner's filters from the console, unless the page lists its own fields: then the rules
    // here, with the owner's names where the page gives none.
    if (datasetFilterPlan && !options.fields) {
      const exclude = new Set(options.exclude ?? []);
      return datasetFilterPlan
        .filter(f => !exclude.has(f.field))
        .map(f => ({ ...f, label: own(f.field) ?? f.label, kind: options.kinds?.[f.field] ?? f.kind }));
    }
    // The owner's names, displays and folds still apply to the fields the page lists.
    const owner = new Map((datasetFilterPlan ?? []).map(f => [f.field, f]));
    return planFilters({ filterableFields, facetableFields, fieldTypes, facets: datasetFacets ?? {} },
      { ...options, labels: field => own(field) ?? owner.get(field)?.label })
      .map(f => ({ ...f, display: owner.get(f.field)?.display, startCollapsed: owner.get(f.field)?.startCollapsed }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterableFields, facetableFields, fieldTypes, datasetFacets, datasetFilterPlan, optionsKey]);

  // Each panel's settings, the most particular winning: the page's for this field, the owner's, the
  // page's for the kind, the defaults. The owner's buttons kind is a list of values drawn as buttons.
  const isRangeOf = (filter: PlannedFilter) => filter.kind === 'range' || (filter.kind === 'buckets' && !(filter.edges && filter.edges.length > 1));
  const displayOf = (filter: PlannedFilter): FilterDisplay => {
    const forKind: FilterDisplay = isRangeOf(filter)
      ? { ...(rangeControl === 'input' ? { slider: false } : {}), ...rangeDisplay }
      : filter.kind === 'values' || filter.kind === 'buttons' ? { ...valueDisplay } : {};
    return { ...forKind, ...(filter.kind === 'buttons' ? { control: 'buttons' } : {}), ...filter.display, ...display?.[filter.field] };
  };
  const isList = (field: string) => listFields?.includes(field) ?? false;

  // Panels that show when they apply (30 Nov 2026). Unless a display says, a field few records of the
  // whole dataset have (shoe size in a shop of many kinds of things) is one: it arrives when the
  // results come to have it, and stays where it landed. The category menu is always there.
  const whenOf = (filter: PlannedFilter, d: FilterDisplay): 'always' | 'applies' => {
    if (d.when) return d.when;
    if (filter.kind === 'hierarchy' || !datasetFacets?.[filter.field] || !state.totalDocumentCount) return 'always';
    return appliesOf(datasetFacets[filter.field], state.totalDocumentCount, isList(filter.field)).coverage < APPLIES_FROM ? 'applies' : 'always';
  };
  const resolved = plan.map((filter, i) => {
    const d = displayOf(filter);
    // From the panel's own percentage, else the default; kept within 1 to 100.
    const from = d.appliesFrom != null ? Math.min(100, Math.max(1, d.appliesFrom)) / 100 : APPLIES_FROM;
    // The field's share of the whole dataset, for the jump.
    const base = datasetFacets?.[filter.field] && state.totalDocumentCount
      ? appliesOf(datasetFacets[filter.field], state.totalDocumentCount, isList(filter.field)).coverage : 0;
    const rule: AppliesRule = { from, jump: Math.max(0, d.jumpFrom ?? JUMP_FROM), base };
    return { filter, i, d, when: whenOf(filter, d), arrive: d.arrive ?? 'appear', rule };
  });

  // The records the facets were counted over: the counted set, or in a fallback the records shown.
  const total = state.isFallback ? (state.results?.length ?? 0) : (state.countedTotal ?? state.results?.length ?? 0);
  const measure = (field: string) => appliesOf(state.facets?.[field], total, isList(field));
  const touched = (field: string) => (state.filters[field]?.length ?? 0) > 0 || !!state.rangeFilters[field] || (state.bucketFilters[field]?.length ?? 0) > 0;

  // What has arrived, in the order it did: panels only arrive. A change from typing waits for typing
  // to pause; a tick, a sort, a page arrive at once. A panel with a tick (from the address) is there.
  const [arrived, setArrived] = useState<string[]>([]);
  const typedFor = useRef(state.query);
  const candidates = resolved.filter(r => r.when === 'applies').map(r => r.filter.field);
  const candidatesKey = candidates.join('\u0000');
  useEffect(() => {
    if (!state.facets) return;
    const decide = () => setArrived(prev => {
      const ticked = candidates.filter(f => !prev.includes(f) && touched(f));
      const come = arriving(candidates, [...prev, ...ticked], measure, f => resolved.find(r => r.filter.field === f)?.rule ?? APPLIES_FROM);
      return ticked.length + come.length ? [...prev, ...ticked, ...come] : prev;
    });
    const typed = typedFor.current !== state.query;
    typedFor.current = state.query;
    if (!typed) { decide(); return; }
    const timer = setTimeout(decide, settleMs);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.facets, total, candidatesKey]);

  if (authError) return null;
  if (isFetchingInitial) return <>{[0, 1, 2].map(i => <FilterPanelSkeleton key={i} rows={4} />)}</>;

  // The column: the panels always there and the ones that unfold, in the owner's order; then the
  // ones that appeared, in the order they did. Nothing already on screen moves.
  const inPlace = resolved.filter(r => r.when === 'always' || r.arrive === 'unfold');
  const appeared = arrived.map(f => resolved.find(r => r.filter.field === f && r.when === 'applies' && r.arrive === 'appear')).filter(r => r != null);

  return (
    <>
      {[...inPlace, ...appeared].map(({ filter, i, d, when, arrive }) => {
        const own = render?.(filter);
        if (own !== undefined) return <React.Fragment key={filter.field}>{own}</React.Fragment>;
        const here = when === 'always' || arrived.includes(filter.field);
        // Arrived, and its field not in these results: in its place, quiet, with nothing to click.
        if (when === 'applies' && here && measure(filter.field).coverage === 0 && !touched(filter.field)) {
          return (
            <div key={filter.field} data-slot="filter-panel-quiet" style={{ opacity: 0.6 }}>
              <FilterPanelBase title={filter.label} collapsible={false}>
                <span style={{ font: 'var(--indx-text-xs)', color: 'var(--lv5)' }}>Not in these results</span>
              </FilterPanelBase>
            </div>
          );
        }
        // Unfolds: there from the start, folded, and drawn anew open when it arrives.
        const folded = when === 'applies' && arrive === 'unfold' && !here;
        const startCollapsed = folded || (openFirst !== undefined && i >= openFirst) || filter.startCollapsed === true
          || collapse === true || (Array.isArray(collapse) && collapse.includes(filter.field));
        const key = folded ? `${filter.field}:folded` : filter.field;
        const counts = d.counts ?? true;

        if (isRangeOf(filter)) {
          // At least one of the slider and the inputs; the histogram only over the slider.
          const slider = d.slider ?? true;
          return <RangeFilterPanel key={key} field={filter.field} label={filter.label} startCollapsed={startCollapsed}
              control={slider ? 'slider' : 'input'} showHistogram={slider && (d.histogram ?? false)} showInputs={!slider || (d.inputs ?? true)} />;
        }
        switch (filter.kind) {
          case 'hierarchy':
            return <HierarchicalFilterPanel key={key} fields={filter.levels!} label={filter.label} limit={d.shown ?? limit}
              sortBy={d.sort === 'alphabetical' ? 'name' : 'count'} showCount={counts} startCollapsed={startCollapsed} />;
          case 'buckets':
            return <BucketFilterPanel key={key} field={filter.field} label={filter.label} width={filter.edges}
              control={VALUE_CONTROL[d.control ?? 'checkboxes']} layout={d.control === 'buttons' ? 'grid' : 'list'}
              showCount={counts} startCollapsed={startCollapsed} />;
          case 'toggle':
            return <ValueFilterPanel key={key} field={filter.field} label={filter.label} control="toggle"
              startCollapsed={startCollapsed} />;
          default: {
            // A number listed as values reads in its own order (1970, 1980, ...), text by count. A field
            // that holds one value per record ORs what is ticked: AND of two decades finds nothing. Where
            // the server did not say which fields hold lists, AND, as before.
            const keys = datasetFacets?.[filter.field]?.map(v => v.key).filter(k => k !== 'null' && k !== '') ?? [];
            const numeric = fieldTypes[filter.field] === 'Number' || (keys.length > 0 && keys.every(isNumber));
            const known = (listFields?.length ?? 0) > 0 || Object.keys(fieldTypes).length > 0;
            const match = d.match ?? (known && !listFields?.includes(filter.field) ? 'any' : 'all');
            // A text field with more values than the plan lists by itself (a cast, authors) is asked
            // for as the visitor needs it, never counted in every search (29 Nov 2026).
            const valueCount = filter.valueCount ?? keys.length;
            const valuesOnDemand = !numeric && valueCount > (options.maxValues ?? 200);
            return <ValueFilterPanel key={key} field={filter.field} label={filter.label}
              control={VALUE_CONTROL[d.control ?? 'checkboxes']} layout={d.control === 'buttons' ? 'grid' : 'list'}
              limit={d.shown ?? limit} preserveBlankFacetState={d.preserve ?? false} preserveBlankFacetStateOrder={d.keepOrder ?? false}
              sortFacetsBy={VALUE_SORT[d.sort ?? (numeric ? 'numeric' : 'count')]} match={match} valuesOnDemand={valuesOnDemand}
              searchable={d.search ?? 'auto'} showCount={counts} startCollapsed={startCollapsed} />;
          }
        }
      })}
    </>
  );
};
