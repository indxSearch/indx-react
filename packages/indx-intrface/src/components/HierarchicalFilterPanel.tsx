import React, { useEffect, useState } from 'react';
import { Button, FilterPanelBase } from '@indxsearch/systm';
import { Chevron_down, Chevron_right } from '@indxsearch/pixl';
import styles from './HierarchicalFilterPanel.module.css';
import { useSearchContext } from '../context/SearchContext';
import { useDescribeFilter } from '../hooks/useDescribeFilter';
import { hierarchyPath } from '../core/types';
import { FilterPanelSkeleton } from './FilterPanelSkeleton';
import { FilterPanelNotice } from './FilterPanelNotice';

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

interface FacetValue { key: string; value: number | null }

/**
 * A category menu over level fields, as InstantSearch's hierarchicalMenu: the top level listed, the
 * chosen category opened onto its children, and so on down. Choosing a category filters the search
 * to it; choosing it again goes back to its parent. Every level along the path keeps its siblings
 * with their counts (the search counts each chosen level apart), so the visitor can move sideways.
 * (25 Nov 2026)
 */
export const HierarchicalFilterPanel: React.FC<HierarchicalFilterPanelProps> = ({
  fields,
  label,
  separator,
  limit = 10,
  sortBy = 'count',
  showCount = true,
  collapsible = true,
  startCollapsed = false,
}) => {
  const { state, isFetchingInitial, authError, allowEmptySearch, setHierarchy } = useSearchContext();
  const { facets, filters, filterableFields, facetableFields, query } = state;
  useDescribeFilter(fields, { label });
  // How many values each list shows, by its place in the tree; new counts start them all again.
  const [shown, setShown] = useState<Record<string, number>>({});
  useEffect(() => { setShown({}); }, [facets]);

  if (!setHierarchy || fields.length === 0) return null;
  if (!allowEmptySearch && !query) return null;
  if (authError) return null;
  if (isFetchingInitial || !facets) {
    return <FilterPanelSkeleton title={label} rows={Math.min(limit, 6)} collapsible={collapsible} startCollapsed={startCollapsed} />;
  }
  // Every level must filter and count: the first that cannot is named, as ValueFilterPanel does.
  const unready = fields.find(f => !filterableFields.includes(f) || !facetableFields.includes(f));
  if (unready) {
    const roles = [
      ...(filterableFields.includes(unready) ? [] : ['filterable']),
      ...(facetableFields.includes(unready) ? [] : ['facetable']),
    ];
    return <FilterPanelNotice label={label} field={unready} missing={roles} />;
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

  const renderLevel = (level: number): React.ReactNode => {
    const values = valuesAt(level);
    if (values.length === 0) return null;
    const place = `${level}:${path.slice(0, level).join('\u0001')}`;
    const visible = shown[place] ?? limit;
    const chosen = path[level];
    const listed = values.filter((v, i) => i < visible || v.key === chosen);
    const deeper = level + 1 < fields.length;
    return (
      <ul className={styles.list}>
        {listed.map(({ key, value }) => {
          const current = key === chosen;
          return (
            <li key={key}>
              <Button
                variant="ghost"
                size="micro"
                className={`${styles.row} ${current ? styles.current : ''}`}
                aria-current={current ? 'true' : undefined}
                aria-expanded={deeper ? current : undefined}
                onClick={() => choose(level, key)}
                title={key}
              >
                <span className={styles.chevron} aria-hidden="true">
                  {deeper && (current ? <Chevron_down size={14} color="currentColor" /> : <Chevron_right size={14} color="currentColor" />)}
                </span>
                <span className={styles.name}>{nameOf(key)}</span>
                {showCount && value != null && value > 0 && <span className={styles.count}>{value}</span>}
              </Button>
              {current && deeper && <div className={styles.children}>{renderLevel(level + 1)}</div>}
            </li>
          );
        })}
        {values.length > visible && (
          <li>
            <Button variant="ghost" size="micro" onClick={() => setShown(s => ({ ...s, [place]: visible + 50 }))}>
              {`Show ${Math.min(50, values.length - visible)} more of ${values.length} total`}
            </Button>
          </li>
        )}
      </ul>
    );
  };

  const top = renderLevel(0);
  if (!top) return null;
  return (
    <FilterPanelBase title={label} collapsible={collapsible} collapsed={startCollapsed}>
      <nav aria-label={label ?? 'Categories'}>{top}</nav>
    </FilterPanelBase>
  );
};
