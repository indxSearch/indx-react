// A stand-in for hooks/useAsk in the visual fixtures (27 Nov 2026): each case's answer state comes from
// AskCase, so the panel is pictured in every state with no server. shoot.mjs --fake swaps it in.
import { createContext, useContext } from 'react';

export const AskCase = createContext<Record<string, unknown>>({});
const noop = () => {};

export function useAsk() {
  const c = useContext(AskCase);
  const state = { question: '', status: 'idle', answer: '', sources: [], steps: [], stepDetails: [], ...c };
  return { ...state, ask: noop, stop: noop, reset: noop, openSource: noop, busy: state.status === 'searching' || state.status === 'writing' };
}
export type { AskSource, AskStatus, AskTurn, AskFilters, AskPicks, AskStep, AskState } from '../src/hooks/useAsk';
