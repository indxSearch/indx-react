import '@indxsearch/systm/styles.css';
import '@indxsearch/intrface/styles.css';
import './globals.css';
import { SearchClient } from './SearchClient';
import type { SearchResultMeta } from '@indxsearch/intrface';
// Indx's own look, beside the other systm-drawn panels; the main entry's is the neutral one.
import { ValueFilterPanel, SortByPanel, SearchResultRow, BucketFilterPanel, RangeFilterPanel, SearchSettingsPanel } from '@indxsearch/intrface/indx';
import { Button, Chip } from '@indxsearch/systm';
import { Spark } from '@indxsearch/pixl';
import styles from './App.module.css';

const fields = ['name', 'is_legendary', 'type1', 'type2', 'hp', 'speed', 'attack', 'abilities'];

const filters = (
  <>
    {/* <ActiveFiltersPanel /> */}
    <SortByPanel control="radio" />
    <SortByPanel startCollapsed={true} />
    <ValueFilterPanel label="Primary type" layout="grid" field="type1" preserveBlankFacetState={true} preserveBlankFacetStateOrder={false} control="button" limit={30} />
    <ValueFilterPanel
      label="Secondary type"
      displayCondition={({ filters}) => {
        return (
          (filters.type1 || []).includes('water') ||
          (filters.type1 || []).includes('fire')
        );
      }}
      field="type2"
      startCollapsed={true}
      control="button"
      layout="grid"
    />
    <ValueFilterPanel label="Legendary" field="is_legendary" preserveBlankFacetState={true} control="toggle" />
    <RangeFilterPanel label="Speed" field="speed" control="slider" expectedMin={5} expectedMax={180} showHistogram />
    <RangeFilterPanel label="Attack" field="attack" control="slider" startCollapsed={true} showHistogram />
    <RangeFilterPanel label="HP" field="hp" control="slider" startCollapsed={true} />
    {/* speed grouped into ranges; several buckets OR together */}
    <BucketFilterPanel label="Speed" field="speed" width={20} control="button" layout="grid" startCollapsed={true} />
    <ValueFilterPanel label="Attack" field="attack" layout="grid" startCollapsed={true} showCount={true} />
    <ValueFilterPanel label="HP" startCollapsed={true} field="hp" />
    <SearchSettingsPanel />
  </>
);

// The name is what a visitor clicks to open a result, so that click reports the choice:
// select() sends the result's position and the search's queryId to events/select, and the
// Statistics tab gets click-through and click position from it.
const renderResult = (item: any, { select }: SearchResultMeta) => (
  <>
    <SearchResultRow variant="title">
      <Button variant="ghost" size="micro" className={styles.titleButton} onClick={() => select()}>{item.name}</Button>
      {item.is_legendary && <Spark color="gold" size={14} />}
      {item.type1 && <Chip>{item.type1}</Chip>}
      {item.type2 && <Chip>{item.type2}</Chip>}
    </SearchResultRow>
    {Array.isArray(item.abilities) && item.abilities.length > 0 && (
      <SearchResultRow>
        Abilities:{' '}
        {item.abilities.map((ability: string, idx: number) => (
          <Chip key={`${ability}-${idx}`}>{ability}</Chip>
        ))}
      </SearchResultRow>
    )}
    <SearchResultRow>
      {typeof item.hp === 'number' && <Chip>HP: {item.hp}</Chip>}
      {typeof item.speed === 'number' && <Chip>Speed: {item.speed}</Chip>}
      {typeof item.attack === 'number' && <Chip>Attack: {item.attack}</Chip>}
    </SearchResultRow>
  </>
);

export default function App() {
  return (
    <SearchClient
      team="indx-intern"
      dataset="pokedex"
      fields={fields}
      filters={filters}
      renderResult={renderResult}
    />
  );
}
