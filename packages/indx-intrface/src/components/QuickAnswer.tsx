import React from 'react';
import type { SearchOrAskState } from '../hooks/useSearchOrAsk';
import { AskOffer } from './AskOffer';

export interface QuickAnswerProps {
  /** The page's `useSearchOrAsk()`, the same one SearchInput is handed. */
  searchOrAsk: SearchOrAskState;
  /** Called with the text to ask, as SearchInput's `onAsk`. */
  onAsk: (text: string) => void;
  /** The words, for a page in another language. `invite` and `ask` are no longer drawn: a maybe, and
   *  a text the judge has nothing to say about, are the field's quiet Ask, not the row's. */
  labels?: Partial<Record<'invite' | 'hint' | 'ready' | 'thinking' | 'ask', string>>;
  className?: string;
}

/**
 * @deprecated Use `AskOffer` (16 Nov 2026). The row repeated the typed text on every lookup in open
 * mode, and "a quick answer" promised a snippet where asking opens a conversation. This is AskOffer,
 * with the old `labels` mapped onto its words.
 */
export const QuickAnswer: React.FC<QuickAnswerProps> = ({ labels, ...rest }) => (
  <AskOffer {...rest} words={labels && (o => ({
    text: o.row === 'hint' ? labels.hint : o.row === 'thinking' ? labels.thinking : undefined,
    action: o.row === 'ready' ? labels.ready : undefined,
  }))} />
);
