import React from 'react';
import { Button, Kbd, ShimmerText } from '@indxsearch/systm';
import { Ai_agent } from '@indxsearch/pixl';
import type { OfferKind, OfferRow, SearchOrAskState } from '../hooks/useSearchOrAsk';
import styles from './AskOffer.module.css';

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
 *  the records can answer it (16 Nov 2026, Notes/search-or-ask-kit-plan-2026-11-16.md). */
export function defaultOfferWords(offer: AskOfferData): Required<AskOfferWords> {
  if (offer.row === 'hint') return { text: 'Type a bit more to ask the assistant', action: '' };
  if (offer.row === 'thinking') return { text: 'Thinking', action: '' };
  if (offer.kind === 'describe') return { text: 'Let the assistant pick the best matches', action: 'Explore' };
  if (offer.kind === 'notFound') return { text: 'Not among these results', action: 'Ask the assistant' };
  return { text: 'Ask the assistant about this', action: 'Ask the assistant' };
}

/**
 * Search or ask's offer as a row of its own, above the results. It speaks only when there is
 * something to say (the hook's `offerRow`): the inviting modes' early hint, sweeping; the sure offer,
 * worded by what the judge read (`offerKind`), where Enter asks; and proactive's Thinking before the
 * answer starts on its own. A text the judge has nothing to say about, or a maybe, gets no row: the
 * field's own quiet Ask (SearchInput, `askOffer="door"`) is there for it. A click on the hint or the
 * button asks.
 */
export const AskOffer: React.FC<AskOfferProps> = ({ searchOrAsk: sor, onAsk, words, className = '' }) => {
  const text = sor.text.trim();
  if (!sor.available || sor.offerRow === 'none' || !text) return null;
  const offer: AskOfferData = { row: sor.offerRow, kind: sor.offerKind, p: sor.p, criteria: sor.criteria, found: sor.found, text };
  const said = { ...defaultOfferWords(offer), ...stripEmpty(words?.(offer)) };
  const ask = () => onAsk(text);

  return (
    <div className={`${styles.row} ${styles[sor.offerRow]} ${className}`} data-kind={sor.offerKind ?? undefined} aria-live="polite">
      <span className={styles.icon} aria-hidden="true"><Ai_agent size={14} color="currentColor" /></span>
      {sor.offerRow === 'thinking' && <ShimmerText className={styles.text}>{said.text}</ShimmerText>}
      {sor.offerRow === 'hint' && (
        <button type="button" className={styles.line} onClick={ask}><ShimmerText>{said.text}</ShimmerText></button>
      )}
      {sor.offerRow === 'ready' && (
        <>
          <span className={styles.question}>{said.text}</span>
          <span className={styles.actions}>
            <span className={styles.enter}><Kbd>↵</Kbd></span>
            <Button variant="primary" size="micro" onClick={ask}>{said.action}</Button>
          </span>
        </>
      )}
    </div>
  );
};

function stripEmpty(w: AskOfferWords | undefined): AskOfferWords {
  if (!w) return {};
  return Object.fromEntries(Object.entries(w).filter(([, v]) => typeof v === 'string' && v.length > 0));
}
