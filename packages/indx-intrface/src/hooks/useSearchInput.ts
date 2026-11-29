// The search field as data (27 Nov 2026): what SearchInput knew apart from how it looks. The text and its
// placeholder; what the Search or ask chip shows, Enter asking on the sure offer, proactive asking once
// per text; the status (no results, the nearest, how many filters); the filters' popover; Clear.
import React from 'react';
import { useSearchContext, DEFAULT_PLACEHOLDER } from '../context/SearchContext';
import { useSearchOrAsk, type SearchOrAskState } from './useSearchOrAsk';
import type { SortOption } from '../core/sortChoices';

export interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Indx's look only. */
  inputSize?: 'micro' | 'default';
  /** One Clear button that resets the query and the filters, shown whenever there is either. */
  showClear?: boolean;
  /** Indx's look only. */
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
  /** The order, at the field's end (29 Nov 2026): a quiet button that says what the results are
   *  ordered by ("Relevance", or the field with its direction) and opens the choices, as the console's
   *  search preview has it. Shown when the dataset has a sortable field. Default false. */
  showSort?: boolean;
  /** The sort choices with their own labels ("Newest first"), in this order; without them every
   *  sortable field both ways. As SortByPanel's `options`. */
  sortOptions?: SortOption[];
}

/** What the field's Search or ask chip shows: nothing, the quiet Ask, the hint, the sure offer, or
 *  proactive's Thinking before it answers on its own. */
export type SearchInputChip = 'none' | 'door' | 'hint' | 'ready' | 'thinking';

export interface SearchInputModel {
  value: string;
  setValue: (text: string) => void;
  placeholder: string;
  /** The page's own handler first; then Enter asks on the sure offer. */
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  chip: SearchInputChip;
  /** The chip's words: "Ask", "Explore" (a description on a catalogue), or the hint. */
  chipLabel: string;
  /** "Enter asks" on the sure offer, else "Ask the assistant". */
  chipTitle: string;
  ask: () => void;
  noResults: boolean;
  /** No record held every word: the list is the nearest. */
  nearest: boolean;
  filterCount: number;
  filtersOpen: boolean;
  setFiltersOpen: (open: boolean) => void;
  /** Whether Clear shows, and what it takes away. */
  clearable: boolean;
  clearLabel: string;
  clear: () => void;
  /** The deprecated row under the field: the offer to show in it, unless the answer has started. */
  below: { searchOrAsk: SearchOrAskState; started: boolean } | null;
}

export function useSearchInput({ onAsk, searchOrAsk, askOffer = 'chip', onClear, onKeyDown }: SearchInputProps): SearchInputModel {
  const {
    state: { query, filters, rangeFilters, bucketFilters, results, isFallback, searchSettings },
    setQuery, resetFilters, picks, showPicks,
  } = useSearchContext();
  // The assistant's picks are the list: the chips about the search have nothing to say.
  const picked = !!picks;
  const filterCount =
    Object.values(filters).reduce((n, values) => n + values.length, 0) +
    Object.keys(rangeFilters).length +
    Object.values(bucketFilters ?? {}).reduce((n, ranges) => n + ranges.length, 0);
  const hasQuery = query.length > 0;

  const own = useSearchOrAsk({ enabled: !!onAsk && !searchOrAsk });
  const sor = searchOrAsk ?? own;
  // Only while the offer is for what is in the field: typing on keeps it, a backspace takes it away
  // until the judge has read the new text.
  const enterAsks = sor.enterAsks;

  // Proactive: the answer starts on the pause where the judge is sure, once per text, and only while
  // the field still holds that text.
  const answered = React.useRef<string | null>(null);
  React.useEffect(() => {
    const t = sor.answerNow;
    if (!onAsk || !t || t !== query.trim() || answered.current === t) return;
    answered.current = t;
    onAsk(t, { proactive: true });
  }, [sor.answerNow, query, onAsk]);
  // Once proactive has started the answer for what is in the field, the chip has nothing more to say.
  const started = answered.current !== null && answered.current === query.trim();
  // The door in every placement but none; with `chip` (no row on the page) the row's states in its place.
  const place = askOffer === 'below' ? 'door' : askOffer;
  const chip: SearchInputChip =
    !onAsk || !hasQuery || started || place === 'none' ? 'none'
    : place === 'chip' && sor.offerRow !== 'none' ? sor.offerRow
    : sor.door ? 'door'
    : 'none';

  // The filters' popover, closed once the last one is removed: an empty panel has nothing to say.
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  React.useEffect(() => { if (filterCount === 0) setFiltersOpen(false); }, [filterCount]);

  // Asked by hand counts as started, so proactive does not ask the same text again on its own.
  const ask = () => { answered.current = query.trim(); onAsk!(query.trim()); };

  return {
    value: query,
    setValue: setQuery,
    // While asking is on the field invites both, unless the page chose its own words.
    placeholder: sor.available && searchSettings.placeholderText === DEFAULT_PLACEHOLDER ? 'Search or ask' : searchSettings.placeholderText,
    onKeyDown: e => {
      onKeyDown?.(e);
      if (e.defaultPrevented || e.key !== 'Enter' || !onAsk || !enterAsks || !query.trim()) return;
      e.preventDefault();
      ask();
    },
    chip,
    chipLabel: chip === 'hint' ? 'Type a bit more to ask' : chip === 'ready' && sor.offerKind === 'describe' ? 'Explore' : 'Ask',
    chipTitle: enterAsks ? 'Enter asks' : 'Ask the assistant',
    ask,
    noResults: hasQuery && !picked && results !== null && results.length === 0,
    // No record held every word, exactly or within its edits: the list is the fallback.
    nearest: hasQuery && !picked && results !== null && results.length > 0 && isFallback === true,
    filterCount,
    filtersOpen,
    setFiltersOpen,
    clearable: hasQuery || filterCount > 0,
    clearLabel: filterCount > 0 ? 'Clear search and filters' : 'Clear search',
    clear: () => {
      showPicks?.(null);
      setQuery('');
      if (filterCount > 0) resetFilters();
      onClear?.();
    },
    below: askOffer === 'below' && onAsk && sor.available ? { searchOrAsk: sor, started } : null,
  };
}
