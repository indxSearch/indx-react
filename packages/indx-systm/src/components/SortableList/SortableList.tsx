import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Menu } from '@indxsearch/pixl';
import { Button } from '../Button/Button';
import styles from './SortableList.module.css';

export interface SortableListProps<T> {
  items: T[];
  /** A key per item that stays with it as it moves. */
  getKey: (item: T) => string;
  /** What an item is called to a screen reader: "Move Type 1", "Type 1, now 3 of 26". */
  getLabel: (item: T) => string;
  renderItem: (item: T, index: number) => React.ReactNode;
  /** The items in their new order, and the move that made it. */
  onReorder: (items: T[], move: { from: number; to: number }) => void;
  /** No grips, no dragging: the list as it is. */
  disabled?: boolean;
  /** A Move up and a Move down button after each item, for those who would rather click than drag
   *  (and on a phone). At the ends they stay, and say the item is already first or last. */
  moveButtons?: boolean;
  'aria-label'?: string;
  className?: string;
  itemClassName?: string;
}

/** The items with the one at `from` moved to `to`, as SortableList moves them. */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * A list the user puts in order by dragging each item by its grip, or by its grip and the arrow
 * keys. Pointer events, not the browser's drag and drop: the page keeps systm's move cursor for the
 * whole drag (the browser draws its own during a native drag, whatever the CSS says), and a finger
 * drags as a mouse does. An item is dragged only by its grip, so the fields inside it stay fields.
 * A line shows where it lands and the item dragged fades; nothing follows the pointer and nothing
 * animates. Each move is said to screen readers. (26 Nov 2026, for the console's filter setup)
 */
export function SortableList<T>({
  items, getKey, getLabel, renderItem, onReorder, disabled = false, moveButtons = false, 'aria-label': ariaLabel, className = '', itemClassName = '',
}: SortableListProps<T>) {
  const [from, setFrom] = useState<number | null>(null);
  const [over, setOver] = useState<{ i: number; after: boolean } | null>(null);
  const [said, setSaid] = useState('');
  const rows = useRef<(HTMLLIElement | null)[]>([]);

  const move = (a: number, b: number) => {
    if (a === b || b < 0 || b >= items.length) return;
    onReorder(moveItem(items, a, b), { from: a, to: b });
    setSaid(`${getLabel(items[a])}, now ${b + 1} of ${items.length}`);
  };

  // The move cursor on the whole page while an item is held, so it stays wherever the pointer goes.
  useEffect(() => {
    if (from === null) return;
    const root = document.documentElement;
    root.classList.add('cursor-move', styles.dragging);
    return () => root.classList.remove('cursor-move', styles.dragging);
  }, [from]);

  /** The item under the pointer, and whether it is in its lower half. */
  const at = (y: number) => {
    for (let i = 0; i < rows.current.length; i++) {
      const r = rows.current[i]?.getBoundingClientRect();
      if (r && y >= r.top && y < r.bottom) return { i, after: y > r.top + r.height / 2 };
    }
    const first = rows.current[0]?.getBoundingClientRect();
    if (first && y < first.top) return { i: 0, after: false };
    return { i: items.length - 1, after: true };
  };

  const drop = () => {
    if (from !== null && over) {
      let to = over.i + (over.after ? 1 : 0);
      if (to > from) to--;
      move(from, to);
    }
    setFrom(null);
    setOver(null);
  };

  return (
    <>
      <ul className={`${styles.list} ${className}`} aria-label={ariaLabel}>
        {items.map((item, i) => {
          const label = getLabel(item);
          const line = over?.i === i && from !== null && !(from === i) && !(over.after ? from === i + 1 : from === i - 1)
            ? (over.after ? 'after' : 'before') : undefined;
          const grip = !disabled && (
          <Button
            variant="ghost"
            size="micro"
            className={`${styles.grip} cursor-move`}
            aria-label={`Move ${label}: drag, or use the arrow keys`}
            onPointerDown={e => {
              if (e.button !== 0) return;
              e.preventDefault();
              e.currentTarget.setPointerCapture?.(e.pointerId);
              setFrom(i);
              setOver({ i, after: false });
            }}
            onPointerMove={e => { if (from !== null) { const o = at(e.clientY); if (o.i !== over?.i || o.after !== over?.after) setOver(o); } }}
            onPointerUp={drop}
            onPointerCancel={() => { setFrom(null); setOver(null); }}
            onKeyDown={e => {
              if (e.key === 'ArrowUp') { e.preventDefault(); move(i, i - 1); }
              if (e.key === 'ArrowDown') { e.preventDefault(); move(i, i + 1); }
              if (e.key === 'Escape' && from !== null) { setFrom(null); setOver(null); }
            }}
          >
            {/* The icon at its own 21px: a button's icon slot draws it at 14, too small to grab. */}
            <Menu size={21} color="currentColor" />
          </Button>
          );
          return (
            <li
              key={getKey(item)}
              ref={el => { rows.current[i] = el; }}
              className={`${styles.item} ${itemClassName}`}
              data-drop={line}
              data-dragging={from === i ? true : undefined}
            >
              {grip}
              <div className={styles.content}>{renderItem(item, i)}</div>
              {moveButtons && !disabled && (
                <span className={styles.moves}>
                  <Button variant="ghost" size="micro" aria-label={`Move ${label} up`} onClick={() => (i > 0 ? move(i, i - 1) : setSaid(`${label} is already first`))}>
                    <ArrowUp size={21} color="currentColor" />
                  </Button>
                  <Button variant="ghost" size="micro" aria-label={`Move ${label} down`} onClick={() => (i < items.length - 1 ? move(i, i + 1) : setSaid(`${label} is already last`))}>
                    <ArrowDown size={21} color="currentColor" />
                  </Button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <span className={styles.said} aria-live="polite">{said}</span>
    </>
  );
}
