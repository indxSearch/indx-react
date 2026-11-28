import React from 'react';
import styles from './ValueFilterPanel.module.css';
import { useFacetList, type ValueFilterPanelProps, type FacetEntry } from '../hooks/useFacetList';
import { Checkbox, Button, ToggleSwitch, RadioButton, FilterPanelBase, SearchField } from '@indxsearch/systm';
import { FilterPanelSkeleton } from './FilterPanelSkeleton';
import { FilterPanelNotice } from './FilterPanelNotice';

export type { ValueFilterPanelProps } from '../hooks/useFacetList';

/**
 * The facet list in Indx's own look, drawn with systm (`@indxsearch/intrface/indx`). What it lists and
 * how it behaves is `useFacetList`'s, shared with the neutral recipe the main entry gives; this file is
 * only the drawing, the same markup as before the facet list pilot (27 Nov 2026).
 */
export const ValueFilterPanel: React.FC<ValueFilterPanelProps> = (props) => {
  const { field, label, collapsible = true, startCollapsed = false, layout = 'list', showActivePanel = false,
    showCount = true, limit = 10, control: controlProp, displayType } = props;
  const control = controlProp ?? displayType ?? 'checkbox';
  const model = useFacetList(props);

  switch (model.status) {
    case 'hidden':
      return null;
    case 'loading':
      return control === 'toggle'
        ? <FilterPanelSkeleton rows={1} collapsible={false} />
        : <FilterPanelSkeleton title={label} rows={Math.min(limit, 6)} collapsible={collapsible} startCollapsed={startCollapsed} />;
    case 'misconfigured':
      return <FilterPanelNotice label={label} field={field} missing={model.missing} />;
    case 'toggleUnavailable':
      // A switch asked for on a field that is not boolean: drawn, off and disabled, rather than an error.
      return (
        <FilterPanelBase collapsible={false}>
          <div className={styles.count}>
            <ToggleSwitch label={label} checked={false} onChange={() => {}} disabled={true} />
          </div>
        </FilterPanelBase>
      );
    case 'toggle':
      return (
        <FilterPanelBase collapsible={false}>
          <div className={styles.count}>
            <ToggleSwitch label={label} checked={model.on} onChange={model.flip} disabled={model.disabled} />{' '}
            {showCount && (model.count ?? 0) > 0 ? `${model.count}` : ''}
          </div>
        </FilterPanelBase>
      );
  }

  const { entries, more, total, showMore, toggle, selected, search } = model;

  const renderControl = ({ value: key, count, selected: isSelected, disabled }: FacetEntry) => {
    // In the grid the count sits inside the control, "(n)"; in the list beside it, as a number.
    const countDisplay = showCount && (count ?? 0) > 0 ? ` (${count})` : '';
    const countNumber = showCount && (count ?? 0) > 0 ? count : '';
    const onSelect = () => toggle(key);

    switch (control) {
      case 'button':
        if (layout === 'list') {
          return (
            <div className={styles.count}>
              <Button variant={isSelected ? 'primary' : 'secondary'} onClick={onSelect} disabled={disabled} size="micro"
                className={styles.chip} title={key}>
                <span className={styles.chipLabel}>{key}</span>
              </Button>
              <span className={styles.countValue}>{countNumber}</span>
            </div>
          );
        }
        return (
          <Button variant={isSelected ? 'primary' : 'secondary'} onClick={onSelect} disabled={disabled} size="micro"
            className={styles.chip} title={`${key}${countDisplay}`}>
            <span className={styles.chipLabel}>{`${key}${countDisplay}`}</span>
          </Button>
        );

      case 'toggle':
        return <ToggleSwitch label={key} checked={isSelected} onChange={onSelect} disabled={disabled} />;

      case 'radio': {
        const radio = (
          <RadioButton id={`${field}-${key}`} name={field} value={key} label={layout === 'grid' ? `${key}${countDisplay}` : key}
            checked={isSelected} onChange={onSelect} disabled={disabled} />
        );
        return layout === 'list'
          ? <div className={styles.count}>{radio}<span className={styles.countValue}>{countNumber}</span></div>
          : radio;
      }

      case 'checkbox':
      default:
        if (layout === 'list') {
          return (
            <div className={styles.count}>
              <Checkbox label={key} score="" checked={isSelected} onChange={onSelect} disabled={disabled} />
              <span className={styles.countValue}>{countNumber}</span>
            </div>
          );
        }
        return <Checkbox label={key} score={countDisplay} checked={isSelected} onChange={onSelect} disabled={disabled} />;
    }
  };

  const nf = new Intl.NumberFormat('en');
  const answer = search.answer;
  return (
    <FilterPanelBase
      title={label}
      collapsible={collapsible}
      collapsed={collapsible ? startCollapsed : false}
      className={showActivePanel && selected.length > 0 ? styles.active : undefined}
    >
      {search.shown && (
        <div className={styles.search}>
          <SearchField
            inputSize="micro"
            value={search.text}
            onChange={e => search.setText(e.target.value)}
            onFocus={search.warm}
            placeholder={search.placeholder}
            aria-label={`Search ${label ?? field}`}
          />
        </div>
      )}
      {answer && entries.length === 0 ? (
        <p className={styles.searchNote}>
          {`Nothing in these results matches "${answer.text}".`}
          {answer.outside > 0 && ` ${answer.outside >= 10 ? 'More' : nf.format(answer.outside)} ${answer.outside === 1 ? 'matches' : 'match'} outside them.`}
        </p>
      ) : (
        <ul className={layout === 'grid' ? styles.grid : styles.list} style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {entries.map(e => <li key={e.value}>{renderControl(e)}</li>)}
          {more > 0 && (
            <li className={styles.toggleItem}>
              <Button variant="ghost" size="micro" onClick={showMore}>{`Show ${more} more of ${total} total`}</Button>
            </li>
          )}
        </ul>
      )}
    </FilterPanelBase>
  );
};
