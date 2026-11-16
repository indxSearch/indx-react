import React, { useEffect, useRef, useState } from 'react';
import { Base, Button, Composer, SearchField, StreamStatus, Suggestions, Tabs, Tooltip } from '@indxsearch/systm';
import { Ai_agent, Compose, Search, Sliders_horizontal } from '@indxsearch/pixl';
import { useSearchContext, type SearchContextType } from '../context/SearchContext';
import { useSearchOrAsk } from '../hooks/useSearchOrAsk';
import { useAskFlow } from '../hooks/useAskFlow';
import type { SearchOrAskMode } from '../utils/searchOrAsk';
import type { SearchOrAskState } from '../hooks/useSearchOrAsk';
import { SearchInput } from './SearchInput';
import { SearchResults, type SearchResultsProps } from './SearchResults';
import { AskOffer, type AskOfferProps } from './AskOffer';
import { AskPanel, type AskPanelHandle } from './AskPanel';
import { AskPicksList } from './AskPicksList';
import styles from './SearchOrAsk.module.css';

/** The words of the layout's own controls; the offer's are AskOffer's (`words`). */
export interface SearchOrAskLabels {
  filters: string;
  assistant: string;
  newConversation: string;
  searching: string;
  composer: string;
  showResults: string;
  search: string;
  ask: string;
  followUp: string;
  backToSearch: string;
}

const LABELS: SearchOrAskLabels = {
  filters: 'Filters',
  assistant: 'Assistant',
  newConversation: 'New conversation',
  searching: 'The assistant is searching…',
  composer: 'Ask the assistant…',
  showResults: 'Show results',
  search: 'Search',
  ask: 'Ask',
  followUp: 'Ask a follow-up',
  backToSearch: 'Search and filters',
};

export interface SearchOrAskProps {
  /** Where the answer lives (16 Nov 2026, Notes/search-or-ask-kit-plan-2026-11-16.md).
   *  - `global` (default): one field on top that searches or asks, with Search | Ask beside it.
   *    Asking turns the page into the answer: the conversation, and beside it what the assistant
   *    found; follow-ups are typed into the same field. Search brings the results and filters back.
   *    It starts no answer on its own: a proactive dataset is inviting here.
   *  - `side`: the column beside the results switches between the filters and the assistant, and the
   *    list becomes what the assistant found. The Indx demos' layout.
   *  - `picks`: once the answer comes, the filters' column holds the picks and the main column the
   *    answer, a card when proactive started it (Ask a follow-up opens the conversation). The
   *    proactive layout. */
  layout?: 'global' | 'side' | 'picks';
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
  /** How the column switches: tabs over it (default), two buttons, or a rail on its edge, with or
   *  without labels. */
  switcher?: 'tabs' | 'buttons' | 'rail' | 'rail-labels';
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
function useJudged(onJudged: ((sor: SearchOrAskState) => void) | undefined, sor: SearchOrAskState) {
  const latest = useRef(sor);
  latest.current = sor;
  useEffect(() => { onJudged?.(latest.current); },
    [onJudged, sor.available, sor.p, sor.answerable, sor.finished, sor.found, sor.criteria, sor.offer, sor.offerRow,
     sor.offerKind, sor.door, sor.mode, sor.held, sor.notFound, sor.text, sor.refocus]);
}

/** The layout's width, against the fold. */
function useNarrow(ref: React.RefObject<HTMLElement | null>, below: number) {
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

/**
 * Search or ask as a page: the field with its quiet Ask, the offer above the results, and the answer
 * where the layout puts it, with the wait after asking, the empty assistant and a narrow screen
 * handled (16 Nov 2026, Notes/search-or-ask-kit-plan-2026-11-16.md). Inside a SearchProvider.
 *
 * `layout="side"`: the column beside the results switches between Filters and Assistant. The
 * conversation stays in the column while the list becomes what the assistant found, so the answer
 * and the records are side by side, and going back to the filters keeps the conversation. Both
 * panels stay mounted. On a narrow screen two buttons under the field open either in the results'
 * place.
 *
 * ```tsx
 * <SearchProvider ...>
 *   <SearchOrAsk layout="side" filters={<ValueFilterPanel field="genres" />} renderResult={r => <Film {...r} />}
 *                examples={['Films about grief', 'Who directed Titanic?']} />
 * </SearchProvider>
 * ```
 */
export const SearchOrAsk: React.FC<SearchOrAskProps> = ({ layout = 'global', ...props }) =>
  layout === 'side' ? <SideLayout {...props} /> : layout === 'picks' ? <PicksLayout {...props} /> : <GlobalLayout {...props} />;

type LayoutProps = Omit<SearchOrAskProps, 'layout'>;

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

function SideLayout({
  filters, renderResult, results, mode, intro, examples, restore, switcher = 'tabs', offer = 'row', words,
  labels, placeholder, autoFocus = true, narrowBelow = 800, onJudged, className = '',
}: LayoutProps) {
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
  const rail = switcher.startsWith('rail') && !narrow;
  const labelled = switcher === 'rail-labels';

  const head = switcher === 'buttons' ? (
    <div className={styles.buttons} role="group" aria-label="Side panel">
      {panels.map(p => (
        <Button key={p.value} size="micro" variant={panel === p.value ? 'secondary' : 'ghost'} aria-pressed={panel === p.value}
                iconLeft={<p.icon />} onClick={() => setPanel(p.value)}>{p.label}</Button>
      ))}
    </div>
  ) : (
    <Tabs size="micro" value={panel} onValueChange={v => setPanel(v as Panel)} aria-label="Side panel"
          items={panels.map(p => ({ value: p.value, label: p.label, icon: <p.icon color="currentColor" /> }))} />
  );

  // An icon rail on the panel's edge: ghost buttons, the current one marked by a rule on the edge it
  // shares with the panel (the underline tab's mark, turned on its side).
  const railNav = (
    <nav className={`${styles.rail} ${labelled ? styles.labelled : ''}`} aria-label="Side panel">
      {panels.map(p => {
        const item = (
          <Button key={p.value} variant="ghost" size="micro" aria-pressed={panel === p.value}
                  className={`${styles.railItem} ${panel === p.value ? styles.current : ''}`} onClick={() => setPanel(p.value)}
                  {...(labelled ? {} : { 'aria-label': p.label })}>
            <span className={styles.railIcon}><p.icon size={16} color="currentColor" /></span>
            {labelled && <span className={styles.railLabel}>{p.label}</span>}
          </Button>
        );
        return labelled ? item : <Tooltip key={p.value} content={p.label} position="left">{item}</Tooltip>;
      })}
    </nav>
  );

  const toggle = (value: Panel) => {
    if (open && panel === value) setOpen(false);
    else { setPanel(value); setOpen(true); }
  };

  // Both panels stay mounted: switching to the filters must not throw the conversation away.
  const side = (
    <div className={`${styles.side} ${rail ? styles.withRail : ''}`}>
      {!narrow && (rail ? railNav : <div className={styles.sideHead}>{head}</div>)}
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
        {!narrow && <div className={`${styles.column} ${rail ? styles.railed : ''}`}><div className={styles.frame}>{side}</div></div>}
      </Base>
    </div>
  );
}

// ── global: one field that searches or asks, and the page turns to the answer ──────────────────

function GlobalLayout({
  filters, renderResult, results, mode, intro, examples, restore, words, labels, placeholder, autoFocus = true,
  narrowBelow = 800, onJudged, className = '',
}: LayoutProps) {
  const said = { ...LABELS, ...labels };
  const ref = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(ref, narrowBelow);
  // An answer here replaces the page: none starts on its own.
  const sor = useSearchOrAsk({ mode, proactive: false });
  const flow = useAskFlow({ searchOrAsk: sor, restore });
  const panel = useRef<AskPanelHandle>(null);
  // SearchField takes no ref: the ask field is reached through its wrapper.
  const field = useRef<HTMLDivElement>(null);
  const focusField = () => field.current?.querySelector('input')?.focus();
  const [view, setView] = useState<'search' | 'ask'>('search');
  const [draft, setDraft] = useState('');
  useJudged(onJudged, sor);

  const ask = (text: string, how?: { proactive?: boolean }) => { flow.ask(text, how); setView('ask'); setDraft(''); };
  const askExample = (text: string) => { flow.askExample(text); setView('ask'); };
  // In Ask, the top field asks: the first question starts the conversation, the next ones follow up.
  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    if (flow.question) panel.current?.followUp(text);
    else ask(text);
  };

  // Search | Ask as the layout's own tabs, across its top (16 Nov 2026: beside the field, a segmented
  // control, it read as part of the field and not as two views of the page).
  const viewTabs = (
    <Tabs value={view} onValueChange={v => setView(v as 'search' | 'ask')} aria-label={`${said.search} or ${said.ask}`}
          items={[{ value: 'search', label: said.search, icon: <Search color="currentColor" /> }, { value: 'ask', label: said.ask, icon: <Ai_agent color="currentColor" /> }]} />
  );

  return (
    <div className={`${styles.wrapper} ${className}`} ref={ref}>
      <Base className={`${styles.global} ${narrow ? styles.narrow : ''}`}>
        {viewTabs}
        <div className={styles.header}>
          {view === 'search' ? (
            <SearchInput showFocus={false} className={styles.searchInput} autoFocus={autoFocus} askOffer="door"
                         {...flow.inputProps} onAsk={ask} {...(placeholder ? { placeholder } : {})} />
          ) : (
            <div ref={field} className={styles.searchInput}><SearchField value={draft} autoFocus clearable={false} searchIcon={<Ai_agent />}
                         placeholder={flow.question ? said.followUp : said.composer} aria-label={flow.question ? said.followUp : said.composer}
                         onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDraft(e.target.value)}
                         onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') { e.preventDefault(); send(); } }} /></div>
          )}
        </div>
        {/* The search, with its filters on the right. */}
        <div className={styles.globalSearch} hidden={view !== 'search'}>
          <div className={styles.body}>
            {flow.offerShown && <AskOffer searchOrAsk={sor} onAsk={ask} words={words} className={styles.offer} />}
            <SearchResults {...results} searchOrAsk={sor}>{renderResult}</SearchResults>
          </div>
          {filters && !narrow && <div className={styles.filters}>{filters}</div>}
        </div>
        {/* The answer: kept while the visitor looks at the search, so going back keeps the conversation. */}
        <div className={styles.globalAnswer} hidden={view !== 'ask'}>
          {flow.question ? (
            <>
              <div className={styles.conversation}>
                <div className={styles.assistantHead}>
                  <Button variant="ghost" size="micro" iconLeft={<Compose />} onClick={flow.newConversation}>{said.newConversation}</Button>
                </div>
                <AskPanel ref={panel} key={flow.run} {...flow.panelProps} onFollowUp={focusField} />
              </div>
              <div className={styles.found}>
                {flow.waiting ? <Working text={said.searching} /> : <SearchResults {...results} searchOrAsk={sor}>{renderResult}</SearchResults>}
              </div>
            </>
          ) : (
            <div className={styles.conversation}>
              <EmptyAssistant intro={intro} examples={examples} onAsk={ask} onExample={askExample} placeholder={said.composer} />
            </div>
          )}
        </div>
      </Base>
    </div>
  );
}

// ── picks: the answer, and the picks in the filters' place ───────────────────────────────────────

function PicksLayout({
  filters, renderResult, results, mode, restore, words, labels, placeholder, autoFocus = true, onJudged, className = '',
}: LayoutProps) {
  const said = { ...LABELS, ...labels };
  const { state } = useSearchContext();
  const sor = useSearchOrAsk({ mode });
  const flow = useAskFlow({ searchOrAsk: sor, restore });
  // Ask a follow-up turns a proactive answer's card into the conversation; Search and filters goes
  // back to the search, the answer kept for the next question.
  const [following, setFollowing] = useState(false);
  const [backToSearch, setBackToSearch] = useState(false);
  useJudged(onJudged, sor);
  useEffect(() => { setFollowing(false); setBackToSearch(false); }, [flow.run]);

  // The answer is the page while it is for what is in the field: asked, or started on its own for it.
  const answering = !!flow.question && !backToSearch
    && (flow.asked || (flow.proactive && state.query.trim() === flow.question));
  const picks = answering && flow.picks && flow.picks.picks.length > 0 ? flow.picks.picks : null;
  const card = flow.proactive && !following;

  return (
    <div className={`${styles.wrapper} ${className}`}>
      <Base className={styles.global}>
        <div className={styles.header}>
          <SearchInput showFocus={false} className={styles.searchInput} autoFocus={autoFocus} askOffer="door"
                       {...flow.inputProps} {...(placeholder ? { placeholder } : {})} />
        </div>
        {/* The column on the right, as in every layout: the filters, and the picks once they come. */}
        <div className={styles.globalSearch}>
          <div className={styles.body}>
            {!answering && flow.offerShown && <AskOffer searchOrAsk={sor} onAsk={flow.ask} words={words} className={styles.offer} />}
            {flow.question && (
              <div hidden={!answering} className={styles.picksAnswer}>
                <AskPanel key={flow.run} {...flow.panelProps} variant={card ? 'card' : 'conversation'}
                          followUps={!card} onFollowUp={() => setFollowing(true)} />
              </div>
            )}
            {answering && flow.waiting && <Working text={said.searching} />}
            {/* With the picks beside the answer, the list is theirs; without them, the search's. */}
            <div hidden={(answering && !!picks) || (answering && flow.waiting)}>
              <SearchResults {...results} searchOrAsk={sor}>{renderResult}</SearchResults>
            </div>
          </div>
          <div className={styles.filters}>
            {picks ? <AskPicksList picks={picks} onBack={() => setBackToSearch(true)} labels={{ back: said.backToSearch }} />
              : filters}
          </div>
        </div>
      </Base>
    </div>
  );
}
