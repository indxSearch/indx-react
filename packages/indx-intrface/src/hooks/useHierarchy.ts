// A category menu as data (27 Nov 2026): HierarchicalFilterPanel's tree, each level's values with their
// counts, the chosen one opened onto its children, Show more per level. Its recipes draw from it, and so
// can a page's own menu.
import { useEffect, useState } from 'react';
import { useSearchContext } from '../context/SearchContext';
import { useDescribeFilter } from './useDescribeFilter';
import { hierarchyPath } from '../core/types';

export interface HierarchicalFilterPanelProps {
  /** The levels from the top, one Filterable and Facetable field each: ['category.lvl0',
   *  'category.lvl1', 'category.lvl2'], or a catalogue's own ['Lev.kat1', 'Lev.kat2', 'Lev.kat3']. */
  fields: string[];
  label?: string;
  /** When a level holds its whole path ("Clothing > Shoes", Algolia's convention), what separates
   *  the parts, so the menu shows only the last. Left out, each level holds its own name. */
  separator?: string;
  /** Values listed per level before "Show more". Default 10. */
  limit?: number;
  /** Order within a level: by count (default) or by name. */
  sortBy?: 'count' | 'name';
  showCount?: boolean;
  collapsible?: boolean;
  startCollapsed?: boolean;
}

/** A category: its value, the name shown, its count, whether it is on the chosen path. */
export interface HierarchyNode {
  key: string;
  name: string;
  count: number | null;
  current: boolean;
  /** A level below it exists. */
  deeper: boolean;
  /** Filters to it; on the chosen one, back up to its parent. */
  choose: () => void;
  /** Its children, when it is chosen and a level below exists. */
  children: HierarchyLevel | null;
}

export interface HierarchyLevel {
  nodes: HierarchyNode[];
  /** How many Show more adds (0: none hidden), and of how many. */
  more: number;
  total: number;
  showMore: () => void;
}

export type HierarchyModel =
  | { status: 'hidden' }
  | { status: 'loading' }
  | { status: 'misconfigured'; field: string; missing: string[] }
  | { status: 'ready'; root: HierarchyLevel };

interface FacetValue { key: string; value: number | null }

export function useHierarchy({ fields, label, separator, limit = 10, sortBy = 'count' }: HierarchicalFilterPanelProps): HierarchyModel {
  const { state, isFetchingInitial, authError, allowEmptySearch, setHierarchy } = useSearchContext();
  const { facets, filterableFields, facetableFields, query } = state;
  useDescribeFilter(fields, { label });
  // How many values each list shows, by its place in the tree; new counts start them all again.
  const [shown, setShown] = useState<Record<string, number>>({});
  useEffect(() => { setShown({}); }, [facets]);

  if (!setHierarchy || fields.length === 0) return { status: 'hidden' };
  if (!allowEmptySearch && !query) return { status: 'hidden' };
  if (authError) return { status: 'hidden' };
  if (isFetchingInitial || !facets) return { status: 'loading' };
  // Every level must filter and count: the first that cannot is named.
  const unready = fields.find(f => !filterableFields.includes(f) || !facetableFields.includes(f));
  if (unready) {
    return { status: 'misconfigured', field: unready, missing: [
      ...(filterableFields.includes(unready) ? [] : ['filterable']),
      ...(facetableFields.includes(unready) ? [] : ['facetable']),
    ] };
  }

  const path = hierarchyPath(state, fields);
  const nameOf = (key: string) => (separator ? key.split(separator).pop()!.trim() : key);
  const valuesAt = (level: number): FacetValue[] => {
    const raw = ((facets?.[fields[level]] ?? []) as FacetValue[])
      .filter(v => v.key != null && v.key !== 'null' && v.key !== '' && (v.value ?? 0) > 0);
    // The chosen value stays in its list whatever the counts say, so it can be left again.
    if (path[level] !== undefined && !raw.some(v => v.key === path[level])) raw.unshift({ key: path[level], value: 0 });
    return sortBy === 'name'
      ? [...raw].sort((a, b) => nameOf(a.key).localeCompare(nameOf(b.key)))
      : [...raw].sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  };
  const choose = (level: number, key: string) =>
    setHierarchy(fields, path[level] === key ? path.slice(0, level) : [...path.slice(0, level), key]);

  const levelAt = (level: number): HierarchyLevel | null => {
    const values = valuesAt(level);
    if (values.length === 0) return null;
    const place = `${level}:${path.slice(0, level).join('\u0001')}`;
    const visible = shown[place] ?? limit;
    const chosen = path[level];
    const deeper = level + 1 < fields.length;
    return {
      nodes: values.filter((v, i) => i < visible || v.key === chosen).map(({ key, value }) => {
        const current = key === chosen;
        return { key, name: nameOf(key), count: value, current, deeper, choose: () => choose(level, key),
          children: current && deeper ? levelAt(level + 1) : null };
      }),
      more: values.length > visible ? Math.min(50, values.length - visible) : 0,
      total: values.length,
      showMore: () => setShown(s => ({ ...s, [place]: visible + 50 })),
    };
  };

  const root = levelAt(0);
  return root ? { status: 'ready', root } : { status: 'hidden' };
}
