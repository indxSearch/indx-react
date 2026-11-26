import React, { useEffect, useRef, useState } from 'react';
import styles from './ValueFilterPanel.module.css';
import { useSearchContext } from '../context/SearchContext';
import { useDescribeFilter } from '../hooks/useDescribeFilter';
import { Checkbox, Button, ToggleSwitch, RadioButton, FilterPanelBase, SearchField } from '@indxsearch/systm';
import { FilterPanelSkeleton } from './FilterPanelSkeleton';
import { FilterPanelNotice } from './FilterPanelNotice';

export interface ValueFilterPanelProps {
  field: string;
  label?: string;
  preserveBlankFacetState?: boolean; // True if values should still render when facets are empty
  preserveBlankFacetStateOrder?: boolean; // Keep the order of facets that are preserved even if they are empty
  sortFacetsBy?: 'histogram' | 'alphabetical' | 'numeric';
  limit?: number; // Maximum number of items to show before collapsing.
  collapsible?: boolean; // If filter panel should be able to be collapsed
  startCollapsed?: boolean; // If filter should display as collapsed from init
  /**
   * The control each value renders as. `radio` is single-select: a click replaces
   * the selection, and the field's other values keep their counts so the user can
   * switch. `toggle` is for boolean fields.
   */
  control?: 'checkbox' | 'radio' | 'button' | 'toggle';
  /** @deprecated Use `control`. */
  displayType?: 'checkbox' | 'button' | 'toggle';
  layout?: 'list' | 'grid';
  showActivePanel?: boolean; // Tint the panel while it has a selection
  showCount?: boolean; // Show the document count per value
  showNull?: boolean; // If true, include entries with count === null
  /**
   * How several selected values combine. `'all'` (default) requires a document to
   * carry every selected value — right for multi-valued fields such as genres,
   * where each click narrows the results. `'any'` matches documents with at least
   * one of them — use it on scalar fields, where a document can only hold one value
   * and AND would always return nothing.
   */
  match?: 'all' | 'any';
  displayIfEmptyQuery?: boolean;
  /**
   * A search field at the top of the panel, for a field with more values than it lists (actors,
   * authors, brands). What is typed is matched on the server with Indx's own matching, typos and
   * the start of a word included, and the values that match are listed with their counts in the
   * current search, the most first; what is ticked stays at the top. `'auto'` (default) shows it
   * when the field has more values than `limit` and at least 50: a list of nineteen genres is
   * scanned faster than searched.
   */
  searchable?: boolean | 'auto';
  /** The search field's placeholder; default "Type to search". */
  searchPlaceholder?: string;
  displayCondition?: (context: {
    query: string;
    filters: Record<string, string[]>;
    facets: any;
  }) => boolean;
}

/** The values from which `searchable: 'auto'` gives a panel its search field. */
const AUTO_SEARCH_FROM = 50;

export const ValueFilterPanel: React.FC<ValueFilterPanelProps> = ({
  field,
  label,
  preserveBlankFacetState = false,
  preserveBlankFacetStateOrder = false,
  sortFacetsBy = 'histogram',
  limit = 10,
  collapsible = true,
  startCollapsed = false,
  control: controlProp,
  displayType,
  layout = 'list',
  showActivePanel = false,
  showCount = true,
  showNull = false,
  match = 'all',
  displayIfEmptyQuery = true,
  searchable = 'auto',
  searchPlaceholder,
  displayCondition = (_: { query: string; filters: any; facets: any }) => true
}) => {
  const {
    state: { facets, filterableFields, facetableFields, filters, query },
    toggleFilter,
    setValueMatch,
    authError,
    isFetchingInitial,
    allowEmptySearch,
    searchFacetValues
  } = useSearchContext();

  const control = controlProp ?? displayType ?? 'checkbox';
  // A radio can only ever hold one value, so its counts must come from a search
  // that leaves this field out, which is what 'any' buys.
  const effectiveMatch = control === 'radio' ? 'any' : match;
  useEffect(() => {
    setValueMatch(field, effectiveMatch);
  }, [field, effectiveMatch, setValueMatch]);
  useDescribeFilter(field, { label, toggle: control === 'toggle' || undefined });

  const preservedFacetValuesRef = useRef<Record<string, number | null> | null>(null);
  const [visibleCount, setVisibleCount] = useState(limit);

  // Reset visible count when facets change (e.g., new search results or filters applied)
  useEffect(() => {
    setVisibleCount(limit);
  }, [facets?.[field], limit]);

  // The panel's own search field: the server matches with Indx's matching among the values this
  // panel holds for the current search, and the panel shows its own counts; where the context has no
  // facet search (a mock) or the server no route, the values held that contain the text. No debounce:
  // every keystroke asks, and an answer overtaken by a newer one is dropped.
  const [valueText, setValueText] = useState('');
  const [found, setFound] = useState<{ text: string; values: [string, number][]; outside: number; fallback: boolean } | null>(null);
  const asked = useRef(0);
  useEffect(() => {
    const text = valueText.trim();
    if (!text) { setFound(null); return; }
    const id = ++asked.current;
    const held = new Map<string, number>();
    for (const f of (Array.isArray(facets?.[field]) ? facets[field] : []) as any[])
      if (typeof f.key === 'string' && (f.value ?? 0) > 0) held.set(f.key, f.value);
    const among = held.size > 0 && held.size <= 3000 ? Array.from(held.keys()) : undefined;
    (async () => {
      const served = searchFacetValues ? await searchFacetValues(field, text, among ? Math.max(limit, 10) : 100, among) : null;
      if (id !== asked.current) return;
      let values: [string, number][];
      let outside = 0;
      if (served) {
        const here = served.values.filter(v => held.has(v.value));
        values = here.map(v => [v.value, held.get(v.value)!] as [string, number]);
        // Most records first, unless no value held every word: then closest first, as served.
        if (!served.fallback) values.sort((a, b) => b[1] - a[1]);
        outside = served.values.length - here.length;
        // Nothing here: shown at once, then whether records outside this search hold it.
        if (values.length === 0 && among) {
          setFound({ text, values, outside: 0, fallback: false });
          outside = (await searchFacetValues!(field, text, 10))?.values.length ?? 0;
          if (id !== asked.current) return;
        }
      } else {
        const needle = text.toLowerCase();
        values = Array.from(held.entries()).filter(([k]) => k.toLowerCase().includes(needle));
      }
      setFound({ text, values: values.slice(0, Math.max(limit, 10)), outside, fallback: served?.fallback ?? false });
    })();
  }, [valueText, field, limit, searchFacetValues, facets?.[field]]);

  // Don't show if query is empty and allowEmptySearch is false
  if (!allowEmptySearch && !query) {
    return null;
  }

  // Startup failed: no search will run, so the facets never arrive and the field lists are empty.
  // Neither a skeleton that waits forever nor a 'field is misconfigured' message is true; SearchResults
  // explains the failure, once.
  if (authError) return null;

  if (isFetchingInitial || !facets) {
    if (control === 'toggle') {
      return <FilterPanelSkeleton rows={1} collapsible={false} />;
    }
    return (
      <FilterPanelSkeleton
        title={label}
        rows={Math.min(limit, 6)}
        collapsible={collapsible}
        startCollapsed={startCollapsed}
      />
    );
  }

  if (!displayCondition({ query: query ?? "", filters, facets })) {
    return null;
  }

  if (!displayIfEmptyQuery && !query && Object.keys(filters).length < 1 ) {
    return null;
  }

  // 1) Field validation
  if (!filterableFields?.includes(field) || !facetableFields?.includes(field)) {
    const missing: string[] = [];
    if (!filterableFields?.includes(field)) missing.push('filterable');
    if (!facetableFields?.includes(field))   missing.push('facetable');
    return <FilterPanelNotice label={label} field={field} missing={missing} />;
  }

  // 2) Get raw facet values & selected filters
  // A toggle whose filter is on may get no facet entry back at all (every
  // remaining document is 'true', or none are); keep rendering it so it can be
  // switched off again.
  const facetValues = facets?.[field] ?? (control === 'toggle' ? [] : undefined);
  if (!facetValues || !Array.isArray(facetValues)) return null;
  const selectedValues = filters?.[field] ?? [];

  // 3) Optionally preserve blank state
  if (
    preserveBlankFacetState &&
    !preservedFacetValuesRef.current &&
    facetValues.length > 0
  ) {
    preservedFacetValuesRef.current = facetValues.reduce(
      (acc, f: any) => {
        acc[f.key] = f.value;
        return acc;
      },
      {} as Record<string, number | null>
    );
  }

  // 4) Merge counts
  const mergedValuesMap = new Map<string, number | null>();
  if (preserveBlankFacetState && preservedFacetValuesRef.current) {
    Object.keys(preservedFacetValuesRef.current).forEach((key) => {
      mergedValuesMap.set(key, 0);
    });
    facetValues.forEach((f: any) => {
      mergedValuesMap.set(f.key, f.value);
    });
  } else {
    facetValues.forEach((f: any) => {
      mergedValuesMap.set(f.key, f.value);
    });
  }

  // 5) Boolean‐toggle special case + validation.
  // The server only returns facet keys present in the *filtered* result set, so
  // once the toggle is on the response may contain just { true: n } — or nothing
  // at all. A field is treated as boolean when every key it does have is a
  // boolean-ish literal, or when the facet is empty but our own filter is active.
  const BOOLEAN_KEYS = new Set(['true', 'false', 'null']);
  const facetKeys = Array.from(mergedValuesMap.keys());
  const isBooleanFacet =
    control === 'toggle' &&
    ((facetKeys.length > 0 && facetKeys.every(k => BOOLEAN_KEYS.has(k))) ||
      (facetKeys.length === 0 && selectedValues.length > 0));

  // For boolean toggles only: fold the "null" bucket into "false" so the
  // off-state count is "everything that is not true". Checkbox/button panels keep
  // the literal 'null' key so the showNull prop can decide whether to list it.
  if (isBooleanFacet && mergedValuesMap.has('null')) {
    const nullCount = mergedValuesMap.get('null') ?? 0;
    const existingFalseCount = mergedValuesMap.get('false') ?? 0;
    mergedValuesMap.set('false', existingFalseCount + nullCount);
    mergedValuesMap.delete('null');
  }

  if (control === 'toggle' && !isBooleanFacet) {
    // If toggle is requested but facet doesn't have exactly two boolean values,
    // render a disabled toggle instead of an error
    return (
      <FilterPanelBase collapsible={false}>
        <div className={styles.count}>
          <ToggleSwitch
            label={label}
            checked={false}
            onChange={() => {}}
            disabled={true}
          />
        </div>
      </FilterPanelBase>
    );
  }

  if (isBooleanFacet) {
    // Get raw count (could be number or null)
    const rawTrueCount = mergedValuesMap.get('true');
    const trueCount = typeof rawTrueCount === 'number' ? rawTrueCount : null;
    const isOn = selectedValues.includes('true');
    // Disable only when nothing would match — and never while the toggle is on,
    // so the user can always switch an active filter back off.
    const disabled = trueCount === 0 && !isOn;
    // Display just the number if > 0
    const countLabel = showCount && (trueCount ?? 0) > 0 ? `${trueCount}` : '';

    // For boolean facet, the panel should always be non-collapsible
    return (
      <FilterPanelBase collapsible={false}>
        <div className={styles.count}>
          <ToggleSwitch
            label={label}
            checked={isOn}
            onChange={() => toggleFilter(field, 'true')}
            disabled={disabled}
          />{' '}
          {countLabel}
        </div>
      </FilterPanelBase>
    );
  }

  // 6) Build and filter “null” keys
  let allEntries = Array.from(mergedValuesMap.entries());
  if (!showNull) {
    allEntries = allEntries.filter(([key]) => key !== 'null');
  }

  // 7) If there really are no entries to show—and we’re not forcibly preserving blank state—return null
  if (allEntries.length === 0 && !preserveBlankFacetState) {
    return null;
  }

  // 8) Decide ordering:
  if (preserveBlankFacetStateOrder) {
    // → Skip all reordering: keep whatever order came from the search engine.
    //    (So do nothing here—just use `allEntries` as-is.)
  } else if (sortFacetsBy === 'alphabetical') {
    // → Alphabetical‐within‐groups: positive‐count first (A→Z), then zero/null (A→Z)
    const positives = allEntries
      .filter(([, c]) => typeof c === 'number' && c > 0)
      .sort(([a], [b]) => a.localeCompare(b));
    const nonPositives = allEntries
      .filter(([, c]) => c === 0 || c === null)
      .sort(([a], [b]) => a.localeCompare(b));
    allEntries = [...positives, ...nonPositives];
  } else if (sortFacetsBy === 'numeric') {
    // positive counts first (numeric order), then zero/null (numeric order)
    const numericCompare = (keyA: string, keyB: string) => {
      const nA = Number(keyA);
      const nB = Number(keyB);
      const aIsNum = !isNaN(nA);
      const bIsNum = !isNaN(nB);

      if (aIsNum && bIsNum) {
        return nA - nB; // both numeric → numeric comparison
      }
      // otherwise fallback to alphabetical
      return keyA.localeCompare(keyB);
    };

    const positives = allEntries
      .filter(([, c]) => typeof c === 'number' && c > 0)
      .sort(([a], [b]) => numericCompare(a, b));
    const nonPositives = allEntries
      .filter(([, c]) => c === 0 || c === null)
      .sort(([a], [b]) => numericCompare(a, b));
    allEntries = [...positives, ...nonPositives];
  } else {
    // → “Histogram” order (default): positives first in their original order,
    //    then zero/null in original order.
    const positives = allEntries.filter(([, c]) => typeof c === 'number' && c > 0);
    const nonPositives = allEntries.filter(([, c]) => c === 0 || c === null);
    allEntries = [...positives, ...nonPositives];
  }

  // 9) Limit list length

  const shouldCollapse = typeof limit === 'number' && allEntries.length > limit;
  const visibleEntries = shouldCollapse ? allEntries.slice(0, visibleCount) : allEntries;

  // `picked`: the value is in the search field's answer, so a tick is reported as a pick from it.
  const renderControl = (key: string, count: number | null, picked?: { text: string; fallback: boolean }) => {
    const isSelected = selectedValues.includes(key);
    // Only disable when count === 0. If count is null (unknown), keep enabled.
    const disabled = count === 0;
    // For grid layout, show "(n)" within the control
    // const countDisplay = (count ?? 0) > 0 ? ` (${count})` : '';
    const countDisplay = showCount && (count ?? 0) > 0 ? ` (${count})` : '';
    // For list layout, show count as plain number to the right
    // const countNumber = (count ?? 0) > 0 ? count : '';
    const countNumber = showCount && (count ?? 0) > 0 ? count : '';
    const onSelect = () => toggleFilter(field, key, control === 'radio', picked);

    switch (control) {
      case 'button':
        if (layout === 'list') {
          return (
            <div className={styles.count}>
              <Button
                variant={isSelected ? 'primary' : 'secondary'}
                onClick={onSelect}
                disabled={disabled}
                size="micro"
                className={styles.chip}
                title={key}
              >
                <span className={styles.chipLabel}>{key}</span>
              </Button>
              <span className={styles.countValue}>{countNumber}</span>
            </div>
          );
        }
        // grid
        return (
          <Button
            variant={isSelected ? 'primary' : 'secondary'}
            onClick={onSelect}
            disabled={disabled}
            size="micro"
            className={styles.chip}
            title={`${key}${countDisplay}`}
          >
            <span className={styles.chipLabel}>{`${key}${countDisplay}`}</span>
          </Button>
        );

      case 'toggle':
        return (
          <ToggleSwitch
            label={key}
            checked={isSelected}
            onChange={onSelect}
            disabled={disabled}
          />
        );

      case 'radio': {
        const radio = (
          <RadioButton
            id={`${field}-${key}`}
            name={field}
            value={key}
            label={layout === 'grid' ? `${key}${countDisplay}` : key}
            checked={isSelected}
            onChange={onSelect}
            disabled={disabled}
          />
        );
        return layout === 'list'
          ? <div className={styles.count}>{radio}<span className={styles.countValue}>{countNumber}</span></div>
          : radio;
      }

      case 'checkbox':
      default:
        if (layout === 'list') {
          return (
            <div className={styles.count}>
              <Checkbox
                label={key}
                score=""
                checked={isSelected}
                onChange={onSelect}
                disabled={disabled}
              />
              <span className={styles.countValue}>{countNumber}</span>
            </div>
          );
        }
        // grid
        return (
          <Checkbox
            label={key}
            score={countDisplay}
            checked={isSelected}
            onChange={onSelect}
            disabled={disabled}
          />
        );
    }
  };

  // Determine whether to actually collapse based on `collapsible` + `startCollapsed`
  const actualCollapsed = collapsible ? startCollapsed : false;

  // The search field, and while it holds text what it found: the ticked values first, then the rest.
  const showSearch = control !== 'toggle' && (searchable === true || (searchable === 'auto' && allEntries.length > limit && allEntries.length >= AUTO_SEARCH_FROM));
  const typed = showSearch ? valueText.trim() : '';
  // The last answer stays until the next arrives: between keystrokes the list would otherwise
  // jump back to the facet's own values and then to the new answer.
  const answer = typed && found ? found : null;
  const searchEntries: [string, number | null][] | null = answer
    ? [
        ...selectedValues.map(v => [v, mergedValuesMap.get(v) ?? null] as [string, number | null]),
        ...answer.values.filter(([v]) => !selectedValues.includes(v)),
      ]
    : null;
  const nf = new Intl.NumberFormat('en');
  const searchField = showSearch && (
    <div className={styles.search}>
      <SearchField
        inputSize="micro"
        value={valueText}
        onChange={e => setValueText(e.target.value)}
        // An empty search builds the field's index on the server, so the first letter does not wait.
        onFocus={() => { void searchFacetValues?.(field, '', 1); }}
        placeholder={searchPlaceholder ?? 'Type to search'}
        aria-label={`Search ${label ?? field}`}
      />
    </div>
  );

  if (searchEntries) {
    return (
      <FilterPanelBase
        title={label}
        collapsible={collapsible}
        collapsed={actualCollapsed}
        className={showActivePanel && selectedValues.length > 0 ? styles.active : undefined}
      >
        {searchField}
        {searchEntries.length === 0 ? (
          <p className={styles.searchNote}>
            {`Nothing in these results matches "${answer!.text}".`}
            {answer!.outside > 0 && ` ${answer!.outside >= 10 ? 'More' : nf.format(answer!.outside)} ${answer!.outside === 1 ? 'matches' : 'match'} outside them.`}
          </p>
        ) : (
          <ul className={layout === 'grid' ? styles.grid : styles.list} style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {searchEntries.map(([key, count]) => <li key={key}>{renderControl(key, count, { text: answer!.text, fallback: answer!.fallback })}</li>)}
          </ul>
        )}
      </FilterPanelBase>
    );
  }

  return (
    <FilterPanelBase
      title={label}
      collapsible={collapsible}
      collapsed={actualCollapsed}
      className={showActivePanel && selectedValues.length > 0 ? styles.active : undefined}
    >
      {searchField}
      <ul
        className={layout === 'grid' ? styles.grid : styles.list}
        style={{ listStyle: 'none', padding: 0, margin: 0 }}
      >
        {visibleEntries.map(([key, count]) => (
          <li key={key}>{renderControl(key, count)}</li>
        ))}
        {shouldCollapse && visibleCount < allEntries.length && (() => {
          const remaining = allEntries.length - visibleCount;
          const toShow = Math.min(50, remaining);
          return (
            <li className={styles.toggleItem}>
              <Button
                variant="ghost"
                size="micro"
                onClick={() => setVisibleCount((prev) => prev + 50)}
              >
                {`Show ${toShow} more of ${allEntries.length} total`}
              </Button>
            </li>
          );
        })()}
      </ul>
    </FilterPanelBase>
  );
};
