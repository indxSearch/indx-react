// The histogram filter in Indx's look (30 Nov 2026): rows of bars as nb.no draws them, the label before
// the bar and the count after it; a click zooms in and filters, the trail goes back up. The model is
// useHistogramFilter's, shared with the neutral look.
import React from 'react';
import { Button, FilterPanelBase, InputField } from '@indxsearch/systm';
import styles from './HistogramFilterPanel.module.css';
import { FilterPanelSkeleton } from './FilterPanelSkeleton';
import { FilterPanelNotice } from './FilterPanelNotice';
import { useHistogramFilter, useHistogramInputs, type HistogramFilterPanelProps } from '../hooks/useHistogramFilter';

export type { HistogramFilterPanelProps } from '../hooks/useHistogramFilter';

export const HistogramFilterPanel: React.FC<HistogramFilterPanelProps> = (props) => {
  const { field, label, showInputs = true, showActivePanel = false, collapsible = true, startCollapsed = false } = props;
  const model = useHistogramFilter(props);
  const inputs = useHistogramInputs(model.status === 'list' ? model.range : null, model.status === 'list' ? model.setRange : () => {});

  if (model.status === 'hidden') return null;
  if (model.status === 'loading') return <FilterPanelSkeleton title={label} rows={model.rows} collapsible={collapsible} startCollapsed={startCollapsed} />;
  if (model.status === 'misconfigured') return <FilterPanelNotice label={label} field={field} missing={model.missing} />;

  return (
    <FilterPanelBase title={label} collapsible={collapsible} collapsed={collapsible ? startCollapsed : false}
      className={showActivePanel && model.range ? styles.active : undefined}>
      <div data-slot="histogram-filter" className={styles.panel}>
        {(model.trail.length > 0 || model.range) && (
          <nav data-slot="histogram-trail" aria-label={`${label ?? field}: levels`} className={styles.trail}>
            <Button variant="ghost" size="micro" onClick={model.clear}>All</Button>
            {model.trail.map(t => (
              <span key={t.key} className={styles.crumb}>
                <span className={styles.sep} aria-hidden="true">›</span>
                {t.current ? <span className={styles.here} aria-current="true">{t.label}</span>
                  : <Button variant="ghost" size="micro" onClick={t.go}>{t.label}</Button>}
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
              <span className={styles.rowCount}>{b.count.toLocaleString()}</span>
            </button>
          ))}
        </div>
        {showInputs && (
          <form className={styles.inputs} onSubmit={e => { e.preventDefault(); inputs.commit(); }}>
            <InputField variant="ghost" type="number" step={model.unit} placeholder={String(model.whole.from)} value={inputs.from}
              aria-label={`${label ?? field} from`} onChange={e => inputs.setFrom(e.target.value)} onBlur={inputs.commit} />
            <span className={styles.to}>to</span>
            <InputField variant="ghost" type="number" step={model.unit} placeholder={String(model.whole.to)} value={inputs.to}
              aria-label={`${label ?? field} to`} onChange={e => inputs.setTo(e.target.value)} onBlur={inputs.commit} />
          </form>
        )}
      </div>
    </FilterPanelBase>
  );
};
