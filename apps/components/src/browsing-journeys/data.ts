// Generated visits to a film site (tmdb23k-like), each a run of steps: a search, a filter ticked, a
// search inside a facet ("Search actors…") and the value picked from it, then a click on a film and
// perhaps a conversion (added to a watchlist), or nothing. Seeded, so every render draws the same.

export type StepKind = 'search' | 'browse' | 'tick' | 'facet' | 'click' | 'convert' | 'left';

export interface Step {
  kind: StepKind;
  /** What is shown for the step: the search text, "genres = Horror", the value picked. */
  label: string;
  /** For a facet search: the field, what was typed on the way, and whether the value was found. */
  field?: string;
  typed?: string[];
  found?: boolean;
  /** A value picked from the fallback: no value held every word typed, and the visitor knew this one. */
  fallback?: boolean;
}

export interface JourneyNode {
  id: string;
  step: Step;
  /** Visits that took this step after the steps above it. */
  visits: number;
  /** Of those, how many went on to click a film, and to convert. */
  clicked: number;
  converted: number;
  children: JourneyNode[];
}

const rng = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const pick = <T,>(r: () => number, items: [T, number][]): T => {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let x = r() * total;
  for (const [item, w] of items) { if ((x -= w) <= 0) return item; }
  return items[items.length - 1][0];
};

// What a facet search of actors was typed as, on the way to the value: typos and starts included.
const ACTOR_TYPING: Record<string, string[][]> = {
  'Tom Hanks': [['tom h', 'tom hanks'], ['hanks'], ['tom hnks']],
  'Leonardo DiCaprio': [['le', 'leo'], ['dicap'], ['leodicaprio']],
  'Kate Winslet': [['kate w', 'kate wi'], ['winslet'], ['kate winslett']],
  'Meryl Streep': [['meryl'], ['streep'], ['meryl strep']],
  'Liv Ullmann': [['liv ull'], ['ullman']],
};
// What was typed for a value no value held every word of: the fallback's answers, picked by a human.
const NEAR_MATCHES = new Set(['tom hnks', 'leodicaprio', 'kate winslett', 'meryl strep', 'ullman']);
// Typed into a facet and found nothing: names the catalogue does not hold.
const NOT_FOUND = ['sydney sweeney', 'zendaya coleman', 'pedro pascal jr'];

// The head of what is searched, then a long tail of searches made once or twice, as on a real site.
const TAIL = ['batman', 'inception', 'alien', 'jaws', 'godfather', 'matrix', 'pixar', 'ghibli', 'zombie', 'heist',
  'western', 'noir', 'musical', 'shark', 'dinosaur', 'pirates', 'vampire', 'robot', 'boxing', 'submarine',
  'kaurismaki', 'bergman', 'kurosawa', 'hitchcock', 'nolan', 'tarantino', 'scorsese', 'wes anderson', 'christopher nolan',
  'feel good', 'sad movies', 'oscar winners', 'best of 2023', 'short films', 'french comedy', 'korean thriller',
  'mamma mia', 'love actually', 'die hard', 'gladiator', 'top gun', 'rocky', 'casablanca', 'vertigo', 'psycho'];
const SEARCHES: [string, number][] = [['war', 26], ['christmas', 14], ['titanic', 12], ['space', 10], ['tom hanks', 8], ['horror 80s', 6],
  ...TAIL.map((t, i) => [t, 2.2 / (1 + i * 0.15)] as [string, number])];
const FILMS: Record<string, string[]> = {
  war: ['Saving Private Ryan', '1917', 'Dunkirk'], christmas: ['Home Alone', 'Elf', 'The Polar Express'],
  titanic: ['Titanic', 'Raise the Titanic'], space: ['Interstellar', 'Gravity', 'The Martian'],
  'tom hanks': ['Forrest Gump', 'Cast Away', 'Big'], 'horror 80s': ['The Thing', 'Poltergeist'],
  '': ['Oppenheimer', 'Barbie', 'Dune: Part Two'],
};
const filmsFor = (text: string) => FILMS[text] ?? ['Oppenheimer', 'Inception', 'The Dark Knight'];
const ACTOR_FILMS: Record<string, string[]> = {
  'Tom Hanks': ['Saving Private Ryan', 'Forrest Gump', 'The Polar Express'], 'Leonardo DiCaprio': ['Titanic', 'Inception'],
  'Kate Winslet': ['Titanic', 'Eternal Sunshine'], 'Meryl Streep': ['Mamma Mia!', 'The Devil Wears Prada'], 'Liv Ullmann': ['Persona'],
};

/** One visit as steps, ending in a click, a conversion or nothing. */
function visit(r: () => number): Step[] {
  const steps: Step[] = [];
  const text = r() < 0.18 ? '' : pick(r, SEARCHES);
  steps.push(text ? { kind: 'search', label: `"${text}"` } : { kind: 'browse', label: 'Browsed, no search' });
  let films = filmsFor(text);
  if (r() < 0.45) steps.push({ kind: 'tick', label: pick(r, [['genres = Drama', 4], ['genres = Horror', 2], ['decade = 1990', 2], ['language = English', 3]]) });
  if (r() < 0.38) {
    if (r() < 0.12) {
      steps.push({ kind: 'facet', label: 'not found', field: 'actors', typed: [pick(r, NOT_FOUND.map(n => [n, 1] as [string, number]))], found: false });
      if (r() < 0.7) { steps.push({ kind: 'left', label: 'Left' }); return steps; }
    } else {
      const actor = pick(r, text === 'titanic' ? [['Leonardo DiCaprio', 6], ['Kate Winslet', 4]] : text === 'war' || text === 'tom hanks' ? [['Tom Hanks', 8], ['Meryl Streep', 1]]
        : [['Tom Hanks', 4], ['Meryl Streep', 3], ['Kate Winslet', 2], ['Leonardo DiCaprio', 2], ['Liv Ullmann', 1]]);
      const typings = ACTOR_TYPING[actor];
      const typed = typings[Math.floor(r() * typings.length)];
      steps.push({ kind: 'facet', label: actor, field: 'actors', typed, found: true, fallback: NEAR_MATCHES.has(typed[typed.length - 1]) });
      films = ACTOR_FILMS[actor];
    }
  }
  if (r() < 0.62) {
    steps.push({ kind: 'click', label: films[Math.floor(r() * films.length)] });
    if (r() < 0.24) steps.push({ kind: 'convert', label: 'Added to watchlist' });
  } else steps.push({ kind: 'left', label: 'Left' });
  return steps;
}

const keyOf = (s: Step) => `${s.kind}:${s.kind === 'click' ? '' : s.label}`;

/** A visit as the statistics would hold it when only picks are recorded (16 Nov 2026): a facet search
 *  that picked nothing leaves no trace, and a visit that picked a value before typing anything in the
 *  main field starts from the pick. */
const asRecorded = (v: Step[]): Step[] => {
  const kept = v.filter(s => s.kind !== 'facet' || s.found);
  return kept[0].kind === 'browse' && kept[1]?.kind === 'facet' ? kept.slice(1) : kept;
};

/** The visits merged into a tree of steps: one node per step after the same steps before it. A
 *  click is one node per place, its films told in its label, so the tree ends in what happened.
 *  `picksOnly`: the visits as recorded once facet typing is not logged, only the picks. */
export function journeys(count = 2400, seed = 15, { picksOnly = false } = {}): { root: JourneyNode; visits: Step[][] } {
  const r = rng(seed);
  const generated = Array.from({ length: count }, () => visit(r));
  const visits = picksOnly ? generated.map(asRecorded) : generated;
  const root: JourneyNode = { id: 'root', step: { kind: 'browse', label: 'Every visit' }, visits: 0, clicked: 0, converted: 0, children: [] };
  for (const v of visits) {
    const clicked = v.some(s => s.kind === 'click');
    const converted = v.some(s => s.kind === 'convert');
    let node = root;
    node.visits++; if (clicked) node.clicked++; if (converted) node.converted++;
    for (const step of v) {
      const id = `${node.id}/${keyOf(step)}`;
      let child = node.children.find(c => c.id === id);
      if (!child) {
        child = { id, step: step.kind === 'click' ? { kind: 'click', label: 'Clicked a film' } : step, visits: 0, clicked: 0, converted: 0, children: [] };
        node.children.push(child);
      }
      child.visits++; if (clicked) child.clicked++; if (converted) child.converted++;
      node = child;
    }
  }
  const sort = (n: JourneyNode) => { n.children.sort((a, b) => b.visits - a.visits); n.children.forEach(sort); };
  sort(root);
  return { root, visits };
}

/** What visitors typed into facet searches, by the value they picked, and what found nothing. */
export function facetSearches(visits: Step[][]) {
  const byValue = new Map<string, { picked: number; typed: Map<string, number> }>();
  const notFound = new Map<string, number>();
  for (const v of visits)
    for (const s of v.filter(s => s.kind === 'facet')) {
      if (!s.found) { const t = s.typed![0]; notFound.set(t, (notFound.get(t) ?? 0) + 1); continue; }
      const row = byValue.get(s.label) ?? { picked: 0, typed: new Map() };
      row.picked++;
      const last = s.typed![s.typed!.length - 1];
      row.typed.set(last, (row.typed.get(last) ?? 0) + 1);
      byValue.set(s.label, row);
    }
  return {
    picked: [...byValue.entries()].map(([value, r]) => ({ value, picked: r.picked, typed: [...r.typed.entries()].sort((a, b) => b[1] - a[1]) }))
      .sort((a, b) => b.picked - a.picked),
    notFound: [...notFound.entries()].sort((a, b) => b[1] - a[1]),
  };
}
