import React, { useEffect, useRef, useState } from 'react';
import { Base, Button, Composer, StreamStatus, Suggestions } from '@indxsearch/systm';
import { Ai_agent, Compose, Sliders_horizontal } from '@indxsearch/pixl';
import type { SearchContextType } from '../context/SearchContext';
import { useSearchOrAsk } from '../hooks/useSearchOrAsk';
import { useAskFlow } from '../hooks/useAskFlow';
import type { SearchOrAskMode } from '../utils/searchOrAsk';
import type { SearchOrAskState } from '../hooks/useSearchOrAsk';
import { SearchInput } from './SearchInput';
import { SearchResults, type SearchResultsProps } from './SearchResults';
import { AskOffer, type AskOfferProps } from './AskOffer';
import { AskPanel } from './AskPanel';
import styles from './SearchOrAsk.module.css';

/** The words of the layout's own controls; the offer's are AskOffer's (`words`). */
export interface SearchOrAskLabels {
  filters: string;
  assistant: string;
  newConversation: string;
  searching: string;
  composer: string;
  showResults: string;
}

const LABELS: SearchOrAskLabels = {
  filters: 'Filters',
  assistant: 'Assistant',
  newConversation: 'New conversation',
  searching: 'The assistant is searching…',
  composer: 'Ask the assistant…',
  showResults: 'Show results',
};

export interface SearchOrAskProps {
  /** The filter panels: the column's Filters. */
  filters?: React.ReactNode;
  /** A result, as SearchResults draws it. */
  renderResult: SearchResultsProps['children'];
  /** The rest of SearchResults' props: fields, resultsPerPage, showScore... */
  results?: Omit<SearchResultsProps, 'children' | 'searchOrAsk'>;
  /** The page's own Search or ask mode, in place of the dataset's. */
  mode?: SearchOrAskMode;
  /** The empty assistant: what it does, and questions to start from. */
  intro?: React.ReactNode;
  examples?: string[];
  /** The page's own start (a default order, search settings), run again when Clear takes off an
   *  order the assistant put on. */
  restore?: (ctx: SearchContextType) => void;
  /** Where the offer to ask shows: `row` (default), AskOffer above the results with the field's
   *  quiet Ask; `chip`, all of it in the field's chip. */
  offer?: 'row' | 'chip';
  /** The offer's words, for your language and voice (AskOffer's `words`). */
  words?: AskOfferProps['words'];
  /** The layout's own words. */
  labels?: Partial<SearchOrAskLabels>;
  /** The search field's placeholder, in place of "Search or ask". */
  placeholder?: string;
  autoFocus?: boolean;
  /** Under this width (px) the column folds into two buttons under the field. Default 800. */
  narrowBelow?: number;
  /** Each judgement, for a readout (the Indx demos' scenarios). */
  onJudged?: (sor: SearchOrAskState) => void;
  className?: string;
}

/** Hands each judgement to `onJudged`, once per change of what the judge read. Not on the state
 *  object itself: useSearchOrAsk returns a new one every render, so a page that keeps the judgement
 *  in its own state (the democenter's readout) re-rendered, judged anew and looped (16 Nov 2026). */
export function useJudged(onJudged: ((sor: SearchOrAskState) => void) | undefined, sor: SearchOrAskState) {
  const latest = useRef(sor);
  latest.current = sor;
  useEffect(() => { onJudged?.(latest.current); },
    [onJudged, sor.available, sor.p, sor.answerable, sor.finished, sor.found, sor.criteria, sor.offer, sor.offerRow,
     sor.offerKind, sor.door, sor.mode, sor.held, sor.notFound, sor.text, sor.refocus]);
}

/** The layout's width, against the fold. */
export function useNarrow(ref: React.RefObject<HTMLElement | null>, below: number) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (!ref.current || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width <= below));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref, below]);
  return narrow;
}

type Panel = 'filters' | 'assistant';


/** The empty assistant: what it does, questions to start from, its own field. */
function EmptyAssistant({ intro, examples, onAsk, onExample, placeholder }:
  { intro?: React.ReactNode; examples?: string[]; onAsk: (text: string) => void; onExample: (text: string) => void; placeholder: string }) {
  const [draft, setDraft] = useState('');
  return (
    <div className={styles.assistantEmpty}>
      {intro && <p>{intro}</p>}
      {examples && examples.length > 0 && <Suggestions items={examples} onPick={onExample} />}
      <Composer value={draft} onChange={setDraft} onSend={t => { setDraft(''); onAsk(t); }} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

/** In the results' place while the page waits for the assistant's search. */
function Working({ text }: { text: string }) {
  return <div className={styles.working}><StreamStatus spinner="searching">{text}</StreamStatus></div>;
}

/**
 * Search or ask as a search component (16 Nov 2026, Notes/search-or-ask-kit-plan-2026-11-16.md): the
 * field with its quiet Ask, the offer above the results, and beside them a column that two buttons
 * switch between the filters and the assistant. The conversation stays in the column while the list
 * becomes what the assistant found, so the answer and the records are side by side, and going back to
 * the filters keeps the conversation (both panels stay mounted). The wait after asking, the empty
 * assistant and a narrow screen (two buttons under the field, the panel in the results' place) are
 * handled. The field is as wide as the results, never across the column. Inside a SearchProvider.
 *
 * The other layouts drawn the same day (one global field that searches or asks, the answer with its
 * picks in the filters' place) were built and taken out again: a search page is to be designed as a
 * page, apart from this component.
 *
 * ```tsx
 * <SearchProvider ...>
 *   <SearchOrAsk filters={<ValueFilterPanel field="genres" />} renderResult={r => <Film {...r} />}
 *                examples={['Films about grief', 'Who directed Titanic?']} />
 * </SearchProvider>
 * ```
 */
export function SearchOrAsk({
  filters, renderResult, results, mode, intro, examples, restore, offer = 'row', words,
  labels, placeholder, autoFocus = true, narrowBelow = 800, onJudged, className = '',
}: SearchOrAskProps) {
  const said = { ...LABELS, ...labels };
  const ref = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(ref, narrowBelow);
  const sor = useSearchOrAsk({ mode });
  const flow = useAskFlow({ searchOrAsk: sor, restore });
  const [panel, setPanel] = useState<Panel>('filters');
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  useJudged(onJudged, sor);
  useEffect(() => { if (!narrow) setOpen(false); }, [narrow]);

  // Asking turns the column to the assistant (on a narrow screen, opens it); a proactive start too,
  // which leaves the list as it is.
  const ask = (text: string, how?: { proactive?: boolean }) => {
    flow.ask(text, how);
    setPanel('assistant');
    if (narrow) setOpen(true);
  };
  const askHere = (text: string) => { setDraft(''); ask(text); };
  const askExample = (text: string) => { flow.askExample(text); setPanel('assistant'); if (narrow) setOpen(true); };

  const panels: { value: Panel; label: string; icon: React.ComponentType<{ size?: number; color?: string }> }[] = [
    { value: 'filters', label: said.filters, icon: Sliders_horizontal },
    { value: 'assistant', label: said.assistant, icon: Ai_agent },
  ];
  // The switch: two buttons over the column, the current one secondary and the other ghost.
  const head = (
    <div className={styles.buttons} role="group" aria-label="Side panel">
      {panels.map(p => (
        <Button key={p.value} size="micro" variant={panel === p.value ? 'secondary' : 'ghost'} aria-pressed={panel === p.value}
                iconLeft={<p.icon />} onClick={() => setPanel(p.value)}>{p.label}</Button>
      ))}
    </div>
  );

  const toggle = (value: Panel) => {
    if (open && panel === value) setOpen(false);
    else { setPanel(value); setOpen(true); }
  };

  // Both panels stay mounted: switching to the filters must not throw the conversation away.
  const side = (
    <div className={styles.side}>
      {!narrow && <div className={styles.sideHead}>{head}</div>}
      <div className={styles.sidePanels}>
        <div className={styles.sideBody} hidden={panel !== 'filters'}>{filters}</div>
        <div className={`${styles.sideBody} ${styles.assistant}`} hidden={panel !== 'assistant'}>
          {flow.question ? (
            <>
              <div className={styles.assistantHead}>
                <Button variant="ghost" size="micro" iconLeft={<Compose />} onClick={flow.newConversation}>{said.newConversation}</Button>
              </div>
              <AskPanel key={flow.run} {...flow.panelProps} followUps fill className={styles.askFill} />
            </>
          ) : (
            <EmptyAssistant intro={intro} examples={examples} onAsk={askHere} onExample={askExample} placeholder={said.composer} />
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className={`${styles.wrapper} ${className}`} ref={ref}>
      <Base className={styles.component}>
        <div className={styles.main}>
          <div className={styles.header}>
            <SearchInput showFocus={false} className={styles.searchInput} autoFocus={autoFocus} askOffer={offer === 'row' ? 'door' : 'chip'}
                         {...flow.inputProps} onAsk={ask} {...(placeholder ? { placeholder } : {})} />
          </div>
          {narrow && (
            <div className={styles.mobileBar}>
              {open && <Button variant="secondary" size="micro" className={styles.mobileBack} onClick={() => setOpen(false)}>{said.showResults}</Button>}
              {panels.map(p => (
                <Button key={p.value} size="micro" variant={open && panel === p.value ? 'primary' : 'ghost'}
                        aria-pressed={open && panel === p.value} iconLeft={<p.icon />} onClick={() => toggle(p.value)}>{p.label}</Button>
              ))}
            </div>
          )}
          {narrow && open && <div className={styles.mobilePanel}>{side}</div>}
          <div className={styles.body} hidden={narrow && open}>
            {offer === 'row' && flow.offerShown && <AskOffer searchOrAsk={sor} onAsk={ask} words={words} className={styles.offer} />}
            {flow.waiting && <Working text={said.searching} />}
            {/* The list stays under the offer, dimmed when the judge reads what is asked about as not
                in it. Only the wait after asking hides it. */}
            <div hidden={flow.waiting}>
              <SearchResults {...results} searchOrAsk={sor}>{renderResult}</SearchResults>
            </div>
          </div>
        </div>
        {/* The column takes the results' height and gives nothing to it: the panel fills it,
            scrolling inside, never stretching it. */}
        {!narrow && <div className={styles.column}><div className={styles.frame}>{side}</div></div>}
      </Base>
    </div>
  );
}
