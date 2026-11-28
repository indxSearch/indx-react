// The facet list in the neutral look, intrface's default (27 Nov 2026, the facet list pilot). Built from
// the parts (FacetList and its children) over useFacetList, as a page's own would be, with a small
// stylesheet that takes the page's font and colours: the variables a shadcn theme sets (--foreground,
// --border, --primary, --radius, ...) when the page has them, quiet fallbacks when it has not. No systm.
// Indx's own look is @indxsearch/intrface/indx.
import React from 'react';
import styles from './neutral.module.css';
import { Misconfigured, Panel, Skeleton } from './Panel';
import { useFacetList, type ValueFilterPanelProps } from '../hooks/useFacetList';
import { FacetList, FacetListControl, FacetListCount, FacetListItem, FacetListItems } from '../parts/FacetList';
import { ValueList } from './ValueList';

export type { ValueFilterPanelProps } from '../hooks/useFacetList';

export const ValueFilterPanel: React.FC<ValueFilterPanelProps> = (props) => {
  const { field, label, collapsible = true, startCollapsed = false, layout = 'list', showActivePanel = false,
    showCount = true, limit = 10, control: controlProp, displayType } = props;
  const control = controlProp ?? displayType ?? 'checkbox';
  const model = useFacetList(props);

  switch (model.status) {
    case 'hidden':
      return null;
    case 'loading':
      return (
        <Panel title={control === 'toggle' ? undefined : label} collapsible={control !== 'toggle' && collapsible} startCollapsed={startCollapsed} busy>
          <Skeleton rows={control === 'toggle' ? 1 : Math.min(limit, 6)} />
        </Panel>
      );
    case 'misconfigured':
      return <Misconfigured field={field} label={label} missing={model.missing} />;
    case 'toggleUnavailable':
    case 'toggle': {
      // A boolean field's one switch, named by the panel's label: a list of one value, `true`.
      const on = model.status === 'toggle' && model.on;
      const count = model.status === 'toggle' ? model.count : null;
      const one = {
        status: 'list' as const, total: 1, more: 0, showMore: () => {}, selected: on ? ['true'] : [],
        entries: [{ value: 'true', count, selected: on, disabled: model.status === 'toggleUnavailable' || model.disabled }],
        toggle: model.status === 'toggle' ? model.flip : () => {},
        search: { shown: false, text: '', setText: () => {}, warm: () => {}, placeholder: '', answer: null },
      };
      return (
        <Panel>
          <FacetList model={one} control="toggle" className={styles.list}>
            <FacetListItems className={styles.items}>{item => (
              <FacetListItem value={item.value} className={styles.item}>
                <label className={styles.label}><FacetListControl className={styles.control} /> {label ?? field}</label>
                {showCount && <FacetListCount className={styles.count} />}
              </FacetListItem>
            )}</FacetListItems>
          </FacetList>
        </Panel>
      );
    }
  }

  return (
    <Panel title={label} collapsible={collapsible} startCollapsed={startCollapsed} active={showActivePanel && model.selected.length > 0}>
      <ValueList model={model} control={control} layout={layout} showCount={showCount} name={field} label={label ?? field} />
    </Panel>
  );
};
