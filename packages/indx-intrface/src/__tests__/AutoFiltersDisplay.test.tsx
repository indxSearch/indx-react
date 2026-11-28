// How AutoFilters draws each filter (28 Nov 2026): a range as three layers (histogram, slider,
// inputs), a list of values by control, shown, preserve, search and counts. The panels are stood in
// for, so what is checked is what AutoFilters asks of them, and who wins: the page's setting for the
// field, the owner's, the page's for the kind, the defaults.
import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { SearchContext } from '../context/SearchContext';
import type { PlannedFilter } from '../core';

const drawn: Record<string, Record<string, unknown>> = {};
const stand = (name: string) => (props: Record<string, unknown>) => {
  drawn[String(props.field ?? (props.fields as string[])[0])] = { panel: name, ...props };
  return null;
};
vi.mock('../components/RangeFilterPanel', () => ({ RangeFilterPanel: stand('range') }));
vi.mock('../components/ValueFilterPanel', () => ({ ValueFilterPanel: stand('values') }));
vi.mock('../components/BucketFilterPanel', () => ({ BucketFilterPanel: stand('buckets') }));
vi.mock('../components/HierarchicalFilterPanel', () => ({ HierarchicalFilterPanel: stand('hierarchy') }));

const { AutoFilters } = await import('../components/AutoFilters');

// The owner's filters, as GET filter-setup gives them.
const OWNER: PlannedFilter[] = [
  { field: 'price', kind: 'range', label: 'Price' },
  { field: 'year', kind: 'range', label: 'Year', display: { histogram: true } },
  { field: 'colour', kind: 'values', label: 'Colour', display: { control: 'radio', shown: 5, counts: false } },
  { field: 'brand', kind: 'values', label: 'Brand' },
  { field: 'size', kind: 'buttons', label: 'Size' },
  { field: 'weight', kind: 'buckets', label: 'Weight', edges: [0, 1, 5, 10], display: { control: 'radio' }, startCollapsed: true },
];

function show(props: React.ComponentProps<typeof AutoFilters> = {}) {
  const ctx = {
    state: { filterableFields: [], facetableFields: [], fieldTypes: {} },
    datasetFacets: {}, datasetFilterPlan: OWNER, isFetchingInitial: false, authError: undefined,
  } as any;
  render(<SearchContext.Provider value={ctx}><AutoFilters {...props} /></SearchContext.Provider>);
}

describe('AutoFilters draws each filter as set', () => {
  beforeEach(() => { for (const k of Object.keys(drawn)) delete drawn[k]; });

  it('a range is the slider and the inputs by default, the histogram only when asked', () => {
    show();
    expect(drawn.price).toMatchObject({ control: 'slider', showHistogram: false, showInputs: true });
    expect(drawn.year).toMatchObject({ control: 'slider', showHistogram: true, showInputs: true });
  });

  it('a range is the inputs alone without the slider, and never neither, nor a histogram without a slider', () => {
    show({ display: { price: { slider: false, inputs: false, histogram: true }, year: { inputs: false } } });
    expect(drawn.price).toMatchObject({ control: 'input', showHistogram: false, showInputs: true });
    expect(drawn.year).toMatchObject({ control: 'slider', showHistogram: true, showInputs: false });
  });

  it('a list of values by its control, shown, preserve, search and counts', () => {
    show({ valueDisplay: { preserve: true, search: false } });
    expect(drawn.brand).toMatchObject({ control: 'checkbox', layout: 'list', limit: 10, preserveBlankFacetState: true, searchable: false, showCount: true });
    // The owner's radio, five shown and no counts, over the page's settings for every list.
    expect(drawn.colour).toMatchObject({ control: 'radio', limit: 5, showCount: false, preserveBlankFacetState: true });
    // The owner's buttons kind: a list of values drawn as buttons, in a grid.
    expect(drawn.size).toMatchObject({ panel: 'values', control: 'button', layout: 'grid' });
  });

  it('the page\'s setting for a field wins over the owner\'s', () => {
    show({ display: { colour: { control: 'checkboxes', counts: true }, year: { histogram: false } } });
    expect(drawn.colour).toMatchObject({ control: 'checkbox', limit: 5, showCount: true });
    expect(drawn.year).toMatchObject({ showHistogram: false });
  });

  it('buckets by their control, and the owner\'s fold', () => {
    show();
    expect(drawn.weight).toMatchObject({ panel: 'buckets', control: 'radio', startCollapsed: true });
    expect(drawn.price).toMatchObject({ startCollapsed: false });
  });

  it('rangeControl, kept for older pages: input is the inputs alone, slider no longer adds a histogram', () => {
    show({ rangeControl: 'input' });
    expect(drawn.price).toMatchObject({ control: 'input', showHistogram: false });
    show({ rangeControl: 'slider' });
    expect(drawn.price).toMatchObject({ control: 'slider', showHistogram: false, showInputs: true });
  });
});
