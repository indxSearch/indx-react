import { useMemo, useState } from 'react';
import { Icicle, SearchField, SegmentedControl, Stat, StatGroup, Table, TableHeader, TableRow, Tabs, TreeCanvas, type IcicleNode, type TreeNode } from '@indxsearch/systm';
import { Click_select, Filter, Search, Search_as_you_type, Shopping_cart } from '@indxsearch/pixl';
import { facetSearches, journeys, type JourneyNode, type Step } from './data';
import styles from './page.module.css';

// A mockup: browsing journeys in Statistics (Nov 2026). Statistics has browsing paths today, the
// filters people combine, built without sessions. This is the tree of a visit's actions: searches,
// filters ticked, searches inside a facet and the value picked, ending in a click on a result, a
// conversion, or nothing. The facet search (facets/{field}/search) adds a step the search alone
// never saw: what visitors typed to find a value. Generated data: 2,400 visits to a film site.

type Variant = 'journey' | 'columns' | 'tree' | 'icicle';

const ABOUT: Record<Variant, string> = {
  journey: "A and B together: the ways visits start, in a menu to search and sort, and one of them opened as a tree. One start at a time keeps the tree to what followed it, and a step with many next steps shows the most taken and a step to the rest, so thousands of searches never flood the canvas. Sort by No click to find the starts that lead nowhere.",
  columns: "As analytics tools draw a path exploration: the steps of a visit as columns, the first step's choices on the left, each choice opening the next column. A funnel above says how many visits got how far.",
  tree: "The browsing paths Statistics has now, drawn on the same canvas, with every kind of step in it: searches, filters, facet searches with the value picked, and where each path ended. A step opens a panel with how often it led to a click or a conversion, and for a facet search what visitors typed to get there.",
  icicle: "Built on what only Indx's facet search knows: the journeys as an icicle, each block as wide as its visits and toned by how many went on, and beside it what visitors typed into facets, which value they picked, typos and word starts included, and what they typed that the catalogue does not hold.",
};

const nf = new Intl.NumberFormat('en');
const pct = (part: number, whole: number) => (whole === 0 ? '0%' : `${Math.round((part / whole) * 100)}%`);

/** A step as a line: what was done, said the same way in every variant. */
export function sentence(s: Step): string {
  switch (s.kind) {
    case 'search': return `Searched ${s.label}`;
    case 'again': return 'Searched again';
    case 'browse': case 'tail': case 'more': case 'rest': return s.label;
    case 'tick': return `Ticked ${s.label}`;
    case 'facet': return s.found ? `Picked ${s.field} = ${s.label}` : `Searched ${s.field}, nothing found`;
    case 'click': return 'Clicked a result';
    case 'convert': return 'Added to watchlist';
    case 'left': return 'Left without a click';
  }
}

const ICON: Partial<Record<Step['kind'], React.ReactNode>> = {
  search: <Search size={14} />, again: <Search size={14} />, tick: <Filter size={14} />, facet: <Search_as_you_type size={14} />,
  click: <Click_select size={14} />, convert: <Shopping_cart size={14} />,
};

export default function BrowsingJourneysMockup() {
  // ?variant=columns|tree|icicle opens one, so each can be linked to.
  const [variant, setVariant] = useState<Variant>(() => {
    const asked = new URLSearchParams(window.location.search).get('variant');
    return asked === 'columns' || asked === 'icicle' || asked === 'tree' ? asked : 'journey';
  });
  const choose = (v: string) => {
    setVariant(v as Variant);
    const url = new URL(window.location.href);
    url.searchParams.set('variant', v);
    window.history.replaceState(null, '', url);
  };
  const { root, visits } = useMemo(() => journeys(), []);

  return (
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.pageTitle}>Browsing journeys</h1>
        <p className={styles.desc}>
          The actions of a visit as a tree, from the first search to a click, a conversion, or nothing: searches, filters
          ticked, and searches inside a facet with the value picked. Generated data: {nf.format(root.visits)} visits to a film site.
        </p>
      </div>
      <Tabs value={variant} onValueChange={choose} items={[
        { label: 'D · One journey at a time', value: 'journey' },
        { label: 'A · Path exploration', value: 'columns' },
        { label: 'B · Our tree', value: 'tree' },
        { label: 'C · What only Indx knows', value: 'icicle' },
      ]} />
      <p className={styles.note}>{ABOUT[variant]}</p>
      {variant === 'journey' && <JourneyVariant root={root} visits={visits} />}
      {variant === 'columns' && <ColumnsVariant root={root} visits={visits} />}
      {variant === 'tree' && <TreeVariant root={root} visits={visits} />}
      {variant === 'icicle' && <IcicleVariant root={root} visits={visits} />}
    </main>
  );
}

type Props = { root: JourneyNode; visits: Step[][] };

// ── A: path exploration ────────────────────────────────────────────────────────────────────────

function Funnel({ visits }: { visits: Step[][] }) {
  const n = visits.length;
  const searched = visits.filter(v => v[0].kind === 'search').length;
  const narrowed = visits.filter(v => v.some(s => s.kind === 'tick' || s.kind === 'facet')).length;
  const facet = visits.filter(v => v.some(s => s.kind === 'facet')).length;
  const clicked = visits.filter(v => v.some(s => s.kind === 'click')).length;
  const converted = visits.filter(v => v.some(s => s.kind === 'convert')).length;
  return (
    <StatGroup columns={6}>
      <Stat label="Visits" value={nf.format(n)} />
      <Stat label="Searched" value={nf.format(searched)} hint={`${pct(searched, n)} of visits`} />
      <Stat label="Narrowed" value={nf.format(narrowed)} hint={`${pct(narrowed, n)} ticked a filter or picked from a facet`} />
      <Stat label="Facet search" value={nf.format(facet)} hint={`${pct(facet, n)} searched inside a facet`} />
      <Stat label="Clicked" value={nf.format(clicked)} hint={`${pct(clicked, n)} of visits`} />
      <Stat label="Converted" value={nf.format(converted)} hint={`${pct(converted, n)} of visits`} />
    </StatGroup>
  );
}

function ColumnsVariant({ root, visits }: Props) {
  const [path, setPath] = useState<string[]>([]);
  const columns: JourneyNode[] = [root];
  for (const id of path) {
    const next = columns[columns.length - 1].children.find(c => c.id === id);
    if (!next) break;
    columns.push(next);
  }
  return (
    <div className={styles.stack}>
      <Funnel visits={visits} />
      <div className={styles.columns}>
        {columns.filter(c => c.children.length > 0).map((parent, depth) => (
          <div key={parent.id} className={styles.column}>
            <span className={styles.columnTitle}>Step {depth + 1}</span>
            {parent.children.slice(0, 8).map(c => (
              <button key={c.id} type="button" className={`${styles.choice} ${path[depth] === c.id ? styles.chosen : ''}`}
                      onClick={() => setPath([...path.slice(0, depth), c.id])}>
                <span className={styles.choiceText}>{ICON[c.step.kind]}{sentence(c.step)}</span>
                <span className={styles.bar}><span style={{ width: pct(c.visits, parent.visits) }} /></span>
                <span className={styles.choiceNumbers}>{nf.format(c.visits)} <span className={styles.faint}>{pct(c.visits, parent.visits)}</span></span>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── B: our tree ────────────────────────────────────────────────────────────────────────────────

export function toTree(n: JourneyNode): TreeNode {
  return {
    id: n.id,
    label: sentence(n.step),
    count: n.visits,
    marks: ICON[n.step.kind] ? [{ icon: ICON[n.step.kind], title: n.step.kind }] : undefined,
    muted: n.step.kind === 'left' || n.step.kind === 'rest' || n.step.kind === 'more' || (n.step.kind === 'facet' && !n.step.found),
    children: n.children.length ? n.children.map(toTree) : undefined,
  };
}

export function find(n: JourneyNode, id: string): JourneyNode | undefined {
  if (n.id === id) return n;
  for (const c of n.children) { const f = find(c, id); if (f) return f; }
  return undefined;
}

/** A step's numbers, what was typed to reach a facet value, and where visits went next. */
export function StepPanel({ node, visits }: { node: JourneyNode; visits: Step[][] }) {
  const picks = node.step.kind === 'facet'
    ? visits.flatMap(v => v.filter(s => s.kind === 'facet' && s.label === node.step.label))
    : [];
  const lastTyped = (s: Step) => s.typed![s.typed!.length - 1];
  const near = new Set(picks.filter(s => s.fallback).map(lastTyped));
  const typedCounts = [...picks.map(lastTyped).reduce((m, t) => m.set(t, (m.get(t) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  return (
    <aside className={styles.panel}>
      <span className={styles.panelTitle}>{sentence(node.step)}</span>
      <StatGroup columns={3}>
        <Stat label="Visits" value={nf.format(node.visits)} />
        <Stat label="Clicked" value={pct(node.clicked, node.visits)} hint={`${nf.format(node.clicked)} went on to click a result`} />
        <Stat label="Converted" value={pct(node.converted, node.visits)} hint={`${nf.format(node.converted)} added to a watchlist`} />
      </StatGroup>
      {typedCounts.length > 0 && (
        <div className={styles.typed}>
          <span className={styles.faint}>What visitors typed to find {node.step.label}</span>
          {typedCounts.map(([t, n]) => (
            <span key={t} className={styles.typedRow}>
              <span><code>{t}</code>{near.has(t) && <span className={styles.faint}> near match</span>}</span>
              <span className={styles.faint}>{nf.format(n)}</span>
            </span>
          ))}
        </div>
      )}
      {node.samples && (
        <div className={styles.typed}>
          <span className={styles.faint}>{node.step.kind === 'tail' ? 'Among them' : 'What was searched, the most common'}</span>
          {node.samples.map(([t, n]) => <span key={t} className={styles.typedRow}><code>{t}</code><span className={styles.faint}>{nf.format(n)}</span></span>)}
        </div>
      )}
      {node.children.length > 0 && (
        <div className={styles.typed}>
          <span className={styles.faint}>Next</span>
          {node.children.slice(0, 6).map(c => (
            <span key={c.id} className={styles.typedRow}>{sentence(c.step)}<span className={styles.faint}>{pct(c.visits, node.visits)}</span></span>
          ))}
        </div>
      )}
    </aside>
  );
}

function TreeVariant({ root, visits }: Props) {
  const roots = useMemo(() => root.children.map(toTree), [root]);
  const [selected, setSelected] = useState(root.children[0].id);
  const node = find(root, selected) ?? root;
  return (
    <div className={styles.treeLayout} data-tree-fullscreen>
      <TreeCanvas roots={roots} selected={selected} onSelect={setSelected} openDepth={2} zoom={1} aria-label="Browsing journeys" className={styles.canvas} />
      <StepPanel node={node} visits={visits} />
    </div>
  );
}

// ── D: one journey at a time ───────────────────────────────────────────────────────────────────

type Order = 'visits' | 'converted' | 'noclick';

export function JourneyVariant({ root, visits, initialStart }: Props & { initialStart?: string }) {
  const [text, setText] = useState('');
  const [order, setOrder] = useState<Order>('visits');
  const starts = useMemo(() => {
    const needle = text.trim().toLowerCase();
    const shown = root.children.filter(c => !needle || sentence(c.step).toLowerCase().includes(needle));
    const key = (c: JourneyNode) => order === 'visits' ? c.visits
      : order === 'converted' ? c.converted / c.visits
      : (c.visits - c.clicked) / c.visits;
    // Rates only for starts with enough visits to mean something.
    return shown.filter(c => order === 'visits' || c.visits >= 20).sort((a, b) => key(b) - key(a));
  }, [root, text, order]);
  const [start, setStart] = useState(initialStart ?? root.children[0].id);
  const [selected, setSelected] = useState(initialStart ?? root.children[0].id);
  const startNode = find(root, start) ?? root.children[0];
  const tree = useMemo(() => [toTree(startNode)], [startNode]);
  const node = find(startNode, selected) ?? startNode;
  const open = (id: string) => { setStart(id); setSelected(id); };
  const figure = (c: JourneyNode) => order === 'visits' ? nf.format(c.visits)
    : order === 'converted' ? pct(c.converted, c.visits) : pct(c.visits - c.clicked, c.visits);
  return (
    <div className={styles.journeyLayout} data-tree-fullscreen>
      <nav className={styles.menu} aria-label="How visits start">
        <SearchField filled inputSize="micro" placeholder="Type to search" value={text} onChange={e => setText(e.target.value)} />
        <SegmentedControl<Order> size="micro" value={order} onChange={setOrder} items={[
          { value: 'visits', label: 'Visits' },
          { value: 'converted', label: 'Converts' },
          { value: 'noclick', label: 'No click' },
        ]} />
        <span className={styles.faint}>{nf.format(starts.length)} of {nf.format(root.children.length)} starts</span>
        <div className={styles.menuList}>
          {/* The server sends the first 200; the search field reaches every start. */}
          {starts.slice(0, 200).map(c => (
            <button key={c.id} type="button" className={`${styles.menuItem} ${start === c.id ? styles.chosen : ''}`} onClick={() => open(c.id)}>
              <span className={styles.menuText}>{sentence(c.step)}</span>
              <span className={styles.menuFigure}>{figure(c)}</span>
            </button>
          ))}
        </div>
      </nav>
      <TreeCanvas key={start} roots={tree} selected={selected} onSelect={setSelected} openDepth={3} maxChildren={5} zoom={1}
                  aria-label={`What followed ${sentence(startNode.step)}`} className={styles.canvas} />
      <StepPanel node={node} visits={visits} />
    </div>
  );
}

// ── C: what only Indx knows ────────────────────────────────────────────────────────────────────

// Branches under 2% of every visit folded into one "Other", so the blocks stay readable.
function toIcicle(n: JourneyNode, total = n.visits, depth = 0): IcicleNode {
  const shown = n.children.filter(c => c.step.kind !== 'left' && c.visits >= total * 0.02);
  const other = n.children.filter(c => c.step.kind !== 'left' && c.visits < total * 0.02).reduce((s, c) => s + c.visits, 0);
  return {
    label: depth === 0 ? 'Every visit' : sentence(n.step),
    value: n.visits,
    children: [...shown.map(c => toIcicle(c, total, depth + 1)), ...(other > 0 ? [{ label: 'Other', value: other }] : [])],
  };
}

function IcicleVariant({ root, visits }: Props) {
  const tree = useMemo(() => toIcicle(root), [root]);
  const { picked, notFound } = useMemo(() => facetSearches(visits), [visits]);
  return (
    <div className={styles.stack}>
      <Icicle root={tree} maxDepth={4} aria-label="Browsing journeys"
              title={n => `${n.label}: ${nf.format(n.value)} visits`} />
      <div className={styles.pair}>
        <div className={styles.stack}>
          <span className={styles.panelTitle}>Facet searches: what visitors typed, and what they picked</span>
          <Table aria-label="Facet searches">
            <TableHeader>
              <th>Picked</th>
              <th className={styles.num}>Times</th>
              <th>Typed as</th>
            </TableHeader>
            <tbody>
              {picked.map(r => (
                <TableRow key={r.value}>
                  <td>{r.value}</td>
                  <td className={styles.num}>{nf.format(r.picked)}</td>
                  <td>{r.typed.map(([t, n]) => <span key={t} className={styles.typedChip}><code>{t}</code> {nf.format(n)}</span>)}</td>
                </TableRow>
              ))}
            </tbody>
          </Table>
        </div>
        <div className={styles.stack}>
          <span className={styles.panelTitle}>Typed into a facet, found nothing</span>
          <p className={styles.faint}>Names the catalogue does not hold, or holds another way: material for the data, or for synonyms.</p>
          <Table aria-label="Facet searches that found nothing">
            <TableHeader>
              <th>Typed</th>
              <th className={styles.num}>Times</th>
            </TableHeader>
            <tbody>
              {notFound.map(([t, n]) => (
                <TableRow key={t}><td><code>{t}</code></td><td className={styles.num}>{nf.format(n)}</td></TableRow>
              ))}
            </tbody>
          </Table>
        </div>
      </div>
    </div>
  );
}
