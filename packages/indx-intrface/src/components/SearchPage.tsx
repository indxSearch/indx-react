import React, { useEffect, useRef, useState } from 'react';
import { Button, Chip, StreamStatus, Suggestions } from '@indxsearch/systm';
import { Ai_agent, Compose, Sliders_horizontal } from '@indxsearch/pixl';
import { useSearchContext, type SearchContextType } from '../context/SearchContext';
import { useSearchOrAsk, type SearchOrAskState } from '../hooks/useSearchOrAsk';
import { useAskFlow } from '../hooks/useAskFlow';
import type { AskFilters, AskPicks } from '../hooks/useAsk';
import type { SearchOrAskMode } from '../utils/searchOrAsk';
import { SearchInput } from './SearchInput';
import { SearchResults, type SearchResultsProps } from './SearchResults';
import { AskOffer, type AskOfferProps } from './AskOffer';
import { AskPanel, defaultFilterLabel } from './AskPanel';
import { useJudged, useNarrow } from './SearchOrAsk';
import styles from './SearchPage.module.css';

/** The page's own words; the offer's are AskOffer's (`words`). */
export interface SearchPageLabels {
  filters: string;
  assistantsSearch: string;
  readFromQuestion: string;
  searchedWithWords: string;
  found: (n: number, more: boolean) => string;
  picked: (n: number) => string;
  sorted: (field: string, descending: boolean) => string;
  newConversation: string;
  searching: string;
}

const LABELS: SearchPageLabels = {
  filters: 'Filters',
  assistantsSearch: 'The assistant’s search',
  readFromQuestion: 'Read from the question',
  searchedWithWords: 'Searched with the question’s own words.',
  found: (n, more) => `${more ? `${n}+` : n} found`,
  picked: n => `${n} picked`,
  sorted: (field, descending) => `Sorted by ${field}, ${descending ? 'largest' : 'smallest'} first`,
  newConversation: 'New conversation',
  searching: 'The assistant is searching…',
};

export interface SearchPageProps {
  /** Over the page: the catalogue's name. The dataset's record count follows it. */
  title?: React.ReactNode;
  /** The filter panels, on the left. */
  filters?: React.ReactNode;
  /** A result, as SearchResults draws it. */
  renderResult: SearchResultsProps['children'];
  /** The rest of SearchResults' props: fields, resultsPerPage, showScore... */
  results?: Omit<SearchResultsProps, 'children' | 'searchOrAsk'>;
  /** The page's own Search or ask mode, in place of the dataset's. */
  mode?: SearchOrAskMode;
  /** The empty assistant's questions to start from, shown under the field before any search. */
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
  /** Under this width (px) the left column folds behind a Filters button. Default 860. */
  narrowBelow?: number;
  /** Each judgement, for a readout. */
  onJudged?: (sor: SearchOrAskState) => void;
  className?: string;
}

/**
 * Search or ask as a search page (16 Nov 2026, Notes/search-or-ask-kit-plan-2026-11-16.md): the page
 * is the frame, no background. A title over two columns: the filters on the left, the search field and
 * the results on the right, the field never wider than the results. The offer to ask sits above the
 * results; asking puts the answer at the head of the right column (the question, its steps, the cited
 * answer, the follow-up field) and the assistant's picks under it as the list. While it answers, the
 * left column is the assistant's search: what it read from the question, how many it found and
 * picked, and Filters to go back to the filters. The page keeps its shape, and the column explains the
 * list instead of contradicting it. Inside a SearchProvider.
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
  const { state } = useSearchContext();
  const sor = useSearchOrAsk({ mode });
  const flow = useAskFlow({ searchOrAsk: sor, restore });
  // What the assistant searched with, for the left column: its criteria and how many it picked.
  const [criteria, setCriteria] = useState<AskFilters | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  // Filters asked back while the assistant answers; and the left column opened on a narrow screen.
  const [filtersBack, setFiltersBack] = useState(false);
  const [leftOpen, setLeftOpen] = useState(false);
  useEffect(() => { setCriteria(null); setPicked(null); setFiltersBack(false); }, [flow.run]);
  useJudged(onJudged, sor);

  // The answer is the page's head while it is for what is in the field: asked, or started on its own for it.
  const answering = !!flow.question && (flow.asked || (flow.proactive && state.query.trim() === flow.question));
  const assistantsColumn = answering && !filtersBack;

  const panelProps = {
    ...flow.panelProps,
    onFilters: (f: AskFilters) => { setCriteria(f); flow.panelProps.onFilters(f); },
    onPicks: (p: AskPicks) => { setPicked(p.picks.length); flow.panelProps.onPicks(p); },
  };

  const left = assistantsColumn ? (
    <div className={styles.stack}>
      <div className={styles.columnHead}>
        <span className={styles.columnTitle}><Ai_agent size={14} color="currentColor" /> {said.assistantsSearch}</span>
        {filters && <Button variant="ghost" size="micro" iconLeft={<Sliders_horizontal />} onClick={() => setFiltersBack(true)}>{said.filters}</Button>}
      </div>
      {criteria && (criteria.filters.length > 0 || criteria.text) ? (
        <div className={styles.group}>
          <span className={styles.groupTitle}>{said.readFromQuestion}</span>
          <div className={styles.chips}>
            {criteria.filters.map((f, i) => <Chip key={i}>{defaultFilterLabel(f)}</Chip>)}
            {criteria.text && <Chip>“{criteria.text}”</Chip>}
          </div>
          {criteria.sort && <p className={styles.muted}>{said.sorted(criteria.sort.field.split('.')[0]!, criteria.sort.descending)}</p>}
        </div>
      ) : criteria ? <p className={styles.muted}>{said.searchedWithWords}</p>
        : flow.status === 'searching' || flow.status === 'idle' ? <StreamStatus>{said.searching}</StreamStatus> : null}
      {(criteria || picked != null) && (
        <p className={styles.muted}>
          {[criteria ? said.found(criteria.found, criteria.more) : null, picked != null ? said.picked(picked) : null].filter(Boolean).join(', ')}
        </p>
      )}
    </div>
  ) : filters;

  return (
    <div className={`${styles.page} ${className}`} ref={ref}>
      {title && (
        <div className={styles.head}>
          <span className={styles.title}>{title}</span>
          {state.totalDocumentCount != null && <span className={styles.muted}>{state.totalDocumentCount.toLocaleString('en')}</span>}
        </div>
      )}
      <div className={`${styles.grid} ${narrow ? styles.narrow : ''}`}>
        {!narrow && left && <aside className={styles.left}>{left}</aside>}
        <section className={styles.right}>
          <SearchInput showFocus={false} autoFocus={autoFocus} askOffer="door" {...flow.inputProps} {...(placeholder ? { placeholder } : {})} />
          {narrow && left && (
            <div className={styles.narrowBar}>
              <Button variant={leftOpen ? 'secondary' : 'ghost'} size="micro" aria-expanded={leftOpen}
                      iconLeft={assistantsColumn ? <Ai_agent /> : <Sliders_horizontal />} onClick={() => setLeftOpen(o => !o)}>
                {assistantsColumn ? said.assistantsSearch : said.filters}
              </Button>
            </div>
          )}
          {narrow && leftOpen && left && <div className={styles.narrowLeft}>{left}</div>}
          {!answering && flow.offerShown && <AskOffer searchOrAsk={sor} onAsk={flow.ask} words={words} />}
          {!answering && !flow.question && !state.query.trim() && examples && examples.length > 0 && (
            <Suggestions items={examples} onPick={flow.askExample} />
          )}
          {flow.question && (
            <div className={styles.answer} hidden={!answering}>
              <div className={styles.answerHead}>
                <Button variant="ghost" size="micro" iconLeft={<Compose />} onClick={flow.newConversation}>{said.newConversation}</Button>
              </div>
              <AskPanel key={flow.run} {...panelProps} followUps showSearched={false} />
            </div>
          )}
          {answering && flow.waiting && <StreamStatus spinner="searching">{said.searching}</StreamStatus>}
          <div hidden={answering && flow.waiting}>
            <SearchResults {...results} searchOrAsk={sor}>{renderResult}</SearchResults>
          </div>
        </section>
      </div>
    </div>
  );
}

