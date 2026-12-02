import type { ReactNode } from 'react';
import { useActiveFilters, useSearchContext } from '@indxsearch/intrface';
import { Drawer, DrawerBackdrop, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger } from '@ui-sdk/react/drawer';
import styles from './recipes.module.css';

interface FilterDrawerProps {
  /** The filter panels, the same ones the wide page has in its column. */
  children: ReactNode;
  label?: string;
  /** The button that closes it, with how many records the filters leave. */
  showLabel?: (count: number) => string;
}

/** The filters on a phone: a sheet from the bottom, dragged down or closed by its button. The list
 *  behind it changes with every pick, and the button says how long it has become. */
export function FilterDrawer({ children, label = 'Filters', showLabel = count => `Show ${count} results` }: FilterDrawerProps) {
  const { state } = useSearchContext();
  const { chips, clear } = useActiveFilters();
  const count = state.countedTotal ?? state.results?.length ?? 0;

  return (
    <Drawer>
      <DrawerTrigger className={styles.button}>
        {label} {chips.length > 0 && <span className={styles.badge}>{chips.length}</span>}
      </DrawerTrigger>
      <DrawerBackdrop className={styles.backdrop} />
      {/* keepMounted: the panels name their filters ("Genre: Crime") while they are on the page. */}
      <DrawerContent className={styles.sheet} initialFocus="content" keepMounted>
        <div className={styles.grip} aria-hidden />
        <div className={styles.sheetHead}>
          <DrawerTitle className={styles.sheetTitle}>{label}</DrawerTitle>
          {chips.length > 0 && <button type="button" className={styles.link} onClick={clear}>Clear all</button>}
        </div>
        <div className={styles.sheetBody}>{children}</div>
        <DrawerClose className={styles.primary}>{showLabel(count)}</DrawerClose>
      </DrawerContent>
    </Drawer>
  );
}
