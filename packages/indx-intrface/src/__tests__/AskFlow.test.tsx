import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { useSearchOrAsk } from '../hooks/useSearchOrAsk';
import { useAskFlow, type UseAskFlowOptions } from '../hooks/useAskFlow';
import type { AskFilters } from '../hooks/useAsk';
import { server } from './mocks/server';
import { SEARCH_RESPONSE } from './mocks/fixtures';

// useAskFlow: a conversation's life on a search page, as the democenter worked it out (16 Nov 2026).

const DS = 'http://localhost/api/teams/team/datasets/test';

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="test-token" allowEmptySearch enableFacets={false}>
      {children}
    </SearchProvider>
  );
}

function useFlow(options: Omit<UseAskFlowOptions, 'searchOrAsk'> = {}) {
  const ctx = useSearchContext();
  const sor = useSearchOrAsk({ enabled: false });
  const flow = useAskFlow({ searchOrAsk: sor, ...options });
  return { ctx, flow };
}

/** Each search answered with a queryId of its own, as the server mints one. */
function mintQueryIds() {
  let n = 0;
  server.use(http.post(`${DS}/search`, () => HttpResponse.json(SEARCH_RESPONSE, { headers: { 'Indx-Query-Id': `q${++n}` } })));
}

const FILTERS: AskFilters = { filters: [{ field: 'category', value: 'running' }], text: '', found: 3, more: false };
const key = (k: string) => ({ key: k }) as React.KeyboardEvent<HTMLInputElement>;

describe('useAskFlow', () => {
  it('asking turns the page to the answer, and waits until the answer ends when no filters come', () => {
    const { result } = renderHook(() => useFlow(), { wrapper });
    act(() => result.current.flow.ask('which shoes are best for trails'));
    expect(result.current.flow).toMatchObject({ question: 'which shoes are best for trails', run: 1, asked: true, waiting: true, offerShown: false, proactive: false });
    act(() => result.current.flow.panelProps.onStatusChange('answered'));
    expect(result.current.flow).toMatchObject({ asked: true, waiting: false });
  });

  it('after the assistant\'s filters, waits for the page\'s own search to land and settle, with the filters on', async () => {
    mintQueryIds();
    const { result } = renderHook(() => useFlow({ settleMs: 50 }), { wrapper });
    await waitFor(() => expect(result.current.ctx.state.queryId).toBeDefined());
    act(() => result.current.flow.ask('trail shoes'));
    act(() => result.current.flow.panelProps.onFilters(FILTERS));
    expect(result.current.flow.waiting).toBe(true);
    await waitFor(() => expect(result.current.ctx.state.filters.category).toEqual(['running']));
    await waitFor(() => expect(result.current.flow.waiting).toBe(false));
  });

  it('never waits for ever: a search that does not come back shows what there is', async () => {
    // No queryId minted: the page's search never looks new.
    const { result } = renderHook(() => useFlow({ maxWaitMs: { applied: 100 } }), { wrapper });
    act(() => result.current.flow.ask('trail shoes'));
    act(() => result.current.flow.panelProps.onFilters(FILTERS));
    expect(result.current.flow.waiting).toBe(true);
    await waitFor(() => expect(result.current.flow.waiting).toBe(false), { timeout: 1000 });
  });

  it('the picks end the wait: they are the list as soon as they come', () => {
    const { result } = renderHook(() => useFlow(), { wrapper });
    act(() => result.current.flow.ask('find queer movies'));
    act(() => result.current.flow.panelProps.onPicks({ picks: [], search: null } as never));
    expect(result.current.flow.waiting).toBe(false);
  });

  it('typing hands the field back to the search; Enter does not', () => {
    const { result } = renderHook(() => useFlow(), { wrapper });
    act(() => result.current.flow.ask('trail shoes'));
    act(() => result.current.flow.inputProps.onKeyDown(key('Enter')));
    expect(result.current.flow.asked).toBe(true);
    act(() => result.current.flow.inputProps.onKeyDown(key('a')));
    expect(result.current.flow).toMatchObject({ asked: false, waiting: false, question: 'trail shoes' });
  });

  it('a proactive start leaves the page as the visitor has it, and its filters stay in the answer', async () => {
    const { result } = renderHook(() => useFlow(), { wrapper });
    act(() => result.current.flow.ask('which shoes are best for trails', { proactive: true }));
    expect(result.current.flow).toMatchObject({ proactive: true, asked: false, waiting: false });
    act(() => result.current.flow.panelProps.onFilters(FILTERS));
    await new Promise(r => setTimeout(r, 50));
    expect(result.current.ctx.state.filters.category).toBeUndefined();
  });

  it('Clear takes off an order the assistant put on, with the page\'s own start, once', () => {
    const restore = vi.fn();
    const { result } = renderHook(() => useFlow({ restore }), { wrapper });
    act(() => result.current.flow.ask('the longest trail shoes'));
    act(() => result.current.flow.panelProps.onFilters({ ...FILTERS, sort: { field: 'price', descending: true } }));
    act(() => result.current.flow.inputProps.onClear());
    expect(restore).toHaveBeenCalledTimes(1);
    act(() => result.current.flow.inputProps.onClear());
    expect(restore).toHaveBeenCalledTimes(1);
  });

  it('an example goes into the field too; a new conversation goes back to the search', () => {
    const { result } = renderHook(() => useFlow(), { wrapper });
    act(() => result.current.flow.askExample('films about grief'));
    expect(result.current.ctx.state.query).toBe('films about grief');
    expect(result.current.flow).toMatchObject({ question: 'films about grief', asked: true, offerShown: false });
    act(() => result.current.flow.newConversation());
    expect(result.current.flow).toMatchObject({ question: null, asked: false, waiting: false, run: 2 });
  });
});
