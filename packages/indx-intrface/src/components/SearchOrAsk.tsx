import React, { useEffect, useRef, useState } from 'react';
import { Base, Button, Composer, StreamStatus, Suggestions, Tabs, Tooltip } from '@indxsearch/systm';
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
  /** Where the answer lives. `side`: the column beside the results switches between the filters and
   *  the assistant, and the list becomes what the assistant found. (`global` and `picks` follow.) */
  layout?: 'side';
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
export const SearchOrAsk: React.FC<SearchOrAskProps> = ({
  filters, renderResult, results, mode, intro, examples, restore, switcher = 'tabs', offer = 'row', words,
  labels, placeholder, autoFocus = true, narrowBelow = 800, onJudged, className = '',
}) => {
  const said = { ...LABELS, ...labels };
  const ref = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(ref, narrowBelow);
  const sor = useSearchOrAsk({ mode });
  const flow = useAskFlow({ searchOrAsk: sor, restore });
  const [panel, setPanel] = useState<Panel>('filters');
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  useEffect(() => { onJudged?.(sor); }, [onJudged, sor]);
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
            <div className={styles.assistantEmpty}>
              {intro && <p>{intro}</p>}
              {examples && examples.length > 0 && <Suggestions items={examples} onPick={askExample} />}
              <Composer value={draft} onChange={setDraft} onSend={askHere} placeholder={said.composer} aria-label={said.composer} />
            </div>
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
            {flow.waiting && (
              <div className={styles.working}><StreamStatus spinner="searching">{said.searching}</StreamStatus></div>
            )}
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
};
