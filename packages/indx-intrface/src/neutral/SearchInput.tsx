// The search field in the neutral look, intrface's default (27 Nov 2026): a search input with a quiet
// magnifier, and inside its frame what the search is doing (Search or ask's offer, No results, Nearest,
// the filters in use as a count that opens them, Clear), in the page's font and theme. The filters open
// in UI SDK's popover. Behaviour is useSearchInput's, as in Indx's look (@indxsearch/intrface/indx).
import React from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@ui-sdk/react/popover';
import styles from './neutral.module.css';
import { ActiveFiltersPanel } from './ActiveFiltersPanel';
import { AskOffer } from './AskOffer';
import { useSearchInput, type SearchInputProps } from '../hooks/useSearchInput';
import { useSortInField } from '../hooks/useSortInField';
import type { SortOption } from '../core/sortChoices';

export type { SearchInputProps } from '../hooks/useSearchInput';

export const SearchInput: React.FC<SearchInputProps> = (props) => {
  const { className = '', autoFocus = false, inputSize, showClear = true, showFocus, showStatus = true,
    onAsk, searchOrAsk, askOffer, onClear, onKeyDown, showSort = false, sortOptions, ...rest } = props;
  const m = useSearchInput(props);
  const filters = `${m.filterCount} filter${m.filterCount === 1 ? '' : 's'} active`;

  const field = (
    <div data-slot="search-input" className={`${styles.scope} ${styles.field} ${className}`}>
      <span className={styles.magnifier} aria-hidden="true" />
      <input type="search" data-slot="search-input-field" className={styles.fieldInput} value={m.value}
             onChange={e => m.setValue(e.target.value)} placeholder={m.placeholder} autoFocus={autoFocus}
             onKeyDown={m.onKeyDown} {...rest} />
      {m.chip === 'thinking' && <span data-slot="search-input-thinking" className={styles.tag} aria-live="polite">Thinking…</span>}
      {(m.chip === 'door' || m.chip === 'hint' || m.chip === 'ready') && (
        <button type="button" data-slot="search-input-ask" data-offer={m.chip} title={m.chipTitle} onClick={m.ask}
                className={m.chip === 'ready' ? `${styles.chip} ${styles.askReady}` : m.chip === 'hint' ? styles.more : styles.chip}>
          {m.chipLabel}{m.chip === 'ready' && <kbd className={styles.kbd}>↵</kbd>}
        </button>
      )}
      {showStatus && m.noResults && <span data-slot="search-input-status" className={styles.tag}>No results</span>}
      {showStatus && m.nearest && (
        <span data-slot="search-input-status" className={styles.tag} title="No direct match. Showing the nearest results.">Nearest</span>
      )}
      {showStatus && m.filterCount > 0 && (
        <Popover open={m.filtersOpen} onOpenChange={(open: boolean) => m.setFiltersOpen(open)}>
          <PopoverTrigger data-slot="search-input-filters" className={`${styles.tag} ${styles.tagButton}`}
                          aria-label={`${filters}: show them`} title={filters}>
            {m.filterCount} {m.filterCount === 1 ? 'filter' : 'filters'}
          </PopoverTrigger>
          <PopoverContent align="end" sideOffset={6} aria-label="Active filters" className={`${styles.scope} ${styles.popover}`}>
            <ActiveFiltersPanel />
          </PopoverContent>
        </Popover>
      )}
      {showClear && m.clearable && (
        <button type="button" data-slot="search-input-clear" className={styles.more} onClick={m.clear} aria-label={m.clearLabel}>Clear</button>
      )}
      {/* After Clear, so the order keeps its place at the end when Clear comes and goes. */}
      {showSort && <SortInField options={sortOptions} />}
    </div>
  );

  // The deprecated row under the field: the offer, in the neutral look.
  if (!m.below) return field;
  return (
    <div className={styles.list}>
      {field}
      <div style={{ minHeight: 44, display: 'flex', alignItems: 'center' }}>
        {!m.below.started && <AskOffer searchOrAsk={m.below.searchOrAsk} onAsk={m.ask} />}
      </div>
    </div>
  );
};

/** The order at the field's end, in the neutral look: a quiet button reading what the results are
 *  ordered by, opening Relevance and the choices (29 Nov 2026). */
const SortInField: React.FC<{ options?: SortOption[] }> = ({ options }) => {
  const s = useSortInField(options);
  if (s.status === 'hidden') return null;
  const arrow = s.direction === 'asc' ? ' ↑' : s.direction === 'desc' ? ' ↓' : '';
  const choice = (value: string, label: React.ReactNode, title?: string) => (
    <button type="button" data-slot="search-input-sort-choice" data-chosen={s.value === value || undefined}
            className={styles.sortChoice} title={title} aria-label={title} aria-pressed={s.value === value}
            onClick={() => s.choose(value)}>{label}</button>
  );
  return (
    <Popover open={s.open} onOpenChange={(open: boolean) => s.setOpen(open)}>
      <PopoverTrigger data-slot="search-input-sort" className={styles.more} title="What the results are ordered by"
                      aria-label={`Sorted by ${s.label}${s.direction ? (s.direction === 'asc' ? ', lowest first' : ', highest first') : ''}: change`}>
        {s.label}{arrow}
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={6} aria-label="Sort by" className={`${styles.scope} ${styles.popover} ${styles.sortMenu}`}>
        <div className={styles.sortRow}>{choice('none', 'Relevance')}</div>
        {s.options?.map(o => <div key={o.value} className={styles.sortRow}>{choice(o.value, o.label)}</div>)}
        {s.fields.map(f => (
          <div key={f.field} className={styles.sortRow}>
            <span className={styles.sortField}>{f.label}</span>
            {choice(f.asc, '↑', `Lowest ${f.inText} first`)}
            {choice(f.desc, '↓', `Highest ${f.inText} first`)}
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
};
