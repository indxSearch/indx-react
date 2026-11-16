import { useState, type ReactNode } from 'react';
import { Button, Kbd, SearchField, SegmentedControl, ShimmerText, Tabs } from '@indxsearch/systm';
import { Ai_agent } from '@indxsearch/pixl';
import styles from './page.module.css';

// A mockup (16 Nov 2026): Search or ask's offer to ask, today against a proposal, drawn still for each
// moment of typing so the states sit side by side. Today every surface draws the hook's one `quick`
// state, and the page chooses one surface (the chip in the field, or QuickAnswer as a row above the
// results or under the field). The proposal gives each surface one job: the chip is the door, a quiet
// Ask wherever asking is allowed, never changing its words; the row is the offer, only when there is
// something to say (the hint, the sure offer, proactive's Thinking), in one place the page chooses.
// Enter asks only on the sure offer. No "quick answer": asking opens a conversation. The sure offer
// is split by what the judge read (the kit plan, Notes/search-or-ask-kit-plan-2026-11-16.md): it says
// only what the judgement knows, from `answerable`, `found` and, on a catalogue, `describes`.

type Variant = 'today' | 'proposal';
type Mode = 'strict' | 'soft' | 'open' | 'inviting' | 'proactive';
type TodayPlace = 'row' | 'below' | 'chip';
type RowPlace = 'field' | 'results';
/** What the judge read in the text: nothing to say, a question starting, a maybe, sure and finished. */
type Judge = 'none' | 'start' | 'half' | 'sure';
type Quick = 'none' | 'invite' | 'hint' | 'ready' | 'thinking' | 'ask';

const MOMENTS: { text: string; judge: Judge; title: string; when: string }[] = [
  { text: 'tom hanks', judge: 'none', title: 'A lookup', when: 'A name. The judge has nothing to say.' },
  { text: 'who dir', judge: 'start', title: 'A question starting', when: 'The judge reads a question beginning (the hint score).' },
  { text: 'films about grief', judge: 'half', title: 'Maybe a question', when: 'Between the hide and the strong line: a quiet offer.' },
  { text: 'who directed titanic?', judge: 'sure', title: 'Sure and finished', when: 'Over the strong line, and finished.' },
];

const sweeps = (m: Mode) => m === 'inviting' || m === 'proactive';
const always = (m: Mode) => m === 'open' || sweeps(m);

/** The hook's `quick` today, as useSearchOrAsk decides it (simplified to the judge's four readings). */
function quickOf(mode: Mode, judge: Judge): Quick {
  if (judge === 'sure') return mode === 'proactive' ? 'thinking' : 'ready';
  if (judge === 'half') return mode === 'strict' ? 'none' : sweeps(mode) ? 'hint' : 'invite';
  if (judge === 'start') return sweeps(mode) ? 'hint' : mode === 'open' ? 'ask' : 'none';
  return always(mode) ? 'ask' : 'none';
}

export default function SearchOrAskOffersMockup() {
  const [variant, setVariant] = useState<Variant>('today');
  const [mode, setMode] = useState<Mode>('open');
  const [todayPlace, setTodayPlace] = useState<TodayPlace>('row');
  const [rowPlace, setRowPlace] = useState<RowPlace>('results');

  return (
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.pageTitle}>Search or ask: the offer</h1>
        <p className={styles.desc}>
          The offer to ask, at four moments of typing, today and as proposed. Choose the dataset's mode and where the offer goes.
          Still pictures, no server: each moment is what the field and the offer show once the judge has read the text.
        </p>
      </div>

      <Tabs value={variant} onValueChange={v => setVariant(v as Variant)} items={[
        { label: 'Today', value: 'today' },
        { label: 'Proposal', value: 'proposal' },
      ]} />

      <div className={styles.controls}>
        <span className={styles.controlLabel}>Mode</span>
        <SegmentedControl<Mode> size="micro" value={mode} onChange={setMode} items={[
          { value: 'strict', label: 'Strict' }, { value: 'soft', label: 'Soft' }, { value: 'open', label: 'Open' },
          { value: 'inviting', label: 'Inviting' }, { value: 'proactive', label: 'Proactive' },
        ]} />
        <span className={styles.controlLabel}>Offer</span>
        {variant === 'today' ? (
          <SegmentedControl<TodayPlace> size="micro" value={todayPlace} onChange={setTodayPlace} items={[
            { value: 'row', label: 'Row' }, { value: 'below', label: 'Below' }, { value: 'chip', label: 'Chip' },
          ]} />
        ) : (
          <SegmentedControl<RowPlace> size="micro" value={rowPlace} onChange={setRowPlace} items={[
            { value: 'field', label: 'Row under the field' }, { value: 'results', label: 'Row above the results' },
          ]} />
        )}
      </div>

      <p className={styles.note}>
        {variant === 'today'
          ? 'Every surface draws the same state, and the page picks one surface for all of them. In open, inviting and proactive a text the judge has nothing to say about still gets an Ask, which the row draws as the typed text again; and Enter asks on anything.'
          : 'The chip is the door: a quiet Ask, wherever asking is allowed, the same words every time. The row is the offer, only when there is something to say: the hint, the sure offer, Thinking. Enter asks only on the sure offer; otherwise it searches, as a search field does.'}
      </p>

      {variant === 'proposal' && <SureKinds place={rowPlace} />}

      {variant === 'proposal' && <h2 className={styles.subTitle}>Typing, moment by moment</h2>}
      <div className={styles.moments}>
        {MOMENTS.map(m => (
          <section key={m.text} className={styles.moment}>
            <div className={styles.momentHead}>
              <span className={styles.momentTitle}>{m.title}</span>
              <span className={styles.momentWhen}>{m.when}</span>
            </div>
            {variant === 'today'
              ? <Today mode={mode} place={todayPlace} text={m.text} quick={quickOf(mode, m.judge)} />
              : <Proposal mode={mode} place={rowPlace} text={m.text} judge={m.judge} quick={quickOf(mode, m.judge)} />}
          </section>
        ))}
      </div>
    </main>
  );
}

// ── The page around the offer ────────────────────────────────────────────────────────────────────

function Page({ field, under, above, enter, dim }: { field: ReactNode; under?: ReactNode; above?: ReactNode; enter: string; dim?: boolean }) {
  return (
    <div className={styles.page}>
      {field}
      {under}
      {above}
      <div className={`${styles.results} ${dim ? styles.dimmed : ''}`} aria-hidden="true">
        {[72, 58, 64].map((w, i) => <div key={i} className={styles.result}><span style={{ width: `${w}%` }} /><span style={{ width: `${w - 25}%` }} /></div>)}
      </div>
      <div className={styles.enter}><Kbd>↵</Kbd> {enter}</div>
    </div>
  );
}

function Field({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <SearchField value={text} readOnly clearable={false} placeholder="Search or ask" aria-label="Search">
      {children}
      <Button variant="ghost" size="micro">Clear</Button>
    </SearchField>
  );
}

/** A row's frame, QuickAnswer's: a tone above the page, one height, the assistant's icon first. */
function Row({ children, empty }: { children?: ReactNode; empty?: boolean }) {
  return (
    <div className={`${styles.row} ${empty ? styles.rowEmpty : ''}`}>
      {!empty && <span className={styles.rowIcon} aria-hidden="true"><Ai_agent size={14} color="currentColor" /></span>}
      {children}
    </div>
  );
}

// ── Today ────────────────────────────────────────────────────────────────────────────────────────

function Today({ mode, place, text, quick }: { mode: Mode; place: TodayPlace; text: string; quick: Quick }) {
  const enter = quick === 'ready' || always(mode) ? 'asks the assistant' : 'searches';
  const chip = place === 'chip' ? <TodayChip quick={quick} /> : null;
  const row = place !== 'chip' && quick !== 'none' ? <TodayRow quick={quick} text={text} /> : null;
  // Below keeps its row's height while Search or ask is on; the row above the results comes and goes.
  const under = place === 'below' ? (row ?? <Row empty />) : null;
  return <Page field={<Field text={text}>{chip}</Field>} under={under} above={place === 'row' ? row : null} enter={enter} />;
}

function TodayChip({ quick }: { quick: Quick }) {
  if (quick === 'none') return null;
  if (quick === 'thinking') return <span className={styles.thinking}><Ai_agent size={14} color="currentColor" /><ShimmerText>Thinking</ShimmerText></span>;
  return (
    <Button variant={quick === 'ready' ? 'primary' : 'ghost'} size="micro" iconLeft={<Ai_agent />} iconRight={quick === 'ready' ? <Kbd>Enter ↵</Kbd> : undefined}>
      {quick === 'ready' ? 'Ask' : quick === 'hint' ? <ShimmerText>For a quick answer, type a bit more</ShimmerText> : quick === 'invite' ? 'Ask about this' : 'Ask'}
    </Button>
  );
}

function TodayRow({ quick, text }: { quick: Quick; text: string }) {
  if (quick === 'thinking') return <Row><ShimmerText className={styles.rowText}>Thinking</ShimmerText></Row>;
  if (quick === 'hint') return <Row><span className={styles.rowText}><ShimmerText>For a quick answer, type a bit more</ShimmerText></span></Row>;
  if (quick === 'invite') return <Row><span className={styles.rowText}>Ask about this</span></Row>;
  return (
    <Row>
      <span className={`${styles.rowText} ${styles.rowStrong}`}>{text}</span>
      <span className={styles.rowActions}>
        <span className={styles.rowEnter}><Kbd>↵</Kbd> to ask</span>
        <Button variant={quick === 'ready' ? 'primary' : 'ghost'} size="micro">{quick === 'ready' ? 'Ask the assistant' : 'Ask'}</Button>
      </span>
    </Row>
  );
}

// ── The proposal ─────────────────────────────────────────────────────────────────────────────────

function Proposal({ mode, place, text, judge, quick }: { mode: Mode; place: RowPlace; text: string; judge: Judge; quick: Quick }) {
  // The door: wherever asking is allowed. Always in open, inviting and proactive; in soft once the
  // judge thinks it may be a question; never in strict. Gone while proactive starts on its own.
  const door = quick !== 'thinking' && (always(mode) || (mode === 'soft' && (judge === 'half' || judge === 'sure')));
  const chip = door ? <Button variant="ghost" size="micro" iconLeft={<Ai_agent />} title="Ask the assistant">Ask</Button> : null;
  const offer = quick === 'hint' || quick === 'ready' || quick === 'thinking' ? quick : null;
  const row = offer === 'thinking' ? <Row><ShimmerText className={styles.rowText}>Thinking</ShimmerText></Row>
    : offer === 'hint' ? <Row><span className={styles.rowText}><ShimmerText>Type a bit more to ask the assistant</ShimmerText></span></Row>
    : offer === 'ready' ? (
      <Row>
        <span className={`${styles.rowText} ${styles.rowStrong}`}>The assistant can answer this</span>
        <span className={styles.rowActions}>
          <span className={styles.rowEnter}><Kbd>↵</Kbd></span>
          <Button variant="primary" size="micro">Ask the assistant</Button>
        </span>
      </Row>
    ) : null;
  // Under the field the row keeps its place while Search or ask is on, so it appearing moves nothing.
  const under = place === 'field' ? (row ?? <Row empty />) : null;
  return <Page field={<Field text={text}>{chip}</Field>} under={under} above={place === 'results' ? row : null}
               enter={quick === 'ready' ? 'asks the assistant' : 'searches'} />;
}

// ── The sure offer, by what the judge read ───────────────────────────────────────────────────────

type Kind = 'answer' | 'ask' | 'notFound' | 'describe';

const KINDS: { kind: Kind; text: string; title: string; when: string; says: string; button: string }[] = [
  { kind: 'answer', text: 'who directed titanic?', title: 'answer', when: 'A question, and the judge reads the top results as able to answer it (answerable ≥ 0.50).',
    says: 'The results hold an answer to this', button: 'Ask the assistant' },
  { kind: 'ask', text: 'what is a good film to watch after a breakup?', title: 'ask', when: 'A question, answerable below the line or not said: nothing claimed about the answer.',
    says: 'Ask the assistant about this', button: 'Ask the assistant' },
  { kind: 'notFound', text: 'which kaurismäki films are on here?', title: 'notFound', when: 'What is asked about is not among the results (found below its line, 0.3). The list dims.',
    says: 'Not among these results', button: 'Ask the assistant' },
  { kind: 'describe', text: 'feel good films from the 90s with a dog', title: 'describe', when: 'On a catalogue, a description of what to list rather than a question: asking puts picks or filters on the list.',
    says: 'Let the assistant find what matches', button: 'Find with the assistant' },
];

/** The four kinds of sure offer side by side, each on its own page, in the row's chosen place. */
function SureKinds({ place }: { place: RowPlace }) {
  return (
    <>
      <h2 className={styles.subTitle}>The sure offer, by what the judge read</h2>
      <p className={styles.note}>
        The sure offer says only what the judgement knows. Enter asks on all four. Whether <code>answer</code> should exist before
        <code> answerable</code> is measured against how the asks ended is open: without it, every question is <code>ask</code>.
      </p>
      <div className={styles.moments}>
        {KINDS.map(k => {
          const row = (
            <Row>
              <span className={`${styles.rowText} ${styles.rowStrong}`}>{k.says}</span>
              <span className={styles.rowActions}>
                <span className={styles.rowEnter}><Kbd>↵</Kbd></span>
                <Button variant="primary" size="micro">{k.button}</Button>
              </span>
            </Row>
          );
          return (
            <section key={k.kind} className={styles.moment}>
              <div className={styles.momentHead}>
                <span className={styles.momentTitle}><code>{k.title}</code></span>
                <span className={styles.momentWhen}>{k.when}</span>
              </div>
              <Page field={<Field text={k.text}><Button variant="ghost" size="micro" iconLeft={<Ai_agent />}>Ask</Button></Field>}
                    under={place === 'field' ? row : null} above={place === 'results' ? row : null}
                    dim={k.kind === 'notFound'} enter="asks the assistant" />
            </section>
          );
        })}
      </div>
    </>
  );
}
