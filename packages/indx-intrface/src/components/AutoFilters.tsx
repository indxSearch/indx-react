import React, { useMemo } from 'react';
import { useSearchContext } from '../context/SearchContext';
import { planFilters, type FilterDisplay, type FilterPlanOptions, type PlannedFilter } from '../core/filterPlan';
import { ValueFilterPanel } from './ValueFilterPanel';
import { RangeFilterPanel } from './RangeFilterPanel';
import { HierarchicalFilterPanel } from './HierarchicalFilterPanel';
import { BucketFilterPanel } from './BucketFilterPanel';
import { FilterPanelSkeleton } from './FilterPanelSkeleton';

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
}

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
  display, rangeDisplay, valueDisplay, ...options }) => {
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

  if (authError) return null;
  if (isFetchingInitial) return <>{[0, 1, 2].map(i => <FilterPanelSkeleton key={i} rows={4} />)}</>;

  return (
    <>
      {plan.map((filter, i) => {
        const own = render?.(filter);
        if (own !== undefined) return <React.Fragment key={filter.field}>{own}</React.Fragment>;
        const startCollapsed = (openFirst !== undefined && i >= openFirst) || filter.startCollapsed === true
          || collapse === true || (Array.isArray(collapse) && collapse.includes(filter.field));
        // The most particular wins: the page's for this field, the owner's, the page's for the kind,
        // the defaults. The owner's buttons kind is a list of values drawn as buttons.
        const isRange = filter.kind === 'range' || (filter.kind === 'buckets' && !(filter.edges && filter.edges.length > 1));
        const forKind: FilterDisplay = isRange
          ? { ...(rangeControl === 'input' ? { slider: false } : {}), ...rangeDisplay }
          : filter.kind === 'values' || filter.kind === 'buttons' ? { ...valueDisplay } : {};
        const d: FilterDisplay = { ...forKind, ...(filter.kind === 'buttons' ? { control: 'buttons' } : {}), ...filter.display, ...display?.[filter.field] };
        const counts = d.counts ?? true;

        if (isRange) {
          // At least one of the slider and the inputs; the histogram only over the slider.
          const slider = d.slider ?? true;
          return <RangeFilterPanel key={filter.field} field={filter.field} label={filter.label} startCollapsed={startCollapsed}
              control={slider ? 'slider' : 'input'} showHistogram={slider && (d.histogram ?? false)} showInputs={!slider || (d.inputs ?? true)} />;
        }
        switch (filter.kind) {
          case 'hierarchy':
            return <HierarchicalFilterPanel key={filter.field} fields={filter.levels!} label={filter.label} limit={d.shown ?? limit}
              sortBy={d.sort === 'alphabetical' ? 'name' : 'count'} showCount={counts} startCollapsed={startCollapsed} />;
          case 'buckets':
            return <BucketFilterPanel key={filter.field} field={filter.field} label={filter.label} width={filter.edges}
              control={VALUE_CONTROL[d.control ?? 'checkboxes']} layout={d.control === 'buttons' ? 'grid' : 'list'}
              showCount={counts} startCollapsed={startCollapsed} />;
          case 'toggle':
            return <ValueFilterPanel key={filter.field} field={filter.field} label={filter.label} control="toggle"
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
            return <ValueFilterPanel key={filter.field} field={filter.field} label={filter.label}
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
