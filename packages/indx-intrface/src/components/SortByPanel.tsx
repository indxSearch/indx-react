import React from 'react';
import { FilterPanelBase, RadioButton, Select } from '@indxsearch/systm';
import styles from './SortByPanel.module.css';
import { FilterPanelSkeleton } from './FilterPanelSkeleton';
import { useSortChoice, type SortByPanelProps } from '../hooks/useSortChoice';

export type { SortOption, SortByPanelProps } from '../hooks/useSortChoice';

/**
 * The sort menu in Indx's own look, drawn with systm (`@indxsearch/intrface/indx`). What it offers is
 * `useSortChoice`'s, shared with the neutral recipe; this file is only the drawing, the same markup as
 * before (27 Nov 2026).
 */
export const SortByPanel: React.FC<SortByPanelProps> = ({ options, noneLabel = 'None', control: controlProp, displayType, collapsible = true, startCollapsed = false }) => {
  const control = controlProp ?? (displayType === 'radio' ? 'radio' : 'select');
  const model = useSortChoice({ options, noneLabel });

  if (model.status === 'loading') {
    return <FilterPanelSkeleton title="Sort by" rows={control === 'radio' ? 3 : 1} collapsible={collapsible} startCollapsed={startCollapsed} />;
  }
  if (model.status === 'hidden') return null;
  const { value, choices, choose } = model;

  return (
    <FilterPanelBase title="Sort by" collapsible={collapsible} collapsed={collapsible ? startCollapsed : false}>
      {control === 'select' ? (
        <Select value={value} onValueChange={choose} options={choices} placeholder="Select sort..." aria-label="Sort by" />
      ) : (
        <div className={styles.radioGroup}>
          {choices.map((opt) => (
            <RadioButton
              key={opt.value}
              id={`sort-${opt.value}`}
              name="sort-by"
              value={opt.value}
              label={opt.label}
              checked={value === opt.value}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => choose(e.target.value)}
            />
          ))}
        </div>
      )}
    </FilterPanelBase>
  );
};
