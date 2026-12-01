import { useEffect, useRef, useState } from 'react';
import {
  Button, Tabs, Alert, AlertTitle, AlertDescription, Modal,
  ChatPanel, UserMessage, AssistantMessage, Composer, CitationRef, CitationList, StreamStatus, Suggestions, AnswerActions, ToolStep, ToolSteps, Reasoning,
  ChatLauncher,
} from '@indxsearch/systm';
import { Api, Book, Code, Database, Refresh, Search, Search_query } from '@indxsearch/pixl';
import styles from './page.module.css';

/**
 * The Chat family: ChatPanel, UserMessage / AssistantMessage, Composer, CitationRef /
 * CitationList, StreamStatus, Suggestions, AnswerActions, ToolStep / ToolSteps. Shown part by part, then assembled
 * as the docs assistant's Ask tab, one conversation state by state. Nothing here is wired to
 * a model; the live one is the Ask tab on v6.docs.indx.co.
 */

type Stage = 'empty' | 'searching' | 'streaming' | 'answered' | 'error' | 'limited';

const stages = [
  { label: 'Empty', value: 'empty' },
  { label: 'Searching', value: 'searching' },
  { label: 'Streaming', value: 'streaming' },
  { label: 'Answered', value: 'answered' },
  { label: 'Error', value: 'error' },
  { label: 'Rate limited', value: 'limited' },
];
const frames = [{ label: 'Desktop', value: 'desktop' }, { label: 'Phone', value: 'phone' }];
const modes = [{ label: 'Search', value: 'search' }, { label: 'Ask', value: 'ask' }];

const sourceIcon = { guide: <Book />, howto: <Search_query />, csharp: <Code />, http: <Api /> };

const question = 'How do I stop strangers from signing up on my server?';
const sources = [
  { n: 1, title: 'Server setup · Registration control', icon: sourceIcon.guide, href: '#' },
  { n: 2, title: 'Server setup · Deploy to Azure', icon: sourceIcon.guide, href: '#' },
];
const stop = (e: React.MouseEvent) => e.preventDefault();

function Assistant({ children }: { children: React.ReactNode }) {
  return <AssistantMessage label="Indx assistant">{children}</AssistantMessage>;
}

function Thread({ stage, phone, onPick }: { stage: Stage; phone: boolean; onPick: (s: string) => void }) {
  switch (stage) {
    case 'empty':
      return (
        <>
          <div className={styles.empty}>
            <div className={styles.emptyTitle}>Ask about Indx</div>
            <div className={styles.emptyDesc}>Answers come from the guides, how-tos and API references, with the pages they came from.</div>
          </div>
          <Suggestions
            items={['How do I set up hybrid search?', 'What does Coverage measure?', 'Restrict who can register', 'Search several JSON types in one index']}
            onPick={onPick}
          />
        </>
      );
    case 'searching':
      return (
        <>
          <UserMessage>Can I move a dataset to another team?</UserMessage>
          <Assistant><StreamStatus>Searching the docs…</StreamStatus></Assistant>
        </>
      );
    case 'streaming':
      return (
        <>
          <UserMessage>Why did my Coverage scores drop after I added synonyms?</UserMessage>
          <Assistant>
            <p>That is by design. Coverage is <code>totalSum / q × 65535</code>, and synonym expansion appends terms to the query text the engine scores against, so a longer <em>q</em> scales every</p>
            <StreamStatus spinner="grow">Writing…</StreamStatus>
          </Assistant>
        </>
      );
    case 'answered':
      return (
        <>
          <UserMessage>{question}</UserMessage>
          <Assistant>
            <p>
              Set the registration mode. The server starts open, and the admin Settings page switches it to <strong>Invite</strong> (only addresses you add can register), <strong>EmailDomain</strong> (anyone on your domain), or <strong>Closed</strong>.<CitationRef n={1} href="#" onClick={stop} /> The same setting is exposed for deployment:
            </p>
            <pre className={styles.code}>Indx__Registration__Mode=Invite</pre>
            {!phone && (
              <p>Invites are then managed under Admin → Users; an invited address can register once and drops off the list when the account exists.<CitationRef n={2} href="#" onClick={stop} /></p>
            )}
            <CitationList items={sources.map(s => ({ ...s, onClick: stop }))} />
            <AnswerActions onCopy={() => {}} onFollowUp={() => {}} />
          </Assistant>
        </>
      );
    case 'error':
      return (
        <>
          <UserMessage>Can I move a dataset to another team?</UserMessage>
          <Assistant>
            <Alert variant="default" icon={null}>
              <AlertTitle>The answer did not come through</AlertTitle>
              <AlertDescription>The connection dropped while the answer was being written. Your question is kept.</AlertDescription>
              <div style={{ marginTop: 10 }}><Button variant="secondary" size="micro" iconLeft={<Refresh />}>Try again</Button></div>
            </Alert>
          </Assistant>
        </>
      );
    case 'limited':
      return (
        <>
          <UserMessage>Can I move a dataset to another team?</UserMessage>
          <Assistant>
            <Alert variant="default" icon={null}>
              <AlertTitle>Too many questions for now</AlertTitle>
              <AlertDescription>You can ask again in about a minute. Search still works in the meantime.</AlertDescription>
              <div style={{ marginTop: 10 }}><Button variant="ghost" size="micro" iconLeft={<Search />}>Switch to search</Button></div>
            </Alert>
          </Assistant>
        </>
      );
  }
}

function Panel({ stage, phone, mode, onMode }: { stage: Stage; phone: boolean; mode: string; onMode: (m: string) => void }) {
  const [draft, setDraft] = useState('');
  const streaming = stage === 'searching' || stage === 'streaming';
  const placeholder = stage === 'empty' ? 'Ask about Indx…' : 'Ask a follow-up…';
  return (
    <ChatPanel
      className={phone ? styles.panelPhone : styles.panelDesktop}
      header={<Tabs items={modes} value={mode} onValueChange={onMode} size="micro" />}
      composer={<Composer value={draft} onChange={setDraft} onSend={() => setDraft('')} onStop={() => {}} streaming={streaming} placeholder={placeholder} />}
      hints={false}
    >
      <Thread stage={stage} phone={phone} onPick={setDraft} />
    </ChatPanel>
  );
}

/** One demo box with a label, for the parts section. */
function Demo({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={styles.demo}>
      <div className={styles.demoLabel}>{label}</div>
      {children}
    </div>
  );
}

function ComposerDemo() {
  const [empty, setEmpty] = useState('');
  const [typed, setTyped] = useState('Can I move a dataset to another team?');
  const [long, setLong] = useState('Enter sends.\nShift+Enter breaks the line, and the field grows with it\nup to maxLines, then scrolls.');
  const [over, setOver] = useState('A pasted finding or a log line can run past what the receiver takes. The field says so instead of a silent bounce.');
  return (
    <div className={styles.stack}>
      <Demo label="Empty — Send disabled"><Composer value={empty} onChange={setEmpty} onSend={() => setEmpty('')} placeholder="Ask about Indx…" /></Demo>
      <Demo label="Typed — Enter or the button sends"><Composer value={typed} onChange={setTyped} onSend={() => setTyped('')} /></Demo>
      <Demo label="Multi-line"><Composer value={long} onChange={setLong} onSend={() => setLong('')} /></Demo>
      <Demo label="Over maxLength — the field says so, Send waits"><Composer value={over} onChange={setOver} onSend={() => setOver('')} maxLength={80} /></Demo>
      <Demo label="Streaming — Send is Stop, Enter does nothing"><Composer value="" onChange={() => {}} onSend={() => {}} onStop={() => {}} streaming placeholder="Ask a follow-up…" /></Demo>
    </div>
  );
}

/** ChatLauncher in a box of its own (contained), as a help page would have it in its corner. */
function LauncherDemo() {
  const [draft, setDraft] = useState('');
  return (
    <div className={styles.launcherBox}>
      <div className={styles.launcherPage}>How can we help? The page stays usable beside the chat.</div>
      <ChatLauncher contained defaultOpen title="Help" footer={<Button variant="secondary" size="micro">Talk to a person</Button>}>
        <div className={styles.launcherThread}>
          <UserMessage>Can I get a refund on a yearly plan?</UserMessage>
          <AssistantMessage>Yes, within 30 days of the renewal date <CitationRef n={1} title="Refunds for annual plans" />.</AssistantMessage>
        </div>
        <Composer value={draft} onChange={setDraft} onSend={() => setDraft('')} placeholder="Ask a follow-up…" />
      </ChatLauncher>
    </div>
  );
}

function ActionsDemo() {
  const [copied, setCopied] = useState(false);
  return (
    <AnswerActions
      copied={copied}
      onCopy={() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      onFollowUp={() => {}}
    />
  );
}

const longThread = [
  ['Which searches found nothing this week?', 'Seven searches came back empty. The most frequent were "oak sideboard" (14 times), "bar stool" (9) and "outdoor rug" (6).'],
  ['Is there a synonym that would help with bar stool?', 'Yes. The records call them "counter chairs", so a synonym between "bar stool" and "counter chair" would let those searches find 23 records.'],
  ['And the rug?', 'There are no outdoor rugs in the catalog at all, so no setting will help. It may be worth telling the buyers.'],
  ['What about the sideboard?', 'The records say "buffet" and "credenza". A synonym group of the three would cover it.'],
];

function LatestDemo() {
  // Starts at the newest turn, as a conversation does.
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => { if (thread.current) thread.current.scrollTop = thread.current.scrollHeight; }, []);
  return (
    <ChatPanel className={styles.panelShort} hints={false} threadRef={thread}>
      {longThread.map(([q, a]) => (
        <div key={q} className={styles.stackTight}>
          <UserMessage>{q}</UserMessage>
          <Assistant><p>{a}</p></Assistant>
        </div>
      ))}
    </ChatPanel>
  );
}

export default function ChatPage() {
  const [stage, setStage] = useState<Stage>('answered');
  const [frame, setFrame] = useState('desktop');
  const [mode, setMode] = useState('ask');
  const [open, setOpen] = useState(false);
  const phone = frame === 'phone';

  return (
    <main className={styles.page}>
      <div className={styles.intro}>
        <h1 className={styles.title}>Chat</h1>
        <p className={styles.desc}>
          A conversation with an assistant, as parts that compose: <code>ChatPanel</code> frames it,
          <code>UserMessage</code> and <code>AssistantMessage</code> are the turns, <code>Composer</code> takes the
          next one, <code>CitationRef</code> and <code>CitationList</code> point answers at their sources,
          <code>ToolStep</code> and <code>Reasoning</code> show what the assistant did and thought on the way, and
          <code>StreamStatus</code>, <code>Suggestions</code> and <code>AnswerActions</code> fill the moments around
          an answer. The rendering of the answer itself is the host's — markdown, code, tables — so the parts
          carry no text styling beyond the message frame.
        </p>
      </div>

      <div className={styles.section}>
        <h2 className={styles.heading}>Messages</h2>
        <div className={styles.stack}>
          <Demo label="UserMessage — right-aligned, keeps line breaks">
            <UserMessage>{'Why did my Coverage scores drop\nafter I added synonyms?'}</UserMessage>
          </Demo>
          <Demo label="AssistantMessage — labelled head, then whatever the answer is made of">
            <Assistant>
              <p>That is by design. Coverage scales with the length of the query text, and synonym expansion makes the text longer.<CitationRef n={1} href="#" onClick={stop} /></p>
            </Assistant>
          </Demo>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.heading}>Composer</h2>
        <ComposerDemo />
      </div>

      <div className={styles.section}>
        <h2 className={styles.heading}>Citations</h2>
        <div className={styles.stack}>
          <Demo label="CitationRef — inline, numbered, a link when it has an href">
            <p className={styles.prose}>
              The server starts open<CitationRef n={1} href="#" onClick={stop} title="Server setup · Registration control" /> and invites are managed under Admin → Users.<CitationRef n={2} href="#" onClick={stop} /> A ref without an href is a button.<CitationRef n={3} onClick={() => {}} />
            </p>
          </Demo>
          <Demo label="CitationList — the sources, with the icon of each source type">
            <CitationList items={[
              ...sources.map(s => ({ ...s, onClick: stop })),
              { n: 3, title: 'ISearchEngine · Methods', icon: sourceIcon.csharp, href: '#', onClick: stop },
              { n: 4, title: 'HTTP API · Search', icon: sourceIcon.http, href: '#', onClick: stop },
            ]} />
          </Demo>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.heading}>Status, suggestions, actions</h2>
        <div className={styles.stack}>
          <Demo label="StreamStatus — what the assistant is doing right now">
            <div className={styles.stackTight}>
              <StreamStatus>Searching the docs…</StreamStatus>
              <StreamStatus spinner="grow">Writing…</StreamStatus>
            </div>
          </Demo>
          <Demo label="Suggestions — questions to start from, shown while the thread is empty">
            <Suggestions items={['How do I set up hybrid search?', 'What does Coverage measure?', 'Restrict who can register']} onPick={() => {}} />
          </Demo>
          <Demo label="AnswerActions — Copy acknowledges, the follow-up focuses the composer">
            <ActionsDemo />
          </Demo>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.heading}>Reasoning</h2>
        <div className={styles.stack}>
          <Demo label="Thinking — open while it comes, with the StreamStatus spinner">
            <Assistant><Reasoning streaming>{'The visitor searched "bar stool" nine times and found nothing.\nThe records may call them something else; search for counter chair.'}</Reasoning></Assistant>
          </Demo>
          <Demo label="Done — folded to how long it took, open on a press">
            <Assistant>
              <Reasoning seconds={4}>{'The visitor searched "bar stool" nine times and found nothing.\nThe records call them counter chairs: 23 of them.'}</Reasoning>
              <p>The records call them counter chairs. A synonym between the two would let those searches find 23 records.</p>
            </Assistant>
          </Demo>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.heading}>Tool steps</h2>
        <div className={styles.stack}>
          <Demo label="ToolStep — running has the StreamStatus spinner, done the tool's icon, failed the signal colour">
            <ToolSteps>
              <ToolStep icon={<Database />} meta="3 fields">Read the field configuration</ToolStep>
              <ToolStep icon={<Search />} meta="12 records" detail={'search("oak table", fields: ["name", "description"])\n\n12 records, best first:\n  4021  Oak dining table, 180 cm\n  4022  Oak dining table, 220 cm\n  …'}>
                Searched furniture for "oak table"
              </ToolStep>
              <ToolStep state="error" meta="timed out">Read the statistics</ToolStep>
              <ToolStep state="running">Looking at the boost rules</ToolStep>
            </ToolSteps>
          </Demo>
          <Demo label="In a message — the steps, then the answer">
            <Assistant>
              <ToolSteps>
                <ToolStep icon={<Search />} meta="0 records">Searched furniture for "bar stool"</ToolStep>
                <ToolStep icon={<Search />} meta="23 records">Searched furniture for "counter chair"</ToolStep>
              </ToolSteps>
              <p>The records call them counter chairs. A synonym between the two would let those searches find 23 records.</p>
            </Assistant>
          </Demo>
          <Demo label="Folded — a finished answer keeps its steps behind a summary">
            <Assistant>
              <ToolSteps summary="3 steps">
                <ToolStep icon={<Database />}>Read the fields and a sample of the records</ToolStep>
                <ToolStep icon={<Search />}>Searched for "bar stool"</ToolStep>
                <ToolStep>Read the synonyms</ToolStep>
              </ToolSteps>
              <p>The records call them counter chairs, and there is no synonym for it yet.</p>
            </Assistant>
          </Demo>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.heading}>Launcher</h2>
        <div className={styles.stack}>
          <Demo label="ChatLauncher: a launcher in the page's corner and a chat window over it; the content is yours. Escape or the launcher closes it. Here contained in a box; on a page, fixed to the window's corner.">
            <LauncherDemo />
          </Demo>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.heading}>Latest</h2>
        <div className={styles.stack}>
          <Demo label="Scrolled up from the newest turn, Latest takes the reader back. Scroll this thread up.">
            <LatestDemo />
          </Demo>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.heading}>Assembled — the docs assistant, state by state</h2>
        <div className={styles.controls}>
          <Tabs items={stages} value={stage} onValueChange={v => setStage(v as Stage)} size="micro" />
          <Tabs items={frames} value={frame} onValueChange={setFrame} size="micro" />
          <Modal
            open={open}
            onOpenChange={setOpen}
            showClose={false}
            className={styles.modal}
            trigger={<Button variant="secondary" size="micro">Open as modal</Button>}
          >
            <Panel stage={stage} phone={false} mode={mode} onMode={setMode} />
          </Modal>
        </div>
        <div className={styles.stage}>
          <Panel stage={stage} phone={phone} mode={mode} onMode={setMode} />
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.heading}>Usage</h2>
        <p className={styles.desc}>
          Give <code>ChatPanel</code> a height and the thread scrolls; pass <code>threadRef</code> to keep the newest
          text in view while streaming. <code>Composer</code> is controlled: <code>onSend</code> gets the trimmed text,
          and while <code>streaming</code> the button is Stop and Enter is ignored. Citations are numbers into the
          list you render; the host decides what a click does. Hints default to Enter / Shift+Enter / Esc and
          take <code>false</code> to hide the row, as this page does.
        </p>
      </div>
    </main>
  );
}
