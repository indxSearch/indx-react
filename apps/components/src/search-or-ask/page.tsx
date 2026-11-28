import { useState, type ReactNode } from 'react';
import { useSearchContext, useSearchOrAsk } from '@indxsearch/intrface';
// Indx's own look, beside the other systm-drawn parts on this page; the main entry's is the neutral one.
import { SearchResults, SearchInput, AskOffer, AskPanel, AskChat, SearchOrAsk, SearchPage } from '@indxsearch/intrface/indx';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import { mockFetch, type AskBehaviour, type IntentBehaviour } from '../mock/searchOrAsk';
import styles from '../search-input/page.module.css';

/**
 * Search or ask in intrface: the offer in SearchInput's chip row (onAsk) and AskPanel, against a
 * mock server. The judge here is a few rules, not Jev: a question word or a question mark scores
 * high, three or more words middling, anything else low. Not on the published site until the
 * feature ships (Notes/search-or-ask-server.md).
 */


function Row({ title, when, children }: { title: string; when: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className={styles.stateLabel}>
        <div className={styles.stateTitle}>{title}</div>
        <div className={styles.stateWhen}>{when}</div>
      </div>
      <div className={styles.cell}>{children}</div>
    </>
  );
}

/** Whether the page's searches ask for refocus (`?refocus=true`): set by useSearchOrAsk on the judge's
 *  word, kept while the question is typed on. Silent on a visitor's page; shown here to watch it. */
function RefocusState() {
  const { state } = useSearchContext();
  return <span style={{ font: 'var(--indx-text-xs)', color: 'var(--lv5)' }}>Searches {state.searchSettings.refocus ? 'ask for refocus' : 'are not refocused'} (not shown to visitors)</span>;
}

/** A search field and the answer under it, as a page would put them. */
type Mode = 'strict' | 'soft' | 'open' | 'inviting' | 'proactive';

/** The field with its door, and AskOffer above where the results would be: the chip is the quiet
 *  Ask wherever asking is allowed, the row speaks only when there is something to say (16 Nov 2026). */
function WithQuickAnswer({ onAsk }: { onAsk: (q: string, how?: { proactive: boolean }) => void }) {
  const sor = useSearchOrAsk();
  return (
    <>
      <SearchInput askOffer="door" searchOrAsk={sor} onAsk={onAsk} />
      <AskOffer searchOrAsk={sor} onAsk={onAsk} />
    </>
  );
}

/** The field, and the list under it dimmed when the judge reads the answer as not in it. */
function WithResults({ onAsk }: { onAsk: (q: string, how?: { proactive: boolean }) => void }) {
  const sor = useSearchOrAsk();
  return (
    <>
      <SearchInput searchOrAsk={sor} onAsk={onAsk} />
      <SearchResults searchOrAsk={sor} resultsPerPage={3}>
        {(_, { result }) => <div style={{ padding: '6px 0', font: 'var(--indx-text-sm)' }}>Result {result.position}</div>}
      </SearchResults>
    </>
  );
}

/** A catalogue's answer with its picks as the list: the field, the answer, and the picks under it. */
function WithPicks() {
  const [question, setQuestion] = useState<string | null>(null);
  return (
    <MockSearchProvider placeholderText="Type to search" resultCount={8} isFallback authenticatedFetch={mockFetch('picks', { mode: 'open' })}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%' }}>
        <SearchInput onAsk={setQuestion} />
        {question && <AskPanel question={question} />}
        <SearchResults resultsPerPage={4}>
          {(item, { result }) => <div style={{ font: 'var(--indx-text-sm)' }}>{item.title ?? `Result ${result.position}`}{item.year ? ` (${item.year})` : ''}</div>}
        </SearchResults>
      </div>
    </MockSearchProvider>
  );
}

/** SearchOrAsk, layout side: the whole kit, the column switching between filters and the assistant. */
function WithLayout() {
  return (
    <MockSearchProvider placeholderText="Type to search" resultCount={6} authenticatedFetch={mockFetch('answer', { mode: 'soft' })}>
      <SearchOrAsk narrowBelow={500}
                   filters={<div style={{ font: 'var(--indx-text-sm)', color: 'var(--lv5)', padding: 12 }}>The page's filter panels</div>}
                   intro="Ask about the docs, or describe what you are looking for." examples={['How do I add synonyms?']}
                   results={{ resultsPerPage: 4 }}
                   renderResult={(item, { result }) => <div style={{ font: 'var(--indx-text-sm)' }}>{item.title ?? `Result ${result.position}`}</div>} />
    </MockSearchProvider>
  );
}

/** SearchPage: the page is the frame, so no box around it here either. */
function WithPage() {
  return (
    <MockSearchProvider placeholderText="Type to search" resultCount={6} authenticatedFetch={mockFetch('answer', { mode: 'soft' })}>
      <SearchPage title="Docs" narrowBelow={500}
                  filters={<div style={{ font: 'var(--indx-text-sm)', color: 'var(--lv5)' }}>The page's filter panels</div>}
                  examples={['How do I add synonyms?']} results={{ resultsPerPage: 4 }}
                  renderResult={(item, { result }) => <div style={{ font: 'var(--indx-text-sm)' }}>{item.title ?? `Result ${result.position}`}</div>} />
    </MockSearchProvider>
  );
}

/** AskChat on a help page, in a box of its own (contained) rather than the window's corner. */
function WithChat() {
  return (
    <MockSearchProvider placeholderText="Type to search" authenticatedFetch={mockFetch('answer', { mode: 'soft' })}>
      <div style={{ position: 'relative', height: 620, width: '100%', padding: 16, boxSizing: 'border-box', background: 'var(--lv1)', borderRadius: 'var(--indx-radius)' }}>
        <div style={{ font: 'var(--indx-text-xl)', color: 'var(--lv8)' }}>How can we help?</div>
        <p style={{ font: 'var(--indx-text-sm)', color: 'var(--lv5)' }}>Billing, your account, getting started: the help centre's own page.</p>
        <AskChat contained intro="Ask about the docs or your account. The answer comes from the help centre's articles."
                 examples={['How do I add synonyms?']} actions={[{ label: 'Talk to a person', onClick: () => alert('Hand over to support') }]}
                 onSourceClick={s => alert(`Open the article ${s.title}`)} />
      </div>
    </MockSearchProvider>
  );
}

function Together({ ask = 'answer' as AskBehaviour, initialQuery = '', slow = false, askOffer = 'chip' as 'chip' | 'below' | 'quick' | 'results', mode = 'soft' as Mode,
  intent = 'judge' as IntentBehaviour, found = null as number | null }) {
  const [question, setQuestion] = useState<string | null>(null);
  const [proactive, setProactive] = useState(false);
  const [run, setRun] = useState(0);
  const onAsk = (q: string, how?: { proactive: boolean }) => { setQuestion(q); setProactive(!!how?.proactive); setRun(r => r + 1); };
  return (
    <MockSearchProvider placeholderText="Type to search" initialQuery={initialQuery} resultCount={initialQuery || askOffer === 'results' ? 8 : null} authenticatedFetch={mockFetch(ask, { slow, mode, intent, found })}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%' }}>
        {askOffer === 'quick' ? <WithQuickAnswer onAsk={onAsk} />
          : askOffer === 'results' ? <WithResults onAsk={onAsk} />
          : <SearchInput askOffer={askOffer} onAsk={onAsk} />}
        {question && (
          <AskPanel key={run} question={question} proactive={proactive} followUps
                    onSourceClick={s => alert(`Open record ${s.documentKey}: ${s.title}`)} />
        )}
      </div>
    </MockSearchProvider>
  );
}

export default function SearchOrAskPage() {
  return (
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.title}>Search or ask</h1>
        <p className={styles.desc}>
          SearchInput with <code>onAsk</code> and AskPanel together, as a page would put them. While the visitor
          types, the server judges whether they are asking for something an answer would serve; the offer shows in
          the field's chip row, and the answer above the results. The offer's states are on the SearchInput page,
          the answer's on the AskPanel page.
        </p>
        <p className={styles.note}>
          The judge here is a mock: a question word or a question mark scores 0.85, three words 0.5, anything else
          0.2. Strong at 0.65, invite at 0.4. A row that names no mode runs the dataset's default, soft: the quiet
          offer early, the full one when sure.
        </p>
      </div>

      <div className={styles.grid}>
        <Row title="Search, then ask" when={<>Type "fuzzy matching", then "how do I turn on fuzzy matching". Press Enter on the strong offer.</>}>
          <Together />
        </Row>
        <Row title="With a slow model" when={<>The same, with an answer that takes its time: what the visitor sees while it searches and writes.</>}>
          <Together slow />
        </Row>
        <Row title="Mode: strict" when={<>Only the full offer, once the judge is sure. "how do I add" shows nothing on its way; a question word shows Ask.</>}>
          <Together mode="strict" />
        </Row>
        <Row title="Mode: soft" when={<>The default. "how do I add" opens the door, the quiet Ask, which a click asks and Enter does not; "how do I add synonyms" the full offer, which Enter asks.</>}>
          <Together mode="soft" />
        </Row>
        <Row title="Mode: open" when={<>Asking is always there: type "synonyms" and the quiet Ask is in the field. Enter searches; only the sure offer makes Enter ask.</>}>
          <Together mode="open" />
        </Row>
        <Row title="Mode: open, AskOffer" when={<>The field's door and the row above the results: type "synonyms", which the judge has nothing to say about, and only the door is there; the row speaks on "how do I add synonyms", the sure offer.</>}>
          <Together mode="open" askOffer="quick" />
        </Row>
        <Row title="Mode: inviting, in the chip" when={<>Type "How": the hint sweeps in the chip row, and Ask is there for anything typed, as in open. Nothing is answered unasked.</>}>
          <Together mode="inviting" />
        </Row>
        <Row title="Mode: inviting, AskOffer" when={<>Type "How": "Type a bit more to ask the assistant" sweeps in the row as soon as the judge reads a question starting. Go on to "how do I add synonyms": the full offer, which Enter or a click asks. Nothing is answered unasked.</>}>
          <Together mode="inviting" askOffer="quick" />
        </Row>
        <Row title="Mode: proactive, AskOffer" when={<>Type "How", then "how do I add synonyms" and stop: Thinking sweeps, with no button, and a second later the answer starts on its own. In this mock a question is sure from four words.</>}>
          <Together mode="proactive" askOffer="quick" />
        </Row>
        <Row title="Mode: proactive, in the chip" when={<>The same in the field's chip row: the hint, then Thinking, never the full Ask button.</>}>
          <Together mode="proactive" />
        </Row>
        <Row title="The answer is not in the list" when={<>Type "how do I add synonyms": under the full offer the judge reads what is asked about as not in the results (<code>found</code> 0.1, below the dataset's 0.3), so SearchResults dims the list with a line above it. The list is never cut.</>}>
          <Together askOffer="results" found={0.1} />
        </Row>
        <Row title="Offers paused" when={<>Mode open, while the model provider refuses answers (the judgement's reason <code>paused</code>): no Ask, no hint, and Enter searches. The offers come back on their own.</>}>
          <Together mode="open" intent="paused" />
        </Row>
        <Row title="Today's calls spent" when={<>Mode inviting, once the dataset's calls for today are spent (429 <code>searchOrAskBudgetSpent</code>): the offer goes until midnight UTC, the search works as before.</>}>
          <Together mode="inviting" intent="spent" />
        </Row>
        <Row title="A catalogue's picks as the list" when={<>Type "find queer movies" and press Enter. A catalogue's answer with several searches chooses the records that answer by reading them, and the panel makes them the list through the provider, with no wiring on the page: <code>SearchResults</code> lists them, numbered as the answer cites them, each with why, and the field drops its Nearest chip, until the visitor types, clears or asks for the search.</>}>
          <WithPicks />
        </Row>
        <Row title="AskChat, a support chat" when={<>For a help or docs site, apart from the search: Ask in the corner opens a chat window over it, the page usable beside it. The answer cites the articles it read; Talk to a person is the page's own way on (<code>actions</code>). Escape closes it, and the conversation is kept for when it opens again.</>}>
          <WithChat />
        </Row>
        <Row title="SearchOrAsk" when={<>The whole kit in one search component: the field with its quiet Ask, AskOffer above the results, and the column beside them, two buttons switching between the filters and the assistant (the Indx demos' design). Type "how do I add synonyms" and ask: the column turns to the answer, the filters kept. Or open Assistant and start from an example.</>}>
          <WithLayout />
        </Row>
        <Row title="SearchPage" when={<>Search or ask as a search page rather than a component: a title, the filters on the left, the field and the results on the right, no background. Asking switches to ask mode: the field and the filters step aside, and the conversation takes the page's width with the assistant's picks under it. Back to search returns the page with the question in the field. Try the example under the field.</>}>
          <WithPage />
        </Row>
        <Row title="Offer below the field (deprecated)" when={<><code>askOffer="below"</code>: the door in the field and AskOffer in a row of its own under it, its height kept. Deprecated: put AskOffer above the results.</>}>
          <Together askOffer="below" />
        </Row>
      </div>
    </main>
  );
}
