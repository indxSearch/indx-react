// Sections in the neutral look (30 Nov 2026): the page's font and theme, shadcn's roles where the page
// has them; "See all" a quiet text link. See components/SearchSectionsBase.
import React from 'react';
import base from './neutral.module.css';
import styles from './SearchSections.module.css';
import { SearchSectionBase, SearchSectionsBase, type SearchSectionProps, type SearchSectionsProps } from '../components/SearchSectionsBase';

export type { SearchSectionProps, SearchSectionsProps } from '../components/SearchSectionsBase';

const classes = {
  root: `${base.scope} ${styles.root}`, section: styles.section, head: styles.head, heading: styles.heading, count: styles.count,
  list: styles.list, item: styles.item, empty: styles.empty, error: styles.error,
};

export const SearchSections: React.FC<SearchSectionsProps> = (props) => <SearchSectionsBase classes={classes} {...props} />;

export const SearchSection: React.FC<SearchSectionProps> = (props) => (
  <SearchSectionBase classes={classes} {...props} renderSeeAll={(label, seeAll) => typeof seeAll === 'string'
    ? <a className={base.more} href={seeAll}>{label}</a>
    : <button type="button" className={base.more} onClick={seeAll}>{label}</button>} />
);
