// AskOffer and AskPanel in the states they draw, for a screenshot (27 Nov 2026). Built by visual/shoot.mjs
// --page=visual/ask.tsx --fake=hooks/useAsk:visual/fake-useAsk.ts with `recipe` aliased to a module
// exporting AskOffer and AskPanel.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { SearchContext } from '../src/context/SearchContext';
import { AskCase } from './fake-useAsk';
// @ts-expect-error resolved by the build (shoot.mjs), not by TypeScript
import { AskOffer, AskPanel } from 'recipe';

const noop = () => {};
const ctx = new Proxy({ showPicks: noop, state: { filters: {} } } as Record<string, unknown>, { get: (t, k) => (k in t ? (t as any)[k] : () => {}) }) as any;
const sor = (row: string, kind: string | null = null) => ({ available: true, offerRow: row, offerKind: kind, text: 'who directed paddington?', p: 0.9, criteria: null, found: null }) as any;

const SOURCES = [{ n: 1, documentKey: 1, title: 'Paddington (2014)' }, { n: 2, documentKey: 2, title: 'Paddington 2 (2017)' }, { n: 3, documentKey: 3, title: 'The Hollow Crown' }];
const ANSWER = 'Both films were directed by **Paul King** [1][2]. He also co-wrote them.\n\n- *Paddington* came out in 2014 [1]\n- *Paddington 2* in 2017 [2]';

const OFFERS = [
  { title: 'Offer, the sure one', sor: sor('ready') },
  { title: 'Offer, not among the results', sor: sor('ready', 'notFound') },
  { title: 'Offer, a description', sor: sor('ready', 'describe') },
  { title: 'Offer, the hint', sor: sor('hint') },
  { title: 'Offer, thinking', sor: sor('thinking') },
];
const PANELS: { title: string; ask: Record<string, unknown>; props?: Record<string, unknown> }[] = [
  { title: 'Answered, cited, searched', ask: { status: 'answered', question: 'who directed paddington?', answer: ANSWER, sources: SOURCES,
    filters: { found: 12, more: false, filters: [{ field: 'genre', value: 'Family' }], text: 'paddington' } } },
  { title: 'Searching, steps', ask: { status: 'searching', question: 'films like paddington', steps: ['Read the question', 'Searched the catalogue'] } },
  { title: 'Writing', ask: { status: 'writing', question: 'films like paddington', answer: 'Here are some gentle family films' } },
  { title: 'Failed', ask: { status: 'error', question: 'who directed paddington?', error: { code: 'http500', message: 'The server could not finish the answer.' } } },
  { title: 'No more today', ask: { status: 'limited', limit: 'budget', question: 'who directed paddington?' } },
  { title: 'Answered, with a follow-up field', ask: { status: 'answered', question: 'who directed paddington?', answer: ANSWER, sources: SOURCES }, props: { followUps: true } },
];

function Page() {
  return (
    <SearchContext.Provider value={ctx}>
      <div className="grid">
        {OFFERS.map(o => (
          <section key={o.title} className="case"><h2>{o.title}</h2><AskOffer searchOrAsk={o.sor} onAsk={noop} /></section>
        ))}
        {PANELS.map(p => (
          <section key={p.title} className="case">
            <h2>{p.title}</h2>
            <AskCase.Provider value={p.ask}><AskPanel question={p.ask.question as string} onSourceClick={noop} {...p.props} /></AskCase.Provider>
          </section>
        ))}
      </div>
    </SearchContext.Provider>
  );
}

createRoot(document.getElementById('root')!).render(<Page />);
