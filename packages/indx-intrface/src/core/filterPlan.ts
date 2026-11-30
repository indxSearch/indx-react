// Which filters a dataset offers, and how: the plan AutoFilters draws, with no framework in it, so
// a page that does not use intrface's panels (its own React, Vue, server-rendered HTML) reads the
// same decisions (26 Nov 2026).
//
// The plan is made from the dataset as a whole (its field roles and types and the values of the
// blank search at the start), never from the last search's facets: a search may come back with
// none (the typo fallback, a field searched by pattern alone), and the panels must not come and go
// with it. Each panel then shows what the search gives it, and the dataset's values without counts
// when it gives nothing.

/** How a field is filtered: a list of values (as checkboxes, or as buttons), a range or buckets of a
 *  number, an on/off switch, or a category menu over level fields. The rules here choose values,
 *  range, toggle and hierarchy; buttons and buckets are an owner's choice in the console's Filters. */
export type FilterKind = 'values' | 'buttons' | 'range' | 'buckets' | 'toggle' | 'hierarchy';

/**
 * How a filter's panel is drawn (28 Nov 2026). One set of settings for every kind, each read by the
 * kinds it fits; what is left out is the default. A range is three layers, top to bottom: the
 * histogram (off by default), the slider and the Min and Max inputs (both on); at least one of the
 * slider and the inputs is drawn, and the histogram only with the slider.
 */
export interface FilterDisplay {
  /** Range: bars of how many records hold each part of the range, above the slider. Default false. */
  histogram?: boolean;
  /** Range: the two-thumb slider. Default true. */
  slider?: boolean;
  /** Range: the Min and Max inputs. Default true. */
  inputs?: boolean;
  /** Values and buckets: checkboxes (default), radio (one at a time), or buttons in a grid. */
  control?: 'checkboxes' | 'radio' | 'buttons';
  /** Values and categories: how many are listed before Show more. Default 10. 0 lists nothing
   *  before the visitor types: the panel is its search field and what is ticked (29 Nov 2026). */
  shown?: number;
  /** Values: a value stays listed, at 0, when a search no longer holds it. Default false. */
  preserve?: boolean;
  /** Values: a search field over the values; 'auto' (default) for a list longer than it shows. */
  search?: boolean | 'auto';
  /** Values, buckets and categories: the number of records beside each. Default true. */
  counts?: boolean;
  /** Values and categories: the order of the list. 'count', most records first; 'alphabetical';
   *  'numeric', smallest first (values only). Default: 'numeric' for a number listed as values (a
   *  decade, a rating), else 'count' (29 Nov 2026). */
  sort?: 'count' | 'alphabetical' | 'numeric';
  /** Values: the values keep the order they first came in, whatever their counts become. Default false. */
  keepOrder?: boolean;
  /** Values: several ticked values ask for records holding 'all' of them or 'any'. Default: 'all' on
   *  a field that holds a list (genres, where each tick narrows), 'any' on one that holds one value
   *  per record (a decade, a country), where 'all' of two would find nothing (29 Nov 2026). */
  match?: 'all' | 'any';
  /** Whether the panel is always there, or arrives when it applies: when a good share of the results
   *  have a value in its field and the field splits them (30 Nov 2026). Default: 'applies' for a field
   *  few records of the dataset have (under 30%), else 'always'. A panel that arrived stays. */
  when?: 'always' | 'applies';
  /** How a panel that applies arrives: it 'appear's at the bottom of the column (default), or it is
   *  there from the start, folded, and 'unfold's in its place. */
  arrive?: 'appear' | 'unfold';
  /** A panel that applies arrives when this percentage of the results have a value in its field.
   *  Default 30. */
  appliesFrom?: number;
  /** Or when its field is this many times as common in the results as in the whole dataset, in at
   *  least 5% and 10 of them. Default 3; 0 turns it off. */
  jumpFrom?: number;
}

export interface PlannedFilter {
  /** The field, or for a hierarchy its top level. */
  field: string;
  /** A hierarchy's level fields from the top. */
  levels?: string[];
  kind: FilterKind;
  /** What the visitor reads: the page's label, else one made from the field's name. */
  label: string;
  /** Distinct values over the dataset (values, toggle); undefined when the start's search gave none. */
  valueCount?: number;
  /** Buckets: the lower edge of each, the last closing the final one. */
  edges?: number[];
  /** How its panel is drawn, as the dataset's owner set it; left out, the defaults. */
  display?: FilterDisplay;
  /** Its panel starts folded, as the dataset's owner set it. */
  startCollapsed?: boolean;
}

export interface FilterPlanOptions {
  /** These fields, in this order; the rules that leave a field out do not apply to them. Left out,
   *  every field that can be filtered and counted, in the dataset's order. */
  fields?: string[];
  /** Fields never shown. */
  exclude?: string[];
  /** The name a panel shows. Left out, one made from the field's name (`fieldLabel`). */
  labels?: Record<string, string> | ((field: string) => string | undefined);
  /** A field's kind, where the rules guess wrong. */
  kinds?: Record<string, Exclude<FilterKind, 'hierarchy'>>;
  /** Level fields of a category menu, from the top: one panel, first, in place of its levels. */
  hierarchy?: string[];
  /** A text field with more values than this is left out (an id, a title, a director). Default 200: a country list stays, its panel has a search field. */
  maxValues?: number;
  /** A number field with at most this many values is a list (a generation, a rating), not a
   *  range. Default 20: a decade, a month or a rating is a list, a year or a price a range. */
  listNumbersUpTo?: number;
}

/** What the plan is made from: SearchState's field lists and types, and the dataset's facets. */
export interface FilterPlanDataset {
  filterableFields: string[];
  facetableFields: string[];
  fieldTypes: Record<string, string>;
  /** Every field's values over the whole dataset (the blank search at the start). */
  facets: Record<string, { key: string; value: number | null }[] | undefined>;
}

const BOOLEAN_KEYS = new Set(['true', 'false', 'null']);
const BOOLEAN_TYPES = new Set(['True', 'False', 'Boolean', 'Bool']);

/**
 * A readable name from a field's name, while the server gives raw ones: `base_total` "Base total",
 * `isLegendary` "Is legendary", `type1` "Type 1", `productID` "Product ID". A dotted name keeps
 * every part ("Lev kat 1"), so two fields never read the same.
 */
export function fieldLabel(field: string): string {
  const words = field
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Za-z])(\d)/g, '$1 $2')
    .split(/[\s_.\-]+/)
    .filter(Boolean)
    // An abbreviation (ID, ISBN) stays as written; every other word in lower case.
    .map(w => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase()));
  const text = words.join(' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The filters a dataset offers, in the order they are shown. */
export function planFilters(dataset: FilterPlanDataset, options: FilterPlanOptions = {}): PlannedFilter[] {
  const { fields, exclude = [], labels, kinds = {}, hierarchy, maxValues = 200, listNumbersUpTo = 20 } = options;
  const usable = new Set(dataset.facetableFields.filter(f => dataset.filterableFields.includes(f)));
  const skip = new Set([...exclude, ...(hierarchy ?? [])]);
  // The start's search may have failed: then nothing is known of the values, and nothing is left
  // out for them.
  const valuesKnown = Object.keys(dataset.facets).length > 0;
  const nameOf = (field: string) =>
    (typeof labels === 'function' ? labels(field) : labels?.[field]) ?? fieldLabel(field);

  const plan = (field: string, chosen: boolean): PlannedFilter | null => {
    const values = dataset.facets[field];
    const keys = (values ?? []).map(v => v.key).filter(k => k !== 'null' && k !== '');
    const type = dataset.fieldTypes[field];
    const numeric = type === 'Number' || (type === undefined && keys.length > 0 && keys.every(k => k.trim() !== '' && Number.isFinite(Number(k))));
    const boolean = BOOLEAN_TYPES.has(type ?? '') || (keys.length > 0 && keys.every(k => BOOLEAN_KEYS.has(k)));
    const kind: Exclude<FilterKind, 'hierarchy'> = kinds[field]
      ?? (boolean ? 'toggle' : numeric && !(valuesKnown && keys.length <= listNumbersUpTo) ? 'range' : 'values');
    const entry: PlannedFilter = { field, kind, label: nameOf(field), valueCount: valuesKnown ? keys.length : undefined };
    if (chosen || !valuesKnown) return entry;
    // Left out unless asked for: a field the dataset never holds, one that holds one value only
    // (nothing to choose), and text with too many values to list (an id, a title).
    if (keys.length === 0) return null;
    if (kind === 'toggle') return keys.includes('true') && keys.includes('false') ? entry : null;
    if (keys.length < 2) return null;
    if (kind === 'values' && !numeric && keys.length > maxValues) return null;
    return entry;
  };

  const out: PlannedFilter[] = [];
  if (hierarchy && hierarchy.length > 0 && hierarchy.every(f => usable.has(f))) {
    out.push({ field: hierarchy[0], levels: [...hierarchy], kind: 'hierarchy', label: (typeof labels === 'function' ? labels(hierarchy[0]) : labels?.[hierarchy[0]]) ?? 'Categories' });
  }
  if (fields) {
    for (const field of fields) {
      if (!usable.has(field) || skip.has(field)) continue;
      const entry = plan(field, true);
      if (entry) out.push(entry);
    }
  } else {
    for (const field of dataset.facetableFields) {
      if (!usable.has(field) || skip.has(field)) continue;
      const entry = plan(field, false);
      if (entry) out.push(entry);
    }
  }
  return out;
}
