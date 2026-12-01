// The chosen path of a category hierarchy as a trail (1 Dec 2026), as InstantSearch's Breadcrumb: the
// root, then each chosen level; a step goes back up to it, the root clears the hierarchy. The path is the
// filters' (hierarchyPath), so the trail follows HierarchicalFilterPanel, the URL and an agent alike, and
// works without the menu on the page.
import { useSearchContext } from '../context/SearchContext';
import { hierarchyPath } from '../core/types';

export interface BreadcrumbProps {
  /** The hierarchy's level fields from the top, as HierarchicalFilterPanel's `fields`. */
  fields: string[];
  /** When a level holds its whole path ("Clothing > Shoes"), what separates the parts, so a step shows
   *  only the last. As HierarchicalFilterPanel's `separator`. */
  separator?: string;
  /** The first step, which clears the hierarchy. Default "All". */
  rootLabel?: string;
  /** Show the root alone while nothing is chosen, so the trail holds its place. Default false: no trail. */
  showEmpty?: boolean;
  /** The navigation's accessible name. Default "Breadcrumb". */
  label?: string;
}

/** A step of the trail: the root (`level` -1) or a chosen level. */
export interface BreadcrumbStep {
  /** The level's value, or null for the root. */
  key: string | null;
  name: string;
  level: number;
  /** The last step: where the list is now. */
  current: boolean;
  /** Back up to this step: the levels below it cleared. Nothing on the current step. */
  choose: () => void;
}

export function useBreadcrumb({ fields, separator, rootLabel = 'All', showEmpty = false }: BreadcrumbProps): BreadcrumbStep[] {
  const { state, setHierarchy } = useSearchContext();
  if (!setHierarchy || fields.length === 0) return [];
  const path = hierarchyPath(state, fields);
  if (path.length === 0 && !showEmpty) return [];
  const nameOf = (key: string) => (separator ? key.split(separator).pop()!.trim() : key);
  const last = path.length - 1;
  const to = (depth: number) => () => { if (depth !== path.length) setHierarchy(fields, path.slice(0, depth)); };
  return [
    { key: null, name: rootLabel, level: -1, current: last === -1, choose: to(0) },
    ...path.map((key, level) => ({ key, name: nameOf(key), level, current: level === last, choose: to(level + 1) })),
  ];
}
