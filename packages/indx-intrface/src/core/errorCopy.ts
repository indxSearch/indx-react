// What a failed search says to the visitor, by kind (27 Nov 2026): one wording for every look. The
// technical line under it is the error's own, for whoever built the page.
import type { SearchErrorKind } from '../context/searchError';

export const searchErrorCopy: Record<SearchErrorKind, { title: string; detail: string }> = {
  unreachable: { title: 'Search is unavailable', detail: 'The search server can’t be reached right now.' },
  unauthorized: { title: 'Search is unavailable', detail: 'The search key was not accepted.' },
  forbidden: { title: 'Search is unavailable', detail: 'This search key doesn’t have access to these results.' },
  notFound: { title: 'Nothing to search here', detail: 'The collection this page searches doesn’t exist.' },
  notReady: { title: 'Search is getting ready', detail: 'Results will appear in a moment.' },
  unavailable: { title: 'Search is unavailable', detail: 'The collection can’t be searched right now.' },
  rateLimited: { title: 'Too many searches', detail: 'Wait a moment, then try again.' },
  server: { title: 'Something went wrong', detail: 'The search server ran into a problem.' },
  setup: { title: 'Search isn’t set up', detail: 'This page is missing part of its search setup.' },
  unknown: { title: 'Something went wrong', detail: 'The search couldn’t be completed.' },
};
