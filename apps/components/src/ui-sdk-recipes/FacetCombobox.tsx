import { useFacetList } from '@indxsearch/intrface';
import {
  Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips, ComboboxContent, ComboboxEmpty, ComboboxInput,
  ComboboxItem, ComboboxLabel, ComboboxList, ComboboxValue,
} from '@ui-sdk/react/combobox';
import styles from './recipes.module.css';

interface FacetComboboxProps {
  /** A Filterable and Facetable field, with no other panel on the page: its values are not counted for one. */
  field: string;
  label: string;
  placeholder?: string;
  /** 'all' for a field of several values (a cast), 'any' for a field of one (a country). */
  match?: 'all' | 'any';
}

/** A filter for a field with too many values to list: people, brands, authors. What is typed is found
 *  by Indx among the field's values, typos included, and each value has its count in the visitor's search. */
export function FacetCombobox({ field, label, placeholder, match = 'all' }: FacetComboboxProps) {
  // valuesOnDemand: the values are asked for as they are needed, not counted in every search.
  const facet = useFacetList({ field, label, match, limit: 20, searchable: true, valuesOnDemand: true });
  if (facet.status === 'misconfigured') return <p className={styles.note}>Make the field {field} {facet.missing.join(' and ')} in the dataset.</p>;
  if (facet.status !== 'list') return null;
  const { entries, selected, toggle, search } = facet;

  return (
    <div>
      <Combobox
        multiple
        filter={false}                     // Indx has matched the values already
        autoHighlight
        value={selected}
        onValueChange={next => {
          for (const value of selected) if (!next.includes(value)) toggle(value);
          for (const value of next) if (!selected.includes(value)) toggle(value);
        }}
        query={search.text}
        onQueryChange={search.setText}
        itemToLabel={value => value}
      >
        <ComboboxLabel className={styles.label}>{label}</ComboboxLabel>
        <ComboboxChips className={styles.field}>
          <ComboboxValue>
            {state => (state.value as string[]).map(value => (
              <ComboboxChip key={value} value={value} className={styles.chip}>
                {value}
                <ComboboxChipRemove className={styles.chipRemove} aria-label={`Remove ${value}`}>×</ComboboxChipRemove>
              </ComboboxChip>
            ))}
          </ComboboxValue>
          <ComboboxInput className={styles.fieldInput} placeholder={selected.length ? '' : placeholder} onFocus={search.warm} />
        </ComboboxChips>
        <ComboboxContent className={styles.popup}>
          <ComboboxEmpty className={styles.note}>
            {search.answer?.outside ? 'None in this search.' : 'Nothing found.'}
          </ComboboxEmpty>
          <ComboboxList className={styles.list}>
            {/* What is picked is a chip already. Left in the list it would come first, and Enter would unpick it. */}
            {entries.filter(entry => !entry.selected).map(entry => (
              <ComboboxItem key={entry.value} value={entry.value} label={entry.value} disabled={entry.disabled} className={styles.item}>
                <span className={styles.itemText}>{entry.value}</span>
                <span className={styles.quiet}>{entry.count}</span>
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}
