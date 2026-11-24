import { useState } from 'react';
import { Button, Select } from '@indxsearch/systm';
import { Observr } from '@indxsearch/pixl';
import { PRODUCTS, RAILS, byKey, kr, nf, type Pick, type Source } from './data';
import styles from './page.module.css';

// Variant B: one product's rails as the owner sees them, the way the Records browser shows one
// record. Every pick says where it came from (its own pairs, the category graph, or the fallback),
// and Observr's word sits beside the pick it is about: a proposal with a yes and a no.

const CHOOSABLE = PRODUCTS.filter(p => RAILS[p.key]);

function why(source: Source): string {
  switch (source.kind) {
    case 'pair': return `In ${nf.format(source.orders)} orders with it; ${Math.round(source.share * 100)}% of its buyers`;
    case 'graph': return `Category graph: ${source.from}`;
    case 'popular': return `Popular in ${source.category}`;
    case 'rising': return `${source.factor.toFixed(1)}× this week`;
    case 'query': return `Chosen ${nf.format(source.chosen)} times after this search; ${Math.round(source.share * 100)}% of what was chosen`;
  }
}

function PickRow({ pick, rank, flag }: { pick: Pick; rank: number; flag?: { text: string; action: string } }) {
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null);
  const p = byKey(pick.key);
  const fromFallback = pick.source.kind === 'graph' || pick.source.kind === 'popular';
  const left = answer === 'yes';
  return (
    <div className={`${styles.pick} ${left ? styles.pickLeft : ''}`}>
      <span className={styles.rank}>{rank}</span>
      <span className={styles.thumb} aria-hidden />
      <span className={styles.pickMain}>
        <span className={styles.pickName}>
          {p.name}
          {!p.inStock && <span className={styles.tag}>Out of stock</span>}
          {fromFallback && <span className={styles.tag}>Fallback</span>}
        </span>
        <span className={styles.faint}>{p.category}, {kr(p.price)}</span>
        <span className={styles.small}>{why(pick.source)}</span>
        {flag && answer === null && (
          <span className={styles.flag}>
            <span className={styles.flagHead}><Observr size={14} />Observr</span>
            <span className={styles.small}>{flag.text}</span>
            <span className={styles.flagActions}>
              <Button size="micro" variant="secondary" onClick={() => setAnswer('yes')}>{flag.action}</Button>
              <Button size="micro" variant="ghost" onClick={() => setAnswer('no')}>No, keep it</Button>
            </span>
          </span>
        )}
        {answer === 'yes' && <span className={styles.faint}>Applied from tonight’s count. Undo for an hour in Changes.</span>}
      </span>
    </div>
  );
}

export function ProductVariant() {
  const [key, setKey] = useState(CHOOSABLE[0].key);
  const product = byKey(key);
  const rails = RAILS[key];
  const flagFor = (k: number) => rails.flags.find(f => f.key === k);
  const productFlag = rails.flags.find(f => f.key === key);

  return (
    <div className={styles.stack}>
      <div className={styles.productHead}>
        <Select
          aria-label="Product"
          value={String(key)}
          onValueChange={v => setKey(Number(v))}
          options={CHOOSABLE.map(p => ({ value: String(p.key), label: `${p.key}  ${p.name}` }))}
        />
        <span className={styles.faint}>{product.path}</span>
      </div>

      {productFlag && (
        <div className={styles.flag}>
          <span className={styles.flagHead}><Observr size={14} />Observr</span>
          <span className={styles.small}>{productFlag.text}</span>
          <span className={styles.flagActions}>
            <Button size="micro" variant="secondary">{productFlag.action}</Button>
            <Button size="micro" variant="ghost">No</Button>
          </span>
        </div>
      )}

      <div className={styles.railGrid}>
        <section className={styles.railPanel}>
          <div className={styles.railHead}>
            <h2 className={styles.h2}>Goes with</h2>
            <span className={styles.faint}>Bought together, other categories</span>
          </div>
          {rails.goesWith.filter(p => p.key !== key).map((p, i) => (
            <PickRow key={p.key} pick={p} rank={i + 1} flag={flagFor(p.key)} />
          ))}
        </section>

        <section className={styles.railPanel}>
          <div className={styles.railHead}>
            <h2 className={styles.h2}>Alternatives</h2>
            <span className={styles.faint}>Viewed together, same category</span>
          </div>
          <p className={styles.note}>
            Needs product views with a session id, which the site sends only after consent. Until then the rail shows the category’s popular products.
          </p>

          <div className={styles.railHead}>
            <h2 className={styles.h2}>Trending in {product.category}</h2>
          </div>
          {rails.trendingInCategory.length === 0
            ? <p className={styles.note}>Nothing rising in {product.category} this week.</p>
            : rails.trendingInCategory.map((p, i) => <PickRow key={p.key} pick={p} rank={i + 1} />)}

          {rails.searchedFor && (
            <>
              <div className={styles.railHead}>
                <h2 className={styles.h2}>Searched, then chosen</h2>
                <span className={styles.faint}>&ldquo;{rails.searchedFor.query}&rdquo;</span>
              </div>
              {rails.searchedFor.picks.map((p, i) => <PickRow key={p.key} pick={p} rank={i + 1} />)}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
