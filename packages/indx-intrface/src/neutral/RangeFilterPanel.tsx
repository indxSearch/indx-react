// The range filter in the neutral look, intrface's default (27 Nov 2026): UI SDK's slider, two thumbs
// each named for a screen reader and moved by the arrow keys, an agent able to set it; the histogram
// over the same width as the track, so bars and thumbs share one axis; Min and Max as number inputs,
// committed on blur or Enter. Behaviour is useRangeFilter's, as in Indx's look (@indxsearch/intrface/indx).
import React from 'react';
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from '@ui-sdk/react/slider';
import styles from './neutral.module.css';
import { Misconfigured, Panel, Skeleton } from './Panel';
import { useRangeFilter, type RangeFilterPanelProps, type RangeInput, type RangeHistogram } from '../hooks/useRangeFilter';

export type { RangeFilterPanelProps } from '../hooks/useRangeFilter';

export const RangeFilterPanel: React.FC<RangeFilterPanelProps> = (props) => {
  const { field, label, collapsible = true, startCollapsed = false, showHistogram = false, showInputs = true, showActivePanel = false } = props;
  const name = label ?? field;
  const model = useRangeFilter(props);

  if (model.status === 'hidden') return null;
  if (model.status === 'loading') {
    return (
      <Panel title={label} collapsible={collapsible} startCollapsed={startCollapsed} busy>
        {showHistogram && <div className={styles.histogram} />}
        <Skeleton rows={2} />
      </Panel>
    );
  }
  if (model.status === 'misconfigured') return <Misconfigured field={field} label={label} missing={model.missing} />;

  const { slider, disabled } = model;
  const frac = (v: number) => Math.max(0, Math.min(1, (v - slider.min) / (slider.max - slider.min || 1)));
  const box = (title: string, m: RangeInput) => (
    <label className={styles.rangeInput}>
      <span>{title}</span>
      <input type="number" className={styles.number} style={{ width: model.inputWidth }} value={m.text} min={m.min} max={m.max}
             onChange={e => m.setText(e.target.value)} onBlur={m.commit} onKeyDown={m.onKeyDown} disabled={disabled}
             aria-invalid={m.invalid || undefined} />
    </label>
  );

  return (
    <Panel title={label} collapsible={model.control === 'slider' && collapsible} startCollapsed={startCollapsed}
           active={showActivePanel && model.active}>
      {disabled && <p className={styles.note}>No adjustable range (all results have the same value: {model.queryMin}).</p>}
      {model.control === 'slider' && (
        <div className={styles.rangeBox}>
          {model.histogram && <Histogram histogram={model.histogram} />}
          {/* One step apart: the upper thumb sits at the end of its value's cell (useRangeFilter), and
              saying so lets each thumb tell a screen reader, and Home and End, how far it can go. */}
          <Slider value={slider.value} min={slider.min} max={slider.max} step={model.step} disabled={disabled} minStepsBetweenThumbs={1}
                  onValueChange={(v: number | number[]) => slider.onChange(v as number[])}
                  onValueCommit={(v: number | number[]) => slider.onCommit(v as number[])}
                  aria-label={name} className={styles.slider}>
            <SliderControl className={styles.sliderControl}>
              <SliderTrack className={styles.track}>
                {/* What the other filters leave reachable. */}
                {slider.isFaceted && (
                  <span className={styles.reach} aria-hidden="true"
                        style={{ left: `${frac(slider.activeMin) * 100}%`, width: `${(frac(slider.activeMax) - frac(slider.activeMin)) * 100}%` }} />
                )}
                <SliderIndicator className={styles.indicator} />
                <SliderThumb index={0} aria-label={`Minimum ${name}`} className={styles.thumb} />
                <SliderThumb index={1} aria-label={`Maximum ${name}`} className={styles.thumb} />
              </SliderTrack>
            </SliderControl>
          </Slider>
        </div>
      )}
      {(showInputs || model.control !== 'slider') && (
        <div className={model.control === 'slider' ? styles.rangeInputs : `${styles.rangeInputs} ${styles.rangeInputsTogether}`}>
          {box('Min', model.min)}
          {box('Max', model.max)}
        </div>
      )}
    </Panel>
  );
};

/** Three tones of the same bars, clipped on the value axis: everything, what is reachable, the selection. */
function Histogram({ histogram }: { histogram: RangeHistogram }) {
  if (histogram.pending) return <div className={styles.histogram} />;
  const clip = (c: { left: number; right: number }) => `inset(0 ${c.right * 100}% 0 ${c.left * 100}%)`;
  const fills = (cls: string) => histogram.bars.map((bar, i) => (
    <span key={i} className={styles.bar} style={{ flexGrow: bar.span }}>
      <span className={`${styles.fill} ${cls}`} style={{ height: `${bar.height}px` }} />
    </span>
  ));
  return (
    <div className={styles.histogram}>
      <div className={styles.barLayer}>
        {histogram.bars.map((bar, i) => (
          <button key={i} type="button" className={styles.bar} style={{ flexGrow: bar.span }} disabled={bar.disabled}
                  data-testid="histogram-bar" aria-label={`${bar.bucketStart} to ${bar.last}: ${bar.count}`}
                  title={`${bar.bucketStart} to ${bar.last}: ${bar.count}`} onClick={bar.select}>
            <span className={`${styles.fill} ${styles.fillDim}`} style={{ height: `${bar.height}px` }} />
          </button>
        ))}
      </div>
      <div className={styles.barLayer} aria-hidden="true" data-testid="histogram-live" style={{ clipPath: clip(histogram.live) }}>{fills(styles.fillLive)}</div>
      <div className={styles.barLayer} aria-hidden="true" data-testid="histogram-lit" style={{ clipPath: clip(histogram.lit) }}>{fills(styles.fillLit)}</div>
    </div>
  );
}
