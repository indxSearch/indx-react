// Mock data for the Recommendations mockup: a made-up home goods shop, "hjemhus", with its
// categories as Google product taxonomy paths, and what the nightly count would have made of
// 90 days of its orders and searches. Nothing here talks to a server.

export const nf = new Intl.NumberFormat('en-US');
export const kr = (n: number) => `${nf.format(n)} kr`;

export interface Product {
  key: number;
  name: string;
  category: string; // the leaf of the path below
  path: string;
  price: number;
  inStock: boolean;
}

const P = (key: number, name: string, path: string, price: number, inStock = true): Product =>
  ({ key, name, path, category: path.split(' > ').at(-1)!, price, inStock });

const GRILLS = 'Home & Garden > Lawn & Garden > Outdoor Living > Outdoor Cooking > Grills';
const GRILL_ACC = 'Home & Garden > Lawn & Garden > Outdoor Living > Outdoor Cooking > Grill Accessories';
const GRILL_COVERS = 'Home & Garden > Lawn & Garden > Outdoor Living > Outdoor Cooking > Grill Covers';
const GAS = 'Home & Garden > Lawn & Garden > Outdoor Living > Outdoor Cooking > Grill Fuel';
const PANS = 'Home & Garden > Kitchen & Dining > Cookware & Bakeware > Cookware > Frying Pans';
const KNIVES = 'Home & Garden > Kitchen & Dining > Kitchen Tools & Utensils > Kitchen Knives';
const BOARDS = 'Home & Garden > Kitchen & Dining > Kitchen Tools & Utensils > Cutting Boards';
const THERMO = 'Home & Garden > Kitchen & Dining > Kitchen Tools & Utensils > Food Thermometers';

export const PRODUCTS: Product[] = [
  P(1001, 'Fjell 3 gas grill, three burners', GRILLS, 5490),
  P(1002, 'Fjell 4 gas grill, four burners', GRILLS, 6990),
  P(1003, 'Glød kettle charcoal grill 57 cm', GRILLS, 2490),
  P(1004, 'Fjell 3 cover, waterproof', GRILL_COVERS, 449),
  P(1005, 'Universal grill cover, large', GRILL_COVERS, 399),
  P(1006, 'Propane gas 11 kg, refill', GAS, 389),
  P(1007, 'Grill tongs and spatula set', GRILL_ACC, 299),
  P(1008, 'Cast iron grill grate for Fjell', GRILL_ACC, 649, false),
  P(1009, 'Grill brush, brass bristles', GRILL_ACC, 149),
  P(1010, 'Charcoal briquettes 10 kg', GAS, 199),
  P(1011, 'Chimney starter', GRILL_ACC, 279),
  P(1012, 'Wireless meat thermometer, two probes', THERMO, 599),
  P(1013, 'Carbon steel frying pan 28 cm', PANS, 549),
  P(1014, 'Cast iron skillet 26 cm', PANS, 699),
  P(1015, 'Chef knife 20 cm', KNIVES, 899),
  P(1016, 'Oak cutting board, large', BOARDS, 459),
  P(1017, 'Knife sharpener, whetstone 1000/6000', KNIVES, 349),
  P(1018, 'Instant read thermometer', THERMO, 249),
];

export const byKey = (key: number) => PRODUCTS.find(p => p.key === key)!;

/** Who the model can learn from, and so what the shop has to send. */
export type Tier = 'none' | 'session' | 'subject';

export const TIER_TITLE: Record<Tier, string> = {
  none: 'No visitor id',
  session: 'With a session id',
  subject: 'With a subject id',
};

export const TIER_NOTE: Record<Tier, string> = {
  none: 'Learned from orders sent whole, searches and counts. Indx stores nothing on the visitor’s device and needs no consent of its own.',
  session: 'The shop sends a session id it issues after consent. Pairs from one visit: what was looked at together.',
  subject: 'The shop sends a subject id after consent. One person’s history across visits; erased by subject.',
};

export type ModelState =
  | { kind: 'ready'; computed: string }
  | { kind: 'learning'; have: number; need: number; unit: string }
  | { kind: 'waiting'; reason: string }
  | { kind: 'off' };

export interface Model {
  id: string;
  name: string;
  rail: string; // the title a rail gets on the site by default
  builtFrom: string;
  tier: Tier;
  state: ModelState;
  reach?: string; // what it covers once ready
  fallback?: string;
  selects7d?: number[]; // rail selects per day, the last 7 days
}

export const MODELS: Model[] = [
  {
    id: 'bought-together', name: 'Bought together', rail: 'Goes with', tier: 'none',
    builtFrom: '4,812 orders sent whole, 90 days. Pairs in different categories.',
    state: { kind: 'ready', computed: 'today 03:10' },
    reach: '1,930 of 5,120 products have pairs of their own',
    fallback: 'Category graph, then popular in the category',
    selects7d: [41, 38, 52, 47, 61, 58, 66],
  },
  {
    id: 'trending', name: 'Trending', rail: 'Trending now', tier: 'none',
    builtFrom: 'Selects and orders, this week against the four before, in distinct visits.',
    state: { kind: 'ready', computed: 'today 03:10' },
    reach: '64 products rising, 11 categories',
    fallback: 'Popular',
    selects7d: [12, 9, 15, 18, 14, 22, 25],
  },
  {
    id: 'popular', name: 'Popular', rail: 'Popular in {category}', tier: 'none',
    builtFrom: 'Selects and orders, 30 days, per category and overall.',
    state: { kind: 'ready', computed: 'today 03:10' },
    reach: 'Every category with 5 or more orders',
    selects7d: [20, 18, 23, 19, 21, 24, 22],
  },
  {
    id: 'trending-categories', name: 'Trending categories', rail: 'In season', tier: 'none',
    builtFrom: 'The same as Trending, over the category field.',
    state: { kind: 'ready', computed: 'today 03:10' },
    reach: 'Grills, grill covers and grill fuel are rising',
  },
  {
    id: 'searched-then-chosen', name: 'Searched, then chosen', rail: 'Others who searched for this chose', tier: 'none',
    builtFrom: 'Searches and the select or order that followed, linked by the search id.',
    state: { kind: 'ready', computed: 'today 03:10' },
    reach: '2,206 queries; used on pages with no results',
    selects7d: [6, 4, 7, 5, 9, 8, 7],
  },
  {
    id: 'viewed-together', name: 'Viewed together', rail: 'Alternatives', tier: 'session',
    builtFrom: 'Product views in one visit. Pairs in the same or a sibling category.',
    state: { kind: 'waiting', reason: 'No views with a session yet. Product views arrive (31,400 in 7 days) but without a session id.' },
    fallback: 'Popular in the category',
  },
  {
    id: 'this-visit', name: 'Based on this visit', rail: 'Based on what you looked at', tier: 'session',
    builtFrom: 'The visit so far, against recent visits that shared a product.',
    state: { kind: 'waiting', reason: 'Needs views with a session.' },
    fallback: 'Trending',
  },
  {
    id: 'recently-viewed', name: 'Recently viewed', rail: 'Recently viewed', tier: 'subject',
    builtFrom: 'The subject’s own product views, newest first, without what they bought.',
    state: { kind: 'learning', have: 380, need: 1000, unit: 'views with a subject' },
  },
  {
    id: 'buy-again', name: 'Buy it again', rail: 'Time to restock', tier: 'subject',
    builtFrom: 'Products people buy more than once, timed by their usual interval.',
    state: { kind: 'learning', have: 212, need: 1000, unit: 'orders with a subject' },
  },
  {
    id: 'for-you', name: 'For you', rail: 'Picked for you', tier: 'subject',
    builtFrom: 'The subject’s categories, as a boost on search and on the other rails.',
    state: { kind: 'off' },
  },
];

/** Where a recommended product came from: what the rail answers with, item by item. */
export type Source =
  | { kind: 'pair'; orders: number; share: number } // bought together in N orders, share of the product's buyers
  | { kind: 'graph'; from: string } // the product's categories go together
  | { kind: 'popular'; category: string }
  | { kind: 'rising'; factor: number }
  | { kind: 'query'; chosen: number; share: number }; // chosen after a search for the query

export interface Pick { key: number; source: Source; }

/** Observr's word on one pick, shown beside it: a proposal, never applied by itself. */
export interface Flag { key: number; text: string; action: string; }

export interface ProductRails {
  goesWith: Pick[];
  flags: Flag[];
  trendingInCategory: Pick[];
  searchedFor?: { query: string; picks: Pick[] };
}

export const RAILS: Record<number, ProductRails> = {
  1001: {
    goesWith: [
      { key: 1004, source: { kind: 'pair', orders: 212, share: 0.41 } },
      { key: 1006, source: { kind: 'pair', orders: 168, share: 0.33 } },
      { key: 1007, source: { kind: 'pair', orders: 94, share: 0.18 } },
      { key: 1012, source: { kind: 'pair', orders: 61, share: 0.12 } },
      { key: 1005, source: { kind: 'pair', orders: 31, share: 0.06 } },
      { key: 1009, source: { kind: 'pair', orders: 19, share: 0.04 } },
    ],
    flags: [
      { key: 1005, text: 'A second cover in the same rail: people buy the Fjell 3 cover or this one, almost never both (2 of 243 orders). Show one product per category in Goes with?', action: 'One per category' },
    ],
    trendingInCategory: [
      { key: 1002, source: { kind: 'rising', factor: 3.1 } },
      { key: 1003, source: { kind: 'rising', factor: 2.2 } },
    ],
    searchedFor: {
      query: 'gasgrill',
      picks: [
        { key: 1002, source: { kind: 'query', chosen: 51, share: 0.27 } },
        { key: 1003, source: { kind: 'query', chosen: 22, share: 0.12 } },
      ],
    },
  },
  1013: {
    goesWith: [
      { key: 1015, source: { kind: 'pair', orders: 34, share: 0.21 } },
      { key: 1016, source: { kind: 'pair', orders: 22, share: 0.14 } },
      { key: 1018, source: { kind: 'graph', from: 'Frying Pans go with Food Thermometers' } },
    ],
    flags: [],
    trendingInCategory: [{ key: 1014, source: { kind: 'rising', factor: 1.6 } }],
  },
  1008: {
    goesWith: [
      { key: 1009, source: { kind: 'graph', from: 'Grill Accessories go with Grill Accessories' } },
      { key: 1007, source: { kind: 'popular', category: 'Grill Accessories' } },
      { key: 1011, source: { kind: 'popular', category: 'Grill Accessories' } },
    ],
    flags: [
      { key: 1008, text: 'Out of stock since 12 Nov and chosen from Goes with 40 times this week. The rail sends people to a product they cannot buy.', action: 'Leave out what is out of stock' },
    ],
    trendingInCategory: [],
  },
};

/** The category graph: which categories go with which, learned or proposed. */
export interface CategoryEdge {
  from: string;
  to: string;
  source: { kind: 'learned'; orders: number } | { kind: 'proposed' } | { kind: 'accepted' };
  why?: string;
}

export const GRAPH: CategoryEdge[] = [
  { from: 'Grills', to: 'Grill Covers', source: { kind: 'learned', orders: 412 } },
  { from: 'Grills', to: 'Grill Fuel', source: { kind: 'learned', orders: 330 } },
  { from: 'Grills', to: 'Grill Accessories', source: { kind: 'learned', orders: 276 } },
  { from: 'Grills', to: 'Food Thermometers', source: { kind: 'accepted' } },
  { from: 'Frying Pans', to: 'Kitchen Knives', source: { kind: 'learned', orders: 58 } },
  { from: 'Frying Pans', to: 'Food Thermometers', source: { kind: 'accepted' } },
  { from: 'Kitchen Knives', to: 'Cutting Boards', source: { kind: 'proposed' }, why: 'A knife is used on a board; only 9 orders hold both, under the 25 a learned pair needs.' },
  { from: 'Kitchen Knives', to: 'Knife Sharpeners', source: { kind: 'proposed' }, why: 'A whetstone keeps a knife; the shop files sharpeners under Kitchen Knives, so the graph cannot see the pair.' },
  { from: 'Grill Covers', to: 'Grill Accessories', source: { kind: 'proposed' }, why: 'Someone buying a cover already has a grill, so the cover page should lead to accessories. The orders pair covers with grills, bought on the same day.' },
];

/** Observr's map of the shop's own categories to Google's taxonomy, when the shop's are its own. */
export const MAPPING = [
  { shop: 'Grill & BBQ', google: 'Home & Garden > Lawn & Garden > Outdoor Living > Outdoor Cooking > Grills', state: 'accepted' },
  { shop: 'Grilltilbehør', google: '… > Outdoor Cooking > Grill Accessories', state: 'accepted' },
  { shop: 'Knivsliping', google: 'Home & Garden > Kitchen & Dining > Kitchen Tools & Utensils > Knife Sharpeners', state: 'proposed' },
];

export const TRENDING_CATEGORIES = [
  { name: 'Grills', week: [22, 25, 31, 30, 41, 52, 61], factor: 2.6 },
  { name: 'Grill Covers', week: [6, 7, 7, 9, 12, 15, 18], factor: 2.1 },
  { name: 'Grill Fuel', week: [9, 8, 11, 12, 14, 17, 19], factor: 1.8 },
  { name: 'Food Thermometers', week: [4, 5, 4, 6, 6, 8, 9], factor: 1.4 },
];

/** What the visitor on the product page is, and so what the rails can know. */
export type Visitor = 'none' | 'session' | 'subject';
