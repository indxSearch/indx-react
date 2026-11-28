// A failed search's retry (27 Nov 2026): a dataset that is getting ready is asked again when the server
// says, on its own, until one succeeds; Try again is offered where retrying can help.
import { useEffect } from 'react';
import type { SearchErrorInfo } from '../context/searchError';

/** Whether to offer Try again. Retries a dataset that is getting ready by itself. */
export function useSearchErrorRetry(error: SearchErrorInfo, onRetry?: () => void): boolean {
  // Each failed retry is a new error object, so this keeps going until one succeeds.
  useEffect(() => {
    if (error.kind !== 'notReady' || !onRetry) return;
    const timer = setTimeout(onRetry, (error.retryAfterSeconds ?? 2) * 1000);
    return () => clearTimeout(timer);
  }, [error, onRetry]);
  return !!(error.retryable && error.kind !== 'notReady' && onRetry);
}
