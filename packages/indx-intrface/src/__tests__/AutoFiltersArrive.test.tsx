// Panels that show when they apply (30 Nov 2026): a field few records of the dataset have arrives when
// the results come to have it, at the bottom of the column, the most covered first, and stays where it
// landed; quiet when its field is not in the results; an unfolding one is there folded from the start.
// Typing waits for a pause; a tick does not. The panels are stood in for: what is checked is what
// AutoFilters draws and in which order.
import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, act } from '@testing-library/react';
import { SearchContext } from '../context/SearchContext';
import type { PlannedFilter } from '../core';

const drawn: { field: string; startCollapsed?: boolean }[] = [];
const stand = () => (props: Record<string, unknown>) => {
  drawn.push({ field: String(props.field ?? (props.fields as string[])[0]), startCollapsed: props.startCollapsed as boolean });
  return <div data-field={String(props.field)} />;
};
vi.mock('../components/RangeFilterPanel', () => ({ RangeFilterPanel: stand() }));
vi.mock('../components/ValueFilterPanel', () => ({ ValueFilterPanel: stand() }));
vi.mock('../components/BucketFilterPanel', () => ({ BucketFilterPanel: stand() }));
vi.mock('../components/HierarchicalFilterPanel', () => ({ HierarchicalFilterPanel: stand() }));

const { AutoFilters } = await import('../components/AutoFilters');

const PLAN: PlannedFilter[] = [
  { field: 'category', kind: 'values', label: 'Category' },
  { field: 'brand', kind: 'values', label: 'Brand' },
  { field: 'shoe_size', kind: 'values', label: 'Shoe size' },
  { field: 'clothing_size', kind: 'values', label: 'Size' },
];
const v = (...pairs: [string, number][]) => pairs.map(([key, value]) => ({ key, value }));
// The whole shop: 100 records; shoes and shirts a tenth each, so their sizes are "when it applies".
const DATASET = {
  category: v(['Shoes', 10], ['Shirts', 10], ['Tents', 80]),
  brand: v(['Nike', 20], ['MSR', 80]),
  shoe_size: v(['40', 5], ['42', 5]),
  clothing_size: v(['S', 5], ['M', 5]),
};
const EMPTY = { facets: DATASET, countedTotal: 100, query: '', filters: {} };
// Nike: 20 records, 12 shirts (60%), 8 shoes (40%).
const NIKE = { facets: { ...DATASET, shoe_size: v(['40', 4], ['42', 4]), clothing_size: v(['S', 6], ['M', 6]) }, countedTotal: 20, query: '', filters: { brand: ['Nike'] } };
// Nike shirts: no shoe sizes in them.
const SHIRTS = { facets: { ...DATASET, shoe_size: [], clothing_size: v(['S', 6], ['M', 6]) }, countedTotal: 12, query: '', filters: { brand: ['Nike'], category: ['Shirts'] } };

function ctxOf(s: { facets: object; countedTotal: number; query: string; filters: Record<string, string[]> }) {
  return {
    state: {
      filterableFields: [], facetableFields: [], fieldTypes: {}, listFields: [], totalDocumentCount: 100, results: [],
      isFallback: false, rangeFilters: {}, bucketFilters: {}, ...s,
    },
    datasetFacets: DATASET, datasetFilterPlan: PLAN, isFetchingInitial: false, authError: undefined,
  } as any;
}
const column = () => Array.from(document.querySelectorAll('[data-field], [data-slot="filter-panel-quiet"]'))
  .map(e => e.getAttribute('data-field') ?? `quiet:${e.textContent?.replace('Not in these results', '').trim()}`);

describe('AutoFilters: panels that arrive', () => {
  beforeEach(() => { drawn.length = 0; vi.useRealTimers(); });

  function show(props: React.ComponentProps<typeof AutoFilters> = {}) {
    const r = render(<SearchContext.Provider value={ctxOf(EMPTY)}><AutoFilters {...props} /></SearchContext.Provider>);
    const to = (s: Parameters<typeof ctxOf>[0]) => r.rerender(<SearchContext.Provider value={ctxOf(s)}><AutoFilters {...props} /></SearchContext.Provider>);
    return to;
  }

  it('leaves out a field few records have, and keeps the others in the owner\'s order', () => {
    show();
    expect(column()).toEqual(['category', 'brand']);
  });

  it('brings it in at the bottom when the results come to have it, the most covered first, and keeps it there', () => {
    const to = show();
    act(() => to(NIKE));
    expect(column()).toEqual(['category', 'brand', 'clothing_size', 'shoe_size']);
    // Shirts: the shoe sizes go quiet in their place; nothing moves.
    act(() => to(SHIRTS));
    expect(column()).toEqual(['category', 'brand', 'clothing_size', 'quiet:Shoe size']);
    // Back to all of Nike: the same places.
    act(() => to(NIKE));
    expect(column()).toEqual(['category', 'brand', 'clothing_size', 'shoe_size']);
  });

  it('waits for typing to pause; a tick does not', async () => {
    vi.useFakeTimers();
    const to = show({ settleMs: 300 });
    act(() => to({ ...NIKE, query: 'nike', filters: {} }));
    expect(column()).toEqual(['category', 'brand']);
    await act(async () => { vi.advanceTimersByTime(300); });
    expect(column()).toEqual(['category', 'brand', 'clothing_size', 'shoe_size']);
  });

  it('unfolds in its place: there folded from the start, open when it applies', () => {
    const to = show({ display: { shoe_size: { arrive: 'unfold' } } });
    expect(column()).toEqual(['category', 'brand', 'shoe_size']);
    expect(drawn.filter(d => d.field === 'shoe_size').at(-1)!.startCollapsed).toBe(true);
    act(() => to(NIKE));
    expect(column()).toEqual(['category', 'brand', 'shoe_size', 'clothing_size']);
    expect(drawn.filter(d => d.field === 'shoe_size').at(-1)!.startCollapsed).toBe(false);
  });

  it('arrives from the share the panel says: at 50%, shoe sizes on 40% of Nike wait', () => {
    const to = show({ display: { shoe_size: { appliesFrom: 50 } } });
    act(() => to(NIKE));
    expect(column()).toEqual(['category', 'brand', 'clothing_size']);
  });

  it('is always there when the page or the owner says so', () => {
    show({ display: { shoe_size: { when: 'always' } } });
    expect(column()).toEqual(['category', 'brand', 'shoe_size']);
  });
});
