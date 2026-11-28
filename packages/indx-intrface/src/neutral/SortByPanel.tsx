// The sort menu in the neutral look, intrface's default (27 Nov 2026): the platform's own select, or a
// radio group, in the page's font and theme. Built from the parts over useSortChoice. Indx's look is
// @indxsearch/intrface/indx.
import React from 'react';
import styles from './neutral.module.css';
import { Panel, Skeleton } from './Panel';
import { useSortChoice, type SortByPanelProps } from '../hooks/useSortChoice';
import { SortChoice, SortChoiceRadio, SortChoiceRadios, SortChoiceSelect } from '../parts/SortChoice';

export type { SortOption, SortByPanelProps } from '../hooks/useSortChoice';

export const SortByPanel: React.FC<SortByPanelProps> = ({ options, noneLabel = 'None', control: controlProp, displayType, collapsible = true, startCollapsed = false }) => {
  const control = controlProp ?? (displayType === 'radio' ? 'radio' : 'select');
  const model = useSortChoice({ options, noneLabel });

  if (model.status === 'loading') {
    return <Panel title="Sort by" collapsible={collapsible} startCollapsed={startCollapsed} busy><Skeleton rows={control === 'radio' ? 3 : 1} /></Panel>;
  }
  if (model.status === 'hidden') return null;

  return (
    <Panel title="Sort by" collapsible={collapsible} startCollapsed={startCollapsed}>
      <SortChoice model={model} control={control} label="Sort by" aria-label="Sort by" className={styles.list}>
        {control === 'select' ? (
          <div className={styles.selectWrap}><SortChoiceSelect className={styles.select} aria-label="Sort by" /></div>
        ) : (
          <SortChoiceRadios className={styles.items}>{choice => (
            <label className={styles.label}><SortChoiceRadio value={choice.value} className={styles.control} /> <span className={styles.name}>{choice.label}</span></label>
          )}</SortChoiceRadios>
        )}
      </SortChoice>
    </Panel>
  );
};
