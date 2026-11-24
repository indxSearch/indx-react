import { useState } from 'react';
import { Button, Sparkline, Table, TableHeader } from '@indxsearch/systm';
import { ArrowRight, Check, Observr } from '@indxsearch/pixl';
import { GRAPH, MAPPING, TRENDING_CATEGORIES, nf, type CategoryEdge } from './data';
import styles from './page.module.css';

// Variant C: the category graph, which is how a new product gets a Goes with on its first day.
// Learned rows come from orders rolled up to their categories; Observr proposes the rows the
// orders cannot show yet (too few, or the shop files two things under one category), and the
// owner says yes or no to each. Beside it: Observr's map of the shop's own category names to
// Google's taxonomy, and the categories that are rising.

function Source({ edge, answer, onAnswer }: { edge: CategoryEdge; answer?: 'yes' | 'no'; onAnswer: (a: 'yes' | 'no') => void }) {
  const s = edge.source;
  if (s.kind === 'learned') return <span className={styles.faint}>Learned from {nf.format(s.orders)} orders</span>;
  if (s.kind === 'accepted' || answer === 'yes') return <span className={styles.state}><Check size={14} />Accepted from Observr</span>;
  if (answer === 'no') return <span className={styles.faint}>Declined. Observr will not propose it again.</span>;
  return (
    <span className={styles.stateColumn}>
      <span className={styles.flagHead}><Observr size={14} />Proposed</span>
      {edge.why && <span className={styles.small}>{edge.why}</span>}
      <span className={styles.flagActions}>
        <Button size="micro" variant="secondary" onClick={() => onAnswer('yes')}>Yes</Button>
        <Button size="micro" variant="ghost" onClick={() => onAnswer('no')}>No</Button>
      </span>
    </span>
  );
}

export function CategoriesVariant() {
  const [answers, setAnswers] = useState<Record<string, 'yes' | 'no'>>({});
  const id = (e: CategoryEdge) => `${e.from}>${e.to}`;
  const pending = GRAPH.filter(e => e.source.kind === 'proposed' && !answers[id(e)]).length;

  return (
    <div className={styles.stack}>
      <section className={styles.tier}>
        <div className={styles.tierHead}>
          <h2 className={styles.h2}>Categories that go together</h2>
          <p className={styles.note}>
            A product with no pairs of its own gets the best sellers of the categories its own goes with. A learned row needs 25 orders holding both.
            {pending > 0 && <> {pending} proposals from Observr wait for an answer.</>}
          </p>
        </div>
        <Table aria-label="Category graph">
          <TableHeader>
            <th>Category</th>
            <th aria-label="Goes with" />
            <th>Goes with</th>
            <th>From</th>
          </TableHeader>
          <tbody>
            {GRAPH.map(e => (
              <tr key={id(e)} className={styles.graphRow}>
                <td>{e.from}</td>
                <td className={styles.arrowCell}><ArrowRight size={14} /></td>
                <td>{e.to}</td>
                <td><Source edge={e} answer={answers[id(e)]} onAnswer={a => setAnswers(s => ({ ...s, [id(e)]: a }))} /></td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>

      <div className={styles.railGrid}>
        <section className={styles.railPanel}>
          <div className={styles.railHead}>
            <h2 className={styles.h2}>Your categories in Google&rsquo;s taxonomy</h2>
          </div>
          <p className={styles.note}>Observr maps the shop&rsquo;s own names once, so the graph can start from what it knows about products before the orders say anything.</p>
          {MAPPING.map(m => (
            <div key={m.shop} className={styles.mapRow}>
              <span className={styles.small}>{m.shop}</span>
              <span className={styles.faint}>{m.google}</span>
              {m.state === 'accepted'
                ? <span className={styles.state}><Check size={14} />Accepted</span>
                : <span className={styles.flagActions}><Button size="micro" variant="secondary">Yes</Button><Button size="micro" variant="ghost">No</Button></span>}
            </div>
          ))}
        </section>

        <section className={styles.railPanel}>
          <div className={styles.railHead}>
            <h2 className={styles.h2}>Rising categories</h2>
            <span className={styles.faint}>This week against the four before</span>
          </div>
          {TRENDING_CATEGORIES.map(c => (
            <div key={c.name} className={styles.trendRow}>
              <span className={styles.small}>{c.name}</span>
              <Sparkline values={c.week} width={96} height={20} />
              <span className={styles.num}>{c.factor.toFixed(1)}&times;</span>
            </div>
          ))}
          <div className={styles.flag}>
            <span className={styles.flagHead}><Observr size={14} />Observr, in this week&rsquo;s digest</span>
            <span className={styles.small}>
              Grills are up 2.6 times, most of it from Black Friday campaign links. 40 searches for &ldquo;gassgrill med sidebrenner&rdquo; chose nothing: no grill in the catalogue has a side burner.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
