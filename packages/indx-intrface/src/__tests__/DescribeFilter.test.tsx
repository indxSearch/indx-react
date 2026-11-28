// A filter panel names its field for ActiveFiltersPanel through the context's describeFilter
// (useDescribeFilter). A context that makes a new describeFilter on every render, as the components
// viewer's mock did, made every filter panel re-render without end (28 Nov 2026): the effect depended
// on the function, and its cleanup and its set each changed the descriptions.
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { SearchContext } from '../context/SearchContext';
import { useDescribeFilter } from '../hooks/useDescribeFilter';

function Panel({ field, label }: { field: string; label: string }) {
  useDescribeFilter(field, { label });
  return null;
}

// Holds the descriptions as state and hands out a new describeFilter on every render.
function UnstableContext({ children, onRender }: { children: React.ReactNode; onRender: () => void }) {
  const [descriptions, setDescriptions] = React.useState<Record<string, unknown>>({});
  onRender();
  const describeFilter = (field: string, description: unknown) =>
    setDescriptions(prev => {
      const next = { ...prev };
      if (description) next[field] = description; else delete next[field];
      return next;
    });
  const ctx = { state: { filterDescriptions: descriptions }, describeFilter } as any;
  return <SearchContext.Provider value={ctx}>{children}</SearchContext.Provider>;
}

describe('useDescribeFilter', () => {
  it('settles when the context makes a new describeFilter on every render', () => {
    let renders = 0;
    render(<UnstableContext onRender={() => renders++}><Panel field="type" label="Type" /></UnstableContext>);
    // The first render and the one the description causes, not a loop React stops at its limit.
    expect(renders).toBeLessThan(5);
  });

  it('describes again when the description changes, and takes it back when the panel goes', () => {
    const seen: Array<[string, unknown]> = [];
    const ctx = (fn: typeof seen) => ({ state: {}, describeFilter: (f: string, d: unknown) => fn.push([f, d]) }) as any;
    const { rerender, unmount } = render(<SearchContext.Provider value={ctx(seen)}><Panel field="type" label="Type" /></SearchContext.Provider>);
    rerender(<SearchContext.Provider value={ctx(seen)}><Panel field="type" label="Kind" /></SearchContext.Provider>);
    unmount();
    expect(seen).toEqual([['type', { label: 'Type' }], ['type', undefined], ['type', { label: 'Kind' }], ['type', undefined]]);
  });
});
