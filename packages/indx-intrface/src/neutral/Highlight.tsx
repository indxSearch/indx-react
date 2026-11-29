// The marked field in the neutral look, intrface's default (29 Nov 2026): the mark a tint of the page's
// own text colour, or its shadcn accent, the text as it was. Indx's look is @indxsearch/intrface/indx.
import React from 'react';
import styles from './neutral.module.css';
import { HighlightText, type HighlightProps } from '../components/Highlight';

export type { HighlightProps } from '../components/Highlight';

export const Highlight: React.FC<HighlightProps> = (props) => <HighlightText markClassName={styles.mark} {...props} />;
