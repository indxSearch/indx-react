import React from 'react';
import { useSearchContext, DEFAULT_PLACEHOLDER } from '../context/SearchContext';
import { SearchField, Button, Chip, Tooltip, Kbd, ShimmerText, Popover } from '@indxsearch/systm';
import type { InputSize } from '@indxsearch/systm';
import { Ai_agent, Filter, Fuzzy_search } from '@indxsearch/pixl';
import { useSearchOrAsk, type SearchOrAskState } from '../hooks/useSearchOrAsk';
import { AskOffer } from './AskOffer';
import { ActiveFiltersPanel } from './ActiveFiltersPanel';
import styles from './SearchInput.module.css';

export interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  inputSize?: InputSize; // Optional prop with valid values
  /** One Clear button that resets the query and the filters, shown whenever there is either. */
  showClear?: boolean;
  showFocus?: boolean;
  /** Chips that say what the search is doing: the number of active filters, which opens them in a
   *  popover to see and remove one by one, "Nearest" when no result reached the coverage bar, and
   *  "No results". */
  showStatus?: boolean;
  /** Search or ask: when given, and the dataset has it switched on, the field offers to ask. Called
   *  with the text to ask; show the answer with `AskPanel`. The field has the door, a quiet Ask
   *  wherever the dataset's mode allows asking (the hook's `door`), and Enter asks on the sure offer
   *  only (`enterAsks`); otherwise Enter is the search field's. In `proactive` the field asks on its
   *  own once the judge is sure, with `{ proactive: true }`, which the page passes to `AskPanel`.
   *  While asking is held (the provider refusing answers, the day's calls spent) nothing is offered. */
  onAsk?: (text: string, how?: { proactive: boolean }) => void;
  /** The offer, when the page runs `useSearchOrAsk` itself (to show it elsewhere too, or to use
   *  `describes`): the field then shows this one and does not judge again. */
  searchOrAsk?: SearchOrAskState;
  /** What the field shows of the offer (16 Nov 2026).
   *  - `chip` (default), for a page that draws no offer row: the door, which turns primary with the
   *    Enter key on the sure offer, the hint and proactive's Thinking in its place.
   *  - `door`, for a page that draws `AskOffer` above its results: only the quiet Ask, the same words
   *    every time; the row says the rest.
   *  - `none`: nothing; the page draws it all from `searchOrAsk`.
   *  - `below` (deprecated): the door, and `AskOffer` under the field, its height kept while Search
   *    or ask is on. Put `AskOffer` above the results instead.
   *  In every case Enter asks on the sure offer, and proactive still answers on its own. */
  askOffer?: 'chip' | 'door' | 'below' | 'none';
  /** Called when the visitor clears the field with its Clear button, after the query and filters
   *  are reset (useAskFlow uses it to take off an order the assistant put on). */
  onClear?: () => void;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  className = '',
  autoFocus = false,
  inputSize = 'default',
  showClear = true,
  showFocus = false,
  showStatus = true,
  onAsk,
  searchOrAsk,
  askOffer = 'chip',
  onClear,
  onKeyDown,
  ...rest
}) => {
  const {
    state: { query, filters, rangeFilters, bucketFilters, results, isFallback, searchSettings },
    setQuery,
    resetFilters,
    picks,
    showPicks,
  } = useSearchContext();
  // The assistant's picks are the list: the chips about the search have nothing to say.
  const picked = !!picks;

  const filterCount =
    Object.values(filters).reduce((n, values) => n + values.length, 0) +
    Object.keys(rangeFilters).length +
    Object.values(bucketFilters ?? {}).reduce((n, ranges) => n + ranges.length, 0);
  const hasQuery = query.length > 0;
  const noResults = hasQuery && !picked && results !== null && results.length === 0;
  // No record held every query word, exactly or within its edits: what is listed is the fallback,
  // the most words and then pattern matches (6.0; until then a truncationIndex of -1).
  const nearest =
    hasQuery && !picked && results !== null && results.length > 0 && isFallback === true;

  const own = useSearchOrAsk({ enabled: !!onAsk && !searchOrAsk });
  const sor = searchOrAsk ?? own;
  // Only while the offer is for what is in the field (it extends the judged text): typing on keeps
  // it, a backspace takes it away until the judge has read the new text.
  const enterAsks = sor.enterAsks;

  // Proactive: the answer starts on the pause where the judge is sure, once per text, and only
  // while the field still holds that text.
  const answered = React.useRef<string | null>(null);
  React.useEffect(() => {
    const t = sor.answerNow;
    if (!onAsk || !t || t !== query.trim() || answered.current === t) return;
    answered.current = t;
    onAsk(t, { proactive: true });
  }, [sor.answerNow, query, onAsk]);
  // Once proactive has started the answer for what is in the field, the chip has nothing more to say.
  const started = answered.current !== null && answered.current === query.trim();
  // What the chip shows. The door in every placement but none; with `chip` (no row on the page) the
  // offer row's states too, in the chip's place: the hint, the sure offer, Thinking.
  const place = askOffer === 'below' ? 'door' : askOffer;
  const chip: 'none' | 'door' | 'hint' | 'ready' | 'thinking' =
    !onAsk || !hasQuery || started || place === 'none' ? 'none'
    : place === 'chip' && sor.offerRow !== 'none' ? sor.offerRow
    : sor.door ? 'door'
    : 'none';

  // While asking is on the field invites both, unless the page chose its own words (a placeholder
  // prop, or placeholderText in the search settings).
  const placeholder = sor.available && searchSettings.placeholderText === DEFAULT_PLACEHOLDER
    ? 'Search or ask'
    : searchSettings.placeholderText;

  const keyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.key !== 'Enter' || !onAsk || !enterAsks || !query.trim()) return;
    e.preventDefault();
    ask();
  };

  // The filters' popover, closed once the last one is removed: an empty panel has nothing to say.
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  React.useEffect(() => { if (filterCount === 0) setFiltersOpen(false); }, [filterCount]);

  const clear = () => {
    showPicks?.(null);
    setQuery('');
    if (filterCount > 0) resetFilters();
    onClear?.();
  };

  // Asked by hand counts as started, so proactive does not ask the same text again on its own.
  const ask = () => { answered.current = query.trim(); onAsk!(query.trim()); };
  const field = (
    <SearchField
      type="text"
      value={query}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
      placeholder={placeholder}
      autoFocus={autoFocus}
      className={className}
      showSearchIcon={true}
      inputSize={inputSize}
      showFocusBorder={showFocus}
      clearable={false}
      onKeyDown={keyDown}
      {...rest}
    >
      {chip === 'thinking' && (
        // Proactive, about to answer on its own: no button to press, only the sweep.
        <span className={styles.thinking} aria-live="polite"><Ai_agent /><ShimmerText>Thinking</ShimmerText></span>
      )}
      {(chip === 'door' || chip === 'hint' || chip === 'ready') && (
        <Button
          variant={chip === 'ready' ? 'primary' : 'ghost'}
          className={chip === 'ready' ? styles.askStrong : undefined}
          size="micro"
          iconLeft={<Ai_agent />}
          // The sure offer is what Enter asks, so the button says so with the key.
          iconRight={chip === 'ready' ? <Kbd>Enter ↵</Kbd> : undefined}
          onClick={ask}
          title={enterAsks ? 'Enter asks' : 'Ask the assistant'}
        >
          {chip === 'hint' ? <ShimmerText>Type a bit more to ask</ShimmerText>
            : chip === 'ready' && sor.offerKind === 'describe' ? 'Explore'
            : 'Ask'}
        </Button>
      )}
      {showStatus && noResults && <Chip>No results</Chip>}
      {showStatus && nearest && (
        <Tooltip content="No direct match. Showing the nearest results.">
          <span>
            <Chip icon={<Fuzzy_search />}>Nearest</Chip>
          </span>
        </Tooltip>
      )}
      {showStatus && filterCount > 0 && (
        <Popover
          open={filtersOpen}
          onOpenChange={setFiltersOpen}
          align="end"
          sideOffset={6}
          className={styles.filtersPopover}
          aria-label="Active filters"
          trigger={
            <Button variant="ghost" size="micro" className={styles.filterChip}
                    aria-label={`${filterCount} filter${filterCount === 1 ? '' : 's'} active: show them`}
                    title={`${filterCount} filter${filterCount === 1 ? '' : 's'} active`}>
              <Chip icon={<Filter />} color="var(--CLightBlue)" textColor="#080809">
                {filterCount}
              </Chip>
            </Button>
          }
        >
          <ActiveFiltersPanel />
        </Popover>
      )}
      {showClear && (hasQuery || filterCount > 0) && (
        <Button
          variant="ghost"
          size="micro"
          onClick={clear}
          aria-label={filterCount > 0 ? 'Clear search and filters' : 'Clear search'}
        >
          Clear
        </Button>
      )}
    </SearchField>
  );

  if (askOffer !== 'below' || !onAsk || !sor.available) return field;
  return (
    <div className={styles.withOffer}>
      {field}
      <div className={styles.offerRow}>
        {!started && <AskOffer searchOrAsk={sor} onAsk={ask} className={styles.offerQuick} />}
      </div>
    </div>
  );
};
