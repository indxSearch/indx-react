// The rule of panels that show when they apply (30 Nov 2026), from facet counts and the count alone.
import { describe, expect, it } from 'vitest';
import { appliesOf, arriving } from '../core/panelsApply';

const v = (...pairs: [string, number][]) => pairs.map(([key, value]) => ({ key, value }));

describe('appliesOf', () => {
  it('a field of one value per record: its counts summed over the records', () => {
    expect(appliesOf(v(['40', 4], ['42', 4]), 20, false)).toEqual({ coverage: 0.4, splits: true });
  });

  it('a list field counts a record once per value, so its largest value is taken: too low, never too high', () => {
    // Ten shoes, each in sizes 40 to 42: summed would be 30 of 20 records.
    const a = appliesOf(v(['40', 10], ['41', 10], ['42', 10]), 20, true);
    expect(a.coverage).toBe(0.5);
    expect(a.splits).toBe(true);
  });

  it('one value nearly everywhere does not split; nothing, or no records, applies not at all', () => {
    expect(appliesOf(v(['EU', 99], ['US', 1]), 100, false).splits).toBe(false);
    expect(appliesOf([], 100, false)).toEqual({ coverage: 0, splits: false });
    expect(appliesOf(v(['a', 3]), 0, false)).toEqual({ coverage: 0, splits: false });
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
