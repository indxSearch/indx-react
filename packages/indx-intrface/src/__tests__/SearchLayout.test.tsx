import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SearchProvider } from '../context/SearchContext';
import { SearchLayout } from '../components/SearchLayout';
import { SearchResults } from '../components/SearchResults';

// SearchLayout (26 Nov 2026): the recipes' arrangement, micro's panel, and the fold on a narrow width.

let width = 1200;
class SizedObserver {
  constructor(private cb: ResizeObserverCallback) {}
  observe() { this.cb([{ contentRect: { width } } as ResizeObserverEntry], this as unknown as ResizeObserver); }
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = SizedObserver as unknown as typeof ResizeObserver;
afterEach(() => { width = 1200; });

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="test-token" allowEmptySearch>
    {children}
  </SearchProvider>
);
const results = <SearchResults>{item => <div>{String(item.title)}</div>}</SearchResults>;
const filters = <div>the filter panels</div>;
const before = (a: HTMLElement, b: HTMLElement) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe('SearchLayout', () => {
  it('component: the filters on the right of the results; page: on the left, with the title', async () => {
    const { unmount } = render(<SearchLayout results={results} filters={filters} />, { wrapper });
    const list = await screen.findByText('Shoe A');
    expect(before(list, screen.getByText('the filter panels'))).toBe(true);
    expect(document.querySelector('[data-recipe="component"]')).not.toBeNull();
    unmount();

    render(<SearchLayout recipe="page" title="Shoes" results={results} filters={filters} />, { wrapper });
    const pageList = await screen.findByText('Shoe A');
    expect(before(screen.getByText('the filter panels'), pageList)).toBe(true);
    expect(screen.getByText('Shoes')).toBeTruthy();
  });

  it('micro: no panel until something is typed; See all hands over the query; Escape closes it', async () => {
    let all: string | null = null;
    render(<SearchLayout recipe="micro" results={results} onAllResults={q => { all = q; }} />, { wrapper });
    const input = await screen.findByRole('textbox');
    expect(screen.queryByRole('region', { name: 'Search results' })).toBeNull();

    fireEvent.change(input, { target: { value: 'shoe' } });
    await screen.findByRole('region', { name: 'Search results' });
    fireEvent.click(await screen.findByRole('button', { name: /See all results for "shoe"/ }));
    expect(all).toBe('shoe');

    fireEvent.change(input, { target: { value: 'shoes' } });
    await screen.findByRole('region', { name: 'Search results' });
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Search results' })).toBeNull());
  });

  it('narrow: the filters fold behind a Filters button', async () => {
    width = 500;
    render(<SearchLayout results={results} filters={filters} />, { wrapper });
    const button = await screen.findByRole('button', { name: /Filters/ });
    expect(screen.queryByText('the filter panels')).toBeNull();
    fireEvent.click(button);
    expect(screen.getByText('the filter panels')).toBeTruthy();
  });
});
