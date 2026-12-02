import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { SearchProvider } from '../context/SearchContext';
import { ValueFilterPanel as IndxPanel } from '../components/ValueFilterPanel';
import { ValueFilterPanel as NeutralPanel } from '../neutral/ValueFilterPanel';
import { isChecked } from './mocks/checked';
import { server } from './mocks/server';
import { RECORDS } from './mocks/fixtures';

vi.mock('@indxsearch/systm', () => ({
  Skeleton: () => <div data-testid="skeleton" />,
  FilterPanelBase: ({ children }: { children: React.ReactNode }) => <div data-testid="filter-panel">{children}</div>,
  ToggleSwitch: ({ label, checked, disabled, onChange }: any) => (
    <input type="checkbox" role="switch" aria-label={label} checked={checked} disabled={disabled} onChange={() => onChange(!checked)} />
  ),
  Checkbox: ({ label, checked, disabled, onChange }: any) => (
    <input type="checkbox" aria-label={label} checked={checked} disabled={disabled} onChange={() => onChange(!checked)} />
  ),
  Button: ({ children, onClick, disabled }: any) => <button onClick={onClick} disabled={disabled}>{children}</button>,
  RadioButton: ({ label, checked, disabled, onChange }: any) => (
    <input type="radio" aria-label={label} checked={checked} disabled={disabled} onChange={onChange} />
  ),
  SearchField: ({ value, onChange, placeholder }: any) => <input type="search" placeholder={placeholder} value={value} onChange={onChange} />,
}));

const SEARCH = 'http://localhost/api/teams/team/datasets/test/search';
const VALUES = 'http://localhost/api/teams/team/datasets/test/facets/actors/search';
const FIELDS = ['genre', 'actors'];

// A field of tens of thousands of values, and lists with nothing listed before typing (29 Nov 2026):
// an on-demand panel is not counted in the page's searches and asks for its own values, counted in the
// visitor's search; a list with limit 0 is its search field and what is ticked.

const GENRES = [{ key: 'Drama', value: 9 }, { key: 'Comedy', value: 4 }];
const COMMON = [{ value: 'Tom Hanks', count: 12 }, { value: 'Meryl Streep', count: 10 }, { value: 'Denzel Washington', count: 8 }];
const searches: { facetFields?: string[]; filter?: unknown }[] = [];
const lookups: { text: string; rows: number; search?: { text: string; filter?: unknown } }[] = [];

function serve() {
  searches.length = 0; lookups.length = 0;
  server.use(
    http.get('http://localhost/api/teams/team/datasets/test/fields/filterable', () => HttpResponse.json(FIELDS)),
    http.get('http://localhost/api/teams/team/datasets/test/fields/facetable', () => HttpResponse.json(FIELDS)),
    http.post(SEARCH, async ({ request }) => {
      const body = await request.json() as { facetFields?: string[]; filter?: unknown };
      searches.push(body);
      // A search that names its fields gets only those; one that does not gets every field.
      const all = { genre: GENRES, actors: COMMON.map(c => ({ key: c.value, value: c.count })) };
      const facets = body.facetFields ? Object.fromEntries(body.facetFields.map(f => [f, all[f as keyof typeof all]])) : all;
      return HttpResponse.json({ records: RECORDS, facets, isFallback: false });
    }),
    http.post(VALUES, async ({ request }) => {
      const body = await request.json() as { text: string; rows: number; search?: { text: string; filter?: unknown } };
      lookups.push(body);
      const t = body.text.toLowerCase();
      const values = t ? COMMON.filter(c => c.value.toLowerCase().split(' ').some(w => w.startsWith(t))) : COMMON;
      return HttpResponse.json({ values: values.slice(0, body.rows), fallback: false });
    }),
  );
}

const RECIPES = [['indx', IndxPanel], ['neutral', NeutralPanel]] as const;
(globalThis as { __UI_SDK_STRICT__?: boolean }).__UI_SDK_STRICT__ = true;

describe.each(RECIPES)('%s recipe', (_recipe, ValueFilterPanel) => {
  function renderPanel(props: React.ComponentProps<typeof ValueFilterPanel>) {
    return render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="test-token"
        allowEmptySearch enableFacets facetDebounceDelayMillis={0}>
        <ValueFilterPanel {...props} />
      </SearchProvider>
    );
  }

  describe('values on demand', () => {
    it('leaves the field out of the page\'s searches and lists its commonest, counted in the search', async () => {
      serve();
      renderPanel({ field: 'actors', valuesOnDemand: true, limit: 2 });
      expect(await screen.findByLabelText('Tom Hanks')).toBeTruthy();
      expect(screen.getByLabelText('Meryl Streep')).toBeTruthy();
      expect(screen.queryByLabelText('Denzel Washington')).toBeNull();
      await waitFor(() => expect(searches.some(s => s.facetFields?.includes('genre') && !s.facetFields.includes('actors'))).toBe(true));
      const common = lookups.find(l => l.text === '')!;
      expect(common.rows).toBe(2);
      expect(common.search).toBeDefined();
    });

    it('finds what is typed in the search, and keeps what is ticked on top', async () => {
      serve();
      renderPanel({ field: 'actors', valuesOnDemand: true, limit: 2 });
      fireEvent.click(await screen.findByLabelText('Tom Hanks'));
      await waitFor(() => expect(searches.some(s => s.filter)).toBe(true));
      fireEvent.change(screen.getByPlaceholderText('Type to search'), { target: { value: 'den' } });
      expect(await screen.findByLabelText('Denzel Washington')).toBeTruthy();
      expect(isChecked(screen.getByLabelText('Tom Hanks') as HTMLInputElement)).toBe(true);
      const typed = lookups.filter(l => l.text === 'den');
      expect(typed.length).toBeGreaterThan(0);
      expect(typed.every(l => l.search !== undefined)).toBe(true);
    });

    it('lists nothing before typing with limit 0, only its search field', async () => {
      serve();
      renderPanel({ field: 'actors', valuesOnDemand: true, limit: 0 });
      expect(await screen.findByPlaceholderText('Type to search')).toBeTruthy();
      await waitFor(() => expect(searches.length).toBeGreaterThan(0));
      expect(screen.queryByLabelText('Tom Hanks')).toBeNull();
      expect(lookups.some(l => l.text === '')).toBe(false);
    });

    it('asks for nothing while the field is not Facetable: the server would refuse each request', async () => {
      serve();
      server.use(http.get('http://localhost/api/teams/team/datasets/test/fields/facetable', () => HttpResponse.json(['genre'])));
      renderPanel({ field: 'actors', valuesOnDemand: true, limit: 2 });
      await waitFor(() => expect(searches.length).toBeGreaterThan(0));
      await new Promise(r => setTimeout(r, 100));
      expect(lookups).toEqual([]);
    });
  });

  describe('nothing listed before typing', () => {
    it('is the search field and what is ticked, even for a short list', async () => {
      serve();
      renderPanel({ field: 'genre', limit: 0 });
      const box = await screen.findByPlaceholderText('Type to search');
      expect(screen.queryByLabelText('Drama')).toBeNull();
      server.use(http.post('http://localhost/api/teams/team/datasets/test/facets/genre/search', () =>
        HttpResponse.json({ values: [{ value: 'Drama', count: 9 }], fallback: false })));
      fireEvent.change(box, { target: { value: 'dra' } });
      fireEvent.click(await screen.findByLabelText('Drama'));
      fireEvent.change(box, { target: { value: '' } });
      // Ticked, so listed with the box empty.
      await waitFor(() => expect(isChecked(screen.getByLabelText('Drama') as HTMLInputElement)).toBe(true));
      expect(screen.queryByLabelText('Comedy')).toBeNull();
    });
  });
});
