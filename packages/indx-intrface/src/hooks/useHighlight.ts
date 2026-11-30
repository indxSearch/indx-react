// A result's field with the query's words marked (29 Nov 2026), as data: the parts to draw. Mounting it
// is what makes the page's searches ask for the match report; nothing is asked while no Highlight is on
// the page. Exact hits only: a word met whole or as a word's start (core/highlight.ts).
import { useEffect } from 'react';
import { useSearchContext } from '../context/SearchContext';
import { highlightParts, wordsInField, type HighlightPart } from '../core/highlight';
import { snippetParts, type Snippet } from '../core/snippet';
import type { SearchResult } from '../core/types';

/** The field's value as text: a list joined with commas, a number as written, nothing as empty. */
function textOf(value: unknown): string {
  if (value == null) return '';
  if (Array.isArray(value)) return value.map(textOf).filter(Boolean).join(', ');
  return typeof value === 'object' ? '' : String(value);
}

/** A field of a result, a dotted name reaching into objects ("author.name"). */
function valueOf(document: any, field: string): unknown {
  if (document == null) return undefined;
  if (field in document) return document[field];
  return field.split('.').reduce((v: any, k) => (v == null ? undefined : v[k]), document);
}

/** A Highlight or Snippet on the page: its searches carry the match report while it is there. */
function useMarks() {
  const { wantHighlights } = useSearchContext();
  useEffect(() => {
    if (!wantHighlights) return;
    wantHighlights(true);
    return () => wantHighlights(false);
  }, [wantHighlights]);
}

export function useHighlight(result: Pick<SearchResult, 'document' | 'match'> | undefined, field: string): HighlightPart[] {
  useMarks();
  const text = textOf(valueOf(result?.document, field));
  return highlightParts(text, wordsInField(result?.match, field));
}

/** A short window of a long field, cut where the search's words sit closest together (30 Nov 2026):
 *  about `words` words, the text's start when nothing is marked. */
export function useSnippet(result: Pick<SearchResult, 'document' | 'match'> | undefined, field: string, words = 30): Snippet {
  useMarks();
  const text = textOf(valueOf(result?.document, field));
  return snippetParts(text, wordsInField(result?.match, field), words);
}
