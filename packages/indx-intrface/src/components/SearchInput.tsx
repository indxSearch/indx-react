import React from 'react';
import { SearchField, Button, Chip, Tooltip, Kbd, ShimmerText, Popover } from '@indxsearch/systm';
import type { InputSize } from '@indxsearch/systm';
import { Ai_agent, Filter, Fuzzy_search, Sort_ascending, Sort_descending } from '@indxsearch/pixl';
import { useSearchInput, type SearchInputProps } from '../hooks/useSearchInput';
import { useSortInField } from '../hooks/useSortInField';
import type { SortOption } from '../core/sortChoices';
import { AskOffer } from './AskOffer';
import { ActiveFiltersPanel } from './ActiveFiltersPanel';
import styles from './SearchInput.module.css';

export type { SearchInputProps } from '../hooks/useSearchInput';

/** The search field in Indx's own look, drawn with systm (`@indxsearch/intrface/indx`). Its behaviour is
 *  `useSearchInput`'s, shared with the neutral recipe; this file is only the drawing, the same markup as
 *  before (27 Nov 2026). */
export const SearchInput: React.FC<SearchInputProps> = (props) => {
  const { className = '', autoFocus = false, inputSize = 'default', showClear = true, showFocus = false, showStatus = true,
    onAsk, searchOrAsk, askOffer, onClear, onKeyDown, showSort = false, sortOptions, ...rest } = props;
  const m = useSearchInput(props);

  const field = (
    <SearchField
      type="text"
      value={m.value}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => m.setValue(e.target.value)}
      placeholder={m.placeholder}
      autoFocus={autoFocus}
      className={className}
      showSearchIcon={true}
      inputSize={inputSize as InputSize}
      showFocusBorder={showFocus}
      clearable={false}
      onKeyDown={m.onKeyDown}
      {...rest}
    >
      {m.chip === 'thinking' && (
        // Proactive, about to answer on its own: no button to press, only the sweep.
        <span className={styles.thinking} aria-live="polite"><Ai_agent /><ShimmerText>Thinking</ShimmerText></span>
      )}
      {(m.chip === 'door' || m.chip === 'hint' || m.chip === 'ready') && (
        <Button
          variant={m.chip === 'ready' ? 'primary' : 'ghost'}
          className={m.chip === 'ready' ? styles.askStrong : undefined}
          size="micro"
          iconLeft={<Ai_agent />}
          // The sure offer is what Enter asks, so the button says so with the key.
          iconRight={m.chip === 'ready' ? <Kbd>Enter ↵</Kbd> : undefined}
          onClick={m.ask}
          title={m.chipTitle}
        >
          {m.chip === 'hint' ? <ShimmerText>{m.chipLabel}</ShimmerText> : m.chipLabel}
        </Button>
      )}
      {showStatus && m.noResults && <Chip>No results</Chip>}
      {showStatus && m.nearest && (
        <Tooltip content="No direct match. Showing the nearest results.">
          <span>
            <Chip icon={<Fuzzy_search />}>Nearest</Chip>
          </span>
        </Tooltip>
      )}
      {showStatus && m.filterCount > 0 && (
        <Popover
          open={m.filtersOpen}
          onOpenChange={m.setFiltersOpen}
          align="end"
          sideOffset={6}
          className={styles.filtersPopover}
          aria-label="Active filters"
          trigger={
            <Button variant="ghost" size="micro" className={styles.filterChip}
                    aria-label={`${m.filterCount} filter${m.filterCount === 1 ? '' : 's'} active: show them`}
                    title={`${m.filterCount} filter${m.filterCount === 1 ? '' : 's'} active`}>
              <Chip icon={<Filter />} color="var(--CLightBlue)" textColor="#080809">
                {m.filterCount}
              </Chip>
            </Button>
          }
        >
          <ActiveFiltersPanel />
        </Popover>
      )}
      {showClear && m.clearable && (
        <Button variant="ghost" size="micro" onClick={m.clear} aria-label={m.clearLabel}>
          Clear
        </Button>
      )}
      {/* After Clear, so the order keeps its place at the end when Clear comes and goes. */}
      {showSort && <SortInField options={sortOptions} />}
    </SearchField>
  );

  if (!m.below) return field;
  return (
    <div className={styles.withOffer}>
      {field}
      <div className={styles.offerRow}>
        {!m.below.started && <AskOffer searchOrAsk={m.below.searchOrAsk} onAsk={m.ask} className={styles.offerQuick} />}
      </div>
    </div>
  );
};

/** The order at the field's end: a ghost button reading what the results are ordered by, opening
 *  Relevance and the choices, the one in force as secondary (29 Nov 2026). */
const SortInField: React.FC<{ options?: SortOption[] }> = ({ options }) => {
  const s = useSortInField(options);
  if (s.status === 'hidden') return null;
  const icon = s.direction === 'asc' ? <Sort_ascending /> : s.direction === 'desc' ? <Sort_descending /> : undefined;
  const pick = (value: string) => (s.value === value ? 'secondary' : 'ghost');
  return (
    <Popover
      open={s.open}
      onOpenChange={s.setOpen}
      align="end"
      sideOffset={6}
      className={styles.sortMenu}
      aria-label="Sort by"
      trigger={
        <Button variant="ghost" size="micro" iconRight={icon} title="What the results are ordered by"
                aria-label={`Sorted by ${s.label}${s.direction ? (s.direction === 'asc' ? ', lowest first' : ', highest first') : ''}: change`}>
          {s.label}
        </Button>
      }
    >
      <div className={styles.sortRow}>
        <Button variant={pick('none')} size="micro" onClick={() => s.choose('none')}>Relevance</Button>
      </div>
      {s.options?.map(o => (
        <div key={o.value} className={styles.sortRow}>
          <Button variant={pick(o.value)} size="micro" onClick={() => s.choose(o.value)}>{o.label}</Button>
        </div>
      ))}
      {s.fields.map(f => (
        <div key={f.field} className={styles.sortRow}>
          <span className={styles.sortField}>{f.label}</span>
          <Button variant={pick(f.asc)} size="micro" iconLeft={<Sort_ascending />} title={`Lowest ${f.inText} first`}
                  aria-label={`Lowest ${f.inText} first`} onClick={() => s.choose(f.asc)} />
          <Button variant={pick(f.desc)} size="micro" iconLeft={<Sort_descending />} title={`Highest ${f.inText} first`}
                  aria-label={`Highest ${f.inText} first`} onClick={() => s.choose(f.desc)} />
        </div>
      ))}
    </Popover>
  );
};
