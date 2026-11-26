// systm's SortableList (26 Nov 2026): an item dragged by its grip lands where the line shows, the
// grip moves it with the arrow keys, each move is said, and a disabled list has no grips.
import React, { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { SortableList, moveItem } from '@indxsearch/systm';

function List({ disabled = false, moveButtons = false }: { disabled?: boolean; moveButtons?: boolean }) {
  const [items, setItems] = useState(['Type', 'Generation', 'Speed', 'Legendary']);
  return (
    <SortableList aria-label="Filters" items={items} getKey={x => x} getLabel={x => x} disabled={disabled} moveButtons={moveButtons}
      onReorder={setItems} renderItem={x => <span>{x}</span>} />
  );
}
const order = () => within(screen.getByRole('list', { name: 'Filters' })).getAllByRole('listitem').map(li => li.textContent);
const grip = (name: string) => screen.getByRole('button', { name: `Move ${name}: drag, or use the arrow keys` });

/** As a pointer does it: down on the grip, moved over the target's top or bottom half, up. jsdom
 *  has no PointerEvent and lays nothing out, so the moves are mouse events named as pointer ones and
 *  every item gets a place 40px high. */
function drag(name: string, onto: string, half: 'top' | 'bottom') {
  const items = within(screen.getByRole('list', { name: 'Filters' })).getAllByRole('listitem');
  items.forEach((li, i) => {
    li.getBoundingClientRect = () => ({ top: i * 40, height: 40, bottom: i * 40 + 40, left: 0, right: 100, width: 100, x: 0, y: i * 40, toJSON() {} });
  });
  const at = items.findIndex(li => li.textContent === onto);
  const y = at * 40 + (half === 'top' ? 5 : 35);
  const g = grip(name);
  const pointer = (type: string, clientY: number) => act(() => { g.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientY })); });
  pointer('pointerdown', 0);
  expect(document.documentElement.classList.contains('cursor-move')).toBe(true);
  pointer('pointermove', y);
  const line = items[at].getAttribute('data-drop');
  pointer('pointerup', y);
  expect(document.documentElement.classList.contains('cursor-move')).toBe(false);
  return line;
}

describe('SortableList', () => {
  it('moves an item to where it is dropped, above or below the item under it', () => {
    render(<List />);
    expect(drag('Speed', 'Type', 'top')).toBe('before');
    expect(order()).toEqual(['Speed', 'Type', 'Generation', 'Legendary']);
    expect(drag('Speed', 'Generation', 'bottom')).toBe('after');
    expect(order()).toEqual(['Type', 'Generation', 'Speed', 'Legendary']);
    expect(screen.getByText('Speed, now 3 of 4')).toBeTruthy();
  });

  it('moves an item with its grip and the arrow keys, and stops at the ends', () => {
    render(<List />);
    fireEvent.keyDown(grip('Generation'), { key: 'ArrowUp' });
    expect(order()).toEqual(['Generation', 'Type', 'Speed', 'Legendary']);
    fireEvent.keyDown(grip('Generation'), { key: 'ArrowUp' });
    expect(order()).toEqual(['Generation', 'Type', 'Speed', 'Legendary']);
    fireEvent.keyDown(grip('Type'), { key: 'ArrowDown' });
    expect(order()).toEqual(['Generation', 'Speed', 'Type', 'Legendary']);
  });

  it('Move up and Move down move the item, and at the ends say so', () => {
    render(<List moveButtons />);
    fireEvent.click(screen.getByRole('button', { name: 'Move Speed up' }));
    expect(order()).toEqual(['Type', 'Speed', 'Generation', 'Legendary']);
    fireEvent.click(screen.getByRole('button', { name: 'Move Type down' }));
    expect(order()).toEqual(['Speed', 'Type', 'Generation', 'Legendary']);
    fireEvent.click(screen.getByRole('button', { name: 'Move Speed up' }));
    expect(order()).toEqual(['Speed', 'Type', 'Generation', 'Legendary']);
    expect(screen.getByText('Speed is already first')).toBeTruthy();
  });

  it('a disabled list has no grips', () => {
    render(<List disabled />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('moveItem', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
  });
});
