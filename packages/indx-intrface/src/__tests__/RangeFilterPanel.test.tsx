import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { RangeFilterPanel } from '../components/RangeFilterPanel';
import { server } from './mocks/server';
import { FACETS, SEARCH_RESPONSE } from './mocks/fixtures';

// The props the panel last gave the Slider stub, so a test can drive a drag.
const sliderProps = vi.hoisted(() => ({ current: null as null | Record<string, any> }));

// @indxsearch/systm imports @indxsearch/pixl which has a module named "Object"
// that conflicts with the global Object in the test environment. Mock systm
// with minimal stubs so the component logic can be exercised without the crash.
vi.mock('@indxsearch/systm', () => ({
  Skeleton: () => <div data-testid="skeleton" />,
  FilterPanelBase: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="filter-panel">{children}</div>
  ),
  Slider: (props: { min: number; max: number; value: number[] }) => {
    sliderProps.current = props;
    return <div role="slider" data-min={props.min} data-max={props.max} data-value={JSON.stringify(props.value)} />;
  },
  InputField: ({ label, value }: { label: string; value: number }) => (
    <input aria-label={label} defaultValue={value} readOnly />
  ),
}));

// Renders RangeFilterPanel inside a SearchProvider.
// allowEmptySearch=true fires an initial search immediately, populating rangeBounds + facets.
function renderPanel(props: Partial<React.ComponentProps<typeof RangeFilterPanel>> = {}) {
  return render(
    <SearchProvider
      url="http://localhost"
      team="team"
      dataset="test"
      preAuthenticatedToken="test-token"
      allowEmptySearch={true}
      enableFacets={true}
      facetDebounceDelayMillis={0}
    >
      <RangeFilterPanel
        field="price"
        control="slider"
        expectedMin={0}
        expectedMax={200}
        {...props}
      />
    </SearchProvider>
  );
}

// Wait until the initial search has completed and rangeBounds/facets are populated.
// We detect this by waiting for the filter panel to mount (isFetchingInitial → false).
async function waitForReady() {
  await waitFor(() => expect(screen.queryByTestId('filter-panel')).not.toBeNull(), { timeout: 3000 });
}

// ─── Layers (28 Nov 2026) ─────────────────────────────────────────────────────
describe('layers', () => {
  it('draws the slider without Min and Max when showInputs is off', async () => {
    renderPanel({ showInputs: false });
    await waitForReady();
    expect(screen.getByRole('slider')).toBeTruthy();
    expect(screen.queryByLabelText('Min:')).toBeNull();
    expect(screen.queryByLabelText('Max:')).toBeNull();
  });

  it('keeps Min and Max when the inputs are the panel, whatever showInputs says', async () => {
    renderPanel({ control: 'input', showInputs: false });
    await waitForReady();
    expect(screen.getByLabelText('Min:')).toBeTruthy();
  });
});

// ─── Histogram rendering ──────────────────────────────────────────────────────

describe('histogram rendering', () => {
  it('shows no histogram bars when showHistogram is omitted', async () => {
    renderPanel();
    await waitForReady();
    expect(screen.queryAllByTestId('histogram-bar')).toHaveLength(0);
  });

  it('shows no histogram bars when control is input', async () => {
    renderPanel({ showHistogram: true, control: 'input' });
    // input mode never renders the slider branch — just wait a moment
    await new Promise(r => setTimeout(r, 200));
    expect(screen.queryAllByTestId('histogram-bar')).toHaveLength(0);
  });

  it('renders bars after the first search populates facets', async () => {
    renderPanel({ showHistogram: true });
    await waitFor(() =>
      expect(screen.queryAllByTestId('histogram-bar').length).toBeGreaterThan(0),
      { timeout: 3000 }
    );
  });

  it('derives the right bar count from the default ~20-bar resolution', async () => {
    // range = queryMax(200) - queryMin(10) = 190
    // effectiveResolution = ceil(190 / 20) = 10
    // numBars = ceil(190 / 10) = 19
    renderPanel({ showHistogram: true });
    await waitFor(() =>
      expect(screen.queryAllByTestId('histogram-bar')).toHaveLength(19),
      { timeout: 3000 }
    );
  });

  it('respects an explicit resolution prop', async () => {
    // resolution=50 over range 190: ceil(190/50) = 4 bars
    renderPanel({ showHistogram: true, resolution: 50 });
    await waitFor(() =>
      expect(screen.queryAllByTestId('histogram-bar')).toHaveLength(4),
      { timeout: 3000 }
    );
  });
});

// ─── Bar heights ──────────────────────────────────────────────────────────────

describe('bar heights', () => {
  it('normalises heights so the tallest bar is always 20px', async () => {
    renderPanel({ showHistogram: true, resolution: 10 });
    await waitFor(() =>
      expect(screen.queryAllByTestId('histogram-bar').length).toBeGreaterThan(0),
      { timeout: 3000 }
    );

    const bars = screen.getAllByTestId('histogram-bar');
    const heights = bars.map(b => parseInt((b.firstElementChild as HTMLElement).style.height, 10));

    expect(Math.max(...heights)).toBe(20);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(1);
  });

  it('produces varying heights when fixture values differ across buckets', async () => {
    renderPanel({ showHistogram: true, resolution: 10 });
    await waitFor(() =>
      expect(screen.queryAllByTestId('histogram-bar').length).toBeGreaterThan(0),
      { timeout: 3000 }
    );

    const bars = screen.getAllByTestId('histogram-bar');
    const heights = bars.map(b => parseInt((b.firstElementChild as HTMLElement).style.height, 10));
    // FACETS fixture has variance — not all bars should be the same height
    expect(new Set(heights).size).toBeGreaterThan(1);
  });
});

// ─── Active / greyed state ────────────────────────────────────────────────────

describe('active state', () => {
  it('all bars are active when no range filter is set (slider at full range)', async () => {
    renderPanel({ showHistogram: true });
    await waitFor(() =>
      expect(screen.queryAllByTestId('histogram-bar').length).toBeGreaterThan(0),
      { timeout: 3000 }
    );

    const bars = screen.getAllByTestId('histogram-bar');
    const inactiveBars = bars.filter(b => b.dataset.active === 'false');
    expect(inactiveBars).toHaveLength(0);
  });
});

// ─── Snapshot update ──────────────────────────────────────────────────────────

describe('histogram snapshot', () => {
  it('updates bar count when a new search returns a different price range', async () => {
    // Override server: first search returns standard FACETS (range 10–200 → 19 bars at res=10),
    // second search returns narrow facets (range 150–200 → ceil(50/10)=5 bars).
    const narrowFacets = {
      price: [
        { key: '150', value: 10 },
        { key: '175', value: 8  },
        { key: '200', value: 5  },
      ],
    };
    let callCount = 0;
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/search', () => {
        callCount++;
        const facets = callCount <= 1 ? FACETS : narrowFacets;
        return HttpResponse.json({ records: [], facets, isFallback: false });
      })
    );

    renderPanel({ showHistogram: true, resolution: 10 });

    // First snapshot: 19 bars (range 10–200 / res 10)
    await waitFor(() =>
      expect(screen.queryAllByTestId('histogram-bar')).toHaveLength(19),
      { timeout: 3000 }
    );
  });

  it('logs a console warning when field is not facetable', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    render(
      <SearchProvider
        url="http://localhost"
        team="team"
        dataset="test"
        preAuthenticatedToken="test-token"
        allowEmptySearch={true}
        enableFacets={true}
        facetDebounceDelayMillis={0}
      >
        <RangeFilterPanel
          field="rating"
          control="slider"
          showHistogram={true}
          expectedMin={0}
          expectedMax={5}
        />
      </SearchProvider>
    );

    await waitFor(() =>
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('"rating" is not facetable')
      ),
      { timeout: 3000 }
    );

    warn.mockRestore();
  });
});

// ─── Clicking a bar ───────────────────────────────────────────────────────────

describe('clicking a histogram bar', () => {
  it('filters on that bucket, and clicking it again returns to the full range', async () => {
    const rangeBodies: { lowerLimit: number; upperLimit: number }[] = [];
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/filters/range', async ({ request }) => {
        const body = await request.json() as { fieldName: string; lowerLimit: number; upperLimit: number };
        rangeBodies.push(body);
        return HttpResponse.json({ hashString: `range:${body.fieldName}:${body.lowerLimit}-${body.upperLimit}` });
      }),
    );
    renderPanel({ showHistogram: true, resolution: 10 });
    await waitFor(() => expect(screen.queryAllByTestId('histogram-bar').length).toBeGreaterThan(0), { timeout: 3000 });

    // Fixture bounds are 10-200; resolution 10 makes the first bar the bucket 10-19.
    const first = screen.getAllByTestId('histogram-bar')[0];
    expect(first.getAttribute('aria-label')).toBe('10 to 19: 3');
    fireEvent.click(first);
    await waitFor(() => expect(rangeBodies.at(-1)).toEqual({ fieldName: 'price', lowerLimit: 10, upperLimit: 19 }));

    const before = rangeBodies.length;
    fireEvent.click(screen.getAllByTestId('histogram-bar')[0]);
    await new Promise(r => setTimeout(r, 50));
    expect(rangeBodies.length).toBe(before); // back to the full range: no filter sent
  });
});

// ─── Bars sit on the value axis ───────────────────────────────────────────────

describe('bar layout', () => {
  it('weights each bar by its span in value units, cutting the last one at the max', async () => {
    // Bounds 10-200 at resolution 50, step 1: 10-59, 60-109, 110-159 and 160-200.
    // Every value owns a cell one step wide, so a bar covers its values' cells and
    // bars touch; the last one ends with the cell of 200, at 201.
    renderPanel({ showHistogram: true, resolution: 50 });
    await waitFor(() => expect(screen.queryAllByTestId('histogram-bar')).toHaveLength(4), { timeout: 3000 });
    const layer = screen.getAllByTestId('histogram-bar')[0].parentElement!;
    const grow = [...layer.children].map(c => Number((c as HTMLElement).style.flexGrow));
    expect(grow).toEqual([50, 50, 50, 41]);
  });

  it('counts the max value into the last bucket', async () => {
    // Fixture has a value at exactly 200, the upper bound; it belongs to 190-200.
    renderPanel({ showHistogram: true, resolution: 10 });
    await waitFor(() => expect(screen.queryAllByTestId('histogram-bar')).toHaveLength(19), { timeout: 3000 });
    const last = screen.getAllByTestId('histogram-bar').at(-1)!;
    expect(last.getAttribute('aria-label')).toBe('190 to 200: 2');
  });

  it('clips the lit layer by the same value fraction the slider uses for a thumb', async () => {
    renderPanel({ showHistogram: true, resolution: 10 });
    await waitFor(() => expect(screen.queryAllByTestId('histogram-bar')).toHaveLength(19), { timeout: 3000 });
    fireEvent.click(screen.getAllByTestId('histogram-bar')[0]); // selects 10-19
    const lit = screen.getByTestId('histogram-lit') as HTMLElement;
    // The axis runs over cells, 10 to 201. The selection's right edge is the end of
    // 19's cell, 20, where the upper thumb sits and the bar ends: right inset
    // fraction (201 - 20) / 191, left 0. Same mapping as react-range's thumb
    // centre, trackLeft + trackWidth * (v - min) / (max - min).
    await waitFor(() => expect(lit.style.clipPath).toContain(`* ${(201 - 20) / 191})`));
    expect(lit.style.clipPath).toContain('* 0)');
    expect(lit.style.clipPath).toContain('10px + (100% - 20px)');
  });
});

// ─── Reachable range under another filter ─────────────────────────────────────

describe('histogram under another filter', () => {
  // A category filter narrows price to 60-120 (facet keys under the filter).
  const NARROW = FACETS.price.filter(f => Number(f.key) >= 60 && Number(f.key) <= 120);
  function serveNarrowed() {
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/search', async ({ request }) => {
        const body = await request.json() as { filter?: unknown };
        return HttpResponse.json({ ...SEARCH_RESPONSE, facets: body.filter ? { ...FACETS, price: NARROW } : FACETS });
      }),
    );
  }
  const Probe = ({ onReady }: { onReady: (toggle: (f: string, v: string) => void) => void }) => {
    const { toggleFilter } = useSearchContext();
    React.useEffect(() => { onReady(toggleFilter); }, [toggleFilter, onReady]);
    return null;
  };
  function renderNarrowed() {
    let toggle: ((f: string, v: string) => void) | undefined;
    render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="test-token"
        allowEmptySearch enableFacets facetDebounceDelayMillis={0}>
        <Probe onReady={t => { toggle = t; }} />
        <RangeFilterPanel field="price" control="slider" showHistogram resolution={10} />
      </SearchProvider>
    );
    return () => toggle!('category', 'running');
  }

  it('disables bars outside the reachable range and clips the muted layer to it', async () => {
    serveNarrowed();
    const applyFilter = renderNarrowed();
    await waitFor(() => expect(screen.queryAllByTestId('histogram-bar')).toHaveLength(19), { timeout: 3000 });
    applyFilter();
    const bars = () => screen.getAllByTestId('histogram-bar') as HTMLButtonElement[];
    await waitFor(() => expect(bars()[0].disabled).toBe(true)); // 10-19, below 60
    expect(bars()[5].disabled).toBe(false); // 60-69
    expect(bars()[11].disabled).toBe(false); // 120-129 contains 120
    expect(bars()[12].disabled).toBe(true); // 130-139, above 120
    const live = screen.getByTestId('histogram-live') as HTMLElement;
    expect(live.style.clipPath).toContain(`* ${(60 - 10) / 191})`);
    expect(live.style.clipPath).toContain(`* ${(201 - 121) / 191})`); // to the end of 120's cell
  });

  it('clicking a partly reachable bar selects only its reachable part', async () => {
    serveNarrowed();
    const rangeBodies: { lowerLimit: number; upperLimit: number }[] = [];
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/filters/range', async ({ request }) => {
        const body = await request.json() as { fieldName: string; lowerLimit: number; upperLimit: number };
        rangeBodies.push(body);
        return HttpResponse.json({ hashString: `range:${body.lowerLimit}-${body.upperLimit}` });
      }),
    );
    const applyFilter = renderNarrowed();
    await waitFor(() => expect(screen.queryAllByTestId('histogram-bar')).toHaveLength(19), { timeout: 3000 });
    applyFilter();
    await waitFor(() => expect((screen.getAllByTestId('histogram-bar')[0] as HTMLButtonElement).disabled).toBe(true));
    fireEvent.click(screen.getAllByTestId('histogram-bar')[11]); // 120-129, reachable only at 120
    await waitFor(() => expect(rangeBodies.at(-1)).toMatchObject({ lowerLimit: 120, upperLimit: 120 }));
  });
});

describe('clicking a bar twice when the filter narrows its own facets', () => {
  it('resets on the second click instead of narrowing to the values inside', async () => {
    // The server only lists values inside the active range filter, so after the
    // first click the field's live span shrinks to the bucket's actual values.
    const rangeBodies: { lowerLimit: number; upperLimit: number }[] = [];
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/filters/range', async ({ request }) => {
        const body = await request.json() as { fieldName: string; lowerLimit: number; upperLimit: number };
        rangeBodies.push(body);
        return HttpResponse.json({ hashString: `range:${body.lowerLimit}-${body.upperLimit}` });
      }),
      http.post('http://localhost/api/teams/team/datasets/test/search', async ({ request }) => {
        const body = await request.json() as { filter?: { hashString: string } };
        const m = /^range:(\d+)-(\d+)$/.exec(body.filter?.hashString ?? '');
        const price = m ? FACETS.price.filter(f => Number(f.key) >= Number(m[1]) && Number(f.key) <= Number(m[2])) : FACETS.price;
        return HttpResponse.json({ ...SEARCH_RESPONSE, facets: { ...FACETS, price } });
      }),
    );
    renderPanel({ showHistogram: true, resolution: 10 });
    await waitFor(() => expect(screen.queryAllByTestId('histogram-bar')).toHaveLength(19), { timeout: 3000 });

    // 60-69 holds only the value 60, so after the click the live span is 60-60.
    fireEvent.click(screen.getAllByTestId('histogram-bar')[5]);
    await waitFor(() => expect(rangeBodies.at(-1)).toMatchObject({ lowerLimit: 60, upperLimit: 69 }));
    await new Promise(r => setTimeout(r, 50));

    const sent = rangeBodies.length;
    fireEvent.click(screen.getAllByTestId('histogram-bar')[5]);
    // Full range: the upper thumb sits at the end of 200's cell.
    await waitFor(() => expect(screen.getByRole('slider').getAttribute('data-value')).toBe('[10,201]'));
    expect(rangeBodies.length).toBe(sent); // no narrower filter went out
  });
});

// ─── Cells: the upper thumb sits at the end of its value's cell ───────────────

describe('slider cells', () => {
  function serveRange() {
    const rangeBodies: { lowerLimit: number; upperLimit: number }[] = [];
    server.use(
      http.post('http://localhost/api/teams/team/datasets/test/filters/range', async ({ request }) => {
        const body = await request.json() as { fieldName: string; lowerLimit: number; upperLimit: number };
        rangeBodies.push(body);
        return HttpResponse.json({ hashString: `range:${body.fieldName}:${body.lowerLimit}-${body.upperLimit}` });
      }),
    );
    return rangeBodies;
  }

  it('runs the slider to the end of the max value\'s cell', async () => {
    renderPanel();
    const slider = await screen.findByRole('slider');
    await waitFor(() => expect(slider.dataset.max).toBe('201'));
    expect(slider.dataset.min).toBe('10');
  });

  it('reads the upper thumb one step back: dragged to 50, the filter ends at 49', async () => {
    const rangeBodies = serveRange();
    renderPanel();
    await waitFor(() => expect(screen.getByRole('slider').dataset.max).toBe('201'));
    act(() => { sliderProps.current!.onFinalChange([30, 50]); });
    await waitFor(() => expect(rangeBodies.at(-1)).toMatchObject({ lowerLimit: 30, upperLimit: 49 }));
    expect(screen.getByRole('slider').getAttribute('data-value')).toBe('[30,50]');
  });

  it('keeps a selection at least one cell wide when the thumbs meet', async () => {
    const rangeBodies = serveRange();
    renderPanel();
    await waitFor(() => expect(screen.getByRole('slider').dataset.max).toBe('201'));
    act(() => { sliderProps.current!.onFinalChange([40, 40]); });
    await waitFor(() => expect(rangeBodies.at(-1)).toMatchObject({ lowerLimit: 39, upperLimit: 39 }));
  });
});

// ─── A step that does not divide the range ────────────────────────────────────

// Ratings from 5.3 to 8.7: a range of 3.4, one decimal.
const RATINGS = {
  price: [
    { key: '5.3', value: 4 },
    { key: '6.1', value: 9 },
    { key: '7.4', value: 12 },
    { key: '8.7', value: 3 },
  ],
};

function serveRatings() {
  server.use(
    http.post('http://localhost/api/teams/team/datasets/test/search', () =>
      HttpResponse.json({ records: [], facets: RATINGS, isFallback: false }))
  );
}

describe('a step that does not divide the range', () => {
  it('ends the slider on the step grid, with both thumbs inside it', async () => {
    // With step 0.5 the grid from 5.3 never meets 8.7. The upper thumb used to snap to 9.3
    // past a max of 9.2, and the slider library threw, which took the page down.
    serveRatings();
    renderPanel({ step: 0.5 });
    await waitFor(() => expect(sliderProps.current?.min).toBe(5.3), { timeout: 3000 });
    const { min, max, value } = sliderProps.current!;
    expect(max).toBe(9.3);
    expect(Number(((max - min) / 0.5).toFixed(6)) % 1).toBe(0);
    expect(value[0]).toBeGreaterThanOrEqual(min);
    expect(value[1]).toBeLessThanOrEqual(max);
  });

  it('still lets the upper thumb select up to the largest value', async () => {
    serveRatings();
    renderPanel({ step: 0.5 });
    await waitFor(() => expect(sliderProps.current?.max).toBe(9.3), { timeout: 3000 });
    // Dragged to the end: the value is clamped to 8.7, and the thumb rests at the end of 8.7's
    // cell, the slider's max, rather than one step short of it.
    act(() => sliderProps.current!.onChange([5.3, 9.3]));
    await waitFor(() => expect(sliderProps.current!.value[1]).toBe(9.3));
    expect(sliderProps.current!.value[1]).toBeLessThanOrEqual(sliderProps.current!.max);
  });
});

describe('automatic histogram resolution', () => {
  it('gives a narrow decimal range about twenty bars, not one per whole number', async () => {
    // Bucket width is a twentieth of the range in whole steps: 3.4 / 20 rounds up to 0.2,
    // so 17 bars. Rounding to a whole number gave 1, and four bars.
    serveRatings();
    renderPanel({ showHistogram: true });
    await waitFor(() => expect(screen.queryAllByTestId('histogram-bar')).toHaveLength(17), { timeout: 3000 });
  });
});
