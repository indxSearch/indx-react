// Numbered pages and the page size as data (27 Nov 2026): what SearchPagination and SearchPerPage knew
// apart from how they look, so their recipes and a page's own controls page alike.
import { useSearchContext } from '../context/SearchContext';
import { MAX_PAGEABLE, pageCount } from '../core/types';

export interface SearchPagesModel {
  /** Fewer than two pages, or no search to page: nothing to draw. */
  hidden: boolean;
  page: number;
  pages: number;
  /** Goes to a page: a search for its records, from where the pages before it end. */
  go: (page: number) => void;
  /** The count passes what can be paged (5,000): the last page says so. */
  capped: { pageable: number; total: number } | null;
}

export function useSearchPages(): SearchPagesModel {
  const { state, setPage, authError } = useSearchContext();
  const pages = pageCount(state);
  const hidden = !setPage || !!authError || !!state.error || !!state.resultsSuppressed || pages < 2;
  const total = state.distinctBy?.length ? state.distinctTotal : state.countedTotal;
  return {
    hidden, page: state.page ?? 1, pages, go: page => setPage?.(page),
    capped: total !== undefined && total > MAX_PAGEABLE ? { pageable: MAX_PAGEABLE, total } : null,
  };
}

export interface SearchPageSizeModel {
  hidden: boolean;
  /** The size in force. */
  value: number;
  /** The sizes to offer, the provider's own and the current one among them, smallest first. */
  sizes: number[];
  /** Searches again at this size, from the first page. */
  choose: (size: number) => void;
}

export function useSearchPageSize(options: number[] = [10, 20, 50]): SearchPageSizeModel {
  const { state, setSearchSettings, defaultPageSize, authError } = useSearchContext();
  const base = defaultPageSize ?? state.searchSettings.maxNumberOfRecordsToReturn;
  const current = state.pageSize ?? base;
  const sizes = [...new Set([...options, base, current])].filter(n => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
  return { hidden: !!authError, value: current, sizes, choose: size => setSearchSettings({ maxNumberOfRecordsToReturn: size }) };
}
