import type { ReactNode } from 'react';
import * as neutralLook from '@indxsearch/intrface';
import * as indxLook from '@indxsearch/intrface/indx';
import { LookContext, pick, useLook } from '../mock/useLook';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import { mockFetch, type AskBehaviour } from '../mock/searchOrAsk';
import { PropsTable } from '../PropsTable';
import styles from '../search-input/page.module.css';

// The look the page's switch is on (Indx's or neutral), for every place it is drawn.
const AskPanel = pick(neutralLook.AskPanel, indxLook.AskPanel);

/**
 * AskPanel: an answer to one question, written from the dataset's records by Search or ask. Each
 * state against the mock server (mock/searchOrAsk.ts); the field that asks is SearchInput's onAsk,
 * and the two together are the Search or ask composition.
 */

const QUESTION = 'how do I add synonyms to a dataset?';

function State({ title, when, ask, slow, children }: { title: string; when: ReactNode; ask?: AskBehaviour; slow?: boolean; children?: ReactNode }) {
  return (
    <>
      <div className={styles.stateLabel}>
        <div className={styles.stateTitle}>{title}</div>
        <div className={styles.stateWhen}>{when}</div>
      </div>
      <div className={styles.cell}>
        <MockSearchProvider authenticatedFetch={mockFetch(ask ?? 'answer', { slow })}>
          {children ?? <AskPanel question={QUESTION} />}
        </MockSearchProvider>
      </div>
    </>
  );
}

export default function AskPanelPage() {
  const { look, switcher } = useLook();
  return (
    <LookContext.Provider value={look}>
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.title}>AskPanel</h1>
        <p className={styles.desc}>
          An answer to one question, written from the dataset's records: the question, the answer as it streams
          with its citations, the sources it cites, Copy and a follow-up. It asks the server itself when given a
          question; the page decides where it goes (above the results, a side panel, a dialog). It answers from the
          records only, and says so when they do not hold the answer.
        </p>
        {switcher}
        <PropsTable rows={[
          { name: 'question', type: 'string | null', description: 'The question to answer. A new value asks it; null or empty shows nothing. To ask the same text again, give the panel a new key.' },
          { name: 'followUps', type: 'boolean', default: 'false', description: 'A follow-up field under the answer. Each follow-up is asked with the conversation so far; earlier turns stay above it.' },
          { name: 'onSourceClick', type: '(source) => void', description: 'A cited source was picked: { n, documentKey, title }. The panel reports it to the statistics; the page opens the record.' },
          { name: 'onFollowUp', type: '() => void', description: 'Shown as "Ask a follow-up" under the answer, e.g. back to the search field.' },
          { name: 'renderAnswer', type: '(answer, cite) => ReactNode', default: 'plain paragraphs', description: 'Renders the answer, for a page with its own markdown. cite(n) gives the citation mark for source n.' },
          { name: 'label', type: 'string', default: '"Answer"', description: 'The label over the answer.' },
          { name: 'onStatusChange', type: '(status) => void', description: 'idle, searching, writing, answered, error or limited, e.g. to show a Stop button elsewhere.' },
        ]} />
      </div>
      <div className={styles.grid}>
        <State title="Answered" when={<>Sources first, then the text as it streams, then the sources it cited and Copy.</>} />
        <State title="Slow model" slow when={<>The same answer from a slow model: "Searching…", then "Writing…" while it streams.</>} />
        <State title="Follow-ups" when={<><code>followUps</code>: a field under the answer. Ask "and over HTTP?" to see the conversation build.</>}>
          <AskPanel question={QUESTION} followUps />
        </State>
        <State title="Follow-up elsewhere" when={<><code>onFollowUp</code> without <code>followUps</code>: "Ask a follow-up" hands back to the page, e.g. to the search field.</>}>
          <AskPanel question={QUESTION} onFollowUp={() => {}} />
        </State>
        <State title="Nothing found" ask="nothingFound" when={<>The search found no records to answer from. No retry: other words, or the search, will do better.</>} />
        <State title="Failed mid-answer" ask="failed" when={<>The model stopped. What arrived stays, with Try again.</>} />
        <State title="Limited" ask="limited" when={<>Too many questions from this address for now. Says how long to wait.</>} />
        <State title="Today's answers spent" ask="budget" when={<>The dataset's calls for today are spent: asking is back tomorrow, not "in 500 minutes".</>} />
        <State title="Not available here" ask="unavailable" when={<>Asking is off for the dataset, or the instance has no model key. The visitor gets intrface's sentence, never the server's text for the owner, and no Try again.</>} />
        <State title="A proactive start refused" ask="budget" when={<>The page started the answer on its own (<code>proactive</code>) and the server refused it, the day's proactive answers spent: nothing shows, since nobody asked.</>}>
          <AskPanel question={QUESTION} proactive />
        </State>
      </div>
    </main>
    </LookContext.Provider>
  );
}
