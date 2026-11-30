// Filter panels that show when they apply (30 Nov 2026): the rule, with no React. A panel marked
// "when it applies" arrives when a good share of the results have a value in its field and the field
// splits them: shoe size on an empty search of a shop of many kinds of things is noise, and after
// "Nike" it is a third of the results. Read from the search's own facet counts and its count, never
// from the records on the page, which are a page and not the results. Nothing is hidden: a panel that
// arrived stays where it landed (the mockup at indx-react-ui-mockups /smart-panels).

/** Arrives when at least this share of the results have a value in the field, unless a panel's
 *  display says otherwise (`appliesFrom`, a percentage). */
export const APPLIES_FROM = 0.3;
/** No use filtering by a field one value holds at least this share of. */
export const ONE_VALUE_FROM = 0.95;

export interface Applies {
  /** The share of the results with a value in the field, 0 to 1. */
  coverage: number;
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
  if (total <= 0 || counts.length === 0) return { coverage: 0, splits: false };
  const largest = Math.max(...counts);
  const withValue = isList ? largest : counts.reduce((a, b) => a + b, 0);
  const coverage = Math.min(1, withValue / total);
  const splits = counts.length >= 2 && largest / (isList ? total : withValue) < ONE_VALUE_FROM;
  return { coverage, splits };
}

/** Whether it applies, from this share of the results (0 to 1). */
export const applies = (a: Applies, from = APPLIES_FROM) => a.coverage >= from && a.splits;

/**
 * The panels that arrive now: the candidates (in the column's own order) that apply and have not
 * arrived, the most covered first, the column's order on a tie. They go after the ones already there.
 */
export function arriving(candidates: string[], arrived: string[], measure: (field: string) => Applies,
  from: (field: string) => number = () => APPLIES_FROM): string[] {
  return candidates
    .filter(f => !arrived.includes(f))
    .map((f, i) => ({ f, i, a: measure(f) }))
    .filter(x => applies(x.a, from(x.f)))
    .sort((x, y) => y.a.coverage - x.a.coverage || x.i - y.i)
    .map(x => x.f);
}
