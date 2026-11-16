// Generated visits to a film site (tmdb23k-like), each a run of steps: a search, searches refining it,
// filters ticked, a search inside a facet ("Search actors…") and the value picked from it, then a click
// on a film and perhaps a conversion (added to a watchlist), or nothing. Seeded, so every render draws
// the same. The texts have the long tail of a real site: a head searched thousands of times, and
// thousands of texts searched once, typed in more than one way.

export type StepKind = 'search' | 'again' | 'browse' | 'tick' | 'facet' | 'click' | 'convert' | 'left' | 'tail' | 'more' | 'rest';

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
  /** For a step that stands for many texts (a later search, a start in the tail): this visit's text. */
  text?: string;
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
  /** For a step that stands for many texts: the most common of them, with their visits. */
  samples?: [string, number][];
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
const any = <T,>(r: () => number, items: T[]): T => items[Math.floor(r() * items.length)];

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

// The head of what is searched, then a tail of searches made a few times, then the long tail: texts
// put together from words, most of them searched once.
const TAIL = ['batman', 'inception', 'alien', 'jaws', 'godfather', 'matrix', 'pixar', 'ghibli', 'zombie', 'heist',
  'western', 'noir', 'musical', 'shark', 'dinosaur', 'pirates', 'vampire', 'robot', 'boxing', 'submarine',
  'kaurismaki', 'bergman', 'kurosawa', 'hitchcock', 'nolan', 'tarantino', 'scorsese', 'wes anderson', 'christopher nolan',
  'feel good', 'sad movies', 'oscar winners', 'best of 2023', 'short films', 'french comedy', 'korean thriller',
  'mamma mia', 'love actually', 'die hard', 'gladiator', 'top gun', 'rocky', 'casablanca', 'vertigo', 'psycho'];
const SEARCHES: [string, number][] = [['war', 26], ['christmas', 14], ['titanic', 12], ['space', 10], ['tom hanks', 8], ['horror 80s', 6],
  ...TAIL.map((t, i) => [t, 2.2 / (1 + i * 0.15)] as [string, number])];
const ADJECTIVES = ['dark', 'lost', 'last', 'little', 'big', 'red', 'silent', 'wild', 'broken', 'hidden', 'golden', 'secret',
  'cold', 'long', 'new', 'old', 'first', 'final', 'blue', 'black'];
const NOUNS = ['city', 'road', 'house', 'night', 'war', 'sea', 'river', 'king', 'girl', 'man', 'island', 'game', 'heart', 'sky',
  'dream', 'star', 'storm', 'summer', 'winter', 'ghost'];
// What a later search adds to the text before it.
const REFINE = ['movie', 'full movie', '1990', 'english', 'cast', 'trailer', 'best', 'remake', 'part 2', 'ending'];

/** A text from the long tail: two words, a year on a third of them. */
const longTail = (r: () => number) => {
  const t = `${any(r, ADJECTIVES)} ${any(r, NOUNS)}`;
  return r() < 0.35 ? `${t} ${1950 + Math.floor(r() * 75)}` : t;
};
const queryText = (r: () => number) => (r() < 0.45 ? longTail(r) : pick(r, SEARCHES));
/** The same text typed another way now and then: a capital, a space after. */
const typedAs = (r: () => number, t: string) => (r() < 0.12 ? t[0].toUpperCase() + t.slice(1) : r() < 0.05 ? `${t} ` : t);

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
const TICKS: [string, number][] = [['genres = Drama', 4], ['genres = Horror', 2], ['decade = 1990', 2], ['language = English', 3], ['decade = 1980', 1]];

/** One visit as steps, ending in a click, a conversion or nothing. */
function visit(r: () => number): Step[] {
  const steps: Step[] = [];
  const text = r() < 0.18 ? '' : queryText(r);
  steps.push(text ? { kind: 'search', label: `"${typedAs(r, text)}"` } : { kind: 'browse', label: 'Browsed, no search' });
  let films = filmsFor(text);
  // Searches after the first: most visits make none, a few keep refining.
  const keen = r() < 0.03;
  let current = text;
  while (steps.length < 30 && r() < (keen ? 0.8 : 0.28)) {
    current = current && r() < 0.6 ? `${current} ${any(r, REFINE)}` : queryText(r);
    steps.push({ kind: 'search', label: `"${current}"` });
  }
  if (r() < 0.45) {
    const first = pick(r, TICKS);
    steps.push({ kind: 'tick', label: first });
    if (r() < 0.35) steps.push({ kind: 'tick', label: pick(r, TICKS.filter(([t]) => t !== first)) });
  }
  if (r() < 0.38) {
    if (r() < 0.12) {
      steps.push({ kind: 'facet', label: 'not found', field: 'actors', typed: [any(r, NOT_FOUND)], found: false });
      if (r() < 0.7) { steps.push({ kind: 'left', label: 'Left' }); return steps; }
    } else {
      const actor = pick(r, text === 'titanic' ? [['Leonardo DiCaprio', 6], ['Kate Winslet', 4]] : text === 'war' || text === 'tom hanks' ? [['Tom Hanks', 8], ['Meryl Streep', 1]]
        : [['Tom Hanks', 4], ['Meryl Streep', 3], ['Kate Winslet', 2], ['Leonardo DiCaprio', 2], ['Liv Ullmann', 1]]);
      const typed = any(r, ACTOR_TYPING[actor]);
      steps.push({ kind: 'facet', label: actor, field: 'actors', typed, found: true, fallback: NEAR_MATCHES.has(typed[typed.length - 1]) });
      films = ACTOR_FILMS[actor];
    }
  }
  if (r() < 0.62) {
    steps.push({ kind: 'click', label: any(r, films) });
    if (r() < 0.24) steps.push({ kind: 'convert', label: 'Added to watchlist' });
  } else steps.push({ kind: 'left', label: 'Left' });
  return steps;
}

// ── As the statistics would store and serve it (16 Nov 2026) ───────────────────────────────────────

/** The steps a journey shows before the rest of a long visit becomes one step. */
const DEPTH = 6;
/** A start with this many visits or fewer goes into the tail's one start. */
const TAIL_VISITS = 2;
/** A branch under this share of its parent's visits, or under 3 visits, folds into "other steps". */
const THIN = 0.01;

const normalise = (t: string) => t.toLowerCase().replace(/\s+/g, ' ').trim();
const unquote = (label: string) => label.replace(/"/g, '');
const isOutcome = (s: Step) => s.kind === 'click' || s.kind === 'convert' || s.kind === 'left';

/** A visit as the statistics hold it: only facet picks recorded (a facet search that picked nothing
 *  leaves no trace, and a pick before any text starts the visit); the start's text normalised as Top
 *  queries normalises it; a later search one step, "Searched again", whatever its text, since its texts
 *  are as many as its visits; filters ticked one after the other one step, in one order; and past
 *  DEPTH, the rest of the visit one step before how it ended. */
function asRecorded(v: Step[]): Step[] {
  let kept = v.filter(s => s.kind !== 'facet' || s.found);
  if (kept[0].kind === 'browse' && kept[1]?.kind === 'facet') kept = kept.slice(1);
  const out: Step[] = [];
  kept.forEach((s, i) => {
    const before = out[out.length - 1];
    if (s.kind === 'search') {
      const text = normalise(unquote(s.label));
      out.push(i === 0 ? { kind: 'search', label: `"${text}"` } : { kind: 'again', label: 'Searched again', text });
    } else if (s.kind === 'tick' && before?.kind === 'tick') {
      before.label = [...before.label.split(' + '), s.label].sort().join(' + ');
    } else out.push({ ...s });
  });
  if (out.length <= DEPTH) return out;
  const tail = out.slice(DEPTH - 1);
  const ends = tail.filter(isOutcome);
  return [...out.slice(0, DEPTH - 1), ...(tail.length > ends.length ? [{ kind: 'more' as const, label: 'More steps' }] : []), ...ends];
}

const keyOf = (s: Step) => `${s.kind}:${s.kind === 'click' ? '' : s.label}`;

/** The visits merged into a tree of steps: one node per step after the same steps before it. A
 *  click is one node per place, its films told in its label, so the tree ends in what happened.
 *  `recorded`: the visits as the statistics would hold and serve them (asRecorded), the starts of
 *  the tail as one start, and thin branches folded, as `Journey()` would before sending them. */
export function journeys(count = 2400, seed = 15, { recorded = false } = {}): { root: JourneyNode; visits: Step[][] } {
  const r = rng(seed);
  let visits = Array.from({ length: count }, () => visit(r));
  if (recorded) {
    visits = visits.map(asRecorded);
    const starts = new Map<string, number>();
    for (const v of visits) starts.set(keyOf(v[0]), (starts.get(keyOf(v[0])) ?? 0) + 1);
    const thin = [...starts.values()].filter(n => n <= TAIL_VISITS).length;
    const label = `${new Intl.NumberFormat('en').format(thin)} starts searched once or twice`;
    visits = visits.map(v => starts.get(keyOf(v[0]))! > TAIL_VISITS ? v
      : [{ kind: 'tail', label, text: unquote(v[0].label) }, ...v.slice(1)]);
  }

  const root: JourneyNode = { id: 'root', step: { kind: 'browse', label: 'Every visit' }, visits: 0, clicked: 0, converted: 0, children: [] };
  const index = new Map<JourneyNode, Map<string, JourneyNode>>();
  const samples = new Map<JourneyNode, Map<string, number>>();
  for (const v of visits) {
    const clicked = v.some(s => s.kind === 'click');
    const converted = v.some(s => s.kind === 'convert');
    let node = root;
    node.visits++; if (clicked) node.clicked++; if (converted) node.converted++;
    for (const step of v) {
      const id = `${node.id}/${keyOf(step)}`;
      const children = index.get(node) ?? index.set(node, new Map()).get(node)!;
      let child = children.get(id);
      if (!child) {
        child = { id, step: step.kind === 'click' ? { kind: 'click', label: 'Clicked a film' } : { ...step, text: undefined }, visits: 0, clicked: 0, converted: 0, children: [] };
        children.set(id, child);
        node.children.push(child);
      }
      child.visits++; if (clicked) child.clicked++; if (converted) child.converted++;
      if (step.text) {
        const texts = samples.get(child) ?? samples.set(child, new Map()).get(child)!;
        texts.set(step.text, (texts.get(step.text) ?? 0) + 1);
      }
      node = child;
    }
  }
  for (const [node, texts] of samples) node.samples = [...texts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);

  // Thin branches folded into one, below the starts: the menu lists every start.
  const fold = (n: JourneyNode) => {
    const floor = Math.max(3, n.visits * THIN);
    const thin = new Set(n.children.filter(c => c.visits < floor));
    if (thin.size > 1) {
      const rest: JourneyNode = { id: `${n.id}/rest`, step: { kind: 'rest', label: `${thin.size} other steps` }, visits: 0, clicked: 0, converted: 0, children: [] };
      for (const c of thin) { rest.visits += c.visits; rest.clicked += c.clicked; rest.converted += c.converted; }
      n.children = [...n.children.filter(c => !thin.has(c)), rest];
    }
    n.children.forEach(fold);
  };
  if (recorded) root.children.forEach(fold);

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
