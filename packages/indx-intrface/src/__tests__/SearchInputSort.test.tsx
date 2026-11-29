import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SearchProvider, useSearchContext } from '../context/SearchContext';
import { SearchInput as IndxInput } from '../components/SearchInput';
import { SearchInput as NeutralInput } from '../neutral/SearchInput';

// The order at the field's end (29 Nov 2026): a quiet button that says what the results are ordered
// by and opens Relevance and the choices, as the console's search preview. The mock server's
// sortable fields are price and title.

// UI SDK's popover waits for its closing animations; jsdom has none to wait for.
(Element.prototype as any).getAnimations ??= () => [];
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;

let ctx: ReturnType<typeof useSearchContext>;
function Grab() { ctx = useSearchContext(); return null; }

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="test-token" enableFacets={false}>
      <Grab />{children}
    </SearchProvider>
  );
}

// The menu is a top-layer popover; jsdom counts UI SDK's as hidden, so the menu is read with hidden.
const RECIPES = [['indx', IndxInput], ['neutral', NeutralInput]] as const;

describe.each(RECIPES)('%s recipe', (_recipe, SearchInput) => {
  it('has no order unless asked', async () => {
    render(<SearchInput />, { wrapper });
    await waitFor(() => expect(ctx.isFetchingInitial).toBe(false));
    expect(screen.queryByRole('button', { name: /^Sorted by/ })).toBeNull();
  });

  it('reads Relevance, sorts by a field both ways, and back to relevance', async () => {
    render(<SearchInput showSort />, { wrapper });
    fireEvent.click(await screen.findByRole('button', { name: 'Sorted by Relevance: change' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Highest price first', hidden: true }));
    await waitFor(() => expect(ctx.state.sortBy).toBe('price'));
    expect(ctx.state.sortAscending).toBe(false);
    // The menu closes on a choice, and the button says the order.
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Lowest title first', hidden: true })).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Sorted by Price, highest first: change' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Relevance', hidden: true }));
    await waitFor(() => expect(ctx.state.sortBy).toBeFalsy());
  });

  it('names a field as AutoFilters names its panel', async () => {
    render(<SearchInput showSort />, { wrapper });
    fireEvent.click(await screen.findByRole('button', { name: 'Sorted by Relevance: change' }));
    expect(await screen.findByText('Title')).toBeTruthy();
    expect(screen.queryByText('title')).toBeNull();
  });

  it('offers the page\'s own choices by their labels', async () => {
    render(<SearchInput showSort sortOptions={[{ field: 'price', ascending: true, label: 'Cheapest first' }]} />, { wrapper });
    fireEvent.click(await screen.findByRole('button', { name: 'Sorted by Relevance: change' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cheapest first', hidden: true }));
    await waitFor(() => expect(ctx.state.sortBy).toBe('price'));
    expect(await screen.findByRole('button', { name: 'Sorted by Cheapest first: change' })).toBeTruthy();
  });
});
