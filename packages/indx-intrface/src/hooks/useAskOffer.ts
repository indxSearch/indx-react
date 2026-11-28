// Search or ask's offer row as data (27 Nov 2026): whether it speaks, what it says, and the ask. AskOffer's
// recipes draw from it, and so can a page's own row.
import type { OfferKind, OfferRow, SearchOrAskState } from './useSearchOrAsk';

/** What the row is about to say, for a page to word it its own way: the row's state, what the sure
 *  offer can say, the judge's readings, and the text it is about. */
export interface AskOfferData {
  row: Exclude<OfferRow, 'none'>;
  /** With `row` 'ready': `ask`, a question; `notFound`, not among the results; `describe`, a description. */
  kind: OfferKind | null;
  /** How much the judge reads it as a question, 0 to 1. */
  p: number | null;
  /** On a catalogue, how much it reads as a description of what to list. */
  criteria: number | null;
  /** Whether what is asked about is among the results. */
  found: number | null;
  text: string;
}

/** The row's words: the line, and the button's (the sure offer's). Either left out keeps the default. */
export interface AskOfferWords {
  text?: string;
  action?: string;
}

export interface AskOfferProps {
  /** The page's `useSearchOrAsk()`, the same one SearchInput is handed. */
  searchOrAsk: SearchOrAskState;
  /** Called with the text to ask, as SearchInput's `onAsk`. */
  onAsk: (text: string) => void;
  /** The words, from what the row is about to say: the page's language and voice. Only what it
   *  returns replaces the default; return nothing to keep them all. */
  words?: (offer: AskOfferData) => AskOfferWords | undefined;
  className?: string;
}

/** The English defaults. Only what the judgement knows: a question is offered as one, nothing claims
 *  the records can answer it (16 Nov 2026). */
export function defaultOfferWords(offer: AskOfferData): Required<AskOfferWords> {
  if (offer.row === 'hint') return { text: 'Type a bit more to ask the assistant', action: '' };
  if (offer.row === 'thinking') return { text: 'Thinking', action: '' };
  if (offer.kind === 'describe') return { text: 'Let the assistant pick the best matches', action: 'Explore' };
  if (offer.kind === 'notFound') return { text: 'Not among these results', action: 'Ask the assistant' };
  return { text: 'Ask the assistant about this', action: 'Ask the assistant' };
}

export interface AskOfferModel {
  offer: AskOfferData;
  /** The line. */
  text: string;
  /** The sure offer's button. */
  action: string;
  ask: () => void;
}

/** The row, or null when it has nothing to say: the hint, the sure offer, or proactive's Thinking. */
export function useAskOffer({ searchOrAsk: sor, onAsk, words }: AskOfferProps): AskOfferModel | null {
  const text = sor.text.trim();
  if (!sor.available || sor.offerRow === 'none' || !text) return null;
  const offer: AskOfferData = { row: sor.offerRow, kind: sor.offerKind, p: sor.p, criteria: sor.criteria, found: sor.found, text };
  const said = { ...defaultOfferWords(offer), ...stripEmpty(words?.(offer)) };
  return { offer, text: said.text, action: said.action, ask: () => onAsk(text) };
}

function stripEmpty(w: AskOfferWords | undefined): AskOfferWords {
  if (!w) return {};
  return Object.fromEntries(Object.entries(w).filter(([, v]) => typeof v === 'string' && v.length > 0));
}
