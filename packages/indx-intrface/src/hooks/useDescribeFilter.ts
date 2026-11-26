// A filter panel says how it names its field's filters while it is shown, so ActiveFiltersPanel's
// chips read "Type: water" and "Under 50", not "type1: water" and "0-49" (26 Nov 2026).
import { useEffect } from 'react';
import { useSearchContext } from '../context/SearchContext';
import type { FilterDescription } from '../core/types';

export function useDescribeFilter(fields: string | string[], description: FilterDescription): void {
  const { describeFilter } = useSearchContext();
  // By value: a panel builds its description anew on every render.
  const key = JSON.stringify([fields, description]);
  useEffect(() => {
    // A context of a page's own (a mock) may have no describeFilter.
    if (!describeFilter) return;
    const [list, said] = JSON.parse(key) as [string | string[], FilterDescription];
    const all = Array.isArray(list) ? list : [list];
    for (const field of all) describeFilter(field, said);
    return () => { for (const field of all) describeFilter(field, undefined); };
  }, [key, describeFilter]);
}
