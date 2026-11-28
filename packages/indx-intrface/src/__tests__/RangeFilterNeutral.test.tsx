// The neutral range filter (27 Nov 2026): what its behaviour shares with Indx's look is useRangeFilter's,
// held by RangeFilterPanel.test.tsx through a stubbed systm slider. Here what is the neutral look's own:
// UI SDK's real slider, each thumb named and moved by the keyboard to a filter, the Min and Max boxes,
// the histogram's bars, and a field with one value.
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { checkPattern } from '@ui-sdk/core/testing';
import { SearchContext } from '../context/SearchContext';
import { RangeFilterPanel } from '../neutral/RangeFilterPanel';

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
(globalThis as { __UI_SDK_STRICT__?: boolean }).__UI_SDK_STRICT__ = true;

const years = Array.from({ length: 75 }, (_, i) => ({ key: String(1950 + i), value: 1 + (i % 9) }));

function renderPanel(props: Partial<React.ComponentProps<typeof RangeFilterPanel>> = {}, bounds = { min: 1950, max: 2024 }) {
  const setRangeFilter = vi.fn();
  const resetRangeFilter = vi.fn();
  const ctx = {
    state: {
      facets: { year: years }, filterableFields: ['year'], facetableFields: ['year'], rangeFilters: {}, query: '',
      rangeBounds: { year: bounds }, facetStats: { year: bounds }, facetDebounceDelayMillis: 0,
    },
    isFetchingInitial: false, allowEmptySearch: true, authError: undefined,
    setRangeFilter, resetRangeFilter, describeFilter: () => {},
  } as any;
  render(
    <SearchContext.Provider value={ctx}>
      <RangeFilterPanel field="year" label="Release year" control="slider" showHistogram {...props} />
    </SearchContext.Provider>,
  );
  return { setRangeFilter, resetRangeFilter };
}

describe('the neutral range filter', () => {
  it('is a slider of two named thumbs, held to the WAI-ARIA slider pattern', async () => {
    renderPanel();
    // Each thumb is a native range input, so its value is its own.
    const min = screen.getByRole('slider', { name: 'Minimum Release year' }) as HTMLInputElement;
    const max = screen.getByRole('slider', { name: 'Maximum Release year' }) as HTMLInputElement;
    expect(min.value).toBe('1950');
    expect(max.value).toBe('2025'); // the upper thumb at the end of 2024's cell
    await checkPattern(min.closest('[data-slot="slider"]')!, 'slider');
  });

  it('filters when a thumb is moved by the keyboard', async () => {
    const { setRangeFilter } = renderPanel();
    const min = screen.getByRole('slider', { name: 'Minimum Release year' });
    min.focus();
    fireEvent.keyDown(min, { key: 'ArrowRight' });
    fireEvent.keyUp(min, { key: 'ArrowRight' });
    await waitFor(() => expect(setRangeFilter).toHaveBeenLastCalledWith('year', 1951, 2024));
  });

  it('takes Min and Max typed, on Enter', async () => {
    const { setRangeFilter } = renderPanel();
    const min = screen.getByLabelText('Min') as HTMLInputElement;
    fireEvent.change(min, { target: { value: '1990' } });
    fireEvent.keyDown(min, { key: 'Enter' });
    await waitFor(() => expect(setRangeFilter).toHaveBeenLastCalledWith('year', 1990, 2024));
    const max = screen.getByLabelText('Max') as HTMLInputElement;
    fireEvent.change(max, { target: { value: '1999' } });
    fireEvent.blur(max);
    await waitFor(() => expect(setRangeFilter).toHaveBeenLastCalledWith('year', 1990, 1999));
  });

  it('filters to a histogram bar when it is clicked', async () => {
    const { setRangeFilter } = renderPanel();
    const bars = await screen.findAllByTestId('histogram-bar');
    expect(bars.length).toBeGreaterThan(10);
    // The first bar's label says its values: "1950 to <last>: <count>".
    const [, last] = /^1950 to (\d+): \d+$/.exec(bars[0].getAttribute('aria-label')!)!;
    fireEvent.click(bars[0]);
    await waitFor(() => expect(setRangeFilter).toHaveBeenLastCalledWith('year', 1950, Number(last)));
  });

  it('says so, and cannot be moved, when every result has one value', () => {
    renderPanel({}, { min: 2020, max: 2020 });
    expect(screen.getByText(/No adjustable range \(all results have the same value: 2020\)/)).toBeTruthy();
    expect(screen.getByRole('slider', { name: 'Minimum Release year' }).hasAttribute('disabled')).toBe(true);
    expect((screen.getByLabelText('Min') as HTMLInputElement).disabled).toBe(true);
  });

  it('draws the slider without Min and Max when showInputs is off (28 Nov 2026)', () => {
    renderPanel({ showInputs: false });
    expect(screen.getByRole('slider', { name: 'Minimum Release year' })).toBeTruthy();
    expect(screen.queryByLabelText('Min')).toBeNull();
    expect(screen.queryByLabelText('Max')).toBeNull();
  });
});
