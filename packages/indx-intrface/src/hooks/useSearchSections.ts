// Sections (30 Nov 2026): one search field over several kinds of records, each kind a section of the
// dataset by its own filter (products, guides, categories), all of them in one search/groups call per
// search. The sections register here; one request answers them all, a newer one wins, and the answers
// shown stay until the next has come, so nothing flickers. The page's own search (SearchProvider) is
// the visitor's, recorded in the statistics; the sections are not.
import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchContext } from '../context/SearchContext';
import type { SectionAnswer, SectionQuery } from '../core/createSearch';
import type { SearchResult } from '../core/types';

export type { SectionQuery, SectionAnswer };

interface SectionsValue {
  register(section: SectionQuery): () => void;
  answers: Record<string, SectionAnswer> | null;
  /** The text the answers are for; null before the first. */
  answeredFor: string | null;
  loading: boolean;
}

const SectionsContext = createContext<SectionsValue | null>(null);

const keyOf = (q: SectionQuery) => JSON.stringify([q.name, q.filter ?? '', q.rows, q.countFilter ?? '', q.fallback === true]);

/** Holds the sections and runs their search whenever the visitor's text or the sections change. */
export function SearchSectionsProvider({ children }: { children: ReactNode }) {
  const { state, searchSections, allowEmptySearch, isFetchingInitial, authError } = useSearchContext();
  const [sections, setSections] = useState<Map<string, SectionQuery>>(new Map());
  const [answers, setAnswers] = useState<Record<string, SectionAnswer> | null>(null);
  const [answeredFor, setAnsweredFor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const latest = useRef(0);

  const register = useCallback((section: SectionQuery) => {
    setSections(prev => { const next = new Map(prev); next.set(section.name, section); return next; });
    return () => setSections(prev => { const next = new Map(prev); next.delete(section.name); return next; });
  }, []);

  const text = state.query ?? '';
  const sectionKey = [...sections.values()].map(keyOf).sort().join('|');
  const highlights = !!state.highlights;
  useEffect(() => {
    if (!searchSections || isFetchingInitial || authError || sections.size === 0) return;
    if (text.trim() === '' && !allowEmptySearch) { setAnswers(null); setAnsweredFor(null); setLoading(false); return; }
    const id = ++latest.current;
    setLoading(true);
    searchSections([...sections.values()]).then(got => {
      if (id !== latest.current || !got) return;
      setAnswers(got);
      setAnsweredFor(text);
      setLoading(false);
    }).catch((err: unknown) => {
      if (id !== latest.current) return;
      const message = err instanceof Error ? err.message : String(err);
      setAnswers(Object.fromEntries([...sections.keys()].map(name => [name, { results: [], count: 0, error: message } as SectionAnswer])));
      setAnsweredFor(text);
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, sectionKey, highlights, searchSections, isFetchingInitial, authError, allowEmptySearch]);

  const value = useMemo(() => ({ register, answers, answeredFor, loading }), [register, answers, answeredFor, loading]);
  return createElement(SectionsContext.Provider, { value }, children);
}

export interface SearchSectionModel {
  /** idle: nothing searched (an empty text on a page that does not search it); loading: the first
   *  answer has not come; ready: the answer, possibly empty; error: the section could not be searched. */
  status: 'idle' | 'loading' | 'ready' | 'error';
  results: SearchResult[];
  /** How many the section holds, beyond the rows listed too. */
  count: number;
  error?: string;
  /** A newer search is running; the answer shown is the one before. */
  updating: boolean;
}

/** A section's own search and answer, inside SearchSections. */
export function useSearchSection(section: SectionQuery): SearchSectionModel {
  const ctx = useContext(SectionsContext);
  if (!ctx) throw new Error('A SearchSection must be inside SearchSections.');
  const { register } = ctx;
  const key = keyOf(section);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => register(section), [register, key]);
  const answer = ctx.answers?.[section.name];
  if (!answer) return { status: ctx.answeredFor === null && !ctx.loading ? 'idle' : 'loading', results: [], count: 0, updating: ctx.loading };
  if (answer.error) return { status: 'error', results: [], count: 0, error: answer.error, updating: ctx.loading };
  return { status: 'ready', results: answer.results, count: answer.count, updating: ctx.loading };
}

/** Whether every section has answered and none holds anything: the page's one empty state. */
export function useSearchSectionsEmpty(): boolean {
  const ctx = useContext(SectionsContext);
  if (!ctx?.answers) return false;
  const all = Object.values(ctx.answers);
  return all.length > 0 && all.every(a => !a.error && a.count === 0);
}
