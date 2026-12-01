// Where the search is, for the server and the page alike. A Search key: it reaches the browser.
export const search = {
  url: process.env.NEXT_PUBLIC_INDX_URL!,
  preAuthenticatedToken: process.env.NEXT_PUBLIC_INDX_TOKEN!,
  team: process.env.NEXT_PUBLIC_INDX_TEAM!,
  dataset: process.env.NEXT_PUBLIC_INDX_DATASET ?? 'films',
  allowEmptySearch: true,
  maxResults: 20,
};
