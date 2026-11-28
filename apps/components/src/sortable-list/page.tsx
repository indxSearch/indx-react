import { useState } from 'react';
import { SortableList, ToggleSwitch } from '@indxsearch/systm';
import styles from './page.module.css';

const FILTERS = ['Type', 'Generation', 'Legendary', 'Base total', 'Speed', 'Second type'];

function Plain() {
  const [items, setItems] = useState(FILTERS);
  return (
    <div className={styles.stack}>
      <SortableList aria-label="Filters" items={items} getKey={x => x} getLabel={x => x} onReorder={setItems}
        renderItem={x => <span style={{ font: 'var(--indx-text-sm)' }}>{x}</span>} />
      <p className={styles.active} role="status">{items.join(', ')}</p>
    </div>
  );
}

function Rows() {
  const [items, setItems] = useState(FILTERS.map((name, i) => ({ name, shown: i < 4 })));
  return (
    <SortableList aria-label="Filters with switches" moveButtons items={items} getKey={x => x.name} getLabel={x => x.name} onReorder={setItems}
      renderItem={x => (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '6px 0', borderBottom: '0.5px solid var(--lv2)' }}>
          <span style={{ font: 'var(--indx-text-sm)', color: x.shown ? 'var(--lv7)' : 'var(--lv4)' }}>{x.name}</span>
          <ToggleSwitch variant="positive" aria-label={`Show ${x.name}`} checked={x.shown}
            onChange={on => setItems(all => all.map(y => (y.name === x.name ? { ...y, shown: on } : y)))} />
        </div>
      )} />
  );
}

export default function SortableListPage() {
  return (
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.title}>SortableList</h1>
        <p className={styles.desc}>
          A list put in order by dragging each item by its grip, or with the grip focused and the arrow keys. An item is
          dragged only by its grip, so the fields inside it stay fields. A line shows where it lands and the item dragged
          fades; nothing animates. Each move is read out to screen readers. The browser's own drag and drop, so the Blazor
          port needs no script.
        </p>
      </div>
      <div className={styles.section}>
        <h2 className={styles.heading}>Plain</h2>
        <Plain />
      </div>
      <div className={styles.section}>
        <h2 className={styles.heading}>Rows with their own controls, and Move up and down: <code>moveButtons</code></h2>
        <Rows />
      </div>
    </main>
  );
}
