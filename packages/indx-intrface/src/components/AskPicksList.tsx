import React from 'react';
import { Button } from '@indxsearch/systm';
import { Search } from '@indxsearch/pixl';
import type { AskPick } from '../hooks/useAsk';
import styles from './AskPicksList.module.css';

export interface AskPicksListProps {
  /** The records the assistant picked, numbered as the answer cites them (useAskFlow's `picks`). */
  picks: AskPick[];
  /** The way back to the search: "Search and filters". Left out, no button. */
  onBack?: () => void;
  /** Called when a pick is clicked: open the record. */
  onOpen?: (pick: AskPick) => void;
  /** Draws a pick, in place of its number, title and why. */
  renderPick?: (pick: AskPick) => React.ReactNode;
  /** The words: the heading, and the way back. */
  labels?: { heading?: string; back?: string };
  className?: string;
}

/**
 * The assistant's picks as a list of their own, narrow enough for the column beside the answer
 * (SearchOrAsk's picks layout, where the picks take the filters' place): each with its number as
 * the answer cites it, its title and why it was picked, and the way back to the search.
 */
export const AskPicksList: React.FC<AskPicksListProps> = ({ picks, onBack, onOpen, renderPick, labels, className = '' }) => (
  <section className={`${styles.picks} ${className}`} aria-label={labels?.heading ?? "The assistant's picks"}>
    <div className={styles.head}>
      <span>{labels?.heading ?? "The assistant's picks"}</span>
      {onBack && <Button variant="ghost" size="micro" iconLeft={<Search />} onClick={onBack}>{labels?.back ?? 'Search and filters'}</Button>}
    </div>
    <ol className={styles.list}>
      {picks.map(p => (
        <li key={p.documentKey}>
          {renderPick ? renderPick(p) : (
            <button type="button" className={styles.pick} onClick={onOpen ? () => onOpen(p) : undefined} disabled={!onOpen}>
              <span className={styles.n}>{p.n}</span>
              <span className={styles.body}>
                <span className={styles.title}>{p.title}</span>
                {p.why && <span className={styles.why}>{p.why}</span>}
              </span>
            </button>
          )}
        </li>
      ))}
    </ol>
  </section>
);
