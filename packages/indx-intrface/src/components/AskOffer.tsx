import React from 'react';
import { Button, Kbd, ShimmerText } from '@indxsearch/systm';
import { Ai_agent } from '@indxsearch/pixl';
import { useAskOffer, type AskOfferProps } from '../hooks/useAskOffer';
import styles from './AskOffer.module.css';

export type { AskOfferData, AskOfferWords, AskOfferProps } from '../hooks/useAskOffer';
export { defaultOfferWords } from '../hooks/useAskOffer';

/**
 * Search or ask's offer as a row of its own, above the results, in Indx's own look
 * (`@indxsearch/intrface/indx`). It speaks only when there is something to say: the inviting modes'
 * early hint, sweeping; the sure offer, worded by what the judge read, where Enter asks; and proactive's
 * Thinking before the answer starts on its own. A click on the hint or the button asks. What it says is
 * `useAskOffer`'s, shared with the neutral recipe; this file is only the drawing (27 Nov 2026).
 */
export const AskOffer: React.FC<AskOfferProps> = (props) => {
  const { className = '' } = props;
  const m = useAskOffer(props);
  if (!m) return null;
  const row = m.offer.row;

  return (
    <div className={`${styles.row} ${styles[row]} ${className}`} data-kind={m.offer.kind ?? undefined} aria-live="polite">
      <span className={styles.icon} aria-hidden="true"><Ai_agent size={14} color="currentColor" /></span>
      {row === 'thinking' && <ShimmerText className={styles.text}>{m.text}</ShimmerText>}
      {row === 'hint' && (
        <button type="button" className={styles.line} onClick={m.ask}><ShimmerText>{m.text}</ShimmerText></button>
      )}
      {row === 'ready' && (
        <>
          <span className={styles.question}>{m.text}</span>
          <span className={styles.actions}>
            <span className={styles.enter}><Kbd>↵</Kbd></span>
            <Button variant="primary" size="micro" onClick={m.ask}>{m.action}</Button>
          </span>
        </>
      )}
    </div>
  );
};
