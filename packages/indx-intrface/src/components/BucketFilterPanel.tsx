import React from 'react';
import styles from './BucketFilterPanel.module.css';
import { Checkbox, Button, RadioButton, FilterPanelBase } from '@indxsearch/systm';
import { FilterPanelSkeleton } from './FilterPanelSkeleton';
import { FilterPanelNotice } from './FilterPanelNotice';
import { useBucketFilter, type BucketFilterPanelProps, type BucketRow } from '../hooks/useBucketFilter';

export type { BucketFilterPanelProps, BucketSpec } from '../hooks/useBucketFilter';

/** The bucket filter in Indx's own look, drawn with systm (`@indxsearch/intrface/indx`). Its buckets are
 *  `useBucketFilter`'s, shared with the neutral recipe; this file is only the drawing, the same markup
 *  as before (27 Nov 2026). */
export const BucketFilterPanel: React.FC<BucketFilterPanelProps> = (props) => {
  const { field, label, control: controlProp, displayType, layout = 'list', showCount = true, showActivePanel = false,
    collapsible = true, startCollapsed = false } = props;
  const control = controlProp ?? displayType ?? 'checkbox';
  const model = useBucketFilter(props);

  if (model.status === 'hidden') return null;
  if (model.status === 'loading') {
    return <FilterPanelSkeleton title={label} rows={model.rows} collapsible={collapsible} startCollapsed={startCollapsed} />;
  }
  if (model.status === 'misconfigured') return <FilterPanelNotice label={label} field={field} missing={model.missing} />;

  const renderControl = ({ label: name, range, count, selected: checked, disabled, toggle: onToggle }: BucketRow) => {
    const countText = showCount && (count ?? 0) > 0 ? `${count}` : '';
    const bucket = { label: name, range };
    if (control === 'radio') {
      const radio = (
        <RadioButton
          id={`${field}-${bucket.range.min}-${bucket.range.max}`}
          name={field}
          value={bucket.label}
          label={layout === 'grid' && countText ? `${bucket.label} (${countText})` : bucket.label}
          checked={checked}
          onChange={onToggle}
          disabled={disabled}
        />
      );
      return layout === 'list'
        ? <div className={styles.count}>{radio}<span className={styles.countValue}>{countText}</span></div>
        : radio;
    }

    if (control === 'button') {
      const button = (
        <Button variant={checked ? 'primary' : 'secondary'} onClick={onToggle} disabled={disabled} size="micro" className={styles.chip}>
          {layout === 'grid' && countText ? `${bucket.label} (${countText})` : bucket.label}
        </Button>
      );
      return layout === 'list'
        ? <div className={styles.count}>{button}<span className={styles.countValue}>{countText}</span></div>
        : button;
    }
    return layout === 'list'
      ? (
        <div className={styles.count}>
          <Checkbox label={bucket.label} score="" checked={checked} onChange={onToggle} disabled={disabled} />
          <span className={styles.countValue}>{countText}</span>
        </div>
      )
      : <Checkbox label={bucket.label} score={countText ? ` (${countText})` : ''} checked={checked} onChange={onToggle} disabled={disabled} />;
  };

  return (
    <FilterPanelBase
      title={label}
      collapsible={collapsible}
      collapsed={collapsible ? startCollapsed : false}
      className={showActivePanel && model.selected > 0 ? styles.active : undefined}
    >
      <ul className={layout === 'grid' ? styles.grid : styles.list} style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {model.rows.map(row => (
          <li key={row.key}>{renderControl(row)}</li>
        ))}
        {model.more > 0 && (
          <li>
            <Button variant="ghost" size="micro" onClick={model.showMore}>
              {`Show ${model.more} more of ${model.total} total`}
            </Button>
          </li>
        )}
      </ul>
    </FilterPanelBase>
  );
};
