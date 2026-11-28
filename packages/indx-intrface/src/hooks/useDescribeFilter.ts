// A filter panel says how it names its field's filters while it is shown, so ActiveFiltersPanel's
// chips read "Type: water" and "Under 50", not "type1: water" and "0-49" (26 Nov 2026).
import { useEffect, useRef } from 'react';
import { useSearchContext } from '../context/SearchContext';
import type { FilterDescription } from '../core/types';

export function useDescribeFilter(fields: string | string[], description: FilterDescription): void {
  const { describeFilter } = useSearchContext();
  // By value: a panel builds its description anew on every render.
  const key = JSON.stringify([fields, description]);
  // The context's function by reference, not as a dependency (28 Nov 2026): a context that makes a new
  // one on every render (the components viewer's mock did) reran the effect on every render, and its
  // cleanup and set each changed the descriptions, so the page re-rendered without end.
  const describe = useRef(describeFilter);
  describe.current = describeFilter;
  // A context of a page's own (a mock) may have no describeFilter.
  const canDescribe = describeFilter != null;
  useEffect(() => {
    if (!canDescribe) return;
    const [list, said] = JSON.parse(key) as [string | string[], FilterDescription];
    const all = Array.isArray(list) ? list : [list];
    for (const field of all) describe.current?.(field, said);
    return () => { for (const field of all) describe.current?.(field, undefined); };
  }, [key, canDescribe]);
}
