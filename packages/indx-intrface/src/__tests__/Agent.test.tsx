import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { SearchInput } from '../components/SearchInput';
import { ValueFilterPanel } from '../components/ValueFilterPanel';
import { SortByPanel } from '../components/SortByPanel';
import { SearchResults } from '../components/SearchResults';
import { SearchAgent, useSearchAgent, AgentSearchText, AgentFacet, AgentRange, AgentSort, AgentResults, type SearchAgentBridge, type AgentAllow } from '../agent';
import { server } from './mocks/server';
import { SEARCH_RESPONSE } from './mocks/fixtures';
import { fireEvent } from '@testing-library/react';
import { Input } from '@ui-sdk/react/input';
import { Checkbox, CheckboxGroup } from '@ui-sdk/react/checkbox';
import { useSearchTextBinding, useFacetBinding } from '../hooks/useBindings';

// @indxsearch/intrface/agent (25 Nov 2026): intrface's parts read and operated by an agent through
// UI SDK's bridge, the changes reaching SearchProvider as a person's do.
const DS_BASE = 'http://localhost/api/teams/team/datasets/test';
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;

// UI SDK checks at once that a change took, which React does not do inside testing-library's act():
// the agent's calls run outside it, as in a browser (Notes/intrface-agent-plan-2026-11-25.md).
afterEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; });
async function asAgent<T>(run: () => Promise<T>): Promise<T> {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false;
  try { return await run(); }
  finally { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; }
}

function Probe({ onBridge }: { onBridge: (b: SearchAgentBridge) => void }) {
  const bridge = useSearchAgent();
  const { state } = useSearchContext();
  if (bridge) onBridge(bridge);
  return <pre data-testid="state">{JSON.stringify({ q: state.query, f: state.filters, r: state.rangeFilters, s: state.sortBy ?? null })}</pre>;
}

function renderPage(allow?: AgentAllow, mark = false) {
  let bridge: SearchAgentBridge | null = null;
  render(
    <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="test-token" allowEmptySearch facetDebounceDelayMillis={0}>
      <SearchAgent allow={allow} mark={mark}>
        <AgentSearchText><SearchInput showFocus={false} /></AgentSearchText>
        <AgentFacet field="category" label="Category"><ValueFilterPanel field="category" label="Category" /></AgentFacet>
        <AgentRange field="price" label="Price"><span /></AgentRange>
        <AgentSort><SortByPanel control="select" /></AgentSort>
        <AgentResults title={d => String((d as { title?: string }).title ?? '')}>
          <SearchResults>{item => <div>{String(item.title)}</div>}</SearchResults>
        </AgentResults>
        <Probe onBridge={b => { bridge = b; }} />
      </SearchAgent>
    </SearchProvider>,
  );
  return () => bridge!;
}

const state = () => JSON.parse(screen.getByTestId('state').textContent!);

describe('intrface for agents', () => {
  it('lists the parts as an agent sees them, and sets them through the page', async () => {
    const bridge = renderPage();
    await waitFor(() => expect(bridge().snapshot().find(c => c.label === 'Category')?.items?.length).toBeGreaterThan(0));
    const seen = bridge().snapshot();
    expect(seen.map(c => c.label)).toEqual(expect.arrayContaining(['Search', 'Category', 'Price', 'Sort by', 'Results']));
    expect(seen.find(c => c.label === 'Search')!.actions).toContain('setValue');
    expect(seen.find(c => c.label === 'Category')!.actions).toEqual(expect.arrayContaining(['setValue', 'toggle']));
    const category = seen.find(c => c.label === 'Category')!.items![0].value;

    const result = await asAgent(() => bridge().act({ steps: [
      { ref: 'Search', action: 'setValue', args: ['shoe'] },
      { ref: 'Category', action: 'toggle', args: [category] },
      { ref: 'Price', action: 'setValue', args: [{ min: 20, max: 100 }] },
      { ref: 'Sort by', action: 'setValue', args: ['price'] },
    ] }));
    expect(result.ok, JSON.stringify(result.error)).toBe(true);
    await waitFor(() => expect(state()).toEqual({ q: 'shoe', f: { category: [category] }, r: { price: { min: 20, max: 100 } }, s: 'price' }));
  });

  it('allow refuses a step, and the page stays as it was', async () => {
    const bridge = renderPage(step => step.component !== 'facet');
    await waitFor(() => expect(bridge().snapshot().find(c => c.label === 'Category')?.items?.length).toBeGreaterThan(0));
    const result = await asAgent(() => bridge().act({ steps: [{ ref: 'Category', action: 'setValue', args: [['x']] }] }));
    expect(result.ok).toBe(false);
    expect(state().f).toEqual({});
  });

  it('a pick is reported as a person\'s click is', async () => {
    let selected: unknown = null;
    server.use(http.post(`${DS_BASE}/events/select`, async ({ request }) => {
      selected = await request.json();
      return new HttpResponse(null, { status: 202 });
    }));
    const bridge = renderPage();
    await waitFor(() => expect(bridge().snapshot().find(c => c.label === 'Results')?.items?.length).toBeGreaterThan(0));
    const results = bridge().snapshot().find(c => c.label === 'Results')!;
    expect(results.items![0].label).toBe('Shoe A');
    const result = await asAgent(() => bridge().act({ steps: [{ ref: 'Results', action: 'pick', args: ['1'] }] }));
    expect(result.ok).toBe(true);
    await waitFor(() => expect(selected).toMatchObject({ position: 1 }));
  });

  // Step 4 (Gyldendal's case): a page of UI SDK's own components, wired with intrface's bindings and
  // no Agent wrappers. UI SDK's components are an agent's already; the bindings give them the search.
  it('UI SDK\'s own components, wired with the bindings, search and filter for an agent', async () => {
    function OwnPage({ onBridge }: { onBridge: (b: SearchAgentBridge) => void }) {
      const text = useSearchTextBinding();
      const category = useFacetBinding('category');
      return (
        <>
          <Input aria-label="Search" value={text.value} onValueChange={text.onValueChange} />
          <CheckboxGroup aria-label="Category" value={category.value} onValueChange={category.onValueChange}>
            {category.items.map(i => <label key={i.value}><Checkbox value={i.value} />{i.label}</label>)}
          </CheckboxGroup>
          <Probe onBridge={onBridge} />
        </>
      );
    }
    let bridge: SearchAgentBridge | null = null;
    render(
      <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="test-token" allowEmptySearch>
        <SearchAgent><OwnPage onBridge={b => { bridge = b; }} /></SearchAgent>
      </SearchProvider>,
    );
    await waitFor(() => expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(0));
    const seen = bridge!.snapshot();
    const labels = seen.map(c => `${c.component}:${c.label}`);
    expect(labels).toEqual(expect.arrayContaining(['input:Search']));
    const group = seen.find(c => c.label === 'Category')!;
    expect(group, labels.join(', ')).toBeTruthy();
    const value = screen.getAllByRole('checkbox')[0].closest('label')!.textContent!.split(' (')[0];

    const result = await asAgent(() => bridge!.act({ steps: [
      { ref: 'Search', action: 'setValue', args: ['shoe'] },
      { ref: 'Category', action: 'setValue', args: [[value]] },
    ] }));
    expect(result.ok, JSON.stringify(result.error)).toBe(true);
    await waitFor(() => expect(state()).toMatchObject({ q: 'shoe', f: { category: [value] } }));
  });

  // Marking agents' searches (25 Nov 2026), opt-in: SearchAgent's `mark`.
  function watchSearches() {
    const actors: (string | null)[] = [];
    server.use(http.post(`${DS_BASE}/search`, ({ request }) => {
      const url = new URL(request.url);
      if (url.searchParams.get('session')) actors.push(url.searchParams.get('actor'));
      return HttpResponse.json(SEARCH_RESPONSE);
    }));
    return actors;
  }

  it('with mark, an agent\'s search goes as an agent\'s, a person\'s after it does not', async () => {
    const actors = watchSearches();
    const bridge = renderPage(undefined, true);
    await waitFor(() => expect(bridge().snapshot().some(c => c.label === 'Search')).toBe(true));
    await new Promise(r => setTimeout(r, 50));
    actors.length = 0;

    await asAgent(() => bridge().act({ steps: [{ ref: 'Search', action: 'setValue', args: ['shoe'] }] }));
    await waitFor(() => expect(actors).toContain('agent'));

    actors.length = 0;
    await new Promise(r => setTimeout(r, 1100));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'boot' } });
    await waitFor(() => expect(actors.length).toBeGreaterThan(0));
    await new Promise(r => setTimeout(r, 100));
    expect(actors.every(a => a === null), JSON.stringify(actors)).toBe(true);
  });

  it('without mark, nothing is marked', async () => {
    const actors = watchSearches();
    const bridge = renderPage();
    await waitFor(() => expect(bridge().snapshot().some(c => c.label === 'Search')).toBe(true));
    await asAgent(() => bridge().act({ steps: [{ ref: 'Search', action: 'setValue', args: ['shoe'] }] }));
    await waitFor(() => expect(state().q).toBe('shoe'));
    await new Promise(r => setTimeout(r, 100));
    expect(actors.length).toBeGreaterThan(0);
    expect(actors.every(a => a === null), JSON.stringify(actors)).toBe(true);
  });
});
