import React from 'react';
import { useHighlight, useSnippet } from '../hooks/useHighlight';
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

export interface SnippetProps extends HighlightProps {
  /** About how many words the window holds. Default 30. */
  words?: number;
}

/**
 * A short window of a long field (30 Nov 2026), cut where the search's words sit closest together,
 * with them marked as Highlight marks them and "…" where the text is cut; the text's start when nothing
 * is marked. For a description, an article, a recipe's method: the part that answers the search.
 */
export const SnippetText: React.FC<SnippetProps> = ({ result, field, words = 30, className, markClassName }) => {
  const { parts, cutStart, cutEnd } = useSnippet(result, field, words);
  return (
    <span data-slot="snippet-text" className={className}>
      {cutStart && '… '}
      {parts.map((p, i) => (p.hit ? <mark key={i} data-slot="highlight" className={markClassName}>{p.text}</mark> : <React.Fragment key={i}>{p.text}</React.Fragment>))}
      {cutEnd && ' …'}
    </span>
  );
};

/** In Indx's look. */
export const Snippet: React.FC<SnippetProps> = (props) => <SnippetText markClassName={styles.mark} {...props} />;
