import { useEffect, useState } from 'react';
import { Button, Chip, ToggleSwitch } from '@indxsearch/systm';
import { SearchInput, SearchResults, SortByPanel, ValueFilterPanel } from '@indxsearch/intrface';
import { SearchAgent, useSearchAgent, AgentFacet, AgentResults, AgentSearchText, AgentSort } from '@indxsearch/intrface/agent';
import type { AgentComponent, AgentStep } from '@ui-sdk/core/agent';
import { MockSearchProvider } from '../mock/MockSearchProvider';
import styles from './page.module.css';

// intrface for agents (25 Nov 2026, Notes/intrface-agent-plan-2026-11-25.md): intrface's own search
// page, its parts wrapped by @indxsearch/intrface/agent, beside what an AI agent sees of it and a few
// steps an agent takes. The steps run through UI SDK's agent bridge, as a site's assistant or the visitor's
// browser agent (WebMCP) would run them; each change reaches the page as the agent's.

/** Steps an agent might take, each one call to the bridge. */
const EXAMPLES: { label: string; steps: AgentStep[] }[] = [
  { label: 'Search for "charizard"', steps: [{ ref: 'Search', action: 'setValue', args: ['charizard'] }] },
  { label: 'Only fire and dragon, rare', steps: [
    { ref: 'Type', action: 'setValue', args: [['fire', 'dragon']] },
    { ref: 'Rarity', action: 'toggle', args: ['rare'] },
  ] },
  { label: 'Sort by name, A to Z', steps: [
    { ref: 'Sort by', action: 'setValue', args: ['name'] },
    { ref: 'Sort by', action: 'setAscending', args: [true] },
  ] },
  { label: 'Pick the second result', steps: [{ ref: 'Results', action: 'pick', args: ['2'] }] },
  { label: 'Start over', steps: [
    { ref: 'Search', action: 'setValue', args: [''] },
    { ref: 'Type', action: 'setValue', args: [[]] },
    { ref: 'Rarity', action: 'setValue', args: [[]] },
    { ref: 'Sort by', action: 'setValue', args: [''] },
  ] },
];

type LogEntry = { label: string; ok: boolean; said: string };

export default function AgentSearchMockup() {
  // Whether the agent may change the filters: `allow` refuses its facet steps when off.
  const [filtersAllowed, setFiltersAllowed] = useState(true);
  allowedRef.current = filtersAllowed;
  return (
    <main className={styles.mockup}>
      <div className={styles.intro}>
        <h1 className={styles.title}>intrface for agents</h1>
        <p className={styles.desc}>
          intrface's own search page, its parts wrapped by <code>@indxsearch/intrface/agent</code>. On the right is what an AI agent
          reads of it, as data rather than a screenshot, and steps it can take in one call each. The changes reach the page as the
          agent's, through the same paths a person's take. Mock data.
        </p>
      </div>
      <MockSearchProvider placeholderText="Search Pokémon" resultCount={6}>
        <SearchAgent allow={step => step.component !== 'facet' || allowedRef.current}>
          <div className={styles.grid}>
            <div className={styles.page}>
              <AgentSearchText><SearchInput showFocus={false} /></AgentSearchText>
              <div className={styles.body}>
                <aside className={styles.filters}>
                  <AgentFacet field="type" label="Type"><ValueFilterPanel field="type" label="Type" /></AgentFacet>
                  <AgentFacet field="rarity" label="Rarity"><ValueFilterPanel field="rarity" label="Rarity" /></AgentFacet>
                </aside>
                <section className={styles.list}>
                  <AgentSort><SortByPanel control="select" /></AgentSort>
                  <AgentResults title={(_, position) => `Result ${position}`}>
                    <SearchResults>{(_, { result }) => <div className={styles.result}>Result {result.position}</div>}</SearchResults>
                  </AgentResults>
                </section>
              </div>
            </div>
            <AgentPanel filtersAllowed={filtersAllowed} onFiltersAllowed={setFiltersAllowed} />
          </div>
        </SearchAgent>
      </MockSearchProvider>
    </main>
  );
}

/** What the agent sees of the page, steps it takes, and what came of them. */
function AgentPanel({ filtersAllowed, onFiltersAllowed }: { filtersAllowed: boolean; onFiltersAllowed: (on: boolean) => void }) {
  const agent = useSearchAgent()!;
  const [seen, setSeen] = useState<AgentComponent[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [running, setRunning] = useState(false);

  // What the agent would read now, read again as the page changes.
  useEffect(() => {
    const read = () => setSeen(agent.snapshot().filter(c => c.component !== 'more'));
    read();
    const t = setInterval(read, 400);
    return () => clearInterval(t);
  }, [agent]);

  const run = async (example: (typeof EXAMPLES)[number]) => {
    setRunning(true);
    try {
      const result = await agent.act({ steps: example.steps });
      const changes = result.steps.flatMap(s => s.changes ?? []).map(c => `${c.label ?? c.component} ${c.key} = ${JSON.stringify(c.value)}`);
      setLog(l => [{
        label: example.label, ok: result.ok,
        said: result.ok ? (changes.length ? changes.join('; ') : 'done') : result.error?.message ?? 'refused',
      }, ...l].slice(0, 8));
    } finally { setRunning(false); }
  };

  return (
        <aside className={styles.agent}>
          <div className={styles.agentHead}>
            <span className={styles.agentTitle}>What the agent sees</span>
            <span className={styles.muted}>{seen.length} components</span>
          </div>
          <div className={styles.seen}>
            {seen.map(c => (
              <div key={c.ref} className={styles.component}>
                <div className={styles.componentHead}>
                  <span className={styles.componentLabel}>{c.label ?? c.ref}</span>
                  <span className={styles.muted}>{c.component}</span>
                </div>
                <div className={styles.value}>{JSON.stringify(c.value ?? null)}</div>
                {Array.isArray(c.items) && c.items.length > 0 && (
                  <div className={styles.items}>{c.items.slice(0, 6).map(i => <Chip key={i.value}>{i.label}</Chip>)}</div>
                )}
                <div className={styles.actions}>{c.actions.map(a => <span key={a} className={styles.action}>{a}</span>)}</div>
              </div>
            ))}
          </div>

          <div className={styles.agentHead}>
            <span className={styles.agentTitle}>Steps an agent takes</span>
          </div>
          <ToggleSwitch variant="positive" checked={filtersAllowed} onChange={onFiltersAllowed} label="Let the agent change filters" />
          <div className={styles.examples}>
            {EXAMPLES.map(e => (
              <Button key={e.label} variant="secondary" size="micro" disabled={running} onClick={() => run(e)}>{e.label}</Button>
            ))}
          </div>
          <div className={styles.log}>
            {log.map((entry, i) => (
              <div key={i} className={styles.logEntry}>
                <span className={styles.logLabel}>{entry.label}</span>
                <span className={entry.ok ? styles.logOk : styles.logRefused}>{entry.said}</span>
              </div>
            ))}
          </div>
        </aside>
  );
}

// The switch's latest value for `allow`, which the bridge calls outside React's render.
const allowedRef = { current: true };
