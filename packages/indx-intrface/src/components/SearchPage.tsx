import React, { useRef, useState } from 'react';
import { Button, StreamStatus, Suggestions } from '@indxsearch/systm';
import { Ai_agent, Chevron_left, Sliders_horizontal } from '@indxsearch/pixl';
import { useSearchContext, type SearchContextType } from '../context/SearchContext';
import { useSearchOrAsk, type SearchOrAskState } from '../hooks/useSearchOrAsk';
import { useAskFlow } from '../hooks/useAskFlow';
import type { SearchOrAskMode } from '../utils/searchOrAsk';
import { SearchInput } from './SearchInput';
import { SearchResults, type SearchResultsProps } from './SearchResults';
import { AskOffer, type AskOfferProps } from './AskOffer';
import { AskPanel } from './AskPanel';
import { useJudged, useNarrow } from './SearchOrAsk';
import styles from './SearchPage.module.css';

/** The page's own words; the offer's are AskOffer's (`words`). */
export interface SearchPageLabels {
  filters: string;
  backToSearch: string;
  assistant: string;
  searching: string;
}

const LABELS: SearchPageLabels = {
  filters: 'Filters',
  backToSearch: 'Back to search',
  assistant: 'Assistant',
  searching: 'The assistant is searching…',
};

export interface SearchPageProps {
  /** Over the page: the catalogue's name. The dataset's record count follows it. */
  title?: React.ReactNode;
  /** The filter panels, on the left while searching. */
  filters?: React.ReactNode;
  /** A result, as SearchResults draws it. */
  renderResult: SearchResultsProps['children'];
  /** The rest of SearchResults' props: fields, resultsPerPage, showScore... */
  results?: Omit<SearchResultsProps, 'children' | 'searchOrAsk'>;
  /** The page's own Search or ask mode, in place of the dataset's. */
  mode?: SearchOrAskMode;
  /** Questions to start from, shown under the field before any search. */
  examples?: string[];
  /** The page's own start, run again when Clear takes off an order the assistant put on. */
  restore?: (ctx: SearchContextType) => void;
  /** The offer's words (AskOffer's `words`). */
  words?: AskOfferProps['words'];
  /** The page's own words. */
  labels?: Partial<SearchPageLabels>;
  /** The search field's placeholder, in place of "Search or ask". */
  placeholder?: string;
  autoFocus?: boolean;
  /** Under this width (px) the filters fold behind a Filters button. Default 860. */
  narrowBelow?: number;
  /** Each judgement, for a readout. */
  onJudged?: (sor: SearchOrAskState) => void;
  className?: string;
}

/**
 * Search or ask as a search page (16 Nov 2026, Notes/search-or-ask-kit-plan-2026-11-16.md): the page
 * is the frame, no background. Searching, it is a title over two columns: the filters on the left, the
 * search field and the results on the right, the field never wider than the results, and the offer to
 * ask above the results. Asking switches the page to ask mode: the field and the filters step aside,
 * and the conversation (the question, its steps and what it searched with, the cited answer, the
 * follow-up field) takes the page's width with the assistant's picks under it. Back to search ends the
 * conversation and returns the page as it was. Inside a SearchProvider.
 *
 * For a search component inside someone else's page, use SearchOrAsk.
 */
export function SearchPage({
  title, filters, renderResult, results, mode, examples, restore, words, labels, placeholder, autoFocus = true,
  narrowBelow = 860, onJudged, className = '',
}: SearchPageProps) {
  const said = { ...LABELS, ...labels };
  const ref = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(ref, narrowBelow);
  const { state, setQuery } = useSearchContext();
  const sor = useSearchOrAsk({ mode });
  const flow = useAskFlow({ searchOrAsk: sor, restore });
  const [filtersOpen, setFiltersOpen] = useState(false);
  useJudged(onJudged, sor);

  // Ask mode while there is a conversation the visitor started: asked, or a proactive answer to what
  // is in the field. Typing is done in the follow-up field there, so `asked` alone would let the
  // first key end it; the question is what keeps it.
  const asking = !!flow.question && (!flow.proactive || state.query.trim() === flow.question);
  // Back to search gives the visitor their own words back: the assistant's search rewrote the query.
  const backToSearch = () => { const q = flow.question; flow.newConversation(); if (q) setQuery(q); };

  return (
    <div className={`${styles.page} ${asking ? styles.asking : ''} ${className}`} ref={ref}>
      {asking ? (
        <div className={styles.head}>
          <Button variant="ghost" size="micro" iconLeft={<Chevron_left />} onClick={backToSearch}>{said.backToSearch}</Button>
          <span className={styles.spacer} />
          <span className={styles.mode}><Ai_agent size={14} color="currentColor" /> {said.assistant}</span>
        </div>
      ) : title && (
        <div className={styles.head}>
          <span className={styles.title}>{title}</span>
          {state.totalDocumentCount != null && <span className={styles.muted}>{state.totalDocumentCount.toLocaleString('en')}</span>}
        </div>
      )}
      <div className={`${styles.grid} ${narrow || asking ? styles.single : ''}`}>
        {!asking && !narrow && filters && <aside className={styles.left}>{filters}</aside>}
        <section className={styles.right}>
          {!asking && (
            <>
              <SearchInput showFocus={false} autoFocus={autoFocus} askOffer="door" {...flow.inputProps} {...(placeholder ? { placeholder } : {})} />
              {narrow && filters && (
                <div className={styles.narrowBar}>
                  <Button variant={filtersOpen ? 'secondary' : 'ghost'} size="micro" aria-expanded={filtersOpen}
                          iconLeft={<Sliders_horizontal />} onClick={() => setFiltersOpen(o => !o)}>{said.filters}</Button>
                </div>
              )}
              {narrow && filtersOpen && filters && <div className={styles.narrowLeft}>{filters}</div>}
              {flow.offerShown && <AskOffer searchOrAsk={sor} onAsk={flow.ask} words={words} />}
              {!flow.question && !state.query.trim() && examples && examples.length > 0 && (
                <Suggestions items={examples} onPick={flow.askExample} />
              )}
            </>
          )}
          {flow.question && (
            <div className={styles.answer} hidden={!asking}>
              <AskPanel key={flow.run} {...flow.panelProps} followUps />
            </div>
          )}
          {asking && flow.waiting && <StreamStatus spinner="searching">{said.searching}</StreamStatus>}
          <div hidden={asking && flow.waiting}>
            <SearchResults {...results} searchOrAsk={sor}>{renderResult}</SearchResults>
          </div>
        </section>
      </div>
    </div>
  );
}
