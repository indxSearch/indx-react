import '@indxsearch/systm/styles.css';
import './page.css';
import { mountSearch } from './mountSearch';

const env = import.meta.env;
const page = mountSearch(document.getElementById('search')!, {
  url: env.VITE_INDX_URL || location.origin,
  team: env.VITE_INDX_TEAM,
  dataset: env.VITE_INDX_DATASET,
  preAuthenticatedToken: env.VITE_INDX_TOKEN,
});

// ?q= opens the page on a search, as a link or a screenshot wants it.
const q = new URLSearchParams(location.search).get('q');
if (q) {
  page.search.setQuery(q);
  document.querySelector<HTMLInputElement>('input[type="search"]')!.value = q;
}
