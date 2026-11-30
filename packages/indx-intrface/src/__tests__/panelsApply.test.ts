// The rule of panels that show when they apply (30 Nov 2026), from facet counts and the count alone.
import { describe, expect, it } from 'vitest';
import { applies, appliesOf, arriving } from '../core/panelsApply';

const v = (...pairs: [string, number][]) => pairs.map(([key, value]) => ({ key, value }));

describe('appliesOf', () => {
  it('a field of one value per record: its counts summed over the records', () => {
    expect(appliesOf(v(['40', 4], ['42', 4]), 20, false)).toEqual({ coverage: 0.4, splits: true, records: 8 });
  });

  it('a list field counts a record once per value, so its largest value is taken: too low, never too high', () => {
    // Ten shoes, each in sizes 40 to 42: summed would be 30 of 20 records.
    const a = appliesOf(v(['40', 10], ['41', 10], ['42', 10]), 20, true);
    expect(a.coverage).toBe(0.5);
    expect(a.splits).toBe(true);
  });

  it('one value nearly everywhere does not split; nothing, or no records, applies not at all', () => {
    expect(appliesOf(v(['EU', 99], ['US', 1]), 100, false).splits).toBe(false);
    expect(appliesOf([], 100, false)).toEqual({ coverage: 0, splits: false, records: 0 });
    expect(appliesOf(v(['a', 3]), 0, false)).toEqual({ coverage: 0, splits: false, records: 0 });
    expect(appliesOf(v(['null', 50], ['', 10]), 100, false).coverage).toBe(0);
  });
});

describe('arriving', () => {
  it('those that apply and are not here, the most covered first, the column\'s order on a tie', () => {
    const m: Record<string, { coverage: number; splits: boolean }> = {
      a: { coverage: 0.4, splits: true }, b: { coverage: 0.6, splits: true }, c: { coverage: 0.4, splits: true },
      d: { coverage: 0.9, splits: false }, e: { coverage: 0.1, splits: true },
    };
    expect(arriving(['a', 'b', 'c', 'd', 'e'], [], f => m[f])).toEqual(['b', 'a', 'c']);
    expect(arriving(['a', 'b', 'c'], ['b'], f => m[f])).toEqual(['a', 'c']);
  });
});

describe('applies: a share of the results, or a jump over the whole dataset', () => {
  // The bike shop: cleat mounts on 1.6% of the shop, 21% of its shoes (578 of 2 718).
  const shoes = { coverage: 578 / 2718, splits: true, records: 578 };
  it('a sparse field the search narrowed into arrives by its jump, not its share', () => {
    expect(applies(shoes, { from: 0.3, jump: 0 })).toBe(false);
    expect(applies(shoes, { from: 0.3, jump: 3, base: 0.016 })).toBe(true);
  });
  it('a field barely more common than usual does not', () => {
    expect(applies({ coverage: 0.03, splits: true, records: 110 }, { from: 0.3, jump: 3, base: 0.016 })).toBe(false);
  });
  it('the jump counts from 5% of the results and 10 records', () => {
    expect(applies({ coverage: 0.04, splits: true, records: 400 }, { from: 0.3, jump: 3, base: 0.001 })).toBe(false);
    expect(applies({ coverage: 0.5, splits: true, records: 6 }, { from: 0.9, jump: 3, base: 0.01 })).toBe(false);
  });
  it('a good share arrives on its own, and nothing that does not split', () => {
    expect(applies({ coverage: 0.4, splits: true, records: 8 }, { from: 0.3, jump: 0 })).toBe(true);
    expect(applies({ coverage: 0.9, splits: false, records: 900 }, { from: 0.3, jump: 3, base: 0.01 })).toBe(false);
  });
});
