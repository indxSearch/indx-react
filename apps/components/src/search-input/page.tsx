import type { ReactNode } from 'react';
import * as neutralLook from '@indxsearch/intrface';
import * as indxLook from '@indxsearch/intrface/indx';
import { LookContext, pick, useLook } from '../mock/useLook';
import { MockSearchProvider, type MockSearchProviderProps } from '../mock/MockSearchProvider';
import { mockFetch } from '../mock/searchOrAsk';
import styles from './page.module.css';

// The look the page's switch is on (Indx's or neutral), for every place it is drawn.
const SearchInput = pick(neutralLook.SearchInput, indxLook.SearchInput);

type State = {
  title: string;
  when: ReactNode;
  mock: Omit<MockSearchProviderProps, 'children'>;
};

const states: State[] = [
  {
    title: 'Empty',
    when: <>No query, no filters.</>,
    mock: {},
  },
  {
    title: 'Not empty',
    when: <>A query, results above the coverage bar. <code>query.length &gt; 0</code></>,
    mock: { initialQuery: 'pikachu', resultCount: 12 },
  },
  {
    title: 'Filtered',
    when: <>No query, filters set. <code>filters</code> or <code>rangeFilters</code> not empty</>,
    mock: { initialFilters: { type: ['fire', 'water'] }, initialRangeFilters: { hp: { min: 60, max: 120 } }, resultCount: 40 },
  },
  {
    title: 'Not empty and filtered',
    when: <>A query and filters.</>,
    mock: { initialQuery: 'char', initialFilters: { type: ['fire'] }, resultCount: 5 },
  },
  {
    title: 'Nearest',
    when: (
      <>
        Results, but none holds every query word, exactly or within a typo: the list is the fallback, the
        most words and then pattern matches. A text query and <code>isFallback</code>
      </>
    ),
    mock: { initialQuery: 'pikachoo electrik', resultCount: 18, isFallback: true },
  },
  {
    title: 'No results',
    when: <>A query and nothing back. With pattern matches off, this is also what no coverage hits looks like.</>,
    mock: { initialQuery: 'xyzzy', resultCount: 0, isFallback: true },
  },
];

const offerStates: { title: string; when: ReactNode; query: string; enabled?: boolean }[] = [
  { title: 'No offer', when: <>A lookup: the score is below 0.4, or it is an identifier, which is never sent.</>, query: 'BoostProxy' },
  { title: 'Invite', when: <>From 0.4, or one word that scores high: an answer might help.</>, query: 'synonyms in a dataset' },
  { title: 'Strong', when: <>From 0.65 and at least two words. Enter asks.</>, query: 'how do I add synonyms' },
  { title: 'Off', when: <>The dataset has it off, or the instance has no key: no offer, no requests.</>, query: 'how do I add synonyms', enabled: false },
];

export default function SearchInputPage() {
  const { look, switcher } = useLook();
  return (
    <LookContext.Provider value={look}>
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.title}>SearchInput</h1>
        <p className={styles.desc}>
          The search field in intrface, in each state a search can be in. Chips say what the search is doing:
          active filters (click the count to see them and remove them one by one), Nearest when no result reached
          the coverage bar, and No results. One Clear resets the
          query and the filters together. Each row has its own mock search state; type or clear to move it.
        </p>
        {switcher}
      </div>

      <div className={styles.grid}>

        {states.map((s) => (
          <MockSearchProvider key={s.title} {...s.mock}>
            <div className={styles.stateLabel}>
              <div className={styles.stateTitle}>{s.title}</div>
              <div className={styles.stateWhen}>{s.when}</div>
            </div>
            <div className={styles.cell}><SearchInput /></div>
          </MockSearchProvider>
        ))}
      </div>

      <div className={styles.section} style={{ marginTop: '3rem' }}>
        <h2 className={styles.heading}>With the order: <code>showSort</code></h2>
        <p className={styles.desc}>
          A quiet button at the field's end says what the results are ordered by, Relevance or a field with its
          direction, and opens the choices: Relevance, then each sortable field both ways, or the page's own
          labels with <code>sortOptions</code>. In place of a Sort by panel among the filters.
        </p>
      </div>
      <div className={styles.grid}>
        <MockSearchProvider>
          <div className={styles.stateLabel}><div className={styles.stateTitle}>Every sortable field</div></div>
          <div className={styles.cell}><SearchInput showSort /></div>
        </MockSearchProvider>
        <MockSearchProvider>
          <div className={styles.stateLabel}><div className={styles.stateTitle}>The page's own choices</div></div>
          <div className={styles.cell}><SearchInput showSort sortOptions={[{ field: 'hp', ascending: false, label: 'Most HP' }, { field: 'name', ascending: true, label: 'A to Z' }]} /></div>
        </MockSearchProvider>
      </div>

      <div className={styles.section} style={{ marginTop: '3rem' }}>
        <h2 className={styles.heading}>With onAsk (Search or ask)</h2>
        <p className={styles.desc}>
          Given <code>onAsk</code>, and on a dataset with Search or ask switched on, the field offers to answer what
          is typed: a quiet "Ask about this", or a primary "Ask" with an Enter key-cap, where Enter asks. Without <code>onAsk</code> nothing
          changes and nothing is sent. The judge here is a mock (a question word scores 0.85, three words 0.5).
        </p>
      </div>
      <div className={styles.grid}>
        {offerStates.map((s) => (
          <MockSearchProvider key={s.title} initialQuery={s.query} resultCount={8} placeholderText="Type to search" authenticatedFetch={mockFetch('answer', { enabled: s.enabled ?? true })}>
            <div className={styles.stateLabel}>
              <div className={styles.stateTitle}>{s.title}</div>
              <div className={styles.stateWhen}>{s.when}</div>
            </div>
            <div className={styles.cell}><SearchInput onAsk={() => {}} /></div>
          </MockSearchProvider>
        ))}
      </div>

      <div className={styles.section} style={{ marginTop: '3rem' }}>
        <h2 className={styles.heading}>With onAsk, offer below the field</h2>
        <p className={styles.desc}>
          <code>askOffer="below"</code> moves the offer out of the chip row into a row of its own under the field,
          as on the Indx docs. A strong offer is a full-size "Ask the assistant" button with a <code>↵</code> hint;
          the quiet one stays "Ask about this". The row keeps its height while Search or ask is on, so nothing under
          it moves when an offer appears.
        </p>
      </div>
      <div className={styles.grid}>
        {offerStates.map((s) => (
          <MockSearchProvider key={s.title} initialQuery={s.query} resultCount={8} placeholderText="Type to search" authenticatedFetch={mockFetch('answer', { enabled: s.enabled ?? true })}>
            <div className={styles.stateLabel}>
              <div className={styles.stateTitle}>{s.title}</div>
              <div className={styles.stateWhen}>{s.when}</div>
            </div>
            <div className={styles.cell}><SearchInput onAsk={() => {}} askOffer="below" /></div>
          </MockSearchProvider>
        ))}
      </div>

      <div className={styles.section} style={{ marginTop: '3rem' }}>
        <h2 className={styles.heading}>With onAsk, no offer in the field</h2>
        <p className={styles.desc}>
          <code>askOffer="none"</code>: the field shows no offer at all, for a page that shows it itself from{' '}
          <code>searchOrAsk</code>, as the Search or ask demo on indx.co does with its own prompt block. Enter still
          asks on a strong offer.
        </p>
      </div>
      <div className={styles.grid}>
        {offerStates.filter((s) => s.title === 'Strong').map((s) => (
          <MockSearchProvider key={s.title} initialQuery={s.query} resultCount={8} placeholderText="Type to search" authenticatedFetch={mockFetch('answer', { enabled: true })}>
            <div className={styles.stateLabel}>
              <div className={styles.stateTitle}>{s.title}, nothing shown</div>
              <div className={styles.stateWhen}>The judge says strong; the field stays plain and Enter asks.</div>
            </div>
            <div className={styles.cell}><SearchInput onAsk={() => {}} askOffer="none" /></div>
          </MockSearchProvider>
        ))}
      </div>
    </main>
    </LookContext.Provider>
  );
}
