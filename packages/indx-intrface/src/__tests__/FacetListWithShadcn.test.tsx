// intrface with shadcn (27 Nov 2026): a page that draws the facet list with its own shadcn components,
// over useFacetList and the parts. shadcn's Checkbox is Base UI's in a new project (its default since
// July 2026) or Radix's in an older one, so the same page is tested with each: ticking searches, the
// checkbox follows the search, a value with no records cannot be ticked, Show more with your own button,
// and an agent still sees and ticks the list. intrface ships neither; they are dev dependencies here,
// so a change to the parts cannot break a shadcn page unseen.
import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import * as RadixCheckbox from '@radix-ui/react-checkbox';
import { SearchProvider } from '../context/SearchContext';
import { SearchAgent, useSearchAgent, type SearchAgentBridge } from '../agent';
import { useFacetList } from '../hooks/useFacetList';
import { FacetList, FacetListItems, FacetListItem, useFacetListModel } from '../parts/FacetList';
import { server } from './mocks/server';
import { RECORDS } from './mocks/fixtures';

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;

type CheckboxProps = { checked: boolean; disabled?: boolean; onCheckedChange: () => void; id: string };

/** shadcn's checkbox.tsx over Base UI (the default for a new project), its classes left out. */
function BaseUiCheckbox({ checked, disabled, onCheckedChange, id }: CheckboxProps) {
  return (
    <BaseCheckbox.Root id={id} data-slot="checkbox" checked={checked} disabled={disabled} onCheckedChange={onCheckedChange}>
      <BaseCheckbox.Indicator data-slot="checkbox-indicator">✓</BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );
}

/** shadcn's checkbox.tsx over Radix (projects made before the switch), its classes left out. */
function RadixUiCheckbox({ checked, disabled, onCheckedChange, id }: CheckboxProps) {
  return (
    <RadixCheckbox.Root id={id} data-slot="checkbox" checked={checked} disabled={disabled} onCheckedChange={onCheckedChange}>
      <RadixCheckbox.Indicator data-slot="checkbox-indicator">✓</RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
  );
}

const LIBRARIES = [['Base UI', BaseUiCheckbox], ['Radix', RadixUiCheckbox]] as const;

const DS = 'http://localhost/api/teams/team/datasets/test';
const COLORS = [{ key: 'red', value: 2 }, { key: 'blue', value: 1 }, { key: 'green', value: 1 }, { key: 'mauve', value: 0 }];
const filtersSent: (string | undefined)[] = [];

function serve() {
  filtersSent.length = 0;
  server.use(
    http.get(`${DS}/fields/filterable`, () => HttpResponse.json(['color'])),
    http.get(`${DS}/fields/facetable`, () => HttpResponse.json(['color'])),
    http.post(`${DS}/search`, async ({ request }) => {
      const body = await request.json() as { filter?: { hashString: string }; maxNumberOfRecordsToReturn: number };
      if (body.maxNumberOfRecordsToReturn > 0) filtersSent.push(body.filter?.hashString);
      return HttpResponse.json({ records: RECORDS, facets: { color: COLORS }, isFallback: false });
    }),
  );
}

/** Show more as the page's own button, reading the list from inside it. */
function ShowMore() {
  const model = useFacetListModel();
  return model.more > 0 ? <button type="button" onClick={model.showMore}>Show {model.more} more</button> : null;
}

/** The page: intrface says what to list and does the clicking; shadcn's checkbox draws each value. */
function ColorFacet({ Checkbox }: { Checkbox: (p: CheckboxProps) => React.ReactElement }) {
  const model = useFacetList({ field: 'color', limit: 3 });
  if (model.status !== 'list') return null;
  return (
    <FacetList model={model} aria-label="Color">
      <FacetListItems>{v => (
        <FacetListItem value={v.value}>
          <Checkbox id={`color-${v.value}`} checked={v.selected} disabled={v.disabled} onCheckedChange={v.toggle} />
          <label htmlFor={`color-${v.value}`}>{v.value}</label>
          <span>{v.count}</span>
        </FacetListItem>
      )}</FacetListItems>
      <ShowMore />
    </FacetList>
  );
}

function AgentProbe({ onBridge }: { onBridge: (b: SearchAgentBridge) => void }) {
  const bridge = useSearchAgent();
  if (bridge) onBridge(bridge);
  return null;
}

function renderPage(Checkbox: (p: CheckboxProps) => React.ReactElement) {
  let bridge: SearchAgentBridge | null = null;
  render(
    <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="test-token" allowEmptySearch enableFacets facetDebounceDelayMillis={0}>
      <SearchAgent>
        <ColorFacet Checkbox={Checkbox} />
        <AgentProbe onBridge={b => { bridge = b; }} />
      </SearchAgent>
    </SearchProvider>,
  );
  return () => bridge!;
}

const box = (label: string) => screen.getByRole('checkbox', { name: label });
const ticked = (label: string) => box(label).getAttribute('aria-checked') === 'true';

// UI SDK checks at once that an agent's change took, which React does not do inside testing-library's act().
afterEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; });
async function asAgent<T>(run: () => Promise<T>): Promise<T> {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false;
  try { return await run(); }
  finally { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; }
}

describe.each(LIBRARIES)('the facet list with shadcn\'s checkbox over %s', (_library, Checkbox) => {
  it('ticks a value and searches with it; the checkbox follows the search', async () => {
    serve();
    renderPage(Checkbox);
    await waitFor(() => expect(box('red')).toBeTruthy());
    expect(ticked('red')).toBe(false);

    fireEvent.click(box('red'));
    await waitFor(() => expect(ticked('red')).toBe(true));
    await waitFor(() => expect(filtersSent.at(-1)).toBe('color=red'));

    fireEvent.click(box('red'));
    await waitFor(() => expect(ticked('red')).toBe(false));
    await waitFor(() => expect(filtersSent.at(-1)).toBeUndefined());
  });

  it("can't tick a value no record holds, and shows more with the page's own button", async () => {
    serve();
    renderPage(Checkbox);
    await waitFor(() => expect(box('red')).toBeTruthy());
    expect(screen.queryByRole('checkbox', { name: 'mauve' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Show 1 more' }));
    await waitFor(() => expect(box('mauve')).toBeTruthy());
    expect(box('mauve').hasAttribute('disabled') || box('mauve').getAttribute('aria-disabled') === 'true').toBe(true);
    expect(screen.queryByRole('button', { name: /Show/ })).toBeNull();
  });

  it('is seen and ticked by an agent, and the checkbox follows', async () => {
    serve();
    const bridge = renderPage(Checkbox);
    await waitFor(() => expect(bridge().snapshot().find(c => c.label === 'Color')?.items?.length).toBeGreaterThan(0));
    const result = await asAgent(() => bridge().act({ steps: [{ ref: 'Color', action: 'toggle', args: ['blue'] }] }));
    expect(result.ok).toBe(true);
    await waitFor(() => expect(ticked('blue')).toBe(true));
    await waitFor(() => expect(filtersSent.at(-1)).toBe('color=blue'));
  });
});
