// Sections in Indx's look (30 Nov 2026): a quiet heading with its count, "See all" a ghost micro
// Button, results as rows, a grid of cards or chips. See SearchSectionsBase.
import React from 'react';
import { Button } from '@indxsearch/systm';
import styles from './SearchSections.module.css';
import { SearchSectionBase, SearchSectionsBase, type SearchSectionProps, type SearchSectionsProps } from './SearchSectionsBase';

export type { SearchSectionProps, SearchSectionsProps } from './SearchSectionsBase';

const classes = {
  root: styles.root, section: styles.section, head: styles.head, heading: styles.heading, count: styles.count,
  list: styles.list, item: styles.item, empty: styles.empty, error: styles.error,
};

/** One search field over several kinds of records: holds the SearchSection parts and searches them together. */
export const SearchSections: React.FC<SearchSectionsProps> = (props) => <SearchSectionsBase classes={classes} {...props} />;

/** One kind of record on the page, by its filter, with its heading, count and See all. */
export const SearchSection: React.FC<SearchSectionProps> = (props) => (
  <SearchSectionBase classes={classes} {...props} renderSeeAll={(label, seeAll) => typeof seeAll === 'string'
    ? <Button size="micro" variant="ghost" href={seeAll}>{label}</Button>
    : <Button size="micro" variant="ghost" onClick={seeAll}>{label}</Button>} />
);
