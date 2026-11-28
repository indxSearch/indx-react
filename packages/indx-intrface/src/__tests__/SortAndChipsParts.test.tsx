// The sort menu and the active filters as parts (27 Nov 2026): the sort's radios are a radio group of one
// tab stop, and an agent sorts and takes filters away through the neutral components themselves, with no
// Agent* wrapper around them: each part is a UI SDK primitive.
import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { checkPattern } from '@ui-sdk/core/testing';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { SearchAgent, useSearchAgent, type SearchAgentBridge } from '../agent';
import { SortByPanel } from '../neutral/SortByPanel';
import { ActiveFiltersPanel } from '../neutral/ActiveFiltersPanel';
import { server } from './mocks/server';
import { RECORDS } from './mocks/fixtures';

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
(globalThis as { __UI_SDK_STRICT__?: boolean }).__UI_SDK_STRICT__ = true;

const DS = 'http://localhost/api/teams/team/datasets/test';
function serve() {
  server.use(
    http.get(`${DS}/fields/filterable`, () => HttpResponse.json(['colour'])),
    http.get(`${DS}/fields/facetable`, () => HttpResponse.json(['colour'])),
    http.get(`${DS}/fields/sortable`, () => HttpResponse.json(['price', 'year'])),
    http.post(`${DS}/search`, () => HttpResponse.json({ records: RECORDS, facets: { colour: [{ key: 'red', value: 2 }] }, isFallback: false })),
  );
}

const OPTIONS = [
  { field: 'price', ascending: true, label: 'Cheapest first' },
  { field: 'year', ascending: false, label: 'Newest first' },
];

let ctx: ReturnType<typeof useSearchContext>;
function Grab() { ctx = useSearchContext(); return null; }
function AgentProbe({ onBridge }: { onBridge: (b: SearchAgentBridge) => void }) {
  const bridge = useSearchAgent();
  if (bridge) onBridge(bridge);
  return null;
}

function renderPage(node: React.ReactNode) {
  serve();
  let bridge: SearchAgentBridge | null = null;
  render(
    <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="test-token" allowEmptySearch enableFacets facetDebounceDelayMillis={0}>
      <SearchAgent>{node}<Grab /><AgentProbe onBridge={b => { bridge = b; }} /></SearchAgent>
    </SearchProvider>,
  );
  return () => bridge!;
}

afterEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; });
async function asAgent<T>(run: () => Promise<T>): Promise<T> {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false;
  try { return await run(); }
  finally { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; }
}

describe('the sort menu', () => {
  it('as radios is one radio group, held to the WAI-ARIA pattern, and an arrow sorts', async () => {
    renderPage(<SortByPanel control="radio" options={OPTIONS} />);
    const group = await screen.findByRole('radiogroup', { name: 'Sort by' });
    await checkPattern(group, 'radio-group');
    const none = screen.getByRole('radio', { name: 'None' });
    none.focus();
    fireEvent.keyDown(none, { key: 'ArrowDown' });
    await waitFor(() => expect(ctx.state.sortBy).toBe('price'));
    expect(ctx.state.sortAscending).toBe(true);
  });

  it('is sorted by an agent through the component itself', async () => {
    const bridge = renderPage(<SortByPanel options={OPTIONS} />);
    await waitFor(() => expect(bridge().snapshot().find(c => c.label === 'Sort by')?.items?.length).toBe(3));
    const result = await asAgent(() => bridge().act({ steps: [{ ref: 'Sort by', action: 'setValue', args: ['year:desc'] }] }));
    expect(result.ok).toBe(true);
    await waitFor(() => expect(ctx.state.sortBy).toBe('year'));
    expect((screen.getByRole('combobox', { name: 'Sort by' }) as HTMLSelectElement).value).toBe('year:desc');
  });
});

describe('the active filters', () => {
  it('lose a filter to an agent through the component itself', async () => {
    const bridge = renderPage(<ActiveFiltersPanel />);
    await waitFor(() => expect(ctx?.state.facets).toBeTruthy());
    ctx.toggleFilter('colour', 'red');
    await screen.findByRole('button', { name: 'Remove colour: red' });
    await waitFor(() => expect(bridge().snapshot().find(c => c.label === 'Active filters')?.items?.length).toBe(1));
    const result = await asAgent(() => bridge().act({ steps: [{ ref: 'Active filters', action: 'remove', args: ['v:colour:red'] }] }));
    expect(result.ok).toBe(true);
    await waitFor(() => expect(ctx.state.filters.colour ?? []).toEqual([]));
  });
});
