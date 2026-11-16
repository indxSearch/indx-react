import { useCallback, useEffect, useState } from 'react';
import { useSearchContext, type SearchContextType } from '../context/SearchContext';
import { useFilterSuggestion } from './useFilterSuggestion';
import type { SearchOrAskState } from './useSearchOrAsk';
import type { AskFilters, AskPicks, AskStatus } from './useAsk';

export interface UseAskFlowOptions {
  /** The page's `useSearchOrAsk()`: the flow puts what the judge read on the search while typing
   *  (`useFilterSuggestion`'s auto), and hands it to SearchInput. */
  searchOrAsk: SearchOrAskState;
  /** The page's own start (a default order, search settings), run again when the visitor clears a
   *  search the assistant put an order on: an answer can leave no text and no filters, only an order. */
  restore?: (ctx: SearchContextType) => void;
  /** How long the list must stay unchanged after the assistant's filters before it is shown: longer
   *  than the facet search's debounce and its round trip. Default 350 ms. */
  settleMs?: number;
  /** The longest the page waits for the assistant's search to land; then it shows what there is.
   *  Default 4 s after the filters, 30 s for the answer before them. */
  maxWaitMs?: { applied?: number; asking?: number };
}

export interface AskFlow {
  /** The question of the conversation on the page, null before any. */
  question: string | null;
  /** The conversation's run: a new one for each question asked from the field, the key that gives
   *  `AskPanel` a fresh start. */
  run: number;
  /** Started by the field on its own (proactive), not asked. */
  proactive: boolean;
  /** The answer's status, as AskPanel reports it. */
  status: AskStatus;
  /** The records the assistant picked for this conversation, null before any: a proactive answer's
   *  too, which the panel does not make the page's list (SearchOrAsk's picks layout lists them). */
  picks: AskPicks | null;
  /** Asked, and the field still holds what was asked: the answer is what the page is about. Typing
   *  hands the field back to the judge (and the search). A proactive start leaves the page as the
   *  visitor has it, so it is never `asked`. */
  asked: boolean;
  /** After asking, the page waits for the assistant: its answer, then the page's own search with the
   *  filters it read, shown once no new search has landed for `settleMs`. Show a working state in the
   *  results' place meanwhile, rather than the question's own longer list. */
  waiting: boolean;
  /** Whether the offer to ask (AskOffer) belongs on the page now: not while the text is asked. */
  offerShown: boolean;
  /** Ask, from the field, the offer, a button: the page turns to the answer. */
  ask: (text: string, how?: { proactive?: boolean }) => void;
  /** Ask an example: it goes into the field too, as if typed. */
  askExample: (text: string) => void;
  /** Ask from the assistant's own field: the search field is left as it is. */
  askHere: (text: string) => void;
  /** End the conversation: the page goes back to the search. */
  newConversation: () => void;
  /** For SearchInput: the offer, asking, and what typing and Clear do to the conversation. */
  inputProps: {
    searchOrAsk: SearchOrAskState;
    onAsk: (text: string, how?: { proactive: boolean }) => void;
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
    onClear: () => void;
  };
  /** For AskPanel: the conversation and its run, and what the answer puts on the page. Spread it,
   *  with `key={flow.run}` (a key cannot travel in a spread). */
  panelProps: {
    question: string;
    proactive: boolean;
    onFilters: (filters: AskFilters) => void;
    onPicks: (picks: AskPicks) => void;
    onStatusChange: (status: AskStatus) => void;
  };
}

type Pending = null | { phase: 'asking' } | { phase: 'applied'; before: string | undefined };

/**
 * A conversation's life on a search page (16 Nov 2026, from the democenter, where each of these was
 * a fix): asking turns the page to the answer; the page then waits for the assistant (its answer,
 * then the page's own search with the filters it read, until no new search has landed for a moment:
 * the fast search and the debounced facet search can bring two lists, and showing the first flashed
 * the question's own longer list before the filtered one); typing hands the field back to the judge,
 * but only keys do, since the assistant's own search rewrites the query; a proactive start leaves the
 * page as the visitor has it; and Clear takes off an order the assistant put on. Every layout of the
 * answer needs the same, so it is a hook rather than each page's own.
 *
 * ```tsx
 * const sor = useSearchOrAsk();
 * const flow = useAskFlow({ searchOrAsk: sor });
 * <SearchInput askOffer="door" {...flow.inputProps} />
 * {flow.offerShown && <AskOffer searchOrAsk={sor} onAsk={flow.ask} />}
 * {flow.question && <AskPanel key={flow.run} {...flow.panelProps} followUps />}
 * {flow.waiting ? <Working /> : <SearchResults searchOrAsk={sor} />}
 * ```
 */
export function useAskFlow({ searchOrAsk: sor, restore, settleMs = 350, maxWaitMs }: UseAskFlowOptions): AskFlow {
  const ctx = useSearchContext();
  const { state, setQuery } = ctx;
  const suggestion = useFilterSuggestion({ auto: sor });
  const [question, setQuestion] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  const [proactive, setProactive] = useState(false);
  const [status, setStatus] = useState<AskStatus>('idle');
  const [picks, setPicks] = useState<AskPicks | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  // Typing after asking hands the field back to the judge; the assistant's own search (it rewrites
  // the query) must not, which is why it is the keys that count and not the text.
  const [typedSinceAsk, setTypedSinceAsk] = useState(true);
  // The assistant put an order on: the field's Clear takes it off by running the page's start again.
  const [sorted, setSorted] = useState(false);

  const ask = useCallback((text: string, how?: { proactive?: boolean }) => {
    const q = text?.trim();
    if (!q) return;
    setQuestion(q);
    setProactive(!!how?.proactive);
    setRun(r => r + 1);
    setStatus('idle');
    setPicks(null);
    // An answer the field started on its own leaves the page as the visitor has it: the results
    // stay, and typing on is typing, not a search the assistant made.
    setTypedSinceAsk(!!how?.proactive);
    setPending(how?.proactive ? null : { phase: 'asking' });
  }, []);
  const askExample = useCallback((text: string) => { setQuery(text); ask(text); }, [setQuery, ask]);
  const askHere = ask;
  const newConversation = useCallback(() => { setQuestion(null); setRun(r => r + 1); setPending(null); setPicks(null); }, []);

  const onFilters = useCallback((f: AskFilters) => {
    // A proactive answer's search stays in the answer: the visitor did not ask for the list to change.
    if (proactive) return;
    suggestion.apply(f);
    if (f.sort) setSorted(true);
    setPending({ phase: 'applied', before: state.queryId });
  }, [proactive, suggestion, state.queryId]);
  // The picks are the list as soon as they come (AskPanel puts them on the provider): stop waiting.
  const onPicks = useCallback((p: AskPicks) => { setPicks(p); setPending(null); }, []);

  // Settled, not merely landed: after the filters the page searches more than once, so the list is
  // shown once no new search has landed for settleMs.
  useEffect(() => {
    if (!pending) return;
    if (pending.phase === 'applied' && !state.isLoading && state.queryId !== pending.before) {
      const t = setTimeout(() => setPending(null), settleMs);
      return () => clearTimeout(t);
    }
    // No filters came (a failure, a limit, or an answer that needed none): the answer is the end.
    if (pending.phase === 'asking' && ['answered', 'error', 'limited'].includes(status)) setPending(null);
  }, [pending, state.isLoading, state.queryId, status, settleMs]);
  // Never wait for ever: a search that does not come back shows what there is.
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => setPending(null),
      pending.phase === 'applied' ? (maxWaitMs?.applied ?? 4000) : (maxWaitMs?.asking ?? 30000));
    return () => clearTimeout(t);
  }, [pending, maxWaitMs?.applied, maxWaitMs?.asking]);

  const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') setTypedSinceAsk(true);
  }, []);
  const onClear = useCallback(() => {
    setTypedSinceAsk(true);
    if (sorted) { restore?.(ctx); setSorted(false); }
  }, [sorted, restore, ctx]);

  const text = state.query.trim();
  const asked = question != null && !typedSinceAsk;
  return {
    question, run, proactive, status, picks, asked,
    waiting: asked && pending != null,
    // Until this text is asked; typing on from it brings the offer back with the judge's next reading.
    offerShown: !asked && !(question != null && question === text),
    ask, askExample, askHere, newConversation,
    inputProps: { searchOrAsk: sor, onAsk: ask, onKeyDown, onClear },
    panelProps: { question: question ?? '', proactive, onFilters, onPicks, onStatusChange: setStatus },
  };
}
