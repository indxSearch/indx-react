import React from 'react';
import { useHighlight } from '../hooks/useHighlight';
import type { SearchResult } from '../core/types';
import styles from './Highlight.module.css';

export interface HighlightProps {
  /** The result, as SearchResults hands it to a page's template. */
  result: Pick<SearchResult, 'document' | 'match'>;
  /** The field to show, a dotted name reaching into objects ("author.name"). */
  field: string;
  className?: string;
  /** The class of each mark: each look gives its own. */
  markClassName?: string;
}

/**
 * A result's field with the words of the search marked (29 Nov 2026): each `<mark data-slot="highlight">`,
 * where the engine met a word whole or as the start of a longer word. A page with a Highlight has its
 * searches carry the match report; one without asks for nothing. Words met within a typo, as part of a
 * compound or by a synonym are not marked yet. Styled by the page, or by `mark[data-slot="highlight"]`.
 */
export const HighlightText: React.FC<HighlightProps> = ({ result, field, className, markClassName }) => {
  const parts = useHighlight(result, field);
  return (
    <span data-slot="highlight-text" className={className}>
      {parts.map((p, i) => (p.hit ? <mark key={i} data-slot="highlight" className={markClassName}>{p.text}</mark> : <React.Fragment key={i}>{p.text}</React.Fragment>))}
    </span>
  );
};

/** In Indx's look: the mark a quiet tone of the levels, the text as it was. */
export const Highlight: React.FC<HighlightProps> = (props) => <HighlightText markClassName={styles.mark} {...props} />;
