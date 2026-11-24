import { useState } from 'react';
import { Button, SegmentedControl } from '@indxsearch/systm';
import { Lock } from '@indxsearch/pixl';
import { byKey, kr, type Visitor } from './data';
import styles from './page.module.css';

// Variant D: the product page a visitor sees, one rail per model, and what the visitor's consent
// adds. With no id the page already has three rails; a session adds what was looked at together,
// a subject adds the person's own history. The rail titles are Observr's, written once per
// category. Nothing here is intrface yet: it is the shape a useRecommendations hook would fill.

interface Rail { title: string; keys: number[]; needs?: Visitor; note?: string }

const PRODUCT = 1001;

const RAILS: Rail[] = [
  { title: 'Goes with', keys: [1004, 1006, 1007, 1012, 1009] },
  { title: 'Trending in Grills', keys: [1002, 1003] },
  { title: 'Others who searched for "gasgrill" chose', keys: [1002, 1003] },
  { title: 'Alternatives', keys: [1002, 1003], needs: 'session', note: 'Viewed together in one visit' },
  { title: 'Based on what you looked at', keys: [1012, 1018, 1008], needs: 'session' },
  { title: 'Recently viewed', keys: [1013, 1015], needs: 'subject' },
  { title: 'Time to restock', keys: [1006], needs: 'subject', note: 'Bought every 7 weeks; 8 since the last' },
];

const LEVEL: Record<Visitor, number> = { none: 0, session: 1, subject: 2 };

function Card({ k }: { k: number }) {
  const p = byKey(k);
  return (
    <div className={styles.card}>
      <span className={styles.cardImage} aria-hidden />
      <span className={styles.small}>{p.name}</span>
      <span className={styles.faint}>{kr(p.price)}</span>
    </div>
  );
}

export function StorefrontVariant() {
  const [visitor, setVisitor] = useState<Visitor>('none');
  const product = byKey(PRODUCT);
  const shown = RAILS.filter(r => LEVEL[r.needs ?? 'none'] <= LEVEL[visitor]);
  const hidden = RAILS.filter(r => LEVEL[r.needs ?? 'none'] > LEVEL[visitor]);

  return (
    <div className={styles.stack}>
      <div className={styles.productHead}>
        <SegmentedControl size="micro" aria-label="Visitor" value={visitor} onChange={setVisitor} items={[
          { value: 'none', label: 'No consent' },
          { value: 'session', label: 'Consent: session' },
          { value: 'subject', label: 'Consent: signed in' },
        ]} />
        <span className={styles.faint}>
          {visitor === 'none' && 'The site sends no id. Indx stores nothing on the device.'}
          {visitor === 'session' && 'The site sends a session id with views, selects and orders.'}
          {visitor === 'subject' && 'The site sends the customer number as the subject.'}
        </span>
      </div>

      <div className={styles.shop}>
        <div className={styles.shopProduct}>
          <span className={styles.shopImage} aria-hidden />
          <div className={styles.shopInfo}>
            <span className={styles.faint}>Grills</span>
            <h2 className={styles.shopTitle}>{product.name}</h2>
            <span className={styles.shopPrice}>{kr(product.price)}</span>
            <Button variant="primary">Add to cart</Button>
          </div>
        </div>

        {shown.map(r => (
          <section key={r.title} className={styles.shopRail}>
            <div className={styles.railHead}>
              <h3 className={styles.h3}>{r.title}</h3>
              {r.note && <span className={styles.faint}>{r.note}</span>}
            </div>
            <div className={styles.cards}>{r.keys.map(k => <Card key={k} k={k} />)}</div>
          </section>
        ))}
      </div>

      {hidden.length > 0 && (
        <p className={styles.note}>
          <Lock size={14} /> Not on this page without more consent: {hidden.map(r => r.title).join(', ')}.
        </p>
      )}
    </div>
  );
}
