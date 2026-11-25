---
"@indxsearch/intrface": minor
---

New, experimental: `@indxsearch/intrface/agent` makes your search page one AI agents can read and operate, built on UI SDK's agent bridge. Wrap the page in `SearchAgent` and its parts in `AgentSearchText`, `AgentFacet`, `AgentRange`, `AgentSort` and `AgentResults`: an agent then sees the search text, each facet's values with their counts, the order and the results as data, and changes them the way a person does. Hand it to your own assistant with `useSearchAgent()`, or to the visitor's browser agent with `browser`. `allow` decides what an agent may do. A page that does not import it loads none of it; UI SDK is an optional dependency.
