// The components draw on a server (29 Nov 2026): a page of intrface's own components, in either look,
// renders to HTML from a server's search with nothing of the browser to hand.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { SearchProvider } from '../context/SearchContext';
import { loadSearchState } from '../core/serverState';
import { SearchInput as NInput } from '../neutral/SearchInput';
import { SearchResults as NResults } from '../neutral/SearchResults';
import { ValueFilterPanel as NValues } from '../neutral/ValueFilterPanel';
import { RangeFilterPanel as NRange } from '../neutral/RangeFilterPanel';
import { SearchPagination as NPages } from '../neutral/SearchPagination';
import { SortByPanel as NSort } from '../neutral/SortByPanel';
import { SearchInput as IInput } from '../components/SearchInput';
import { SearchResults as IResults } from '../components/SearchResults';
import { ValueFilterPanel as IValues } from '../components/ValueFilterPanel';
import { RangeFilterPanel as IRange } from '../components/RangeFilterPanel';
import { SearchPagination as IPages } from '../components/SearchPagination';
import { SortByPanel as ISort } from '../components/SortByPanel';

const neutral = { SearchInput: NInput, SearchResults: NResults, ValueFilterPanel: NValues, RangeFilterPanel: NRange, SearchPagination: NPages, SortByPanel: NSort };
const indx = { SearchInput: IInput, SearchResults: IResults, ValueFilterPanel: IValues, RangeFilterPanel: IRange, SearchPagination: IPages, SortByPanel: ISort };

const OPTIONS = { url: 'http://localhost', team: 'team', dataset: 'test', preAuthenticatedToken: 'test-token' } as const;

describe.each([['neutral', neutral], ['indx', indx]] as const)('%s look', (_look, look) => {
  it('renders a whole search page to HTML', async () => {
    const state = await loadSearchState({ ...OPTIONS, allowEmptySearch: true, route: { query: 'shoe' } });
    const { SearchInput, SearchResults, ValueFilterPanel, RangeFilterPanel, SearchPagination, SortByPanel } = look as any;
    const html = renderToString(
      <SearchProvider {...OPTIONS} allowEmptySearch serverState={state}>
        <SearchInput />
        <ValueFilterPanel field="category" />
        <RangeFilterPanel field="price" />
        <SortByPanel />
        <SearchResults fields={['title']}>{(item: any) => <span>{item.title}</span>}</SearchResults>
        <SearchPagination />
      </SearchProvider>,
    );
    expect(html).toContain('value="shoe"');
    expect(html).toContain('Shoe A');
    expect(html).toContain('running');
  });
});
