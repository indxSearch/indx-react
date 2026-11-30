// Filter panels that show when they apply (30 Nov 2026): the rule, with no React. A panel marked
// "when it applies" arrives when a good share of the results have a value in its field and the field
// splits them: shoe size on an empty search of a shop of many kinds of things is noise, and after
// "Nike" it is a third of the results. Read from the search's own facet counts and its count, never
// from the records on the page, which are a page and not the results. Nothing is hidden: a panel that
// arrived stays where it landed (the mockup at indx-react-ui-mockups /smart-panels).

/** Arrives when at least this share of the results have a value in the field, unless a panel's
 *  display says otherwise (`appliesFrom`, a percentage). */
export const APPLIES_FROM = 0.3;
/** Or when its field is at least this many times as common in the results as in the whole dataset
 *  (`jumpFrom`; 0 turns the jump off): a sparse field the search has narrowed into. Measured on a bike
 *  shop's feed (30 Nov 2026), where specifications are listed by one product in five even where they
 *  belong: the share alone brought one panel in fifteen searches, the jump the right ones (cleat mount
 *  for shoes, TPI for tyres, chainline and BCD for cranksets) and nothing for a brand or for helmets. */
export const JUMP_FROM = 3;
/** The jump counts only from this share of the results, and this many records with a value. */
export const JUMP_LEAST_SHARE = 0.05;
export const JUMP_LEAST_RECORDS = 10;
/** No use filtering by a field one value holds at least this share of. */
export const ONE_VALUE_FROM = 0.95;

export interface Applies {
  /** The share of the results with a value in the field, 0 to 1. */
  coverage: number;
  /** How many records of the results have a value (for a list field, at least this many). */
  records?: number;
  /** At least two values, none of them nearly everywhere. */
  splits: boolean;
}

/**
 * How a field applies to a search, from its facet counts and the records the facets were counted
 * over. A field of one value per record has as many records with a value as its counts sum to; a
 * field that holds a list counts a record once per value, so its largest value is taken instead, a
 * share that can only be too low: a panel arrives a little late, never wrongly.
 */
export function appliesOf(facet: { key: string; value: number | null }[] | undefined, total: number, isList: boolean): Applies {
  const counts = (facet ?? []).filter(f => f.key !== 'null' && f.key !== '' && (f.value ?? 0) > 0).map(f => f.value as number);
  if (total <= 0 || counts.length === 0) return { coverage: 0, splits: false, records: 0 };
  const largest = Math.max(...counts);
  const withValue = isList ? largest : counts.reduce((a, b) => a + b, 0);
  const coverage = Math.min(1, withValue / total);
  const splits = counts.length >= 2 && largest / (isList ? total : withValue) < ONE_VALUE_FROM;
  return { coverage, splits, records: withValue };
}

/** When a panel applies: from this share of the results (0 to 1), or from this jump over the field's
 *  share of the whole dataset (`base`, 0 to 1; a jump of 0 is off). */
export interface AppliesRule { from: number; jump: number; base?: number }

/** Whether it applies: it splits the results, and either a good share of them have it, or it is far
 *  more common in them than in the whole dataset, in enough of them to count. */
export function applies(a: Applies, rule: AppliesRule | number = APPLIES_FROM): boolean {
  const r: AppliesRule = typeof rule === 'number' ? { from: rule, jump: 0 } : rule;
  if (!a.splits) return false;
  if (a.coverage >= r.from) return true;
  return r.jump > 0 && (r.base ?? 0) > 0 && a.coverage >= JUMP_LEAST_SHARE && (a.records ?? 0) >= JUMP_LEAST_RECORDS
    && a.coverage / r.base! >= r.jump;
}

/**
 * The panels that arrive now: the candidates (in the column's own order) that apply and have not
 * arrived, the most covered first, the column's order on a tie. They go after the ones already there.
 */
export function arriving(candidates: string[], arrived: string[], measure: (field: string) => Applies,
  rule: (field: string) => AppliesRule | number = () => APPLIES_FROM): string[] {
  return candidates
    .filter(f => !arrived.includes(f))
    .map((f, i) => ({ f, i, a: measure(f) }))
    .filter(x => applies(x.a, rule(x.f)))
    .sort((x, y) => y.a.coverage - x.a.coverage || x.i - y.i)
    .map(x => x.f);
}
