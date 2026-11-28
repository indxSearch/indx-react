import React, { useEffect, useState, useRef } from 'react';
import '@indxsearch/systm/styles.css';
import '@indxsearch/intrface/styles.css';
import styles from './SearchClient.module.css';
import { Indx, Sliders_horizontal } from '@indxsearch/pixl';
import { useSearchContext, SearchProvider, SearchContext } from '@indxsearch/intrface';
// Indx's own look, beside the other systm-drawn parts on this page; the main entry's is the neutral one.
import { SearchResults, SearchInput } from '@indxsearch/intrface/indx';
import type { SearchResultMeta } from '@indxsearch/intrface';
import { Base, Button, Popover } from '@indxsearch/systm';

const simulateDelayMs = Number(import.meta.env.VITE_SIMULATE_INITIAL_DELAY_MS ?? 0);

function SimulateLoadingProvider({ children }: { children: React.ReactNode }) {
  const ctx = useSearchContext();
  const [simulating, setSimulating] = useState(simulateDelayMs > 0);

  useEffect(() => {
    if (!simulating) return;
    const t = setTimeout(() => setSimulating(false), simulateDelayMs);
    return () => clearTimeout(t);
  }, []);

  if (!simulating) return <>{children}</>;

  return (
    <SearchContext.Provider value={{ ...ctx, isFetchingInitial: true }}>
      {children}
    </SearchContext.Provider>
  );
}

type SearchClientProps = {
  team: string;
  dataset: string;
  fields: string[];
  renderResult: (item: any, meta: SearchResultMeta) => React.ReactNode;
  filters: React.ReactNode;
  showFilters?: boolean;
};

export function SearchClient({
  team,
  dataset,
  fields,
  renderResult,
  filters,
  showFilters = true,
}: SearchClientProps) {
  const url = import.meta.env.VITE_INDX_URL;
  const token = import.meta.env.VITE_INDX_TOKEN;

  return (
    <SearchProvider
      url={url}
      team={team}
      dataset={dataset}
      preAuthenticatedToken={token}
      allowEmptySearch={true}
      enableFacets={true}
      maxResults={30}
      facetDebounceDelayMillis={100}
      enableDebugLogs={true}
    >
      <SimulateLoadingProvider>
        <SearchLayout
          fields={fields}
          renderResult={renderResult}
          filters={filters}
          showFilters={showFilters}
        />
      </SimulateLoadingProvider>
    </SearchProvider>
  );
}

function SearchLayout({
  fields,
  renderResult,
  filters,
  showFilters
}: {
  fields: string[];
  renderResult: (item: any, meta: SearchResultMeta) => React.ReactNode;
  filters: React.ReactNode;
  showFilters: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [showFilterButton, setShowFilterButton] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { state } = useSearchContext();
  const { filters: activeFilters, rangeFilters } = state;

  const hasFilters =
    Object.keys(activeFilters).length > 0 ||
    Object.keys(rangeFilters).length > 0;

  // RESIZE HANDLER
  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver(entries => {
      for (let entry of entries) {
        const width = entry.contentRect.width;
        const isNarrow = width <= 800;
        setShowFilterButton(isNarrow);

        if (!isNarrow && filtersOpen) {
          setFiltersOpen(false);
        }
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [filtersOpen]);

  return (
    <div>
      <div className={styles.wrapper} ref={containerRef}>
        <Base className={styles.component}>
          <div className={styles.mainContent}>
            <div className={styles.header}>
              <SearchInput
                showFocus={false}
                className={styles.searchInput}
              />
              <div id={styles.meta}>
                {showFilterButton && (
                  <div style={{ marginRight: '10px' }}>
                    <Popover
                      trigger={
                        <Button
                          variant={hasFilters ? 'primary' : 'secondary'}
                          iconRight={<Sliders_horizontal />}
                          size='micro'
                        >
                          Filters
                        </Button>
                      }
                      open={filtersOpen}
                      onOpenChange={setFiltersOpen}
                      align="end"
                      sideOffset={5}
                      className={styles.popoverContent}
                    >
                      <div className={styles.scrollFilters}>
                        {filters}
                      </div>
                    </Popover>
                  </div>
                )}
                <span className={styles.logo}>
                  <Indx size={28} color="var(--lv4)" />
                </span>
              </div>
            </div>
            <div className={styles.body}>
              <SearchResults fields={fields} resultsPerPage={10}>
                {renderResult}
              </SearchResults>
            </div>
          </div>
          {showFilters && (
            <div className={styles.filtersColumn}>
              {filters}
            </div>
          )}
        </Base>
      </div>
    </div>
  );
}
