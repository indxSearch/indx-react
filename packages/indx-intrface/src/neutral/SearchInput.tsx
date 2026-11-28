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

export type { SearchInputProps } from '../hooks/useSearchInput';

export const SearchInput: React.FC<SearchInputProps> = (props) => {
  const { className = '', autoFocus = false, inputSize, showClear = true, showFocus, showStatus = true,
    onAsk, searchOrAsk, askOffer, onClear, onKeyDown, ...rest } = props;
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
