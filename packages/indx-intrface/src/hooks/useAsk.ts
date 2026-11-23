import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchContext } from '../context/SearchContext';
import { readSse, statisticsParams } from '../utils/searchOrAsk';
import { keyBody, recordKey } from '../utils/keys';

/** A record the answer may use, numbered as the answer cites it ([n]). */
export interface AskSource {
  n: number;
  documentKey: number;
  /** The key as text (6.0); look a text key up by it. */
  key?: string;
  title: string;
}

/** An earlier question and its answer, sent with a follow-up so the answer can build on it. */
export interface AskTurn {
  question: string;
  answer: string;
  /** On a catalogue, the list that turn put on the page, a search or the assistant's picks: a
   *  follow-up is about it. */
  shown?: { filters?: AskFilters['filters']; text?: string; sort?: AskFilters['sort']; picks?: { documentKey: number; key?: string; title: string }[] };
}

/** A record the assistant picked for the page's list, numbered as the answer cites it ([n]), with
 *  why it was picked. */
export interface AskPick {
  n: number;
  documentKey: number;
  /** The key as text (6.0); look a text key up by it. */
  key?: string;
  title: string;
  why: string;
}

/** On a catalogue, the records the assistant picked by reading them: the page's list while the
 *  conversation is open. `search` is the search behind them when the visitor asked for all of
 *  something (every private school in a town), so the page can offer all it found. `askId` names
 *  the answer, for reporting a pick that is opened. */
export interface AskPicks {
  picks: AskPick[];
  search?: AskFilters | null;
  askId?: string;
}

export type AskStatus = 'idle' | 'searching' | 'writing' | 'answered' | 'error' | 'limited';

export interface AskState {
  question: string;
  status: AskStatus;
  /** The answer as written so far, citing sources as [n]. */
  answer: string;
  sources: AskSource[];
  /** Why it failed, when status is 'error': the server's code (nothingFound, upstreamBusy, failed,
   *  or an HTTP problem code: searchOrAskDisabled, searchOrAskUnavailable, http404 where the dataset
   *  does not show it) and a sentence for the visitor. A refusal's own text is the owner's, so the
   *  sentence for one is intrface's. */
  error?: { code: string; message: string };
  /** When status is 'limited': seconds until asking again may succeed. */
  retryAfterSeconds?: number;
  /** When status is 'limited': `address`, too many questions from this visitor for now; `budget`,
   *  the dataset's questions for today are spent, until midnight UTC. */
  limit?: 'address' | 'budget';
  /** The server's id for this ask (Indx-Ask-Id). A source opened is reported against it. */
  askId?: string;
  /** On a catalogue, a description's filters, as the server searched with them, and what it found. */
  filters?: AskFilters;
  /** On a catalogue, the records the assistant picked for the list (its several searches). */
  picks?: AskPicks;
  /** What the agent has done so far ("Searching: Folkehøyskole, by Elevtall"), while it works. */
  steps: string[];
  /** The same steps as their parts, to say them in the page's own language and words. */
  stepDetails: AskStep[];
}

/** A step of the agent's, as its sentence and its parts: `read` (reading the question), `search`
 *  (what it searched with and how many it found) or `pick` (how many records it picked). */
export interface AskStep {
  step: string;
  kind?: 'read' | 'search' | 'pick';
  /** For `search`: the filters, a filter expression, the words and the order it searched with, and
   *  how many it found (`more` when that is the cap). */
  search?: AskFilters & { filter?: string | null };
  /** For `pick`: how many records it picked. */
  count?: number;
}

/** What a catalogue's description was searched with: filters, words no filter covers, and the count. */
export interface AskFilters {
  filters: { field: string; value?: string | null; min?: number | null; max?: number | null }[];
  text: string;
  /** An order the description asked for ("the largest"): a Sortable field. */
  sort?: { field: string; descending: boolean } | null;
  found: number;
  /** True when the count is a cap: there are more. */
  more: boolean;
}

const IDLE: AskState = { question: '', status: 'idle', answer: '', sources: [], steps: [], stepDetails: [] };

/**
 * Asks the dataset a question (`search-or-ask/ask`) and follows the answer as it streams: the
 * sources first, then the text, then done. One question at a time; asking again, or `stop`, ends
 * the one in flight and keeps what had arrived. The answer uses the dataset's records and nothing
 * else, and says so when they do not hold it.
 */
export function useAsk() {
  const ctx = useSearchContext();
  const { url, team, dataset, authenticatedFetch } = ctx;
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;
  const [state, setState] = useState<AskState>(IDLE);
  const stateRef = useRef(state);
  stateRef.current = state;
  const abortRef = useRef<AbortController | null>(null);

  // `proactive`: the page started this answer on its own (the proactive mode), not the visitor. A
  // refused proactive start (the day's proactive answers spent, a limit) goes back to idle: nobody
  // asked, so there is nothing to tell.
  const ask = useCallback(async (question: string, history: AskTurn[] = [], options: { proactive?: boolean } = {}) => {
    const q = question.trim();
    if (!q) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ question: q, status: 'searching', answer: '', sources: [], steps: [], stepDetails: [] });

    // Text arrives faster than frames; one update per frame keeps the layout from re-flowing
    // several times between paints.
    let answer = '';
    let frame: number | null = null;
    const flush = () => {
      frame = null;
      const snapshot = answer;
      setState(s => (s.answer === snapshot ? s : { ...s, answer: snapshot }));
    };
    const settle = () => {
      if (frame !== null) { cancelAnimationFrame(frame); frame = null; }
      flush();
    };
    const fail = (code: string, message: string) => setState(s => ({ ...s, status: 'error', error: { code, message } }));

    try {
      const res = await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/search-or-ask/ask${statisticsParams(ctxRef.current)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({ question: q, ...(history.length ? { history } : {}), ...(options.proactive ? { proactive: true } : {}) }),
        signal: controller.signal,
      });
      if (res.status === 429) {
        const body = await res.json().catch(() => ({})) as { code?: string; retryAfterSeconds?: number };
        if (options.proactive) { setState(IDLE); return; }
        const header = Number(res.headers.get('Retry-After'));
        setState(s => ({ ...s, status: 'limited', limit: body.code === 'searchOrAskBudgetSpent' ? 'budget' : 'address',
          retryAfterSeconds: body.retryAfterSeconds ?? (Number.isFinite(header) ? header : undefined) }));
        return;
      }
      const askId = res.headers.get('Indx-Ask-Id') ?? undefined;
      if (askId) setState(s => ({ ...s, askId }));
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({})) as { code?: string };
        if (options.proactive) { setState(IDLE); return; }
        // Not on here (409, 404): the problem's detail is written for the owner ("no model key
        // configured"), so the visitor gets a sentence of intrface's.
        const off = res.status === 409 || res.status === 404;
        fail(body.code ?? `http${res.status}`, off ? 'Answers are not available here right now. Search still works.' : 'The question could not be asked.');
        return;
      }

      for await (const { event, data } of readSse(res.body)) {
        switch (event) {
          case 'status': {
            const detail = data as AskStep;
            if (detail.step) setState(s => ({ ...s, steps: [...s.steps, detail.step], stepDetails: [...s.stepDetails, detail] }));
            break;
          }
          case 'filters':
            setState(s => ({ ...s, filters: data as AskFilters }));
            break;
          case 'picks':
            setState(s => ({ ...s, picks: { ...(data as AskPicks), askId: s.askId } }));
            break;
          case 'sources':
            setState(s => ({ ...s, status: 'writing', sources: data as AskSource[] }));
            break;
          case 'text':
            // A catalogue's agent writes its answer beside its list, so text can come before the sources.
            if (!answer) setState(s => (s.status === 'searching' ? { ...s, status: 'writing' } : s));
            answer += (data as { delta: string }).delta;
            frame ??= requestAnimationFrame(flush);
            break;
          case 'done':
            settle();
            setState(s => ({ ...s, status: 'answered' }));
            return;
          case 'error': {
            settle();
            const e = data as { code: string; message: string };
            fail(e.code, e.message);
            return;
          }
        }
      }
      settle();
      if (!controller.signal.aborted) fail('dropped', 'The connection dropped while the answer was being written.');
    } catch (err) {
      if (abortRef.current !== controller) return; // asked again: the new question owns the state
      settle();
      if ((err as Error).name === 'AbortError') {
        // Stopped: keep what arrived.
        setState(s => (s.answer ? { ...s, status: 'answered' } : { ...s, status: 'idle' }));
      } else {
        fail('dropped', 'The connection dropped while the answer was being written.');
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }, [url, team, dataset, authenticatedFetch]);

  /** Reports that the visitor opened a cited source: a select naming this ask, with the citation
   *  number as the position. Fire and forget, like selectResult: statistics never break a page. */
  const openSource = useCallback(async (source: AskSource, ofAsk?: string) => {
    const askId = ofAsk ?? stateRef.current.askId;
    if (!askId) return;
    try {
      await authenticatedFetch(`${url}/api/teams/${team}/datasets/${dataset}/events/select`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryId: askId, ...keyBody(recordKey(source)), position: source.n,
          ...(ctxRef.current.count === false ? { count: false } : {}),
        }),
      });
    } catch {
      // Not recorded; nothing else changes.
    }
  }, [url, team, dataset, authenticatedFetch]);

  const stop = useCallback(() => abortRef.current?.abort(), []);
  const reset = useCallback(() => { abortRef.current?.abort(); setState(IDLE); }, []);

  // Abandon a request in flight when the page goes away.
  useEffect(() => () => abortRef.current?.abort(), []);

  return { ...state, ask, stop, reset, openSource, busy: state.status === 'searching' || state.status === 'writing' };
}
