import { useState, useCallback, useEffect, useRef } from 'react';
import { useSearchContext } from '../context/SearchContext';
import type { FilterProxy } from '@indxsearch/indx-types';
import { IndxApiError } from '../context/IndxApiError';
import type { EmbeddingResult } from './useVectorSearch';
import { recordKey } from '../utils/keys';

export interface UseHybridSearchOptions {
  fieldName: string;
  alpha?: number;
  maxResults?: number;
  filter?: FilterProxy | null;
  timeoutMs?: number;
}

export function useHybridSearch(
  embeddingFn: (text: string) => Promise<number[]>,
  options: UseHybridSearchOptions
) {
  const { url, team, dataset, authenticatedFetch } = useSearchContext();
  const [results, setResults] = useState<EmbeddingResult[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  // Each search takes the next generation; only the latest writes results, errors or the loading
  // flag. Without it an older search finishing last (a slow embedding) overwrote the newer
  // results, an older failure cleared them, and the first to finish turned loading off.
  const generation = useRef(0);
  // Unmounted, or pointed at another dataset: what is in flight belongs to neither.
  useEffect(() => () => { generation.current++; }, [url, team, dataset]);

  const search = useCallback(async (text: string) => {
    const mine = ++generation.current;
    const current = () => mine === generation.current;
    setIsLoading(true);
    setError(undefined);
    try {
      const vector = await embeddingFn(text);

      const body: Record<string, unknown> = {
        text,
        embeddingField: options.fieldName,
        vector,
        maxNumberOfRecordsToReturn: options.maxResults ?? 10,
        alpha: options.alpha ?? 0.5,
      };
      if (options.filter) body.filter = options.filter;
      if (options.timeoutMs) body.timeOutLimitMilliseconds = options.timeoutMs;

      const response = await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/search/hybrid`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!response.ok) throw await IndxApiError.fromResponse('HybridSearch', response);

      const entries: Array<{ documentKey: number; key?: string; score: number }> = await response.json();
      if (!current()) return;
      if (entries.length === 0) {
        setResults([]);
        return;
      }

      const keys = entries.map(e => recordKey(e));
      const jsonResponse = await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/documents/lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(keys),
      });

      if (!jsonResponse.ok) throw await IndxApiError.fromResponse('GetJson', jsonResponse);
      const documents: any[] = await jsonResponse.json();
      if (!current()) return;

      setResults(documents.map((doc, idx) => ({
        document: doc,
        documentKey: entries[idx].documentKey,
        ...(entries[idx].key != null ? { key: entries[idx].key } : {}),
        score: entries[idx].score,
      })));
    } catch (err) {
      if (!current()) return;
      setError(err instanceof Error ? err.message : 'Hybrid search failed');
      setResults(null);
    } finally {
      if (current()) setIsLoading(false);
    }
  }, [embeddingFn, options.fieldName, options.alpha, options.maxResults, options.filter, options.timeoutMs, url, team, dataset, authenticatedFetch]);

  return { results, isLoading, error, search };
}
