// The histogram and near filters (30 Nov 2026). The histogram's levels are made from the numbers (50
// years, 5, 1), a click on a bar filters to it with a range filter and zooms into it, and its counts
// come from a search without its own range. The near filter sends the server's position filter, from a
// place or from where the browser says the visitor is, and is kept when the text changes.
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, act, fireEvent } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { HistogramFilterPanel } from '../neutral/HistogramFilterPanel';
import { HistogramFilterPanel as IndxHistogram } from '../components/HistogramFilterPanel';
import { NearFilterPanel } from '../neutral/NearFilterPanel';
import { NearFilterPanel as IndxNear } from '../components/NearFilterPanel';
import { barsOf, pathFor, wholeSpan, unitOf } from '../core/histogram';
import { distanceKm, formatDistance } from '../core/geo';
import { server } from './mocks/server';

const DS = 'http://localhost/api/teams/team/datasets/test';
// Years 1700 to 2026, a few records each, more after 1950.
const YEARS = Array.from({ length: 327 }, (_, i) => 1700 + i).map(y => ({ key: String(y), value: y >= 1950 ? 5 : 1 }));
const searches: any[] = [];
const ranges: any[] = [];
const positions: any[] = [];
let ctx: ReturnType<typeof useSearchContext>;
function Grab() { ctx = useSearchContext(); return null; }

beforeEach(() => {
  searches.length = 0; ranges.length = 0; positions.length = 0;
  server.use(
    http.get(`${DS}/fields/filterable`, () => HttpResponse.json(['year', 'location.latitude', 'location.longitude'])),
    http.get(`${DS}/fields/facetable`, () => HttpResponse.json(['year'])),
    http.get(`${DS}/fields/configuration`, () => HttpResponse.json([
      { fieldName: 'year', fieldType: 'Number', isArray: false, filterable: true, facetable: true },
      { fieldName: 'location.latitude', fieldType: 'Number', isArray: false, filterable: true },
      { fieldName: 'location.longitude', fieldType: 'Number', isArray: false, filterable: true },
    ])),
    http.post(`${DS}/search`, async ({ request }) => {
      const body = await request.json() as any;
      searches.push(body);
      // Counted under the year's own range, only that range's years; without it, all of them.
      const held = body.filter?.hashString?.includes('range:year');
      const years = held ? YEARS.filter(y => Number(y.key) >= 1950 && Number(y.key) <= 1999) : YEARS;
      return HttpResponse.json({ records: [], documents: [], facets: { year: years }, count: 10, isFallback: false });
    }),
    http.post(`${DS}/filters/range`, async ({ request }) => {
      const body = await request.json() as any;
      ranges.push(body);
      return HttpResponse.json({ hashString: `range:${body.fieldName}:${body.lowerLimit}-${body.upperLimit}` });
    }),
    http.post(`${DS}/filters/position`, async ({ request }) => {
      const body = await request.json() as any;
      positions.push(body);
      return HttpResponse.json({ hashString: `near:${body.fieldName}` });
    }),
  );
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('the histogram levels', () => {
  it('cuts the field into round steps of at most ten bars, and finds its way back to a range', () => {
    const values = YEARS.map(y => [Number(y.key), y.value] as [number, number]);
    const whole = wholeSpan(1700, 2026, 1);
    expect(whole).toEqual({ from: 1700, to: 2026 });
    const top = barsOf(values, whole, 1);
    expect(top.map(b => b.from)).toEqual([1700, 1750, 1800, 1850, 1900, 1950, 2000]);
    expect(top[5]).toMatchObject({ from: 1950, to: 1999, count: 250 });
    expect(barsOf(values, { from: 1950, to: 1999 }, 1).map(b => b.from)).toEqual([1950, 1955, 1960, 1965, 1970, 1975, 1980, 1985, 1990, 1995]);
    expect(pathFor(whole, { from: 1980, to: 1984 }, 1)).toEqual([{ from: 1950, to: 1999 }, { from: 1980, to: 1984 }]);
    // A typed range that is no bar lands on the tightest bar around it.
    expect(pathFor(whole, { from: 1953, to: 1961 }, 1)).toEqual([{ from: 1950, to: 1999 }]);
    expect(unitOf([1, 2.5, 3.25])).toBe(0.01);
  });
});

describe('HistogramFilterPanel', () => {
  for (const [look, Panel] of [['neutral', HistogramFilterPanel], ['indx', IndxHistogram]] as const) {
    it(`${look}: a click filters to the bar and zooms into it, counted without its own range`, async () => {
      render(
        <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch>
          <Grab /><Panel field="year" label="Year" />
        </SearchProvider>,
      );
      fireEvent.click(await screen.findByRole('button', { name: /^1950–1999/ }));
      await waitFor(() => expect(ranges.some(r => r.fieldName === 'year' && r.lowerLimit === 1950 && r.upperLimit === 1999)).toBe(true));
      // The level below: five-year bars, with the trail back up.
      expect(await screen.findByRole('button', { name: /^1980–1984/ })).toBeTruthy();
      expect(screen.getByRole('navigation', { name: 'Year: levels' }).textContent).toContain('1950–1999');
      // Beside the filtered search, one counted without the year's range.
      await waitFor(() => expect(searches.some(b => b.enableFacets && !b.filter)).toBe(true));
      // All goes back to the top and takes the filter away.
      fireEvent.click(screen.getByRole('button', { name: 'All' }));
      await waitFor(() => expect(ctx.state.rangeFilters.year).toBeUndefined());
      expect(await screen.findByRole('button', { name: /^1700–1749/ })).toBeTruthy();
    });
  }
});

describe('NearFilterPanel', () => {
  const OSLO = { label: 'Oslo', latitude: 59.9139, longitude: 10.7522 };
  for (const [look, Panel] of [['neutral', NearFilterPanel], ['indx', IndxNear]] as const) {
    it(`${look}: a place and a distance send the position filter, kept when the text changes`, async () => {
      render(
        <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch>
          <Grab /><Panel field="location" label="Near" places={[OSLO]} myLocation={false} />
        </SearchProvider>,
      );
      fireEvent.click(await screen.findByRole('button', { name: 'Oslo' }));
      await waitFor(() => expect(positions.at(-1)).toEqual({ fieldName: 'location', latitude: 59.9139, longitude: 10.7522, withinMeter: 5000 }));
      fireEvent.click(screen.getByRole('button', { name: '10 km' }));
      await waitFor(() => expect(positions.at(-1).withinMeter).toBe(10000));
      expect(screen.getByText('Within 10 km of Oslo')).toBeTruthy();
      act(() => { ctx.setQuery('bike'); });
      await waitFor(() => expect(searches.at(-1)?.text).toBe('bike'));
      expect(ctx.state.positionFilters?.location?.meters).toBe(10000);
      fireEvent.click(screen.getByRole('button', { name: 'Anywhere' }));
      await waitFor(() => expect(ctx.state.positionFilters?.location).toBeUndefined());
    });
  }

  it('near me asks the browser where the visitor is, only when clicked', async () => {
    const getCurrentPosition = vi.fn((ok: PositionCallback) => ok({ coords: { latitude: 60.39, longitude: 5.32 } } as GeolocationPosition));
    vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition } });
    render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch>
        <Grab /><NearFilterPanel field="location" label="Near" />
      </SearchProvider>,
    );
    const button = await screen.findByRole('button', { name: 'Near me' });
    expect(getCurrentPosition).not.toHaveBeenCalled();
    fireEvent.click(button);
    await waitFor(() => expect(positions.at(-1)).toMatchObject({ latitude: 60.39, longitude: 5.32, withinMeter: 5000 }));
    expect(screen.getByText('Within 5 km of you')).toBeTruthy();
  });

  it('a field without its two numbers filterable says so', async () => {
    render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch>
        <NearFilterPanel field="shop" label="Near" />
      </SearchProvider>,
    );
    expect((await screen.findByText(/not Filterable/)).textContent).toContain('shop.latitude');
  });

  it('measures and words a distance', () => {
    expect(Math.round(distanceKm({ latitude: 59.9139, longitude: 10.7522 }, { latitude: 60.3913, longitude: 5.3221 }))).toBe(305);
    expect([0.31, 2.43, 18.4].map(formatDistance)).toEqual(['300 m', '2.4 km', '18 km']);
  });
});
