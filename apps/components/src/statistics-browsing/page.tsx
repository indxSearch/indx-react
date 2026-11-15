import { useMemo, useState } from 'react';
import { Button, SegmentedControl, Stat, StatGroup, Table, TableHeader, TableRow, Tabs, TreeCanvas, type TreeNode } from '@indxsearch/systm';
import { journeys, facetSearches, type Step } from '../browsing-journeys/data';
import { JourneyVariant } from '../browsing-journeys/page';
import styles from './page.module.css';

// A mockup: Statistics' Browsing section with a view switch (Nov 2026), where the browsing journeys
// would live without a new section. Browsing holds the filter paths tree and the filter table today;
// it becomes four views: Journeys (new: one start opened as a tree, mockup D), Paths (today's tree of
// filters by containment, no session needed), Facet searches (new: what visitors typed into a facet,
// picked and did not find) and Filters (today's table, behind its own view). Top queries links into a
// query's journey. The other sections are drawn only to place it. Generated: 2,400 visits to a film site.

type Section = 'overview' | 'queries' | 'fuzzy' | 'documents' | 'ask' | 'browsing' | 'changes';
type View = 'journeys' | 'paths' | 'facets' | 'filters';

const nf = new Intl.NumberFormat('en');
const pct = (part: number, whole: number) => (whole === 0 ? '–' : `${Math.round((part / whole) * 100)}%`);

export default function StatisticsBrowsingMockup() {
  const { root, visits } = useMemo(() => journeys(), []);
  const [section, setSection] = useState<Section>('browsing');
  const [view, setView] = useState<View>('journeys');
  const [start, setStart] = useState<string | undefined>(undefined);
  const openJourney = (id: string) => { setStart(id); setView('journeys'); setSection('browsing'); };
  const withSession = Math.round(visits.length * 0.93);

  return (
    <main className={styles.main}>
      <div className={styles.section}>
        <h1 className={styles.pageTitle}>Statistics: Browsing</h1>
        <p className={styles.desc}>
          The dataset's Statistics tab with Browsing open, as it would be with the browsing journeys: one section with a switch
          of four views, and a link from Top queries into a query's journey. The other sections are drawn to place it.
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
          { label: 'Changes', value: 'changes' },
        ]} />

        {section === 'queries' && <TopQueries root={root} onJourney={openJourney} />}
        {section !== 'queries' && section !== 'browsing' && (
          <p className={styles.placeholder}>This section is as it is today; only Top queries and Browsing are drawn here.</p>
        )}

        {section === 'browsing' && (
          <div className={styles.stack}>
            <div className={styles.viewBar}>
              <SegmentedControl<View> size="micro" value={view} onChange={setView} items={[
                { value: 'journeys', label: 'Journeys' },
                { value: 'paths', label: 'Paths' },
                { value: 'facets', label: 'Facet searches' },
                { value: 'filters', label: 'Filters' },
              ]} />
            </div>
            {view === 'journeys' && (
              <>
                <p className={styles.help}>
                  How visits went on from how they started: open a start for what followed it, to a click, a conversion or nothing.
                  From the {nf.format(withSession)} of {nf.format(visits.length)} visits whose searches carried a session; a client
                  that sends none (a plain API call, the console) is in Paths only.
                </p>
                <JourneyVariant key={start} root={root} visits={visits} initialStart={start} />
              </>
            )}
            {view === 'paths' && <Paths visits={visits} />}
            {view === 'facets' && <FacetSearches visits={visits} />}
            {view === 'filters' && <Filters visits={visits} />}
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
const fieldsOf = (v: Step[]) => v.flatMap(s => s.kind === 'tick' ? [s.label.split(' = ')[0]] : s.kind === 'facet' && s.found ? [s.field!] : []);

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

// ── Facet searches: what was typed, picked, and not found ─────────────────────────────────────────

function FacetSearches({ visits }: { visits: Step[][] }) {
  const { picked, notFound } = useMemo(() => facetSearches(visits), [visits]);
  const searched = visits.filter(v => v.some(s => s.kind === 'facet')).length;
  const pickedCount = picked.reduce((s, r) => s + r.picked, 0);
  const notFoundCount = notFound.reduce((s, [, n]) => s + n, 0);
  return (
    <div className={styles.stack}>
      <p className={styles.help}>
        What visitors typed into a facet's own search field, the value they picked from it, and what they typed that no value
        matched: a value the data lacks, or one it holds under another name.
      </p>
      <StatGroup columns={3}>
        <Stat label="Facet searches" value={nf.format(searched)} hint="Visits that searched inside a facet, each search once however many letters it took." />
        <Stat label="Picked a value" value={pct(pickedCount, pickedCount + notFoundCount)} hint={`${nf.format(pickedCount)} facet searches ended with a value ticked.`} />
        <Stat label="Found nothing" value={nf.format(notFoundCount)} hint="Facet searches no value of the field matched, not even within typos." />
      </StatGroup>
      <div className={styles.pair}>
        <div className={styles.stack}>
          <span className={styles.subhead}>Actors: picked</span>
          <Table aria-label="Values picked from facet searches">
            <TableHeader>
              <th>Value</th>
              <th className={styles.num}>Picked</th>
              <th>Typed as</th>
            </TableHeader>
            <tbody>
              {picked.map(r => (
                <TableRow key={r.value}>
                  <td>{r.value}</td>
                  <td className={styles.num}>{nf.format(r.picked)}</td>
                  <td className={styles.typedCell}>{r.typed.map(([t, n]) => <span key={t} className={styles.typed}><code>{t}</code> {nf.format(n)}</span>)}</td>
                </TableRow>
              ))}
            </tbody>
          </Table>
        </div>
        <div className={styles.stack}>
          <span className={styles.subhead}>Actors: found nothing</span>
          <Table aria-label="Facet searches that found nothing">
            <TableHeader>
              <th>Typed</th>
              <th className={styles.num}>Times</th>
            </TableHeader>
            <tbody>
              {notFound.map(([t, n]) => <TableRow key={t}><td><code>{t}</code></td><td className={styles.num}>{nf.format(n)}</td></TableRow>)}
            </tbody>
          </Table>
        </div>
      </div>
    </div>
  );
}

// ── Filters: today's table, behind its own view ───────────────────────────────────────────────────

function Filters({ visits }: { visits: Step[][] }) {
  const rows = useMemo(() => {
    const uses = new Map<string, number>();
    for (const v of visits)
      for (const s of v)
        if (s.kind === 'tick' || (s.kind === 'facet' && s.found)) {
          const label = s.kind === 'tick' ? s.label : `actors = ${s.label}`;
          uses.set(label, (uses.get(label) ?? 0) + 1);
        }
    return [...uses.entries()].sort((a, b) => b[1] - a[1]);
  }, [visits]);
  return (
    <div className={styles.stack}>
      <p className={styles.help}>As today: what people narrowed the catalogue by, with or without typing.</p>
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

