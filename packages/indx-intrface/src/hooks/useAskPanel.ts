// An answer and its conversation as data (27 Nov 2026): what AskPanel knew apart from how it looks. The
// turns (the earlier ones and the current, each with the sources to list), the steps while it searches,
// a failure or a limit and what they say, the filters and picks handed to the page, the follow-up field,
// copying, and keeping the end in view while an answer streams. AskPanel's recipes draw from it.
import React, { useEffect, useRef, useState } from 'react';
import { useAsk, type AskSource, type AskStatus, type AskTurn, type AskFilters, type AskPicks } from './useAsk';
import { useSearchContext } from '../context/SearchContext';
import { recordKey } from '../utils/keys';

export interface AskPanelProps {
  /** The question to answer. A new value asks it and starts a new conversation; null or empty
   *  shows nothing. To ask the same text again, give the panel a new `key`. */
  question: string | null;
  /** The page started this question on its own, in the proactive mode (`useSearchOrAsk`'s
   *  `answerNow`), rather than the visitor asking it: the statistics count it apart. Pass the
   *  `proactive` that `SearchInput`'s `onAsk` hands over. */
  proactive?: boolean;
  /** Lets the visitor ask follow-up questions under the answer. Each is answered with the
   *  conversation so far (the server uses the last three turns), and the earlier turns stay on
   *  screen above it. */
  followUps?: boolean;
  /** Called when the visitor picks a cited source. Look the record up by its documentKey. */
  onSourceClick?: (source: AskSource) => void;
  /** The label over each answer. Default "Answer". */
  label?: string;
  /** Renders the answer text, for a page with a markdown renderer of its own. `cite(n)` gives the
   *  citation mark for source n. Default: intrface's own markdown (paragraphs, headings, lists,
   *  code blocks, inline code, bold, italics, links), with [n] as citation marks. */
  renderAnswer?: (answer: string, cite: (n: number) => React.ReactNode) => React.ReactNode;
  /** Shown under the answer as "Ask a follow-up" when `followUps` is off: e.g. back to the
   *  search field. With `followUps` on, that button goes to the follow-up field instead. */
  onFollowUp?: () => void;
  /** On a catalogue, called with the filters a description was searched with, as soon as they are
   *  known: give them to `useFilterSuggestion().apply` so the page's list shows the same set. */
  onFilters?: (filters: AskFilters) => void;
  /** On a catalogue, called with the records the assistant picked, as soon as they are known. The
   *  panel also makes them the page's list itself (`SearchResults` shows them, `SearchInput` drops
   *  its search chips), unless the answer was `proactive` or `listPicks` is false. */
  onPicks?: (picks: AskPicks) => void;
  /** Make the assistant's picks the page's list. Default true; never for a proactive answer, which
   *  leaves the page as the visitor has it. */
  listPicks?: boolean;
  /** How a filter reads on its chip. Default: a text value as itself, a yes/no by its field's
   *  name, a range by its bounds. */
  filterLabel?: (filter: AskFilters['filters'][number]) => string;
  /** Show under each answer what it searched with (found, filters, text, sort). Default true; false
   *  when the page shows it elsewhere (SearchPage's left column). */
  showSearched?: boolean;
  /** Told when the answer starts and stops streaming, e.g. to show a Stop button elsewhere. */
  onStatusChange?: (status: AskStatus) => void;
  /** Fills the height its container gives it, for a panel beside the results: the conversation
   *  scrolls on its own, the follow-up field stays at the bottom, and the view follows an answer
   *  as it streams while the visitor is at the end of it. Give the container a height (or make it
   *  a flex child that has one). Without it the panel is as tall as its content. */
  fill?: boolean;
  className?: string;
}

const CITE = /\[(\d+)\]/g;

/** Errors a Try again cannot change: nothing to answer from, or asking not on here. */
const NOT_HERE = new Set(['nothingFound', 'searchOrAskDisabled', 'searchOrAskUnavailable', 'http404']);

/** A turn of the conversation: the question, the answer so far, its sources and the ones to list. */
export interface AskPanelTurn {
  question: string;
  answer: string;
  sources: AskSource[];
  /** The sources to list under it: the ones cited once it is done, the first three until then, all
   *  the picks when the assistant picked them (they are the page's list, numbered as it is). */
  listed: AskSource[];
  picked: boolean;
  filters?: AskFilters;
  askId?: string;
}

export interface AskPanelModel {
  /** Nothing asked, nothing kept: draw nothing. */
  hidden: boolean;
  status: AskStatus;
  busy: boolean;
  /** The finished turns, above the current one. */
  past: AskPanelTurn[];
  /** The turn being answered, or answered last; null before the first. */
  current: AskPanelTurn | null;
  /** While searching: the steps done, and the one under way (null before the first). */
  steps: { done: string[]; now: string | null };
  /** A failure: what it says, and Try again where it can help. */
  error: { title: string; text: string; retry: (() => void) | null } | null;
  /** A limit: no more answers today, or too many for now. */
  limited: { title: string; text: string } | null;
  /** Opens a cited source: the statistics hear of it, then the page's onSourceClick. Null without one. */
  pick: ((source: AskSource, askId?: string) => (e: React.MouseEvent) => void) | null;
  copy: () => void;
  copied: boolean;
  /** "Ask a follow-up": to the follow-up field, or the page's onFollowUp. */
  followUp?: () => void;
  /** The follow-up field, with followUps on. */
  composer: {
    draft: string;
    setDraft: (text: string) => void;
    send: (text: string) => void;
    stop: () => void;
    ref: React.RefObject<{ focus: () => void } | null>;
  } | null;
  /** The conversation's scrolling box, with fill: the view follows the stream while at its end. */
  thread: { ref: React.RefObject<HTMLDivElement | null>; onScroll?: () => void };
  filterLabel: (filter: AskFilters['filters'][number]) => string;
  showSearched: boolean;
}

export function defaultFilterLabel(f: AskFilters['filters'][number]): string {
  const name = f.field.split('.')[0]!;
  if (f.value === 'true') return name;
  if (f.value === 'false') return `not ${name}`;
  if (f.value != null) return f.value;
  if (f.min != null && f.max != null) return f.min === f.max ? `${name} ${f.min}` : `${name} ${f.min}–${f.max}`;
  return f.min != null ? `${name} ≥ ${f.min}` : `${name} ≤ ${f.max}`;
}

function listedOf(answer: string, sources: AskSource[], done: boolean, picked: boolean): AskSource[] {
  if (picked) return sources;
  const cited = new Set([...answer.matchAll(CITE)].map(m => Number(m[1])));
  return done && cited.size > 0 ? sources.filter(s => cited.has(s.n)) : sources.slice(0, 3);
}

export function useAskPanel({
  question, proactive = false, followUps = false, onSourceClick, onFollowUp, onStatusChange,
  onFilters, onPicks, listPicks = true, filterLabel = defaultFilterLabel, showSearched = true, fill = false,
}: AskPanelProps): AskPanelModel {
  const asked = useAsk();
  const { showPicks } = useSearchContext();
  // The list is this conversation's: a new one, or the panel going, gives it back to the search.
  const showPicksRef = useRef(showPicks);
  showPicksRef.current = showPicks;
  useEffect(() => () => showPicksRef.current?.(null), []);
  const { ask, reset, stop, status, openSource } = asked;
  const [copied, setCopied] = useState(false);
  const [past, setPast] = useState<Omit<AskPanelTurn, 'listed' | 'picked'>[]>([]);
  const [draft, setDraft] = useState('');
  const history = useRef<AskTurn[]>([]);
  const composer = useRef<{ focus: () => void } | null>(null);
  const thread = useRef<HTMLDivElement | null>(null);
  // At the end of the conversation the view follows what streams in; scrolled up to read, it stays.
  const atEnd = useRef(true);

  // A new question from the page starts a new conversation.
  useEffect(() => {
    setPast([]);
    history.current = [];
    showPicksRef.current?.(null);
    if (question?.trim()) void ask(question, [], { proactive });
    else reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a question is asked once, as whoever started it
  }, [question, ask, reset]);

  useEffect(() => { onStatusChange?.(status); }, [status, onStatusChange]);

  // Each description's filters go to the page once, when they arrive.
  const sentFilters = useRef<AskFilters | undefined>(undefined);
  useEffect(() => {
    if (asked.filters && asked.filters !== sentFilters.current) {
      sentFilters.current = asked.filters;
      onFilters?.(asked.filters);
    }
  }, [asked.filters, onFilters]);

  // And the picks, once, when they arrive.
  const sentPicks = useRef<AskPicks | undefined>(undefined);
  useEffect(() => {
    if (asked.picks && asked.picks !== sentPicks.current) {
      sentPicks.current = asked.picks;
      const picks = { ...asked.picks, askId: asked.picks.askId ?? asked.askId };
      onPicks?.(picks);
      if (listPicks && !proactive) showPicks?.(picks);
    }
  }, [asked.picks, asked.askId, onPicks, listPicks, proactive, showPicks]);

  // With fill, keep the end in view as the answer grows and as turns are added.
  useEffect(() => {
    const el = thread.current;
    if (fill && el && atEnd.current) el.scrollTop = el.scrollHeight;
  }, [fill, asked.answer, asked.steps.length, status, past.length]);
  const onThreadScroll = () => {
    const el = thread.current;
    if (el) atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  };

  const copy = () => {
    navigator.clipboard?.writeText(asked.answer.replace(CITE, '')).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // The finished turn moves up into the conversation, and the follow-up is asked with it.
  const send = (text: string) => {
    if (asked.busy || !text.trim()) return;
    if (status === 'answered' && asked.answer) {
      const turn = { question: asked.question, answer: asked.answer, sources: asked.sources, askId: asked.askId, filters: asked.filters, picks: asked.picks };
      setPast(p => [...p, turn]);
      history.current = [...history.current, {
        question: turn.question, answer: turn.answer,
        ...(turn.picks ? { shown: { picks: turn.picks.picks.map(x => ({ documentKey: x.documentKey, ...(typeof recordKey(x) === 'string' ? { key: x.key } : {}), title: x.title })) } }
          : turn.filters ? { shown: { filters: turn.filters.filters, text: turn.filters.text, sort: turn.filters.sort ?? null } } : {}),
      }];
    }
    setDraft('');
    void ask(text, history.current);
  };

  const err = asked.error;
  const error = status === 'error' ? {
    title: err?.code === 'nothingFound' ? 'Nothing to answer from' : 'The answer did not come through',
    text: err?.code === 'nothingFound' ? 'The search found no records about this. Try other words, or search instead.' : err?.message ?? '',
    retry: NOT_HERE.has(err?.code ?? '') ? null : () => { void ask(asked.question, history.current); },
  } : null;
  const limited = status !== 'limited' ? null : asked.limit === 'budget'
    ? { title: 'No more answers today', text: 'This site has answered all the questions it can for today. Search still works, and asking is back tomorrow.' }
    : { title: 'Too many questions for now', text: `You can ask again in about ${asked.retryAfterSeconds && asked.retryAfterSeconds > 90 ? `${Math.ceil(asked.retryAfterSeconds / 60)} minutes` : 'a minute'}. Search still works in the meantime.` };

  const steps = asked.steps;
  return {
    hidden: status === 'idle' && past.length === 0,
    status,
    busy: asked.busy,
    past: past.map(t => ({ ...t, picked: !!(t as { picks?: AskPicks }).picks, listed: listedOf(t.answer, t.sources, true, !!(t as { picks?: AskPicks }).picks) })),
    current: status === 'idle' ? null : {
      question: asked.question, answer: asked.answer, sources: asked.sources, filters: asked.filters, askId: asked.askId,
      picked: !!asked.picks,
      // Under a failure or a limit there is nothing to list.
      listed: status === 'error' || status === 'limited' ? [] : listedOf(asked.answer, asked.sources, status === 'answered', !!asked.picks),
    },
    steps: status === 'searching' ? { done: steps.slice(0, -1), now: steps.length ? steps[steps.length - 1]! : null } : { done: [], now: null },
    error,
    limited,
    pick: onSourceClick ? (s, askId) => (e) => { e.preventDefault(); void openSource(s, askId); onSourceClick(s); } : null,
    copy,
    copied,
    followUp: followUps ? () => composer.current?.focus() : onFollowUp,
    composer: followUps ? { draft, setDraft, send, stop, ref: composer } : null,
    thread: { ref: thread, onScroll: fill ? onThreadScroll : undefined },
    filterLabel,
    showSearched,
  };
}
