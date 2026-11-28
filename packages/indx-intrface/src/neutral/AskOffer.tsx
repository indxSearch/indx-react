// Search or ask's offer row in the neutral look, intrface's default (27 Nov 2026): a quiet band above the
// results that speaks only when there is something to say: the hint, the sure offer with its button
// (Enter asks), or Thinking before a proactive answer. What it says is useAskOffer's, as in Indx's look.
import React from 'react';
import styles from './neutral.module.css';
import { useAskOffer, type AskOfferProps } from '../hooks/useAskOffer';
import type { SearchOrAskState } from '../hooks/useSearchOrAsk';

export type { AskOfferData, AskOfferWords, AskOfferProps } from '../hooks/useAskOffer';
export { defaultOfferWords } from '../hooks/useAskOffer';

export const AskOffer: React.FC<AskOfferProps> = (props) => {
  const { className = '' } = props;
  const m = useAskOffer(props);
  if (!m) return null;
  const row = m.offer.row;
  return (
    <div data-slot="ask-offer" data-row={row} data-kind={m.offer.kind ?? undefined} aria-live="polite"
         className={`${styles.scope} ${styles.offer} ${className}`}>
      {/* The words are the page's (words): the pulse, not an ellipsis, says it is waiting. */}
      {row === 'thinking' && <span className={`${styles.offerText} ${styles.waiting}`}>{m.text}</span>}
      {row === 'hint' && <button type="button" className={styles.offerLine} onClick={m.ask}>{m.text}</button>}
      {row === 'ready' && (
        <>
          <span className={styles.offerText}>{m.text}</span>
          <kbd className={styles.kbd} aria-hidden="true">↵</kbd>
          <button type="button" className={`${styles.chip} ${styles.askReady}`} onClick={m.ask}>{m.action}</button>
        </>
      )}
    </div>
  );
};

export interface QuickAnswerProps {
  /** The page's `useSearchOrAsk()`, the same one SearchInput is handed. */
  searchOrAsk: SearchOrAskState;
  /** Called with the text to ask, as SearchInput's `onAsk`. */
  onAsk: (text: string) => void;
  /** The words, for a page in another language. `invite` and `ask` are no longer drawn. */
  labels?: Partial<Record<'invite' | 'hint' | 'ready' | 'thinking' | 'ask', string>>;
  className?: string;
}

/** @deprecated Use `AskOffer`. This is AskOffer, with the old `labels` mapped onto its words. */
export const QuickAnswer: React.FC<QuickAnswerProps> = ({ labels, ...rest }) => (
  <AskOffer {...rest} words={labels && (o => ({
    text: o.row === 'hint' ? labels.hint : o.row === 'thinking' ? labels.thinking : undefined,
    action: o.row === 'ready' ? labels.ready : undefined,
  }))} />
);
