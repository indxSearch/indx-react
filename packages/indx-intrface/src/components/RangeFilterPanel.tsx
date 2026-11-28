import React from 'react';
import { Slider, InputField, FilterPanelBase } from '@indxsearch/systm';
import styles from './RangeFilterPanel.module.css';
import { FilterPanelSkeleton } from './FilterPanelSkeleton';
import { FilterPanelNotice } from './FilterPanelNotice';
import { useRangeFilter, type RangeFilterPanelProps, type RangeInput } from '../hooks/useRangeFilter';

export type { RangeFilterPanelProps } from '../hooks/useRangeFilter';

/**
 * The range filter in Indx's own look, drawn with systm (`@indxsearch/intrface/indx`). Its behaviour is
 * `useRangeFilter`'s, shared with the neutral recipe; this file is only the drawing, the same markup as
 * before (27 Nov 2026).
 */
export const RangeFilterPanel: React.FC<RangeFilterPanelProps> = (props) => {
  const { field, label, collapsible = true, startCollapsed = false, showHistogram = false, showInputs = true, showActivePanel = false, stepMarks } = props;
  const model = useRangeFilter(props);

  if (model.status === 'hidden') return null;
  if (model.status === 'loading') {
    return <FilterPanelSkeleton title={label} variant="slider" withHistogram={showHistogram} collapsible={collapsible} startCollapsed={startCollapsed} />;
  }
  if (model.status === 'misconfigured') return <FilterPanelNotice label={label} field={field} missing={model.missing} />;

  const { disabled: isDisabled, queryMin, slider, histogram, inputWidth } = model;
  const activeClass = showActivePanel && model.active ? styles.active : undefined;
  const inputStyle = { width: inputWidth } as const;

  const input = (title: string, m: RangeInput) => (
    <InputField
      label={title}
      type="number"
      style={inputStyle}
      value={m.text}
      min={m.min}
      max={m.max}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => m.setText(e.target.value)}
      onBlur={m.commit}
      onKeyDown={m.onKeyDown}
      disabled={isDisabled}
      isValid={!m.invalid}
    />
  );

  const disabledMessage = isDisabled && (
    <div className={styles.disabledMessage}>
      No adjustable range (all results have the same value: {queryMin}).
    </div>
  );

  if (model.control === 'slider') {
    // The track fills the slider wrapper, whose side padding is the 10px the histogram also uses, so
    // the histogram's inner box is the track box and a fraction of the track is this position.
    const onTrack = (f: number) => `calc(10px + (100% - 20px) * ${f})`;
    return (
      <FilterPanelBase title={label} collapsed={startCollapsed} collapsible={collapsible} className={activeClass}>
        {disabledMessage}
        {/* The box is there from the start once showHistogram is set, empty until the facets land. */}
        {histogram?.pending && <div className={styles.histogram} />}
        {histogram && !histogram.pending && (
          <div className={styles.histogram}>
            <div className={styles.histogramLayer}>
              {histogram.bars.map((bar, i) => (
                <button
                  key={i}
                  type="button"
                  className={styles.histogramBar}
                  style={{ flexGrow: bar.span }}
                  data-testid="histogram-bar"
                  disabled={bar.disabled}
                  aria-label={`${bar.bucketStart} to ${bar.last}: ${bar.count}`}
                  title={`${bar.bucketStart} to ${bar.last}: ${bar.count}`}
                  onClick={bar.select}
                >
                  <span className={styles.histogramFill} style={{ height: `${bar.height}px` }} />
                </button>
              ))}
            </div>
            <div className={`${styles.histogramLayer} ${styles.histogramLive}`} aria-hidden="true" data-testid="histogram-live"
                 style={{ clipPath: `inset(0 ${onTrack(histogram.live.right)} 0 ${onTrack(histogram.live.left)})` }}>
              {histogram.bars.map((bar, i) => (
                <span key={i} className={styles.histogramBar} style={{ flexGrow: bar.span }}>
                  <span className={styles.histogramFill} style={{ height: `${bar.height}px` }} />
                </span>
              ))}
            </div>
            <div className={`${styles.histogramLayer} ${styles.histogramLit}`} aria-hidden="true" data-testid="histogram-lit"
                 style={{ clipPath: `inset(0 ${onTrack(histogram.lit.right)} 0 ${onTrack(histogram.lit.left)})` }}>
              {histogram.bars.map((bar, i) => (
                <span key={i} className={styles.histogramBar} style={{ flexGrow: bar.span }}>
                  <span className={styles.histogramFill} style={{ height: `${bar.height}px` }} />
                </span>
              ))}
            </div>
            <div className={styles.histogramSeparators} aria-hidden="true">
              {histogram.separators.map((f, i) => <span key={i} className={styles.histogramSeparator} style={{ left: onTrack(f) }} />)}
            </div>
          </div>
        )}
        <div style={{ padding: showInputs ? '10px 10px 20px 10px' : '10px' }}>
          <Slider
            min={slider.min}
            max={slider.max}
            step={model.step}
            stepMarks={stepMarks}
            value={slider.value}
            isRange
            onChange={(vals: number | number[]) => slider.onChange(vals as [number, number])}
            onFinalChange={(vals: number | number[]) => slider.onCommit(vals as [number, number])}
            disabled={isDisabled}
            activeMin={slider.activeMin}
            activeMax={slider.activeMax}
            isFaceted={slider.isFaceted}
            highlightFaceted={model.active}
            aria-label={label || `Filter by ${field}`}
          />
        </div>
        {showInputs && (
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            {input('Min:', model.min)}
            {input('Max:', model.max)}
          </div>
        )}
      </FilterPanelBase>
    );
  }

  return (
    <FilterPanelBase title={label} className={activeClass}>
      {disabledMessage}
      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
        {input('Min:', model.min)}
        {input('Max:', model.max)}
      </div>
    </FilterPanelBase>
  );
};
