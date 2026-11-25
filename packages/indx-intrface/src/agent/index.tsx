// @indxsearch/intrface/agent (25 Nov 2026): the search page to AI agents, through UI SDK's agent
// bridge. Its own entry point, so a page that does not use it loads none of UI SDK. Experimental
// while UI SDK is in beta. Notes/intrface-agent-plan-2026-11-25.md.
export { SearchAgent, useSearchAgent } from './SearchAgent';
export type { SearchAgentProps, SearchAgentBridge, AgentAllow } from './SearchAgent';
export { AgentSearchText, AgentFacet, AgentRange, AgentSort, AgentResults } from './parts';
export type { AgentSearchTextProps, AgentFacetProps, AgentRangeProps, AgentSortProps, AgentResultsProps } from './parts';
