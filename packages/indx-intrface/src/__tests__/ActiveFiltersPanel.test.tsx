// The chips of the filters in use (26 Nov 2026): named as their panels name them, a bucket by its
// name, a toggle by its field alone, ranges with "to", a row of their own, and Clear all.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from './mocks/server';
import { SearchProvider, useSearchContext, type SearchContextType } from '../context/SearchContext';
import { ActiveFiltersPanel as IndxPanel, type ActiveFiltersPanelProps } from '../components/ActiveFiltersPanel';
import { ActiveFiltersPanel as NeutralPanel } from '../neutral/ActiveFiltersPanel';
import { ValueFilterPanel } from '../components/ValueFilterPanel';
import { BucketFilterPanel } from '../components/BucketFilterPanel';

const DS = 'http://localhost/api/teams/team/datasets/test';

function serve() {
  const fields = ['colour', 'inStock', 'price', 'size'];
  server.use(
    http.get(`${DS}/fields/filterable`, () => HttpResponse.json(fields)),
    http.get(`${DS}/fields/facetable`, () => HttpResponse.json(fields)),
    http.get(`${DS}/fields/configuration`, () => HttpResponse.json([
      { fieldName: 'colour', fieldType: 'String' },
      { fieldName: 'inStock', fieldType: 'Boolean' },
      { fieldName: 'price', fieldType: 'Number' },
      { fieldName: 'size', fieldType: 'Number' },
    ])),
    http.post(`${DS}/search`, () => HttpResponse.json({
      records: [{ documentKey: 1, score: 1 }],
      documents: [{ title: 'One' }],
      facets: {
        colour: [{ key: 'red', value: 3 }, { key: 'blue', value: 2 }],
        inStock: [{ key: 'true', value: 4 }, { key: 'false', value: 1 }],
        price: [{ key: '10', value: 2 }, { key: '80', value: 3 }],
        size: [{ key: '1', value: 2 }, { key: '9', value: 3 }],
      },
      count: 5,
      isFallback: false,
    })),
  );
}

// Both looks pass every test here: one behaviour, two looks (27 Nov 2026).
const RECIPES = [['indx', IndxPanel], ['neutral', NeutralPanel]] as const;
(globalThis as { __UI_SDK_STRICT__?: boolean }).__UI_SDK_STRICT__ = true;

describe.each(RECIPES)('%s recipe', (_recipe, ActiveFiltersPanel) => {
let ctx: SearchContextType;
function Grab() { ctx = useSearchContext(); return null; }

async function renderChips(props: ActiveFiltersPanelProps = {}, panels = true) {
  serve();
  render(
    <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="t" allowEmptySearch>
      <Grab />
      <ActiveFiltersPanel {...props} />
      {panels && <>
        <ValueFilterPanel field="colour" label="Colour" />
        <ValueFilterPanel field="inStock" label="In stock" control="toggle" />
        <BucketFilterPanel field="price" label="Price" buckets={[{ label: 'Under 50', min: 0, max: 49 }, { label: '50 and over', min: 50, max: 1000 }]} />
      </>}
    </SearchProvider>,
  );
  await waitFor(() => expect(ctx.state.results).toHaveLength(1));
}
const chip = (text: string) => screen.getByRole('button', { name: `Remove ${text}` });

describe('ActiveFiltersPanel', () => {
  it('names each chip as its panel names the field, a bucket by its name and a toggle by the field alone', async () => {
    await renderChips();
    act(() => {
      ctx.toggleFilter('colour', 'red');
      ctx.toggleFilter('inStock', 'true');
      ctx.toggleBucketFilter('price', { min: 0, max: 49 });
      ctx.setRangeFilter('size', 2, 8);
    });
    await waitFor(() => expect(chip('Colour: red')).toBeTruthy());
    expect(chip('In stock')).toBeTruthy();
    expect(chip('Price: Under 50')).toBeTruthy();
    // No panel names size: the field's own name, and the range in words.
    expect(chip('size: 2 to 8')).toBeTruthy();

    fireEvent.click(chip('Price: Under 50'));
    await waitFor(() => expect(ctx.state.bucketFilters).toEqual({}));
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Clear all' })).toBeNull());
    expect(ctx.state.filters).toEqual({});
    expect(ctx.state.rangeFilters).toEqual({});
  });

  it('takes names from its labels prop before the panels\', and shows limits where no panel names a bucket', async () => {
    await renderChips({ labels: field => (field === 'colour' ? 'Farge' : undefined) }, false);
    act(() => {
      ctx.toggleFilter('colour', 'red');
      ctx.toggleBucketFilter('price', { min: 0, max: 49 });
    });
    await waitFor(() => expect(chip('Farge: red')).toBeTruthy());
    expect(chip('price: 0 to 49')).toBeTruthy();
  });

  it('a row is the chips alone, without the panel', async () => {
    await renderChips({ layout: 'row', title: 'Filters' }, false);
    act(() => { ctx.toggleFilter('colour', 'blue'); });
    const row = await screen.findByRole('list', { name: 'Filters' });
    expect(within(row).getByRole('button', { name: 'Remove colour: blue' })).toBeTruthy();
    expect(screen.queryByText('Filters', { selector: 'h1,h2,h3,h4,span,div' })).toBeNull();
  });

  it('each panel describes its own field', async () => {
    await renderChips();
    await waitFor(() => expect(ctx.state.filterDescriptions?.colour).toEqual({ label: 'Colour' }));
    expect(ctx.state.filterDescriptions?.inStock).toEqual({ label: 'In stock', toggle: true });
  });
});
});
