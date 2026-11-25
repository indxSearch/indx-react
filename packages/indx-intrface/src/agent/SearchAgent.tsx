import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useSearchContext } from '../context/SearchContext';
import { createAgent, registerTools, type AgentAction } from '@ui-sdk/core/agent';

/** A step an agent asks to run, for `allow` to decide: true runs it, false refuses it. */
export type AgentAllow = (step: AgentAction, options: { signal: AbortSignal }) => boolean | Promise<boolean>;

/** The page's agent bridge: `snapshot`, `query` and `act`, also its tools by those names. */
export type SearchAgentBridge = ReturnType<typeof createAgent>;

export interface SearchAgentProps {
  /** Decides each step your own agent takes on the page. Without it, every step runs. */
  allow?: AgentAllow;
  /** Hands the page's tools to the visitor's browser agent (WebMCP), where the browser has it.
   *  Its `allow` is required: that agent is not one you wrote, and it decides each step it asks
   *  for, after `allow` above. */
  browser?: { allow: AgentAllow };
  /** Marks the searches an agent's changes cause as an agent's (`actor=agent`), so the dataset's
   *  statistics count them apart. Off by default. */
  mark?: boolean;
  /** The page: the agent hears the parts made inside it (AgentSearchText, AgentFacet …). */
  children: ReactNode;
}

const AgentContext = createContext<SearchAgentBridge | null>(null);

/**
 * The search page to AI agents (25 Nov 2026, experimental while UI SDK is in beta): the parts wrapped
 * in AgentSearchText, AgentFacet, AgentRange, AgentSort and AgentResults inside it can be read and
 * operated as data through UI SDK's agent bridge, by your own assistant (`useSearchAgent`) or, with
 * `browser`, by the visitor's browser agent. A change an agent makes takes the path a person's does.
 * Inside a SearchProvider.
 *
 * ```tsx
 * <SearchProvider ...>
 *   <SearchAgent browser={{ allow: () => true }}>
 *     <AgentSearchText><SearchInput /></AgentSearchText>
 *     <AgentFacet field="genres" label="Genres"><ValueFilterPanel field="genres" /></AgentFacet>
 *   </SearchAgent>
 * </SearchProvider>
 * ```
 */
export function SearchAgent({ allow, browser, mark = false, children }: SearchAgentProps) {
  // Made in the first render, before the parts below are: the bridge hears them as they are made.
  const [bridge] = useState(() => createAgent(allow ? { allow } : {}));
  const { setAgentMarking } = useSearchContext();
  useEffect(() => {
    setAgentMarking?.(mark);
    return () => setAgentMarking?.(false);
  }, [mark, setAgentMarking]);
  const browserAllow = browser?.allow;
  useEffect(() => {
    if (!browserAllow) return;
    return registerTools(bridge, { allow: browserAllow });
  }, [bridge, browserAllow]);
  return <AgentContext.Provider value={bridge}>{children}</AgentContext.Provider>;
}

/** The page's agent bridge, for your own assistant: `snapshot()` reads the page, `act({ steps })` runs
 *  steps, and the three are also tools to hand a model. Null outside a SearchAgent. */
export function useSearchAgent(): SearchAgentBridge | null {
  return useContext(AgentContext);
}
