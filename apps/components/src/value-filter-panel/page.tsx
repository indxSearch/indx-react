import { useState } from 'react';
import { Checkbox, Button, FilterPanelBase } from '@indxsearch/systm';
import { ValueFilterPanel as NeutralValueFilterPanel } from '@indxsearch/intrface';
import { ValueFilterPanel as IndxValueFilterPanel } from '@indxsearch/intrface/indx';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import { useLook } from '../mock/useLook';
import styles from './page.module.css';

const pokemonTypes = [
  { key: 'water', value: 45 },
  { key: 'fire', value: 32 },
  { key: 'grass', value: 28 },
  { key: 'electric', value: 15 },
  { key: 'psychic', value: 12 },
  { key: 'dragon', value: 8 },
];

// The live panels in either look (the facet list pilot, 27 Nov 2026): the shared switch, mock/useLook.

const rarities = [
  { key: 'common', value: 85 },
  { key: 'uncommon', value: 42 },
  { key: 'rare', value: 18 },
  { key: 'legendary', value: 5 },
];

export default function ValueFilterPanelPage() {
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedRarities, setSelectedRarities] = useState<string[]>([]);
  const { look, switcher } = useLook();
  const ValueFilterPanel = look === 'indx' ? IndxValueFilterPanel : NeutralValueFilterPanel;
  const grid = styles.grid;

  const toggleType = (type: string) => {
    setSelectedTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  const toggleRarity = (rarity: string) => {
    setSelectedRarities(prev =>
      prev.includes(rarity) ? prev.filter(r => r !== rarity) : [...prev, rarity]
    );
  };

  return (
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.title}>ValueFilterPanel</h1>
        <p className={styles.desc}>Faceted value filter panel with checkboxes, buttons, and toggles</p>
        <p className={styles.note}>
          Note: These demos show the UI patterns. The actual ValueFilterPanel component
          requires SearchProvider context and integrates with search state.
        </p>
      </div>

      <div className={styles.grid}>
        <div className={styles.demo}>
          <h2 className={styles.heading}>Checkbox List</h2>
          <FilterPanelBase title="Pokemon Type">
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {pokemonTypes.map(({ key, value }) => (
                <li key={key} style={{ marginBottom: '0.5rem' }}>
                  <Checkbox
                    label={key}
                    score={value.toString()}
                    checked={selectedTypes.includes(key)}
                    onChange={() => toggleType(key)}
                  />
                </li>
              ))}
            </ul>
          </FilterPanelBase>
          <pre className={styles.state}>
            Active: {JSON.stringify(selectedTypes, null, 2)}
          </pre>
        </div>

        <div className={styles.demo}>
          <h2 className={styles.heading}>Button Grid</h2>
          <FilterPanelBase title="Rarity">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem' }}>
              {rarities.map(({ key, value }) => (
                <Button
                  key={key}
                  variant={selectedRarities.includes(key) ? 'primary' : 'secondary'}
                  onClick={() => toggleRarity(key)}
                  size="micro"
                >
                  {key} ({value})
                </Button>
              ))}
            </div>
          </FilterPanelBase>
          <pre className={styles.state}>
            Active: {JSON.stringify(selectedRarities, null, 2)}
          </pre>
        </div>

        <div className={styles.demo}>
          <h2 className={styles.heading}>With Show More</h2>
          <FilterPanelBase title="Pokemon Type">
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {pokemonTypes.slice(0, 3).map(({ key, value }) => (
                <li key={key} style={{ marginBottom: '0.5rem' }}>
                  <Checkbox
                    label={key}
                    score={value.toString()}
                    checked={selectedTypes.includes(key)}
                    onChange={() => toggleType(key)}
                  />
                </li>
              ))}
              <li style={{ marginTop: '0.5rem' }}>
                <Button variant="ghost" size="micro">
                  Show 3 more
                </Button>
              </li>
            </ul>
          </FilterPanelBase>
        </div>

        <div className={styles.demo}>
          <h2 className={styles.heading}>Without Counts</h2>
          <FilterPanelBase title="Rarity">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem' }}>
              {rarities.map(({ key }) => (
                <Button
                  key={key}
                  variant={selectedRarities.includes(key) ? 'primary' : 'secondary'}
                  onClick={() => toggleRarity(key)}
                  size="micro"
                >
                  {key}
                </Button>
              ))}
            </div>
          </FilterPanelBase>
        </div>

        <div className={styles.demo}>
          <h2 className={styles.heading}>Collapsible</h2>
          <FilterPanelBase title="Rarity (Collapsed)" collapsible={true} collapsed={true}>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {rarities.map(({ key, value }) => (
                <li key={key} style={{ marginBottom: '0.5rem' }}>
                  <Checkbox
                    label={key}
                    score={value.toString()}
                    checked={selectedRarities.includes(key)}
                    onChange={() => toggleRarity(key)}
                  />
                </li>
              ))}
            </ul>
          </FilterPanelBase>
        </div>
      </div>

      <div className={styles.section} style={{ marginTop: '3rem' }}>
        <h2 className={styles.title} style={{ fontSize: '1.25rem' }}>Live panels</h2>
        <p className={styles.desc}>
          Wired to a mock search context, so selection state is real. The main entry's panel is the neutral one: it takes
          the page's font and, where the page has a shadcn theme, its colours and radius. Indx's own look is
          <code> @indxsearch/intrface/indx</code>. Same props, same behaviour.
        </p>
        {switcher}
      </div>

      <div className={grid}>
        <MockSearchProvider>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Radio: <code>control="radio"</code></h2>
            <ValueFilterPanel label="Rarity" field="rarity" control="radio" />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Tinted while active: <code>showActivePanel</code></h2>
            <ValueFilterPanel label="Pokemon Type" field="type" control="button" layout="grid" showActivePanel />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Radio buttons in a grid</h2>
            <ValueFilterPanel label="Pokemon Type" field="type" control="radio" layout="grid" />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Nothing listed before typing: <code>limit={'{0}'}</code></h2>
            {/* With valuesOnDemand on a live server, a field of tens of thousands of values (a cast) is not
                counted in the page's searches: the panel asks for its own. The mock has no server to ask. */}
            <ValueFilterPanel label="Pokemon Type" field="type" limit={0} valuesOnDemand />
          </div>

        </MockSearchProvider>
      </div>

      <div className={styles.section} style={{ marginTop: '3rem' }}>
        <h2 className={styles.title} style={{ fontSize: '1.25rem' }}>Toggle (boolean facet)</h2>
        <p className={styles.desc}>Use <code>control="toggle"</code> for fields with two boolean values.</p>
      </div>

      <div className={grid}>
        <MockSearchProvider>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Toggle — on/off</h2>
            <ValueFilterPanel label="Legendary" field="is_legendary" control="toggle" />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Toggle — with count</h2>
            <ValueFilterPanel label="Legendary" field="is_legendary" control="toggle" showCount />
          </div>
        </MockSearchProvider>
      </div>

      <div className={styles.section} style={{ marginTop: '3rem' }}>
        <h2 className={styles.title} style={{ fontSize: '1.25rem' }}>Searchable</h2>
        <p className={styles.desc}>
          <code>searchable</code>: a search field at the top of the panel, for a field with thousands of values (actors, authors,
          brands). Against a 6.0 server what is typed is matched with Indx's matching, typos and word starts included, and the
          values are counted in the current search; ticked values stay at the top. <code>'auto'</code> (the default) shows it
          from 50 values. Here, with no server, it matches among the values the panel holds. Live, on 89,367 actors: the
          democenter's Movies (labs/democenter).
        </p>
      </div>

      <div className={grid}>
        <MockSearchProvider>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Search field over the values</h2>
            <ValueFilterPanel label="Pokemon Type" field="type" limit={3} searchable searchPlaceholder="Search types" />
          </div>
        </MockSearchProvider>
      </div>

      <div className={styles.section} style={{ marginTop: '3rem' }}>
        <h2 className={styles.title} style={{ fontSize: '1.25rem' }}>Skeleton loading</h2>
        <p className={styles.desc}>Shown during <code>isFetchingInitial</code> — before the first search result arrives.</p>
      </div>

      <div className={grid}>
        <MockSearchProvider isFetchingInitial={true}>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Checkbox list (default)</h2>
            <ValueFilterPanel label="Pokemon Type" field="type" />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>5 rows</h2>
            <ValueFilterPanel label="Rarity" field="rarity" limit={5} />
          </div>
          <div className={styles.demo}>
            <h2 className={styles.heading}>Starts collapsed</h2>
            <ValueFilterPanel label="Attack" field="attack" startCollapsed />
          </div>
        </MockSearchProvider>
      </div>
    </main>
  );
}
