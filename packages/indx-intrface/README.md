# @indxsearch/intrface

Search interfaces for [Indx](https://github.com/indxSearch/Indx): search as you type with typo tolerance,
filters whose counts follow every keystroke, and the first page rendered on the server, in components that
take your own look.

## Features

- **Search as you type**: every keystroke searches, typos included, and the facet counts follow
- **Filters**: values, ranges with histograms, buckets, a histogram that zooms, distance from a place,
  category menus with a breadcrumb
- **Results**: highlights and snippets of the words found, numbered pages or Load more, typed records
- **Your look or Indx's**: a neutral look that takes your page's font and theme, Indx's own at
  `@indxsearch/intrface/indx`, or hooks to draw your own
- **Server rendering**: the first search in Next.js, Remix or any server with one call
- **Several kinds of records** in one search field, each in its own section
- **Search or ask**, an assistant over your records, and **agents** that operate the page
- **The search in the address**: Back, reload and links keep it
- **Statistics**: searches and clicks counted in your dataset's statistics in Indx

## Compatibility

| Needs | Version |
|---|---|
| Indx server | 2.0 or later |
| React and React DOM | 19, for the components and hooks (`@indxsearch/intrface/core` needs no React) |
| Node.js | `^20.19.0 \|\| >=22.12.0` |

## Installation

```bash
npm install @indxsearch/intrface
```

That is all the main entry needs: its components draw in a neutral look that takes your page's font and
theme (shadcn's variables when they are there). The types for Indx come with it, as `@indxsearch/types`.

For Indx's own look, `@indxsearch/intrface/indx`, add the design system and the icons:

```bash
npm install @indxsearch/intrface @indxsearch/systm @indxsearch/pixl
```

**Licences.** intrface, its types and systm are Apache-2.0, the pixl icons MIT: use them, change them and
style them as your own, in commercial work too. The Indx name and marks stay Indx's; see the repository's
TRADEMARKS.md.

## Quick Start

### 1. Set Up Environment Variables

intrface talks to your own Indx server. Run one on your machine ([Indx on GitHub](https://github.com/indxSearch/Indx)),
and create a `.env.local` file in your project root:

```bash
VITE_INDX_URL=https://localhost:5001
VITE_INDX_TOKEN=your-search-key
```

In production, the URL is where you host your Indx server.

The token is an API key from the Indx console (Account → API keys). **Create it with the access level "Search only"**, limited to the team and the datasets this front-end searches. The key is sent from the browser, so anyone can read it; a Search key can search those datasets and nothing else, which is exactly what `SearchProvider` needs. Never use a Read or Full access key in a front-end. It would let anyone who opens the browser's network tab export or change your data.

> Only the server URL and token come from the environment. Your **team** and **dataset** identify *what* you're searching, so they're passed directly as props on `SearchProvider` (shown below), not as env vars.

**Security Notes:**
- The key is visible to every visitor. Use a **Search only** key, limited to the datasets the page searches. Search keys need Indx server with API key access levels.
- If a key with more access ever shipped in a page, revoke it in the console (Account → API keys); it stays valid until revoked or expired.
- Never commit `.env.local` to version control.

### 2. Import Styles

Import the CSS file in your app entry point:

```typescript
import '@indxsearch/intrface/styles.css';
```

### 3. Basic Implementation

```typescript
import { SearchProvider, SearchInput, SearchResults } from '@indxsearch/intrface';

export default function SearchPage() {
  return (
    <SearchProvider
      url={import.meta.env.VITE_INDX_URL}
      preAuthenticatedToken={import.meta.env.VITE_INDX_TOKEN}
      team="my-team"
      dataset="products"
    >
      <SearchInput />

      <SearchResults
        fields={['name', 'description', 'category']}
        resultsPerPage={10}
      >
        {(item) => (
          <div>
            <h3>{item.name}</h3>
            <p>{item.description}</p>
          </div>
        )}
      </SearchResults>
    </SearchProvider>
  );
}
```

**Using different datasets on different pages:**

```typescript
// products page
<SearchProvider url={url} preAuthenticatedToken={token} team="my-team" dataset="products">
  {/* ... */}
</SearchProvider>

// articles page
<SearchProvider url={url} preAuthenticatedToken={token} team="my-team" dataset="articles">
  {/* ... */}
</SearchProvider>
```

## Authentication

Authentication uses a **pre-issued bearer token**. Create and monitor tokens on the Indx Dashboard, then provide the token to `SearchProvider`.

**Environment setup:**
```bash
VITE_INDX_URL=https://localhost:5001
VITE_INDX_TOKEN=your-search-key
```

**Usage:**
```typescript
<SearchProvider
  url={import.meta.env.VITE_INDX_URL}
  preAuthenticatedToken={import.meta.env.VITE_INDX_TOKEN}
  team="my-team"
  dataset="products"
>
  {/* Your search UI */}
</SearchProvider>
```

**Security best practices:**
- Create a read-only / scoped search token for client-side use
- Store the token in environment variables (`.env.local`); never commit it
- Use secure HTTPS connections in production
- The token is exposed in the browser, so scope it to search only

## Error Handling

The library includes comprehensive error handling with helpful console messages:

### Automatic Error Detection

The SearchProvider automatically validates:
- ✅ Authentication (bearer token)
- ✅ Dataset existence and status
- ✅ Dataset readiness (indexing complete)
- ✅ Empty dataset warnings
- ✅ Network connectivity

All errors include:
- Clear error messages
- Specific problem identification
- Actionable fix suggestions
- Example commands to resolve issues

### Error Boundary (Optional)

Wrap your search interface with `SearchErrorBoundary` for graceful error handling:

```typescript
import { SearchErrorBoundary, SearchProvider } from '@indxsearch/intrface';

<SearchErrorBoundary>
  <SearchProvider url={url} preAuthenticatedToken={token} team={team} dataset={dataset}>
    {/* Your search UI */}
  </SearchProvider>
</SearchErrorBoundary>
```

**Custom error UI:**
```typescript
<SearchErrorBoundary
  fallback={(error, reset) => (
    <div>
      <h2>Search Error</h2>
      <p>{error.message}</p>
      <button onClick={reset}>Try Again</button>
    </div>
  )}
>
  <SearchProvider url={url} preAuthenticatedToken={token} team={team} dataset={dataset}>
    {children}
  </SearchProvider>
</SearchErrorBoundary>
```

### Console Error Messages

All errors show in the browser console with emoji indicators:
- ✅ = Success
- 🔍 = Checking something
- ⚠️ = Warning (non-critical)
- ❌ = Error (needs fixing)
- 💡 = Helpful suggestion

**Example:**
```
[Auth] ❌ Dataset "products" not found (404)
[Auth] 💡 Available datasets can be checked with: curl -X GET ...
[Auth] 💡 Make sure you spelled the dataset name correctly
```

## Adding Filters

### Value Filters (Exact Match)

```typescript
import { ValueFilterPanel } from '@indxsearch/intrface';

<SearchProvider {...authProps}>
  <SearchInput />

  {/* Simple checkbox list */}
  <ValueFilterPanel
    field="category"
    label="Category"
  />

  {/* Button-style filters */}
  <ValueFilterPanel
    field="brand"
    label="Brand"
    control="button"
    layout="grid"
  />

  <SearchResults {...resultsProps}>
    {renderItem}
  </SearchResults>
</SearchProvider>
```

### Range Filters (Numeric)

```typescript
import { RangeFilterPanel } from '@indxsearch/intrface';

<RangeFilterPanel
  field="price"
  label="Price Range"
  expectedMin={0}
  expectedMax={1000}
/>
```

### Bucket Filters (Numeric, grouped)

Groups a numeric field into ranges the user can tick, several at once. Pick a bucket width, the lower edges, or spell the buckets out:

```typescript
import { BucketFilterPanel } from '@indxsearch/intrface';

<BucketFilterPanel field="speed" label="Speed" width={20} />              // 0-19, 20-39, ... over the field's range
<BucketFilterPanel field="speed" width={[1, 21, 41, 81, 181]} />         // 1-20, 21-40, 41-80, 81-180
<BucketFilterPanel field="price" buckets={[
  { label: 'Under 50', max: 49 },
  { label: '50 to 199', min: 50, max: 199 },
  { label: '200 and up', min: 200 },
]} />
```

Each bucket is a range filter. Selected buckets on one field are ORed, so ticking two widens the result; across fields they AND as usual. Counts are summed from the field's facet values, so the field must be facetable for counts to show (filterable is enough for the filter itself).

### Hierarchical Filters (Categories)

A category tree over one Filterable and Facetable field per level, from the top. Choosing a category
filters to it and opens its children; choosing it again goes back to its parent, and the other
categories at each level stay with their counts.

```tsx
<HierarchicalFilterPanel label="Category" fields={['category.lvl0', 'category.lvl1', 'category.lvl2']} />
```

A level may hold its own name ("Shoes") or the whole path ("Clothing > Shoes"); for the second, set
`separator=" > "` and the menu shows the last part. `limit` (10), `sortBy` (`'count'` or `'name'`)
and `showCount` work as on `ValueFilterPanel`. Without React: `search.setHierarchy(fields, path)`
from `@indxsearch/intrface/core`.

### Breadcrumb

Where the visitor is in the category tree, over the results: "All / Clothing / Shoes", each step a way
back up to it, the first clearing the category.

```tsx
import { Breadcrumb } from '@indxsearch/intrface';

<Breadcrumb fields={['category.lvl0', 'category.lvl1', 'category.lvl2']} />
```

Give it the same `fields` as the menu. It follows the menu, the address and an agent alike, and works
without a menu on the page. It is hidden while nothing is chosen; `showEmpty` keeps the first step in
place. `rootLabel` names the first step ("All"), and `separator` works as on the menu. `useBreadcrumb`
gives the steps for a trail of your own.

### Histogram Filters (Numbers by Level)

Rows of bars over a Number field, each with its count. A click on a bar filters to it and opens it into
finer bars: years by fifty, then by five, then one by one.

```tsx
import { HistogramFilterPanel } from '@indxsearch/intrface';

<HistogramFilterPanel field="year" label="Year" order="descending" />
<HistogramFilterPanel field="price" label="Price" unit={10} format={v => `${v} kr`} />
```

`most` sets how many bars a level shows (10), `unit` the smallest step, and `showInputs` the from and to
boxes under the bars. The filter is an ordinary range filter. The counts come from the field's values, so
a field with very many distinct numbers (prices to the cent, timestamps) counts only the values the server
returns.

### Near Filters (Distance from a Place)

Records within a distance of a point: the visitor's own location ("Near me", asked for only on a click)
or places you offer.

```tsx
import { NearFilterPanel, useDistance, formatDistance } from '@indxsearch/intrface';

<NearFilterPanel
  field="location"
  label="Near"
  distances={[1, 5, 25]}
  places={[{ label: 'Oslo S', latitude: 59.911, longitude: 10.753 }]}
/>
```

The field is an object holding `latitude` and `longitude`, both Filterable. The panel draws the circle with
the page's results as dots; `outline` adds water and place names under it. In a result,
`useDistance(result, 'location')` gives the distance from the chosen point in kilometres, and
`formatDistance` writes it ("850 m", "3.2 km").

### Filters from the Dataset

```typescript
import { AutoFilters } from '@indxsearch/intrface/indx';   // a composition, in Indx's look

<AutoFilters />
<AutoFilters fields={['category', 'brand', 'price']} labels={{ price: 'Price (NOK)' }} hierarchy={['lvl0', 'lvl1']} />
```

A filter panel for every field the dataset can filter and count, chosen from the dataset itself: a list of values for text, a range for numbers, a list for a number with a few values (a rating, a year group), a switch for true and false, and the category menu for the level fields in `hierarchy`. A field with one value, or text with more than 200 values (an id, a title), is left out. The panels follow the dataset's field order and take their names from the field names (`base_total` reads "Base total"), unless `fields` and `labels` say otherwise; `exclude` leaves fields out, `kinds` overrides a panel, and `render` puts a panel of your own in place of one.

Where the dataset's owner has set its filters in the console (Filters: names, order, panels, what is shown), `AutoFilters` shows those, read from `GET .../filter-setup` with the same key the page searches with; a page's own `fields` still wins, and its `labels`, `kinds` and `exclude` apply on top. Otherwise the panels are planned from the whole dataset at the start, never from the last search, so a search that comes back without facets (a heavy typo, a field searched by pattern alone) keeps them, showing the dataset's values without counts. Not using intrface's panels? `planFilters` in `@indxsearch/intrface/core` gives the same plan as plain data, and `fieldLabel` the names.

### Active Filters Display

```typescript
import { ActiveFiltersPanel } from '@indxsearch/intrface';

<ActiveFiltersPanel />
<ActiveFiltersPanel layout="row" labels={{ type1: 'Type' }} />
```

A chip for every filter in use, each one taking itself away, and Clear all. A chip names the field as its filter panel does (the panel's `label`), a bucket by its name ("Under 50") and a toggle by the field alone ("In stock"); `labels` names a field no panel shows, and wins over the panel's. `layout="row"` gives the chips alone, for a row above the results, without the panel and its title. Without React, the names are in `state.filterDescriptions`, which each panel fills through `describeFilter`.

### Numbered Pages

```typescript
import { SearchPagination, SearchResults } from '@indxsearch/intrface';

<SearchProvider maxResults={20} /* ... */>
  <SearchResults resultsPerPage={20} loadMore={false}>{/* ... */}</SearchResults>
  <SearchPagination onPageChange={() => window.scrollTo({ top: 0 })} />
</SearchProvider>
```

Each page is a search for its own records, starting where the pages before it end; the count and the facets stay as they are. The page size is the provider's `maxResults`; keep `resultsPerPage` the same and turn off Load more. A new query, filter or sort goes back to the first page. A search ranks at most 5,000 records, so the pages stop there and the last one says so when the count is larger. Without React, the same is `setPage(n)` and `pageCount(state)` in `@indxsearch/intrface/core`.

Let the visitor choose how many results a page holds:

```typescript
import { SearchPerPage } from '@indxsearch/intrface';

<SearchPerPage options={[10, 20, 50]} />
```

A choice searches again from the first page. `SearchResults` with `loadMore={false}` shows a page at the chosen size, and with `routing` the address keeps it as `per=20`, unless it is the provider's own `maxResults`, which is always offered. Without React, it is `setSearchSettings({ maxNumberOfRecordsToReturn: 20 })`, and `state.pageSize` holds the choice.

### The Search in the Address

```typescript
<SearchProvider routing /* ... */>
```

With `routing`, the search lives in the page's address: the text, the filters, the order and the page. Back and Forward step through what the visitor searched, a reload keeps their place, and a link opens the same search. The address reads as what it is:

```
/shop?q=running+shoes&f.brand=Nike&f.brand=Asics&r.price=50..150&sort=-rating&page=2&per=48
```

`f.` is a value filter, once per value; `r.` a range and `b.` a bucket, written `min..max`; `sort` is the field, with `-` in front for descending. `per` is a page size the visitor chose. Your page's own parameters stay as they are. Choosing a filter, an order or a page is a step Back returns to; typing is one step, not one per letter.

`routing={{ prefix: 's1.' }}` keeps two searches on one page apart, and `routing={{ history: 'replace' }}` updates the address without adding steps, so Back leaves the page.

With a router of your own (Next.js, Vue Router), use the parts instead: `routeOf(state)` and `routeToParams(route)` to write the address, `routeFromParams(params)` and the search's `applyRoute(route)` to read it.

### Rendering on the Server

`loadSearchState` runs the search a page's address asks for on the server, and `SearchProvider`'s
`serverState` starts from its answer. The page arrives with its results, filters and counts, which is
what search engines read and what the visitor sees first, and the browser asks for nothing until the
visitor changes something.

In the Next.js App Router:

```tsx
// app/page.tsx, a server component
import { loadSearchState, routeFromParams } from '@indxsearch/intrface/core';
import { FilmSearch } from './FilmSearch';
import { search } from './search';   // { url, preAuthenticatedToken, team, dataset, allowEmptySearch }, shared with the page

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams))
    for (const v of [value ?? []].flat()) params.append(key, v);
  const serverState = await loadSearchState({ ...search, route: routeFromParams(params), highlight: true });
  return <FilmSearch serverState={serverState} />;
}
```

```tsx
// app/FilmSearch.tsx
'use client';
import { SearchProvider, SearchInput, SearchResults, type SearchServerState } from '@indxsearch/intrface';
import { search } from './search';

export function FilmSearch({ serverState }: { serverState: SearchServerState }) {
  return (
    <SearchProvider {...search} serverState={serverState} routing>
      <SearchInput />
      <SearchResults fields={['title']}>{film => <h3>{film.title}</h3>}</SearchResults>
    </SearchProvider>
  );
}
```

`loadSearchState` takes the provider's options, plus `route` (the search to run), `highlight` (when the
page shows Highlights) and `timeoutMs` (10 000). It needs no React and no browser, so it runs in Remix,
Astro, Express or a worker as well. It rejects when the dataset cannot be opened or the search fails, so
the page can answer as it would to any failed call. [`examples/next-films`](https://github.com/indxSearch/intrface/tree/main/examples/next-films)
is a whole page.

### Highlights and Snippets

```tsx
import { Highlight, Snippet } from '@indxsearch/intrface';

<SearchResults fields={['title', 'description']}>
  {(item, { result }) => (
    <>
      <h3><Highlight result={result} field="title" /></h3>
      <p><Snippet result={result} field="description" words={30} /></p>
    </>
  )}
</SearchResults>
```

`Highlight` shows a field with the search's words marked: each a `<mark data-slot="highlight">`, where a
word was found whole or as the start of a longer word. `Snippet` shows a short window of a long field,
where the words sit closest together, with "…" where it is cut. A page with either asks the server for
the positions; a page with neither asks for nothing. Words found through a typo, a synonym or as part of a
compound are not marked yet.

### Typed Results

`SearchResults` takes the shape of your records, so the template gets your type:

```tsx
interface Film { title: string; year?: number; genres?: string[] }

<SearchResults<Film> fields={['title', 'year', 'genres']}>
  {film => <h3>{film.title} ({film.year})</h3>}
</SearchResults>
```

The type is your word for what the dataset holds; nothing checks it at runtime.

### Several Kinds of Records: SearchSections

One search field over products, guides and stores, each in its own section with its own count, in one
request.

```tsx
import { SearchSections, SearchSection } from '@indxsearch/intrface';

<SearchProvider /* ... */>
  <SearchInput />
  <SearchSections empty={<p>Nothing found.</p>}>
    <SearchSection name="products" heading="Products" filter='type = "product"' rows={4} seeAll="/products">
      {result => <ProductRow product={result.document} />}
    </SearchSection>
    <SearchSection name="guides" heading="Guides" filter='type = "guide"' layout="grid">
      {result => <GuideCard guide={result.document} />}
    </SearchSection>
  </SearchSections>
</SearchProvider>
```

A section is a filter expression over the dataset; `countFilter` counts by another (list what is in
stock, count it all). `layout` is `rows`, `grid` or `chips`; `seeAll` a link or a function, shown when the
section holds more than it lists. A section with nothing to show leaves, unless `emptyText` or `fallback`
(the closest records) keeps it.

## Full Example with Filters

```typescript
import {
  SearchProvider,
  SearchInput,
  SearchResults,
  ValueFilterPanel,
  RangeFilterPanel,
  ActiveFiltersPanel,
  SortByPanel,
} from '@indxsearch/intrface';

export default function AdvancedSearch() {
  return (
    <SearchProvider
      url={import.meta.env.VITE_INDX_URL}
      preAuthenticatedToken={import.meta.env.VITE_INDX_TOKEN}
      team="my-team"
      dataset="products"
      allowEmptySearch={true}
      enableFacets={true}
      maxResults={20}
    >
      <div style={{ display: 'flex', gap: '2rem' }}>
        {/* Sidebar with filters */}
        <aside style={{ width: '250px' }}>
          <ActiveFiltersPanel />
          <SortByPanel control="radio" />
          <ValueFilterPanel field="category" label="Category" />
          <ValueFilterPanel field="brand" label="Brand" control="button" />
          <RangeFilterPanel field="price" label="Price" />
        </aside>

        {/* Main content */}
        <main style={{ flex: 1 }}>
          <SearchInput showFocus={true} />

          <SearchResults
            fields={['name', 'description', 'price', 'category', 'brand']}
            resultsPerPage={20}
          >
            {(item) => (
              <div style={{ padding: '1rem', borderBottom: '1px solid #eee' }}>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <div>
                  <strong>${item.price}</strong> • {item.category}
                </div>
              </div>
            )}
          </SearchResults>
        </main>
      </div>
    </SearchProvider>
  );
}
```

## Putting a page together: `SearchLayout`

`SearchLayout` arranges the parts for where your search lives, so you put a page together rather
than style one. Like every composition (`SearchLayout`, `SearchPage`, `SearchOrAsk`, `AskChat`,
`AutoFilters`) it is Indx's look and comes from `@indxsearch/intrface/indx`, which brings systm's
styles; on a page of your own, compose the neutral parts instead. Three recipes:

| Recipe | For | Shape |
|---|---|---|
| `component` (default) | a search inside another page | on a systm Base: the field in a header, the results under it, the filters column on the right |
| `page` | a search page of its own | no background: a title, the filters on the left, the field over the results |
| `micro` | a search box in a site's header | a small field; typing opens a panel under it with the top results and "See all" |

```tsx
<SearchProvider url={url} team={team} dataset={dataset} preAuthenticatedToken={token}>
  <SearchLayout
    filters={<>
      <ValueFilterPanel field="genres" label="Genres" />
      <SortByPanel startCollapsed />
    </>}
    above={<ActiveFiltersPanel layout="row" />}
    results={<SearchResults>{film => <h3>{film.title}</h3>}</SearchResults>} />
</SearchProvider>

// In your site's header:
<SearchLayout recipe="micro"
  results={<SearchResults resultsPerPage={5}>{film => film.title}</SearchResults>}
  onAllResults={query => router.push(`/search?q=${encodeURIComponent(query)}`)} />
```

Each area takes any content, so a part can be one of your own. `field` defaults to `SearchInput`,
`meta` goes beside it (a logo), `title` over a page, `above` between the field and the results (the
active filters, `AskOffer`). Sort is a panel among the filters, not a toolbar. Under 800px
(`narrowBelow`) the filters fold behind a Filters button.

Each recipe also draws the parts for its ground: filter panels as cards on a Base and as sections
between hairlines on a page, result rows lined up with the field. A page can set those itself
through CSS custom properties: `--filter-panel-background`, `--filter-panel-padding`,
`--filter-panel-radius`, `--filter-panel-gap`, `--filter-panel-divider`, `--result-row-padding`,
`--result-row-divider` and `--result-chip-background`.

## Search or ask

When the dataset has Search or ask switched on (Indx server 6.0), the field also answers questions
from the records. Two surfaces show the offer, each with one job: the **field's Ask**, a quiet
button wherever the dataset's mode allows asking, and **`AskOffer`**, a row above the results that
appears only when there is something to say (the sure offer, an early hint, or Thinking before a
proactive answer). Enter asks on the sure offer only; otherwise it searches.

```tsx
import { SearchInput, AskOffer, AskPanel, SearchResults, useSearchOrAsk } from '@indxsearch/intrface';

function SearchOrAskPage() {
  const sor = useSearchOrAsk();
  const [question, setQuestion] = useState<string | null>(null);
  return (
    <>
      <SearchInput askOffer="door" searchOrAsk={sor} onAsk={setQuestion} />
      <AskOffer searchOrAsk={sor} onAsk={setQuestion} />
      {question ? <AskPanel question={question} followUps /> : <SearchResults />}
    </>
  );
}
```

The sure offer says only what the judge read (`offerKind`): a question (`ask`), what was asked about
not being among the results (`notFound`), or, on a catalogue, a description to find matches for
(`describe`, "Explore"). The words are yours: `AskOffer`'s `words` is given what the row is about to
say (the kind and the judge's scores) and returns your line and button, for your language and voice.
What it leaves out keeps the English default.

```tsx
<AskOffer searchOrAsk={sor} onAsk={setQuestion}
  words={o => o.kind === 'describe' ? { action: 'Få hjelp av assistenten' } : o.row === 'ready' ? { action: 'Spør assistenten' } : undefined} />
```

`useSearchOrAsk` also gives the same as data (`door`, `offerRow`, `offerKind`, `enterAsks`) for a
page that draws its own offer. `QuickAnswer` is the old name of `AskOffer`, deprecated.

### The whole component: `SearchOrAsk`

`SearchOrAsk` (from `@indxsearch/intrface/indx`) puts it all together as a search component: the field with its quiet Ask, `AskOffer`
above the results, and beside them a column that two buttons switch between your filters and the
assistant. The list becomes what the assistant found, the wait after asking is handled, an empty
assistant offers questions to start from, and a narrow screen gets two buttons under the field.

```tsx
<SearchProvider url={url} team={team} dataset={dataset} preAuthenticatedToken={token} allowEmptySearch>
  <SearchOrAsk
    filters={<><ValueFilterPanel field="genres" label="Genres" /></>}
    renderResult={item => <h3>{item.title}</h3>}
    intro="Ask about a film, or describe what you would like to watch."
    examples={['Films about grief', 'Who directed Titanic?']} />
</SearchProvider>
```

`words` sets the offer's words and `labels` the component's own, `results` the rest of
SearchResults' props, and `restore` your page's own start, which Clear runs again after the
assistant put an order on.

### The whole page: `SearchPage`

`SearchPage` (from `@indxsearch/intrface/indx`) is Search or ask as a search page rather than a component: a title, your filters on the
left, and the field and the results on the right, with no background of its own. Asking switches the
page to ask mode: the field and the filters step aside, and the conversation takes the page's width
with the assistant's picks under it. Back to search returns the page with the question in the field.

```tsx
<SearchProvider url={url} team={team} dataset={dataset} preAuthenticatedToken={token} allowEmptySearch>
  <SearchPage
    title="Films"
    filters={<><ValueFilterPanel field="genres" label="Genres" /></>}
    renderResult={item => <h3>{item.title}</h3>}
    examples={['Films about grief', 'Who directed Titanic?']} />
</SearchProvider>
```

### A support chat: `AskChat`

For a help or docs site, where visitors ask for help rather than for a list (`AskChat`, from
`@indxsearch/intrface/indx`): a launcher in the page's
corner opens a chat window over it, and the page stays usable beside it. The answer cites the
articles it read (`onSourceClick` opens one in your page), and `actions` are your own ways on.

```tsx
<SearchProvider url={url} team={team} dataset="help-articles" preAuthenticatedToken={token}>
  <AskChat intro="Ask about your account or billing." examples={['Can I get a refund?']}
           actions={[{ label: 'Talk to a person', onClick: openSupport }]}
           onSourceClick={s => router.push(`/help/${s.key ?? s.documentKey}`)} />
</SearchProvider>
```

`contained` places it in a positioned box of yours instead of the window's corner; `open` and
`onOpenChange` let your page open it.

### The conversation on the page: `useAskFlow`

What happens around an answer is the same in every layout, and has details that are easy to get
wrong, so `useAskFlow` keeps it: asking turns the page to the answer; the page then waits for the
assistant (its answer, then your search with the filters it read, until the list has settled, so
the question's own longer list does not flash first); typing hands the field back to the search;
a proactive start leaves the page as the visitor has it; and Clear takes off an order the assistant
put on (with `restore`, your page's own start).

```tsx
const sor = useSearchOrAsk();
const flow = useAskFlow({ searchOrAsk: sor });

<SearchInput askOffer="door" {...flow.inputProps} />
{flow.offerShown && <AskOffer searchOrAsk={sor} onAsk={flow.ask} />}
{flow.question && <AskPanel key={flow.run} {...flow.panelProps} followUps />}
{flow.waiting ? <p>The assistant is searching…</p> : <SearchResults searchOrAsk={sor} />}
```

## Looks: neutral by default, Indx's own, or your own parts

The search field (`SearchInput`), the filter panels (`ValueFilterPanel`, `RangeFilterPanel`,
`BucketFilterPanel`, `HierarchicalFilterPanel`, `SortByPanel`, `ActiveFiltersPanel`) and the result list
(`SearchResults`, `SearchResult`, `SearchResultRow`, `SearchResultsSkeleton`, `SearchResultsMessage`,
`SearchPagination`, `SearchPerPage`) and Search or ask's answer and offer (`AskPanel`, `AskOffer`,
`QuickAnswer`) come in two looks with the same props and the same behaviour. The compositions
(`SearchLayout`, `SearchPage`, `AutoFilters`, `SearchOrAsk`, `AskChat`) are Indx's look by design: they
put the parts together on systm's surfaces, and a page of your own composes the parts instead. They,
and `FilterPanelSkeleton` and `SearchSettingsPanel`, come from `/indx` only: the main entry loads nothing
of systm, whose stylesheet sets `--radius`, `--spacing` and a font on `:root`, the very names a shadcn
or Tailwind page uses.

The neutral look follows shadcn's rules, so it matches a shadcn page and holds together without one:
the colour roles (`--background`, `--foreground`, `--primary`, `--secondary`, `--muted`, `--accent`,
`--popover`, `--destructive`, `--border`, `--input`, `--ring`, each with a `-foreground` where it
has one), a radius scale from `--radius`, controls 32px high, one focus ring, and dark mode by tone
under `.dark` or `[data-theme="dark"]`. The
answer's markdown is `markdownRenderer(classes)`, so a look of your own gives it its own class names.

- **Neutral, the default** (`@indxsearch/intrface`): takes your page's font and text colour, and its
  colours and radius from the CSS variables a shadcn theme sets (`--primary`, `--primary-foreground`,
  `--muted`, `--muted-foreground`, `--border`, `--input`, `--ring`, `--radius`). On a shadcn page it
  is in your theme with nothing to set up; elsewhere it is plain. Its styles sit in a cascade layer,
  `intrface`, so any style of yours wins over them. The variables are read as whole colours, as shadcn
  writes them since Tailwind v4; a project whose variables hold bare HSL numbers sets them as colours
  for intrface's sake, e.g. `--primary: hsl(var(--primary))` on the panel.
- **Indx's own look** (`@indxsearch/intrface/indx`): drawn with `@indxsearch/systm`, as on indx.co.

```tsx
import { SearchInput, SearchResults, ValueFilterPanel, SearchPagination } from '@indxsearch/intrface';        // neutral
import { SearchInput, SearchResults, ValueFilterPanel, SearchPagination } from '@indxsearch/intrface/indx';   // Indx's look
```

**Your own parts** (`@indxsearch/intrface/parts`): the facet list unstyled, over a UI SDK primitive.
`useFacetList` says what to list; the parts draw it, each one element with a `data-slot`
(`facet-list`, `facet-list-item`, `facet-list-control`, `facet-list-count`, `facet-list-more`, ...)
and its state as data attributes (`data-selected`, `data-disabled`, `data-empty`), so you style them
with your own classes or Tailwind, or render them through your own components with `render`. A
click ticks a value as intrface's own panel does, and an agent sees the list through UI SDK's bridge.

```tsx
import { useFacetList, FacetList, FacetListItems, FacetListItem, FacetListControl, FacetListCount, FacetListMore } from '@indxsearch/intrface/parts';

function Genres() {
  const model = useFacetList({ field: 'genre' });
  if (model.status !== 'list') return null;
  return (
    <FacetList model={model}>
      <FacetListItems className="flex flex-col gap-1">{item => (
        <FacetListItem value={item.value} className="flex justify-between data-disabled:opacity-50">
          <label className="flex gap-2"><FacetListControl className="size-4 rounded border aria-checked:bg-primary" /> {item.value}</label>
          <FacetListCount className="text-muted-foreground" />
        </FacetListItem>
      )}</FacetListItems>
      <FacetListMore className="text-sm underline" />
    </FacetList>
  );
}
```

### With shadcn/ui

intrface ships no shadcn components; your project has its own, and they draw the facet list. Inside
`FacetList`, each value from `FacetListItems` (or `useFacetListItem()`) carries `selected`,
`disabled`, `count` and `toggle`, and `useFacetListModel()` gives the list's `more`, `showMore` and
search field. intrface keeps the search behaviour, the counts and what an agent can do; your
components only draw. The same code works whether your shadcn `Checkbox` is Base UI's (the default for
new projects) or Radix's, and intrface's tests run it against both.

```tsx
import { useFacetList, FacetList, FacetListItems, FacetListItem, useFacetListModel } from '@indxsearch/intrface/parts';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

function ShowMore() {
  const list = useFacetListModel();
  return list.more > 0 ? <Button variant="link" size="sm" onClick={list.showMore}>Show {list.more} more</Button> : null;
}

export function GenreFacet() {
  const model = useFacetList({ field: 'genre', limit: 8 });
  if (model.status !== 'list') return null;
  return (
    <FacetList model={model} aria-label="Genre" className="flex flex-col gap-2">
      <FacetListItems className="flex flex-col gap-2">{v => (
        <FacetListItem value={v.value} className="flex items-center gap-2">
          <Checkbox id={`genre-${v.value}`} checked={v.selected} disabled={v.disabled} onCheckedChange={v.toggle} />
          <Label htmlFor={`genre-${v.value}`} className="flex-1">{v.value}</Label>
          <span className="text-xs text-muted-foreground tabular-nums">{v.count}</span>
        </FacetListItem>
      )}</FacetListItems>
      <ShowMore />
    </FacetList>
  );
}
```

`useFacetList` returns other states too (`loading`, `misconfigured`, `toggle` for a boolean field):
draw shadcn's `Skeleton` for `loading`, and its `Switch` with `checked={model.on}` and
`onCheckedChange={model.flip}` for `toggle`. For a field with many values, `model.search.shown`
says to show a search field: shadcn's `Input` with `value={model.search.text}` and
`onChange={e => model.search.setText(e.target.value)}`.

**The sort menu and the active filters as parts**, the same way: `useSortChoice` with `SortChoice`,
`SortChoiceSelect` (the platform's select) or `SortChoiceRadios` and `SortChoiceRadio` (a radio group,
one tab stop, the arrows choosing); `useActiveFilters` with `ActiveFilters`, `ActiveFiltersChips`,
`ActiveFiltersChip` and `ActiveFiltersClear`. With shadcn, draw the sort as its `Select` from
`useSortChoiceModel()` (`value`, `choices`, `choose`) and the chips as its `Badge` or `Button` from
each chip's `text` and `remove`. Every one of these parts is visible to an agent by itself, with no
`Agent*` wrapper.

**The field, the list and the pages** are hooks over plain elements, each with a `data-slot`
(`search-input`, `search-result`, `search-result-index`, `search-results-idle`, ...): `useSearchInput`
(the text, Search or ask's chip, the status, Clear), `useSearchResults` (the rows with their documents
and `select`, Load more, the assistant's picks), `useSearchPages` and `useSearchPageSize`. The neutral
pages are UI SDK's `Pagination`, the field's filters open in UI SDK's `Popover`.

**The range and the buckets** have no parts of their own. `useRangeFilter` gives the slider's values on
its step grid, `onChange` and `onCommit`, the Min and Max boxes and the histogram's bars; the neutral
look draws it with UI SDK's `Slider` (two named thumbs, one step apart), and shadcn's `Slider` takes the
same values. `useBucketFilter` gives each bucket's label, count, tick and `toggle`, which the facet
list's parts draw as they draw values.

## Your own UI in React: `@indxsearch/intrface/react`

A page that draws its own field, filters and results needs the search but none of intrface's
components. `@indxsearch/intrface/react` has `SearchProvider`, `useSearch`, `useSearchOrAsk`,
`useAsk`, `useAskFlow`, `useFacetList`, the bindings and the rest of the hooks, and nothing that draws: no
components, no CSS and no `@indxsearch/systm`, so no styles reach your page.

```tsx
import { SearchProvider, useSearchTextBinding, useResultsBinding } from '@indxsearch/intrface/react';
```

The main entry has all of it as well, beside the components, and brings systm's styles with them.
The two are one search: a page may take its provider from one and a component from the other.

## Without React: `@indxsearch/intrface/core`

The search itself is not tied to React. `createSearch` holds the text, the filters, the order and
the results, sends the searches and drops the answers that came too late. `SearchProvider` is a thin
layer over it, and a Vue, Svelte or plain-page integration is the same: subscribe, render the
snapshot, call the actions. This entry imports no React and no styles.

```ts
import { createSearch } from '@indxsearch/intrface/core';

const search = createSearch({
  url: 'https://localhost:5001',
  team: 'your-team',
  dataset: 'products',
  preAuthenticatedToken: token,
});

search.subscribe(() => {
  const { state, isFetchingInitial } = search.getSnapshot();
  render(state.results, state.facets, isFetchingInitial);
});
search.start();

input.addEventListener('input', e => search.setQuery((e.target as HTMLInputElement).value));
search.toggleFilter('category', 'shoes');
search.setSort('price', true);
```

`connectRouting(search)` keeps the search in the page's address (see [The Search in the Address](#the-search-in-the-address)); call it before `start()`, so the first search is the address's.

The snapshot is the same object until something changes, so it works with any store that compares
by reference (`useSyncExternalStore`, Svelte's `readable`, Vue's `shallowRef`). A search goes once
the current tick is over, so changes made together are all in it.

## For AI agents: `@indxsearch/intrface/agent`

*Experimental.* AI agents are starting to search and shop on sites: a site's own assistant, or the
visitor's agent in the browser. `@indxsearch/intrface/agent` makes your search page one they can
read and operate as data rather than by clicking through screenshots. It is built on
[UI SDK](https://ui-sdk.dev/)'s agent bridge, which is in beta. npm installs UI SDK with intrface; a
project that has it already keeps its own version, 0.1.0-beta.17 or a later 0.1.

Wrap the page in `SearchAgent`, and each part you want agents to see in its `Agent…` wrapper. The
parts keep their look; an agent sees each by its label, with its value, its items and what it may
do, and changes it the way a person does, so your statistics and Search or ask see the same page.

```tsx
import { SearchAgent, AgentSearchText, AgentFacet, AgentSort, AgentResults } from '@indxsearch/intrface/agent';

<SearchProvider url={url} team={team} dataset={dataset} preAuthenticatedToken={token}>
  <SearchAgent browser={{ allow: () => true }}>
    <AgentSearchText><SearchInput /></AgentSearchText>
    <AgentFacet field="genres" label="Genres"><ValueFilterPanel field="genres" /></AgentFacet>
    <AgentSort><SortByPanel /></AgentSort>
    <AgentResults title={doc => doc.title}>
      <SearchResults>{item => <h3>{item.title}</h3>}</SearchResults>
    </AgentResults>
  </SearchAgent>
</SearchProvider>
```

- **The parts:** `AgentSearchText` (the search text), `AgentFacet` (a value facet's values with
  their counts, ticked one by one as a person ticks them), `AgentRange` (a numeric range),
  `AgentSort` (the order) and `AgentResults` (the results by name; a pick is reported as a click).
- **Your own assistant:** `useSearchAgent()` gives the bridge. `snapshot()` reads the page,
  `act({ steps })` runs steps, and both are tools to hand a model.
- **The visitor's browser agent:** `browser={{ allow }}` hands the tools to it over WebMCP, where
  the browser has it. Its `allow` decides each step that agent asks for.
- **Your rules:** `allow` on `SearchAgent` refuses or confirms any step, such as letting an agent
  search but not filter.
- **Counted apart:** `<SearchAgent mark>` sends the searches an agent's changes cause with
  `actor=agent`, so the statistics count agents' searches beside the totals. Off by default.

**Your own components:** for a page built from components of its own (UI SDK's, Base UI's,
Radix's), the bindings give each control the search as a `value`, an `onValueChange` and `items`:
`useSearchTextBinding()`, `useFacetBinding(field)`, `useRangeBinding(field)`, `useSortBinding()` and
`useResultsBinding(title)`, from the main entry or from `@indxsearch/intrface/react`. UI SDK's own components are visible to agents
already, so with them `SearchAgent` is all the page needs:

```tsx
const text = useSearchTextBinding();
const brand = useFacetBinding('brand');

<Input aria-label="Search" value={text.value} onValueChange={text.onValueChange} />
<CheckboxGroup aria-label="Brand" value={brand.value} onValueChange={brand.onValueChange}>
  {brand.items.map(i => <label key={i.value}><Checkbox value={i.value} />{i.label}</label>)}
</CheckboxGroup>
```

A page that does not import `@indxsearch/intrface/agent` loads none of this, and UI SDK stays an
optional dependency.

## Search statistics

The dataset's **Statistics** tab shows what people search for, what they find nothing for, and what they choose. The page takes part in two ways:

- **Searches** are counted by the server. `SearchProvider` sends a session id for the page load with every search, so a visitor typing "oslo" counts as one search for "oslo", not four. There is nothing to set up.
- **Clicks** have to come from the page, because only the page knows which result was opened. Call `select()` from that click:

```tsx
<SearchResults fields={['name', 'price']}>
  {(item, { select }) => (
    <a href={`/products/${item.id}`} onClick={() => select()}>
      {item.name}
    </a>
  )}
</SearchResults>
```

`select()` sends the result's position and the id of the search it came from. Outside `SearchResults`, use `selectResult(result)` from `useSearch()` with any entry of `state.results`. It never throws: if statistics are switched off on the server, the click is simply not recorded.

The session id lives only in memory for the page load. It identifies no one and sets no cookie.

Two optional `SearchProvider` props shape what the statistics see:

- `source` names this search surface, when a dataset has more than one: `source="header"`, `source="app"`. The searches are counted as usual and stored with the name.
- `count={false}` keeps a page's searches and clicks out of the statistics - a test page, an internal tool. They are stored, not counted.

## API Reference

### SearchProvider Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `url` | `string` | ✅ | - | INDX server URL |
| `preAuthenticatedToken` | `string` | ✅ | - | Bearer token created on the Indx Dashboard |
| `team` | `string` | ✅ | - | Team that owns the dataset, scoping requests to `/api/teams/{team}/datasets/{dataset}/…` |
| `dataset` | `string` | ✅ | - | Dataset name |
| `allowEmptySearch` | `boolean` | ❌ | `false` | Show results without query |
| `enableFacets` | `boolean` | ❌ | `true` | Enable faceted search |
| `maxResults` | `number` | ❌ | `10` | Max results per search |
| `facetTiming` | `'inFlight' \| 'debounce'` | ❌ | `'inFlight'` | How the facet counts follow typing. `inFlight`: one counts-only search always on its way, the next sent as soon as it lands, so the counts move with the typing. `debounce`: one search with facets once typing pauses |
| `facetDebounceDelayMillis` | `number` | ❌ | `500` | The pause before the facet search with `facetTiming="debounce"`, and the range sliders' delay (ms) |
| `mode` | `SearchMode` | ❌ | the dataset's | `EditDistance` (typo-tolerant, the default), `Exact` (every word as written) or `Bm25f` (ranking alone, no word lookup) |
| `defaultSort` | `{ field, ascending }` | ❌ | - | The page's own order within relevance: the field breaks ties until the visitor picks a sort |
| `serverState` | `SearchServerState` | ❌ | - | The first search, run on the server by `loadSearchState` |
| `match` | `MatchSetup` | ❌ | `{}` | What counts as a hit: `tolerance`, `rungs`, the word being typed. A member left out is the server's default |
| `candidates` | `CandidateSetup` | ❌ | `{}` | Who comes in: `candidatesPerRow`, `maxCandidates`, `fallback` |
| `ranking` | `RankingProxy` | ❌ | `{}` | The order: the blend, field weights and boosts, `boosts`, `buries` |
| `enableDebugLogs` | `boolean` | ❌ | `false` | Enable detailed console logging |
| `source` | `string` | ❌ | - | Names this search surface in the statistics (`"header"`, `"app"`); counted as usual. See [Search statistics](#search-statistics) |
| `count` | `boolean` | ❌ | `true` | `false` keeps this page's searches and clicks out of the statistics (stored, not counted) |
| `routing` | `boolean \| { prefix?: string; history?: 'push' \| 'replace' }` | ❌ | - | Keeps the query, filters, order and page in the page's address. See [The Search in the Address](#the-search-in-the-address) |

### SearchInput Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `showClear` | `boolean` | `true` | Show clear button |
| `showFocus` | `boolean` | `false` | Show focus ring |
| `inputSize` | `'micro' \| 'default'` | `'default'` | Input size |
| `onAsk` | `(text, how?) => void` | | Search or ask: the field offers to ask, and calls this with the text. See [Search or ask](#search-or-ask) |
| `askOffer` | `'chip' \| 'door' \| 'none'` | `'chip'` | What the field shows of the offer. `door` when the page draws `AskOffer` above its results: only the quiet Ask. `chip` for a page with no row: the chip also turns primary on the sure offer. (`'below'` is deprecated) |

> The placeholder text is configured on the provider via `searchSettings.placeholderText` (default `'Type to search'`), not as a prop on `SearchInput`.

### SearchResults Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `fields` | `string[]` | ✅ | Document fields to fetch |
| `resultsPerPage` | `number` | ✅ | Results per page |
| `loadMore` | `boolean` | ❌ | The Load more button under the list. Default `true`; `false` where `SearchPagination` pages the list |
| `parseArrayStrings` | `boolean` | ❌ | Convert string fields holding a JSON (`["a","b"]`) or Python-style (`['a', 'b']`) list literal into a `string[]` before `children` sees them. Default `false`; other strings are never altered. |
| `children` | `(item: any, meta: SearchResultMeta) => ReactNode` | ✅ | Render function for each result. `meta.result` is the result (key, score, `position`) and `meta.select()` reports that the visitor chose it; see [Search statistics](#search-statistics) |

Initialisation failures (bad token, unknown dataset, unreachable server) and failed searches are stored in the context as `authError` / `state.error`, and `SearchResults` renders the message in place of the result list. `SearchErrorBoundary` only catches errors thrown while rendering.

### ValueFilterPanel Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `field` | `string` | ✅ | Field name to filter on |
| `label` | `string` | ❌ | Display label |
| `control` | `'checkbox' \| 'radio' \| 'button' \| 'toggle'` | `'checkbox'` | The control each value renders as. `radio` is single-select: a click replaces the selection and the other values keep their counts. `toggle` is for boolean fields. (`displayType` still works, deprecated) |
| `showActivePanel` | `boolean` | `false` | Tint the panel while it has a selection |
| `layout` | `'list' \| 'grid'` | `'list'` | Layout style |
| `limit` | `number` | `undefined` | Max filters to show |
| `startCollapsed` | `boolean` | `false` | Start collapsed |
| `showCount` | `boolean` | `true` | Show facet counts |
| `showNull` | `boolean` | `false` | List the `null` facet bucket (documents without the field) as an option |
| `searchable` | `boolean \| 'auto'` | `'auto'` | A search field at the top of the panel, for a field with more values than it lists (actors, authors, brands). What is typed is matched on the server with Indx's own matching, typos and word starts included, among the values the panel holds for the current search, listed with their counts, the most first; ticked values stay at the top. `'auto'` shows it when the field has more values than `limit` and at least 50. Needs Indx server 6.0 (`facets/{field}/search`); against an older server it matches among the panel's values by their text. A value ticked from the field's answer is reported to the statistics with the search the tick makes (the console's Journeys) |
| `searchPlaceholder` | `string` | `'Type to search'` | The search field's placeholder |
| `match` | `'all' \| 'any'` | `'all'` | How several selected values combine. `'all'` requires every selected value (right for multi-valued fields such as genres: each click narrows). `'any'` matches at least one (use on scalar fields, where a document holds a single value). An `any` field with a selection costs one extra facets-only search per query, so its other values keep their counts and stay selectable. |

Different fields and range filters always narrow the result set (ANDed). With `control="toggle"` the field is treated as boolean whenever its facet keys are `true` / `false` / `null`, and the `null` bucket counts as `false`.

### RangeFilterPanel Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `field` | `string` | ✅ | Field name to filter on |
| `label` | `string` | ❌ | Display label |
| `control` | `'slider' \| 'input'` | ❌ | Slider with inputs beneath, or inputs alone (default `'input'`; `displayType` still works, deprecated) |
| `showActivePanel` | `boolean` | ❌ | Tint the panel while it has a selection (default `false`) |
| `expectedMin` | `number` | ❌ | Expected lower bound (default `0`) |
| `expectedMax` | `number` | ❌ | Expected upper bound (default `1000`) |
| `step` | `number` | ❌ | Slider step. Derived from the precision of the field's values if omitted (1 for integers, 0.1 for one decimal, …) |
| `stepMarks` | `'below' \| 'inline'` | ❌ | Draw a small bar at every slider step: `'below'` in a row under the track, `'inline'` across it. Drawn only at 50 steps or fewer, so pair it with a coarse `step` |
| `showHistogram` | `boolean` | ❌ | Show a histogram above the slider; clicking a bar filters on that bucket, clicking it again returns to the full range (requires the field to be facetable; default `false`) |
| `resolution` | `number` | ❌ | Value-range per histogram bucket (e.g. `200` → 5 bars over 0 to 1000). Auto-derived (~20 bars) if omitted |
| `collapsible` | `boolean` | ❌ | Whether the panel can collapse (default `true`) |
| `startCollapsed` | `boolean` | ❌ | Start collapsed (default `false`) |

### BucketFilterPanel Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `field` | `string` | ✅ | Numeric field to filter on (must be filterable; facetable for counts) |
| `label` | `string` | ❌ | Display label |
| `width` | `number \| number[]` | ❌ | A number gives equal-width buckets aligned to multiples of it over the field's range. An array gives each bucket's lower edge, the last entry closing the final bucket. Ignored when `buckets` is set |
| `buckets` | `{ label?, min?, max? }[]` | ❌ | Explicit buckets. Leave `min` or `max` off for an open end; it closes at the field's bound when sent |
| `control` | `'checkbox' \| 'radio' \| 'button'` | ❌ | The control each bucket renders as; `radio` is single-select (default `'checkbox'`; `displayType` still works, deprecated) |
| `limit` | `number` | ❌ | Buckets shown before a "Show more" button. Unlimited when omitted |
| `showActivePanel` | `boolean` | ❌ | Tint the panel while it has a selection (default `false`) |
| `layout` | `'list' \| 'grid'` | ❌ | Vertical list or wrapping grid (default `'list'`) |
| `showCount` | `boolean` | ❌ | Show the document count per bucket (default `true`) |
| `showEmpty` | `boolean` | ❌ | Keep buckets that hold no values, shown disabled. Off by default; the server never lists a zero-count value and buckets follow suit. Turn on for a fixed set of named buckets that should always be visible |
| `collapsible` | `boolean` | ❌ | Whether the panel can collapse (default `true`) |
| `startCollapsed` | `boolean` | ❌ | Start collapsed (default `false`) |

Selected buckets on a field are always ORed (they are disjoint ranges). Like `ValueFilterPanel match="any"`, a field with a selection costs one extra facets-only search per query so the other buckets keep their counts.

### SortByPanel Props

A sort the visitor picks, here, in `<SearchInput showSort />`, from the address or the ask flow, is
the field's order: the search leaves the dataset's boost rules out (`ranking.boostRules: false`), so
"Price: low to high" is by price and a campaign rule does not lead. Bury rules stay. For an order of
the page's own that keeps the rules, pass `defaultSort` to `SearchProvider`.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `options` | `SortOption[]` | every sortable field | The choices to offer, in order, each `{ field, ascending, label }`. Without it the panel lists each sortable field by name, ascending and descending |
| `noneLabel` | `string \| null` | `'None'` | The label of the choice that turns sorting off; `null` leaves it out |
| `control` | `'select' \| 'radio'` | `'select'` | A select, or one radio per option (`displayType` still works, deprecated; `'dropdown'` maps to `'select'`) |
| `collapsible` | `boolean` | `true` | Allow the panel to collapse |
| `startCollapsed` | `boolean` | `false` | Start collapsed |

```typescript
<SortByPanel
  noneLabel="Relevance"
  options={[
    { field: 'votes', ascending: false, label: 'Most voted' },
    { field: 'vote_average', ascending: false, label: 'Highest rated' },
    { field: 'release_year', ascending: false, label: 'Newest first' },
  ]}
/>
```

## Hooks

All hooks must be used within a `SearchProvider`.

### useSearch / useSearchContext

Access the search state and actions (query, filters, results, facets, etc.) from anywhere in the tree. `useSearch` is an alias for `useSearchContext`.

```typescript
import { useSearch } from '@indxsearch/intrface';

const { state, setQuery } = useSearch();
// state.query, state.filters, state.facets, state.searchSettings, ...
```

### useVectorSearch

Embedding-based vector search against the `search/vector` endpoint. You supply an `embeddingFn` that turns query text into a vector; the hook posts it and resolves the matching documents.

```typescript
import { useVectorSearch } from '@indxsearch/intrface';

const { results, isLoading, error, search } = useVectorSearch(embeddingFn, {
  fieldName: 'embedding', // embedding field
  maxResults: 10,         // optional, default 10
  filter,                 // optional FilterProxy
  timeoutMs,              // optional
});

await search('comfortable running shoes');
// results: Array<{ document, documentKey, key?, score }> | null
```

### useHybridSearch

Combines full-text and vector scoring via the `search/hybrid` endpoint. Same shape as `useVectorSearch`, plus an `alpha` blend factor.

```typescript
import { useHybridSearch } from '@indxsearch/intrface';

const { results, isLoading, error, search } = useHybridSearch(embeddingFn, {
  fieldName: 'embedding',
  alpha: 0.5,       // optional, default 0.5, blend of text vs. vector score
  maxResults: 10,   // optional, default 10
  filter,           // optional FilterProxy
  timeoutMs,        // optional
});

await search('comfortable running shoes');
// results: Array<{ document, documentKey, key?, score }> | null
```

## Additional Components

These components are also exported and can be used for custom layouts:

- `SearchResult`: a single result row; renders `children`, an optional index/score, and a skeleton state.
- `SearchResultRow`: a lightweight row wrapper with `'title' | 'default'` variants for laying out result fields.
- `SearchResultsSkeleton`: placeholder rows shown while results load (`rows` prop).
- `FilterPanelSkeleton`: placeholder for a filter panel while facets load (`list` or `slider` variant).
- `SearchSettingsPanel` (`@indxsearch/intrface/indx`): a panel for trying the search's settings on a page while you tune it.

## Troubleshooting

### "401 Unauthorized" errors

**Problem:** Authentication failed or token is invalid

**Solutions:**
1. Verify the token is valid and not expired; create a fresh one on the Indx Dashboard if needed
2. Check that `VITE_INDX_TOKEN` is correctly set in your environment variables
3. Verify the server is running and accessible
4. Check server logs for authentication issues

### "Failed to fetch" errors

**Problem:** Cannot connect to INDX server

**Solutions:**
1. Verify the server URL is correct
2. Check if the server is running (for local: `https://localhost:5001`)
3. Ensure CORS is configured on the server
4. Check browser console for detailed error

### Results not showing

**Problem:** Empty results even with data

**Solutions:**
1. Verify dataset name is correct
2. Check if dataset is indexed (`GET /api/teams/{team}/datasets/{dataset}/status`)
3. Ensure fields are configured as indexable/facetable
4. Try `allowEmptySearch={true}` to see all results

### Filters not working

**Problem:** Filters don't update results

**Solutions:**
1. Ensure fields are configured as filterable/facetable in your dataset
2. Check browser console for errors
3. Verify field names match your dataset

## Examples

### Example 1: E-commerce Search

```typescript
<SearchProvider url={url} preAuthenticatedToken={token} team="my-team" dataset="products">
  <div className="search-page">
    <SearchInput />

    <div className="filters">
      <ValueFilterPanel field="category" label="Category" />
      <ValueFilterPanel field="brand" label="Brand" control="button" />
      <RangeFilterPanel field="price" label="Price" expectedMin={0} expectedMax={1000} />
      <ValueFilterPanel field="inStock" label="In Stock" />
    </div>

    <SearchResults fields={['name', 'price', 'image']} resultsPerPage={24}>
      {(product) => (
        <ProductCard
          name={product.name}
          price={product.price}
          image={product.image}
        />
      )}
    </SearchResults>
  </div>
</SearchProvider>
```

### Example 2: Document Search

```typescript
<SearchProvider url={url} preAuthenticatedToken={token} team="my-team" dataset="documents">
  <SearchInput />

  <ValueFilterPanel field="docType" label="Type" />
  <ValueFilterPanel field="author" label="Author" />

  <SearchResults fields={['title', 'content', 'date']} resultsPerPage={10}>
    {(doc) => (
      <article>
        <h2>{doc.title}</h2>
        <p>{doc.content.substring(0, 200)}...</p>
        <small>{new Date(doc.date).toLocaleDateString()}</small>
      </article>
    )}
  </SearchResults>
</SearchProvider>
```

## Support

- **Documentation:** [v6.docs.indx.co](https://v6.docs.indx.co) (Indx 6, in beta)
