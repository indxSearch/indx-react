// The histogram filter in the neutral look, intrface's default (30 Nov 2026): rows of bars in the page's
// font and theme. Indx's look is @indxsearch/intrface/indx. The model is useHistogramFilter's.
import React from 'react';
import base from './neutral.module.css';
import styles from './HistogramFilterPanel.module.css';
import { Misconfigured, Panel, Skeleton } from './Panel';
import { useHistogramFilter, useHistogramInputs, type HistogramFilterPanelProps } from '../hooks/useHistogramFilter';

export type { HistogramFilterPanelProps } from '../hooks/useHistogramFilter';

export const HistogramFilterPanel: React.FC<HistogramFilterPanelProps> = (props) => {
  const { field, label, showInputs = true, showActivePanel = false, collapsible = true, startCollapsed = false } = props;
  const model = useHistogramFilter(props);
  const inputs = useHistogramInputs(model.status === 'list' ? model.range : null, model.status === 'list' ? model.setRange : () => {});

  if (model.status === 'hidden') return null;
  if (model.status === 'loading') return <Panel title={label} collapsible={collapsible} startCollapsed={startCollapsed} busy><Skeleton rows={model.rows} /></Panel>;
  if (model.status === 'misconfigured') return <Misconfigured field={field} label={label} missing={model.missing} />;

  return (
    <Panel title={label} collapsible={collapsible} startCollapsed={startCollapsed} active={showActivePanel && !!model.range}>
      <div data-slot="histogram-filter" className={styles.panel}>
        {(model.trail.length > 0 || model.range) && (
          <nav data-slot="histogram-trail" aria-label={`${label ?? field}: levels`} className={styles.trail}>
            <button type="button" className={base.more} onClick={model.clear}>All</button>
            {model.trail.map(t => (
              <span key={t.key} className={styles.crumb}>
                <span className={styles.sep} aria-hidden="true">›</span>
                {t.current ? <span aria-current="true">{t.label}</span> : <button type="button" className={base.more} onClick={t.go}>{t.label}</button>}
              </span>
            ))}
          </nav>
        )}
        <div className={styles.rows}>
          {model.bars.map(b => (
            <button key={b.key} type="button" data-slot="histogram-bar" className={styles.row}
              data-selected={b.selected && b.leaf ? '' : undefined} data-dim={b.dim ? '' : undefined}
              aria-pressed={b.leaf ? b.selected : undefined} aria-label={`${b.label}: ${b.count.toLocaleString()}`} onClick={b.click}>
              <span className={styles.rowLabel}>{b.label}</span>
              <span className={styles.track}><span className={styles.fill} style={{ width: `${Math.max(2, b.share * 100)}%` }} /></span>
              <span className={base.count}>{b.count.toLocaleString()}</span>
            </button>
          ))}
        </div>
        {showInputs && (
          <form className={styles.inputs} onSubmit={e => { e.preventDefault(); inputs.commit(); }}>
            <input className={base.number} type="number" step={model.unit} placeholder={String(model.whole.from)} value={inputs.from}
              aria-label={`${label ?? field} from`} onChange={e => inputs.setFrom(e.target.value)} onBlur={inputs.commit} />
            <span className={base.count}>to</span>
            <input className={base.number} type="number" step={model.unit} placeholder={String(model.whole.to)} value={inputs.to}
              aria-label={`${label ?? field} to`} onChange={e => inputs.setTo(e.target.value)} onBlur={inputs.commit} />
          </form>
        )}
      </div>
    </Panel>
  );
};
