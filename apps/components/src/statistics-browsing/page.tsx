import { useMemo, useState } from 'react';
import { Button, SegmentedControl, Table, TableHeader, TableRow, Tabs, TreeCanvas, type TreeNode } from '@indxsearch/systm';
import { journeys, type Step } from '../browsing-journeys/data';
import { JourneyVariant } from '../browsing-journeys/page';
import styles from './page.module.css';

// A mockup: Statistics with Browsing as it is today, given a switch between its two views, and
// Journeys as a section of its own (16 Nov 2026). Browsing is about catalogue pages, which mostly do not
// start with a search: the filter paths tree and the filter table, needing no session. Journeys follows
// visits from how they started (a search, a value picked from a facet's search, or none) to a click, a
// conversion or nothing: one start opened as a tree (mockup D), from the visits that carried a session.
// Top queries links into a query's journey. Facet typing is not recorded: only the pick, on the search
// the tick makes, a pick from the fallback marked as a near match. The other sections are drawn only to
// place these. Generated: 50,000 visits to a film site with a long tail of texts, shaped as the store
// would serve them (data.ts, asRecorded and the folding).

type Section = 'overview' | 'queries' | 'fuzzy' | 'documents' | 'ask' | 'browsing' | 'journeys' | 'changes';
type View = 'paths' | 'filters';

const nf = new Intl.NumberFormat('en');
const pct = (part: number, whole: number) => (whole === 0 ? '–' : `${Math.round((part / whole) * 100)}%`);

export default function StatisticsBrowsingMockup() {
  const { root, visits } = useMemo(() => journeys(50000, 15, { recorded: true }), []);
  const [section, setSection] = useState<Section>('browsing');
  const [view, setView] = useState<View>('paths');
  const [start, setStart] = useState<string | undefined>(undefined);
  const openJourney = (id: string) => { setStart(id); setSection('journeys'); };
  const withSession = Math.round(visits.length * 0.93);

  return (
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.pageTitle}>Statistics: Browsing and Journeys</h1>
        <p className={styles.desc}>
          The dataset's Statistics tab: Browsing as it is today with a switch between its paths and its filters, and Journeys
          as a section of its own, linked from Top queries. The other sections are drawn to place them.
          Generated data: {nf.format(visits.length)} visits to a film site.
        </p>
      </div>

      <div className={styles.page}>
        <Tabs value={section} onValueChange={v => setSection(v as Section)} items={[
          { label: 'Overview', value: 'overview' },
          { label: 'Top queries', value: 'queries' },
          { label: 'Partial matches', value: 'fuzzy' },
          { label: 'Top documents', value: 'documents' },
          { label: 'Search or ask', value: 'ask' },
          { label: 'Browsing', value: 'browsing' },
          { label: 'Journeys', value: 'journeys' },
          { label: 'Changes', value: 'changes' },
        ]} />

        {section === 'queries' && <TopQueries root={root} onJourney={openJourney} />}
        {section !== 'queries' && section !== 'browsing' && section !== 'journeys' && (
          <p className={styles.placeholder}>This section is as it is today; only Top queries, Browsing and Journeys are drawn here.</p>
        )}

        {section === 'browsing' && (
          <div className={styles.stack}>
            <div className={styles.viewBar}>
              <SegmentedControl<View> size="micro" value={view} onChange={setView} items={[
                { value: 'paths', label: 'Paths' },
                { value: 'filters', label: 'Filters' },
              ]} />
            </div>
            {view === 'paths' && <Paths visits={visits} />}
            {view === 'filters' && <Filters visits={visits} />}
          </div>
        )}

        {section === 'journeys' && (
          <div className={styles.stack}>
            <p className={styles.help}>
              How visits went on from how they started, a search or a value picked from a facet's search: open a start for what
              followed it, to a click, a conversion or nothing. From the {nf.format(withSession)} of {nf.format(visits.length)} visits
              whose searches carried a session; a client that sends none (a plain API call, the console) is in Browsing only.
            </p>
            <JourneyVariant key={start} root={root} visits={visits} initialStart={start} />
          </div>
        )}
      </div>
    </main>
  );
}

// ── Top queries, with the way into a journey ──────────────────────────────────────────────────────

function TopQueries({ root, onJourney }: { root: ReturnType<typeof journeys>['root']; onJourney: (id: string) => void }) {
  const rows = root.children.filter(c => c.step.kind === 'search').slice(0, 14);
  return (
    <div className={styles.stack}>
      <p className={styles.help}>As today, with a Journey on each row: what the visitors who searched it did next.</p>
      <Table aria-label="Top queries">
        <TableHeader>
          <th>Query</th>
          <th className={styles.num}>Searches</th>
          <th className={styles.num}>Click-through</th>
          <th className={styles.num}>Conversions</th>
          <th aria-label="Journey" />
        </TableHeader>
        <tbody>
          {rows.map(r => (
            <TableRow key={r.id}>
              <td>{r.step.label.replace(/"/g, '')}</td>
              <td className={styles.num}>{nf.format(r.visits)}</td>
              <td className={styles.num}>{pct(r.clicked, r.visits)}</td>
              <td className={styles.num}>{nf.format(r.converted)}</td>
              <td className={styles.action}><Button variant="ghost" size="micro" onClick={() => onJourney(r.id)}>Journey</Button></td>
            </TableRow>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

// ── Paths: today's tree of filters by containment ─────────────────────────────────────────────────

/** The fields a visit narrowed by, in order: a tick's field, and a value picked from a facet search. */
const fieldsOf = (v: Step[]) => v.flatMap(s => s.kind === 'tick' ? s.label.split(' + ').map(t => t.split(' = ')[0])
  : s.kind === 'facet' && s.found ? [s.field!] : []);

function Paths({ visits }: { visits: Step[][] }) {
  const roots = useMemo(() => {
    const top: TreeNode[] = [];
    for (const v of visits) {
      let level = top;
      let id = 'paths';
      for (const f of fieldsOf(v)) {
        id = `${id}/${f}`;
        let node = level.find(n => n.id === id);
        if (!node) { node = { id, label: f, count: 0, children: [] }; level.push(node); }
        node.count = (node.count ?? 0) + 1;
        level = node.children!;
      }
    }
    const tidy = (ns: TreeNode[]): TreeNode[] => ns.sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
      .map(n => ({ ...n, children: n.children?.length ? tidy(n.children) : undefined }));
    return tidy(top);
  }, [visits]);
  const filtered = visits.filter(v => fieldsOf(v).length > 0).length;
  return (
    <div className={styles.stack}>
      <p className={styles.help}>
        As today: what people filter by, and in what order, each step a field, {nf.format(filtered)} filtered searches. From the
        single searches, no session needed, so it holds every client.
      </p>
      <TreeCanvas roots={roots} openDepth={2} zoom={1} pattern="grid-12" aria-label="Browsing paths" className={styles.canvas} />
    </div>
  );
}

// ── Filters: today's table, behind its own view ───────────────────────────────────────────────────

function Filters({ visits }: { visits: Step[][] }) {
  const rows = useMemo(() => {
    const uses = new Map<string, number>();
    for (const v of visits)
      for (const s of v) {
        if (s.kind === 'tick') for (const t of s.label.split(' + ')) uses.set(t, (uses.get(t) ?? 0) + 1);
        else if (s.kind === 'facet' && s.found) uses.set(`${s.field} = ${s.label}`, (uses.get(`${s.field} = ${s.label}`) ?? 0) + 1);
      }
    return [...uses.entries()].sort((a, b) => b[1] - a[1]);
  }, [visits]);
  return (
    <div className={styles.stack}>
      <p className={styles.help}>As today: what people narrowed the catalogue by.</p>
      <Table aria-label="Filters">
        <TableHeader>
          <th>Filter</th>
          <th className={styles.num}>Uses</th>
        </TableHeader>
        <tbody>
          {rows.map(([f, n]) => <TableRow key={f}><td>{f}</td><td className={styles.num}>{nf.format(n)}</td></TableRow>)}
        </tbody>
      </Table>
    </div>
  );
}
