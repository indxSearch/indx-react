// The bucket filter in the neutral look, intrface's default (27 Nov 2026): its buckets drawn as the facet
// list draws values, from the same parts, in the page's font and theme. Indx's look is
// @indxsearch/intrface/indx.
import React from 'react';
import { Misconfigured, Panel, Skeleton } from './Panel';
import { ValueList } from './ValueList';
import { useBucketFilter, type BucketFilterPanelProps } from '../hooks/useBucketFilter';

export type { BucketFilterPanelProps, BucketSpec } from '../hooks/useBucketFilter';

export const BucketFilterPanel: React.FC<BucketFilterPanelProps> = (props) => {
  const { field, label, control: controlProp, displayType, layout = 'list', showCount = true, showActivePanel = false,
    collapsible = true, startCollapsed = false } = props;
  const control = controlProp ?? displayType ?? 'checkbox';
  const model = useBucketFilter(props);

  if (model.status === 'hidden') return null;
  if (model.status === 'loading') {
    return <Panel title={label} collapsible={collapsible} startCollapsed={startCollapsed} busy><Skeleton rows={model.rows} /></Panel>;
  }
  if (model.status === 'misconfigured') return <Misconfigured field={field} label={label} missing={model.missing} />;

  // The buckets as the facet list's model: keyed by range, read by label.
  const byKey = new Map(model.rows.map(r => [r.key, r]));
  const list = {
    status: 'list' as const,
    entries: model.rows.map(r => ({ value: r.key, count: r.count, selected: r.selected, disabled: r.disabled })),
    total: model.total, more: model.more, showMore: model.showMore,
    toggle: (key: string) => byKey.get(key)?.toggle(),
    selected: model.rows.filter(r => r.selected).map(r => r.key),
    search: { shown: false, text: '', setText: () => {}, warm: () => {}, placeholder: '', answer: null },
  };
  return (
    <Panel title={label} collapsible={collapsible} startCollapsed={startCollapsed} active={showActivePanel && model.selected > 0}>
      <ValueList model={list} control={control} layout={layout} showCount={showCount} name={field} label={label ?? field}
                 nameOf={key => byKey.get(key)?.label ?? key} />
    </Panel>
  );
};
