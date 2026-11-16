import { useState, type ReactNode } from 'react';
import {
  AnswerActions, AssistantMessage, Button, Checkbox, CitationRef, Composer, Kbd, SearchField, SegmentedControl,
  Suggestions, Tabs, ToolStep, ToolSteps, UserMessage,
} from '@indxsearch/systm';
import { Ai_agent, Search, Sliders_horizontal } from '@indxsearch/pixl';
import { ANSWER, PICKS, QUESTION, SEARCHED, SEARCH_COUNT, STEPS, type Film } from '../ai-picks/data';
import styles from './page.module.css';

// A mockup (16 Nov 2026): where Search or ask's answer lives on a page, to choose what intrface
// bundles as its answering kit. Five layouts (a drawer over the page was drawn and dropped the same
// day), each in two states: while typing (the results, with the
// offer row above them, as decided the same day) and answered. The data is the AI picks mockup's: a
// film catalogue asked for queer movies, which no field holds, so the answer's picks are the list.
// Built from systm's chat parts (AssistantMessage, Composer, CitationRef, ToolSteps, AnswerActions).

type Variant = 'global' | 'side' | 'picks' | 'inline' | 'support';
type Stage = 'typing' | 'answered';

const ABOUT: Record<Variant, ReactNode> = {
  global: <>One field on top that is search or ask, with the mode beside it. Asking turns the page into the answer: the conversation in the middle, the picks under the answer, follow-ups typed into the same field. Search brings the results and filters back. As Perplexity or Google's AI mode: clear, and the page is about one thing at a time.</>,
  side: <>The democenter's design: the column beside the results switches between Filters and Assistant. The conversation stays in the column while the list becomes the picks, so the visitor reads the answer and the films side by side, and can go back to the filters without losing the conversation. Unconventional, and dense on a narrow screen.</>,
  picks: <>For proactive: no chat around it. The answer stands on top of the results and the list is the picks, the search a click away. Asking on is a button; the conversation opens in place, under the answer. A search page that answers, rather than a chat beside a search page.</>,
  inline: <>Asking turns the results column into the answer: the question, the answer with its steps, the follow-up field, and the picks under it as the list. The filters stay beside it, and Back to results brings the search again. As C, but chosen by asking rather than started by proactive, and a conversation rather than a card.</>,
  support: <>For a support or help site, not a catalogue: an Ask button in the page's corner opens a small chat window over the corner, and the page stays usable beside it. The answer cites the articles it read, which open in the page. Apart from the search field on purpose: a visitor asks for help, not for a list.</>,
};

export default function SearchOrAskAnsweringMockup() {
  const [variant, setVariant] = useState<Variant>('global');
  const [stage, setStage] = useState<Stage>('answered');

  return (
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.pageTitle}>Search or ask: answering</h1>
        <p className={styles.desc}>
          Where the answer lives once a visitor asks, to choose what intrface bundles. Each layout while typing (the offer row above
          the results) and once answered. Mock data: a film catalogue asked "{QUESTION}".
        </p>
      </div>
      <Tabs value={variant} onValueChange={v => setVariant(v as Variant)} items={[
        { label: 'A · Global search and ask', value: 'global' },
        { label: 'B · Filters / Assistant', value: 'side' },
        { label: 'C · Answer and picks', value: 'picks' },
        { label: 'E · Answer in the results', value: 'inline' },
        { label: 'F · Support chat', value: 'support' },
      ]} />
      <div className={styles.controls}>
        <SegmentedControl<Stage> size="micro" value={stage} onChange={setStage} items={[
          { value: 'typing', label: 'Typing' }, { value: 'answered', label: 'Answered' },
        ]} />
      </div>
      <p className={styles.note}>{ABOUT[variant]}</p>
      <div className={styles.frame}>
        {variant === 'global' && <Global stage={stage} />}
        {variant === 'side' && <Side stage={stage} />}
        {variant === 'picks' && <AnswerAndPicks stage={stage} />}
        {variant === 'inline' && <InResults stage={stage} />}
        {variant === 'support' && <Support stage={stage} />}
      </div>
    </main>
  );
}

// ── Shared parts ─────────────────────────────────────────────────────────────────────────────────

function Field({ before, chip = true, placeholder = 'Search or ask', value = QUESTION }: { before?: ReactNode; chip?: boolean; placeholder?: string; value?: string }) {
  return (
    <div className={styles.fieldRow}>
      {before}
      <div className={styles.field}>
        <SearchField value={value} readOnly clearable={false} placeholder={placeholder} aria-label="Search">
          {chip && <Button variant="ghost" size="micro" iconLeft={<Ai_agent />}>Ask</Button>}
          <Button variant="ghost" size="micro">Clear</Button>
        </SearchField>
      </div>
    </div>
  );
}

/** The offer row above the results, as decided: the sure offer. */
function OfferRow() {
  return (
    <div className={styles.offer}>
      <span className={styles.offerIcon}><Ai_agent size={14} color="currentColor" /></span>
      <span className={styles.offerText}>Ask the assistant about this</span>
      <span className={styles.offerEnter}><Kbd>↵</Kbd></span>
      <Button variant="primary" size="micro">Ask the assistant</Button>
    </div>
  );
}

function Filters() {
  return (
    <div className={styles.filters}>
      <span className={styles.filterTitle}>Genres</span>
      {['Drama', 'Romance', 'Comedy', 'History', 'Thriller'].map((g, i) => <Checkbox key={g} label={g} defaultChecked={false} score={String([412, 230, 198, 87, 64][i])} />)}
      <span className={styles.filterTitle}>Decade</span>
      {['2010s', '2000s', '1990s'].map(d => <Checkbox key={d} label={d} />)}
    </div>
  );
}

function FilmRow({ film, n, why, dim }: { film: Film; n?: number; why?: string; dim?: boolean }) {
  return (
    <div className={`${styles.film} ${dim ? styles.dim : ''}`}>
      {n != null && <span className={styles.filmN}>{n}</span>}
      <div className={styles.poster} aria-hidden="true" />
      <div className={styles.filmBody}>
        <span className={styles.filmTitle}>{film.title} <span className={styles.filmYear}>{film.year}</span></span>
        <span className={styles.filmMeta}>{film.genres.join(', ')}</span>
        {why && <span className={styles.filmWhy}>{why}</span>}
      </div>
    </div>
  );
}

function SearchList({ count = SEARCH_COUNT }: { count?: number }) {
  return (
    <div className={styles.list}>
      <span className={styles.listHead}>{count} results</span>
      {SEARCHED.map(f => <FilmRow key={f.key} film={f} />)}
    </div>
  );
}

function PicksList({ compact }: { compact?: boolean }) {
  return (
    <div className={styles.list}>
      <span className={styles.listHead}>The assistant's picks <Button variant="ghost" size="micro" iconLeft={<Search />}>Search results ({SEARCH_COUNT})</Button></span>
      {(compact ? PICKS.slice(0, 5) : PICKS).map(p => <FilmRow key={p.key} film={p} n={p.n} why={p.why} />)}
    </div>
  );
}

/** The answer's text with each [n] as a citation mark. */
function Cited() {
  return (
    <p className={styles.answerText}>
      {ANSWER.split(/(\[\d+\])/).map((p, i) => {
        const m = /^\[(\d+)\]$/.exec(p);
        return m ? <CitationRef key={i} n={Number(m[1])} title={PICKS.find(x => x.n === Number(m[1]))?.title} /> : <span key={i}>{p}</span>;
      })}
    </p>
  );
}

function Steps() {
  return (
    <ToolSteps summary={`Searched 3 times, read 74 films`}>
      {STEPS.map(s => <ToolStep key={s}>{s}</ToolStep>)}
    </ToolSteps>
  );
}

function Conversation({ composer = true }: { composer?: boolean }) {
  const [draft, setDraft] = useState('');
  return (
    <div className={styles.conversation}>
      <UserMessage>{QUESTION}</UserMessage>
      <AssistantMessage>
        <Steps />
        <Cited />
        <AnswerActions onCopy={() => {}} onFollowUp={() => {}} />
      </AssistantMessage>
      <Suggestions items={['Only from the last ten years', 'Which are comedies?']} onPick={() => {}} label="Ask on" />
      {composer && <div className={styles.composer}><Composer value={draft} onChange={setDraft} onSend={() => setDraft('')} placeholder="Ask a follow-up" /></div>}
    </div>
  );
}

// ── A: one field on top, search or ask ───────────────────────────────────────────────────────────

function Global({ stage }: { stage: Stage }) {
  const [mode, setMode] = useState<'search' | 'ask'>(stage === 'answered' ? 'ask' : 'search');
  const asking = stage === 'answered' && mode === 'ask';
  const modeSwitch = (
    <SegmentedControl<'search' | 'ask'> size="micro" value={stage === 'answered' ? mode : 'search'} onChange={setMode} items={[
      { value: 'search', label: 'Search', icon: <Search /> }, { value: 'ask', label: 'Ask', icon: <Ai_agent /> },
    ]} />
  );
  return (
    <div className={styles.pageCol}>
      <Field before={modeSwitch} chip={!asking} placeholder={asking ? 'Ask a follow-up' : 'Search or ask'} value={asking ? '' : QUESTION} />
      {asking ? (
        <div className={styles.globalAnswer}>
          <Conversation composer={false} />
          <PicksList />
        </div>
      ) : (
        <div className={styles.withFilters}>
          <Filters />
          <div className={styles.pageCol}>{stage === 'typing' && <OfferRow />}<SearchList /></div>
        </div>
      )}
    </div>
  );
}

// ── B: the column beside the results, Filters or Assistant ───────────────────────────────────────

function Side({ stage }: { stage: Stage }) {
  const [panel, setPanel] = useState<'filters' | 'assistant'>(stage === 'answered' ? 'assistant' : 'filters');
  const shown = stage === 'answered' ? panel : 'filters';
  return (
    <div className={styles.pageCol}>
      <Field />
      <div className={styles.sideLayout}>
        <div className={styles.pageCol}>
          {stage === 'typing' && <OfferRow />}
          {stage === 'answered' ? <PicksList /> : <SearchList />}
        </div>
        <aside className={styles.sideColumn}>
          <div className={styles.sideTabs}>
            <Button variant={shown === 'filters' ? 'secondary' : 'ghost'} size="micro" iconLeft={<Sliders_horizontal />} onClick={() => setPanel('filters')}>Filters</Button>
            <Button variant={shown === 'assistant' ? 'secondary' : 'ghost'} size="micro" iconLeft={<Ai_agent />} onClick={() => setPanel('assistant')}>Assistant</Button>
          </div>
          <div className={styles.sidePanel}>{shown === 'filters' ? <Filters /> : <Conversation />}</div>
        </aside>
      </div>
    </div>
  );
}

// ── C: the answer on top, the picks as the list ──────────────────────────────────────────────────

function AnswerAndPicks({ stage }: { stage: Stage }) {
  const [following, setFollowing] = useState(false);
  return (
    <div className={styles.pageCol}>
      <Field />
      <div className={styles.withFilters}>
        <Filters />
        <div className={styles.pageCol}>
          {stage === 'typing' ? (
            <>
              <div className={styles.offer}><span className={styles.offerIcon}><Ai_agent size={14} color="currentColor" /></span><span className={styles.offerText}>Thinking</span></div>
              <SearchList />
            </>
          ) : (
            <>
              <section className={styles.answerCard} aria-label="Answer">
                <div className={styles.answerHead}><Ai_agent size={14} color="currentColor" /> Answer</div>
                <Cited />
                {following ? <Conversation /> : (
                  <div className={styles.answerFoot}>
                    <Button variant="secondary" size="micro" iconLeft={<Ai_agent />} onClick={() => setFollowing(true)}>Ask a follow-up</Button>
                    <span className={styles.answerNote}>Read 74 films, picked 8</span>
                  </div>
                )}
              </section>
              <PicksList />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── E: the answer in the results' place ──────────────────────────────────────────────────────────

function InResults({ stage }: { stage: Stage }) {
  return (
    <div className={styles.pageCol}>
      <Field />
      <div className={styles.withFilters}>
        <Filters />
        {stage === 'typing' ? (
          <div className={styles.pageCol}><OfferRow /><SearchList /></div>
        ) : (
          <div className={styles.pageCol}>
            <div className={styles.inlineHead}>
              <Button variant="ghost" size="micro" iconLeft={<Search />}>Back to results ({SEARCH_COUNT})</Button>
            </div>
            <div className={styles.inlineAnswer}><Conversation /></div>
            <PicksList />
          </div>
        )}
      </div>
    </div>
  );
}

// ── F: a support chat from the page's corner ─────────────────────────────────────────────────────

const ARTICLES = [
  { n: 1, title: 'Change or cancel your subscription' },
  { n: 2, title: 'Refunds for annual plans' },
  { n: 3, title: 'Download your invoices' },
];

function Support({ stage }: { stage: Stage }) {
  const [draft, setDraft] = useState('');
  return (
    <div className={styles.supportStage}>
      <div className={styles.helpPage}>
        <div className={styles.helpHero}>
          <span className={styles.helpTitle}>How can we help?</span>
          <div className={styles.field}><SearchField value="" readOnly clearable={false} placeholder="Search the help centre" aria-label="Search help" /></div>
        </div>
        <div className={styles.helpGrid}>
          {['Billing', 'Your account', 'Getting started', 'Integrations', 'Security', 'Troubleshooting'].map(t => (
            <div key={t} className={styles.helpTile}><span className={styles.filmTitle}>{t}</span><span className={styles.filmMeta}>12 articles</span></div>
          ))}
        </div>
      </div>
      {stage === 'answered' && (
        <aside className={styles.chatWindow} aria-label="Support chat">
          <div className={styles.drawerHead}><span><Ai_agent size={14} color="currentColor" /> Help</span><Button variant="ghost" size="micro">Close</Button></div>
          <div className={styles.chatThread}>
            <UserMessage>can I get a refund if I cancel my yearly plan?</UserMessage>
            <AssistantMessage>
              <p className={styles.answerText}>
                Yes, within 30 days of the renewal date you get a full refund <CitationRef n={2} title={ARTICLES[1].title} />. Cancel from
                Settings, Billing <CitationRef n={1} title={ARTICLES[0].title} />, and the refund reaches your card in 5 to 10 days.
              </p>
              <div className={styles.sources}>
                {ARTICLES.slice(0, 2).map(a => <span key={a.n} className={styles.source}><span className={styles.filmN}>{a.n}</span>{a.title}</span>)}
              </div>
              <AnswerActions onCopy={() => {}} />
            </AssistantMessage>
            <Suggestions items={['Talk to a person', 'Download my invoices']} onPick={() => {}} label="Ask on" />
          </div>
          <Composer value={draft} onChange={setDraft} onSend={() => setDraft('')} placeholder="Ask about your account or billing" />
        </aside>
      )}
      <button type="button" className={styles.launcher} aria-label={stage === 'answered' ? 'Close help' : 'Open help'}>
        <Ai_agent size={14} color="currentColor" /> {stage === 'answered' ? 'Close' : 'Ask'}
      </button>
    </div>
  );
}
