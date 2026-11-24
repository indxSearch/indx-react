import { Button, Sparkline, Stat, StatGroup } from '@indxsearch/systm';
import { Check, Clock, Eye, Lock, Shopping_cart, Trending_up } from '@indxsearch/pixl';
import { MODELS, TIER_NOTE, TIER_TITLE, nf, type Model, type Tier } from './data';
import styles from './page.module.css';

// Variant A: the models, grouped by what the shop has to send for them. The first group needs
// no visitor id and is where most of the value is; the other two are what a session or a
// subject adds. Each model says whether it is ready, what it learned from, what it reaches,
// and what fills its rail when it has nothing for a product.

const TIERS: Tier[] = ['none', 'session', 'subject'];

function State({ model }: { model: Model }) {
  const s = model.state;
  switch (s.kind) {
    case 'ready':
      return <span className={styles.state}><Check size={14} />Ready<span className={styles.faint}>computed {s.computed}</span></span>;
    case 'learning':
      return (
        <span className={styles.stateColumn}>
          <span className={styles.state}><Clock size={14} />Learning<span className={styles.faint}>{nf.format(s.have)} of {nf.format(s.need)} {s.unit}</span></span>
          <span className={styles.fillBar}><span style={{ width: `${(s.have / s.need) * 100}%` }} /></span>
        </span>
      );
    case 'waiting':
      return <span className={styles.stateColumn}><span className={styles.state}><Lock size={14} />Waiting</span><span className={styles.faint}>{s.reason}</span></span>;
    case 'off':
      return <span className={styles.state}><span className={styles.faint}>Off</span></span>;
  }
}

export function ModelsVariant() {
  return (
    <div className={styles.stack}>
      <StatGroup columns={4}>
        <Stat label="Orders sent whole" labelIcon={<Shopping_cart />} value="4,812" hint="90 days; 61% of orders hold two or more products" />
        <Stat label="Product views" labelIcon={<Eye />} value="31,400" hint="7 days, none with a session" />
        <Stat label="Chosen from a rail" labelIcon={<Trending_up />} value="1,147" hint="7 days; 9.6% of rails shown" />
        <Stat label="Orders after a rail" labelIcon={<Check />} value="163" hint="Same visit, 7 days" />
      </StatGroup>

      {TIERS.map(tier => (
        <section key={tier} className={styles.tier}>
          <div className={styles.tierHead}>
            <h2 className={styles.h2}>{TIER_TITLE[tier]}</h2>
            <p className={styles.note}>{TIER_NOTE[tier]}</p>
          </div>
          <div className={styles.modelList}>
            {MODELS.filter(m => m.tier === tier).map(m => (
              <div key={m.id} className={styles.model}>
                <div className={styles.modelMain}>
                  <div className={styles.modelName}>
                    {m.name}
                    <span className={styles.railTitle}>Rail: {m.rail}</span>
                  </div>
                  <div className={styles.faint}>{m.builtFrom}</div>
                  {m.reach && <div className={styles.small}>{m.reach}</div>}
                  {m.fallback && <div className={styles.faint}>When it has nothing: {m.fallback}</div>}
                </div>
                <div className={styles.modelSide}>
                  <State model={m} />
                  {m.selects7d && (
                    <span className={styles.spark} title="Chosen from this rail per day, 7 days">
                      <Sparkline values={m.selects7d} width={96} height={20} />
                      <span className={styles.faint}>{nf.format(m.selects7d.reduce((a, b) => a + b, 0))} chosen</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
          {tier === 'session' && (
            <p className={styles.callout}>
              To turn these on, send a session id with views, selects and orders, issued by the site and only after the visitor has consented.
              <Button variant="ghost" size="micro">How to send a session</Button>
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
