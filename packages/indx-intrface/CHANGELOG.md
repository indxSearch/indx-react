# Changelog

## 4.0.1

### Patch Changes

- 3bb8ab4: intrface works beside newer versions of UI SDK. It asked for exactly 0.1.0-beta.17, so a project with a later beta could not install it; it now takes any 0.1 version from beta.17 on, and is tested with beta.23.
- 21b9895: A filter panel with `valuesOnDemand` on a field that is not Facetable no longer asks the server for the field's values. Each search used to add a request the server refused with a 400.

## 4.0.0

### Major Changes

- 1d26629: Search or ask searches what the visitor types. The Ask phrases are gone: the list is no longer rewritten while a question is typed, and the invitation comes from the judge, which reads a question from its first word in any language. `stripAskPhrases` and the `AskPhrases` type are no longer exported.
- 14cca8a: A page sends only what it sets, so a dataset's query parameters decide the rest (Indx 2.0). The provider's
  `mode` is left out unless the page sets it (the dataset's mode, else EditDistance), and
  `setSearchSettings({ match: undefined })` (or `candidates`, `ranking`) hands a whole part back to the
  dataset. The settings panel shows the dataset's values where the page sets none, from
  `query-parameters`' `effective`. While the offer to ask is strong, the page's searches take
  `STRICT_MATCH` (`tolerance: Exact`, `typingPrefixFrom: 0`, `joinedWords: false`; was
  `STRICT_COVERAGE`), and `visibleResults` takes the count of records counted where it took the
  truncation index.
- ec67818: The search field, the filter panels, the result list with its pages, and Search or ask's answer and offer now fit your site out of the box. From the main entry each takes your page's font and text colour, and on a page with a shadcn theme its colours and radius too, with nothing to set up; its styles sit in a layer of their own, so your styles always win. Indx's own look is one import away: `import { ValueFilterPanel } from '@indxsearch/intrface/indx'`, with the same props and behaviour. New `@indxsearch/intrface/parts` gives them as unstyled parts with `useFacetList`, `useSortChoice`, `useActiveFilters`, `useRangeFilter` and `useBucketFilter`, to compose with your own components or Tailwind; each part has a `data-slot` and its state as data attributes, and AI agents can operate it through UI SDK's bridge. `@ui-sdk/core` and `@ui-sdk/react` are now required peer dependencies. With shadcn/ui, draw the list with your own components: each value carries `selected`, `disabled`, `count` and `toggle`, and `useFacetListModel()` gives Show more and the search field; it works with shadcn's Base UI and Radix checkboxes alike. Radios, in the facet list and the sort menu alike, are now one tab stop with the arrow keys choosing, as a radio group should be. `Load more` no longer offers a range that ends before it starts ("Load results 4-3 of 240") when the next batch has yet to be fetched. The compositions (`SearchLayout`, `SearchPage`, `SearchOrAsk`, `AskChat`, `AutoFilters`), `SearchSettingsPanel` and `FilterPanelSkeleton` now come from `@indxsearch/intrface/indx`: the main entry no longer loads systm's styles, which set `--radius` and `--spacing` on the page and changed a Tailwind or shadcn page's spacing and rounding.
- 867e6a3: `removeDuplicates` is gone from `SearchProvider` and the search settings, and searches no longer send it: the server never acted on it. To show one row per title or per work, use the server's `collapseBy`.
- c69363a: Installing `@indxsearch/intrface` now brings only what its main entry uses. `@indxsearch/systm` and `@indxsearch/pixl` are optional peers, needed only for Indx's own look (`@indxsearch/intrface/indx`): add them to your project when you use it. React is optional too, so a page built on `@indxsearch/intrface/core` alone needs no React. UI SDK, which the components are built on, is still installed with intrface.

  systm is now open source under the Apache License 2.0, as intrface and the types are: use it, change it and style it as your own, in commercial work too. The Indx name and marks stay Indx's (TRADEMARKS.md).

- a394c82: Indx 2.0's search: a query in three parts. `QueryProxy` takes `mode` (`SearchMode`: `EditDistance`,
  the default, or `Bm25f`; whether the records are reranked by Coverage is `ranking.rerank`, on by
  default) and three parts, `match` (`MatchSetup`: tolerance, rungs, the word being
  typed), `candidates` (`CandidateSetup`: `candidatesPerRow`, `maxCandidates`, `fallback`, `rest`) and
  `ranking` (`RankingProxy`: the blend, field weights and boosts, `boosts` and `buries`).
  `enableCoverage`, `coverageDepth`, `coverageSetup` and the `CoverageSetup` and `CloudQuery` types are
  gone. Enums are strings, by name, as the server now sends and reads them (`BoostStrength.Med`, was
  `Medium`). `Result` loses `truncationIndex` and `truncationScore` and has `toleranceCounts`,
  `countedTolerance`, `count`, `ranked`, `isFallback`, `reason` and `systemState` (`toleranceCounts.rest`
  with `candidates.rest`). The provider's `countedTotal` is the result's `count`. `FieldProxy` follows the
  server's: `wordMatching` in place of `searchable`, and `tolerance` (`Exact`, `OneEdit`,
  `TwoEdits`) in place of `coverageStrictness`, whose `None` is a `rerankWeight` of 0; the
  `CoverageStrictness` enum is gone. Coverage is called reranking: `enableMatchReport`,
  `matchReport` (`MatchReport`) and a field's `rerankWeight` in place of `enableCoverageReport`,
  `coverageReport` and `coverageWeight`.

  The settings panel shows the mode and a rerank switch. The intrface provider takes `mode`, `match`, `candidates` and `ranking` in place of
  `enableCoverage`, `coverageDepth` (now `candidates.maxCandidates`) and `initialCoverageSetup`;
  `SearchSettings` holds the same, and `setSearchSettings` merges a part member by member. The state's
  `truncationIndex` is `countedTotal`, the records the search counted, with `isFallback` beside it.
  Needs Indx 2.0.

- 3b0b1fd: Search or ask follows each of its five modes as Indx 2.0 defines them.

  - The list under an offer is never cut. With the server's "strong matches only" gone, the cut emptied the list under most questions. `cutResults`, `cutRule`, `visibleResults`, `DEFAULT_CUT`, `CutRule` and `SCORE_SCALE` are removed.
  - `SearchResults` dims the list, with a line above it, when the judge reads what is asked about as not in the results (`found` below `thresholds.found`). The hook's state has `found` and `notFound`; `notFoundLabel` words the line.
  - While asking is held, nothing is offered in any mode: no Ask button in open, no hint in inviting, no answer starting in proactive, and Enter searches. That is when the model provider refuses answers (reason `paused`) or the dataset's calls for today are spent. The state says so as `held`.
  - `AskPanel` tells a refusal apart: a proactive start the server refuses shows nothing, a spent budget says asking is back tomorrow, and asking that is not on here gets a sentence for the visitor rather than the server's text for the owner.
  - An intent answering 404 (the dataset does not show Search or ask) turns the hook off, as a 409 does.
  - `SearchOrAskMode` and `pageMode` are exported. The hook's `mode` doc now says what it does: a page's `proactive` is `inviting` where the dataset is not proactive.
  - `setSearchRewrite`, the Ask phrases' hook into the provider, is gone; the provider's `searchTextOf` stays.
  - `QuickAnswer` shows the plain Ask of open, inviting and proactive (a new `ask` quick state, `labels.ask`), so a page that puts the offer in a row of its own keeps the Ask that those modes always have. `SearchInput`'s chip reads the same state.

- 75714b7: On a catalogue, the assistant's picks are the result list while the conversation is open, with nothing for the page to wire. The answer chooses the records that answer the visitor by reading them, best first, each with why. `AskPanel` puts them on the `SearchProvider` (`picks`, `showPicks`); `SearchResults` lists them in place of the search, numbered as the answer cites them, with the reason under each row, and a way back ("Show the search instead", or "Show all 45 found" when the picks came with a search); `SearchInput` drops its Nearest and No results chips, which are about the search. Typing, Clear, a new conversation or the panel going gives the list back. A proactive answer leaves the list alone. `AskPanel`'s `onPicks` reports them and `listPicks={false}` keeps them in the panel; `SearchResults` takes `picks` and `onShowSearch` to override. A pick opened is reported against the answer, and a follow-up sends the picks as what the last turn showed (`AskTurn.shown.picks`). New types `AskPick`, `AskPicks`.

### Minor Changes

- 0b3925e: `filters/combine` takes a list. `CombinedFilterProxy` is `{ filters: FilterProxy[], useAndOperation }`
  in place of `{ a, b, useAndOperation }`, and the server makes one filter of the whole list. The
  intrface sends one combine per field and one for the whole selection, where it sent one per pair:
  three values on one field were two requests and are one. Needs a server with the list form.
- 16b76b2: `@indxsearch/intrface/indx` now also exports `SearchProvider` and the hooks, so a page changes look by changing one import path: `@indxsearch/intrface` for the neutral look, `@indxsearch/intrface/indx` for Indx's own.
- df2e119: `ActiveFiltersPanel` names its chips as your filter panels do: "Type: water" rather than "type1: water", a bucket by its name ("Price: Under 50") and a toggle by its field alone ("In stock"). `labels` names a field no panel shows. `layout="row"` gives the chips alone, for a row above the results. A range reads "50 to 150", and the last button reads "Clear all" (`clearLabel`, `title` to change the words).
- ef833bd: `<SearchAgent mark>` marks the searches an AI agent's changes cause as an agent's, so your dataset's statistics count them beside the totals and Observr tells them from your visitors' searches. Off by default; a person's change searches unmarked as before. Needs Indx 2.0.
- c711a85: New, experimental: `@indxsearch/intrface/agent` makes your search page one AI agents can read and operate, built on UI SDK's agent bridge. Wrap the page in `SearchAgent` and its parts in `AgentSearchText`, `AgentFacet`, `AgentRange`, `AgentSort` and `AgentResults`: an agent then sees the search text, each facet's values with their counts, the order and the results as data, and changes them the way a person does. Hand it to your own assistant with `useSearchAgent()`, or to the visitor's browser agent with `browser`. `allow` decides what an agent may do. A page that does not import it loads none of it; UI SDK is an optional dependency.
- b74e040: New `AskChat`: Search or ask as a support chat, for a help or docs site. A launcher in the page's corner opens a chat window over it, with an intro and example questions, then the conversation with follow-ups. The answer cites the articles it read, and `actions` adds your own ways on, such as "Talk to a person". Escape closes it, and the conversation is kept for when it opens again.
- 4e13349: New `useAskFlow`: what happens on a search page around Search or ask's answer, in one hook. Asking turns the page to the answer, and the page waits for the assistant, then for your search with the filters it read, until the list has settled, so the question's own list does not flash first. Typing hands the field back to the search, a proactive start leaves the page as the visitor has it, and Clear takes off an order the assistant put on. Spread `inputProps` on `SearchInput` and `panelProps` on `AskPanel`. `SearchInput` gains `onClear`.
- b1c0c4e: Search or ask's offer has two surfaces, each with one job. `SearchInput`'s Ask is the door: a quiet button wherever the dataset's mode allows asking, with the same words every time. The new `AskOffer`, a row for above the results, appears only when there is something to say: the sure offer, an early hint, or Thinking before a proactive answer. It no longer repeats what was typed, and the sure offer says what the judge read: a question, something not among the results, or a description to explore. Its words are yours through `words`, which is given what the row is about to say. Enter now asks on the sure offer only and otherwise searches, in every mode. `askOffer="door"` is for a page that draws `AskOffer`; `askOffer="below"` and `QuickAnswer` are deprecated.
- 2017916: `useAsk()` gives each of the assistant's steps as its parts too, in `stepDetails`: what kind of step it is (`read`, `search` or `pick`), what a search searched with and how many it found, and how many records were picked. Show the steps in your page's own language and words, rather than the English sentence in `steps`.
- 2f3a105: `AutoFilters` builds the filter column from the dataset: a list for text, a range for numbers, a switch for true and false, and the category menu for the levels you name. Fields that cannot be a useful filter (one value, or hundreds of titles) are left out, and names are made readable from the field names until you give your own with `labels`. The panels stay when a search comes back without facets. `planFilters` and `fieldLabel` in `@indxsearch/intrface/core` give the same plan to pages that draw their own panels. Where the dataset's owner has set its filters in the console (names, order, panels, what is shown), `AutoFilters` shows those instead.
- 66cf603: AutoFilters lets you choose how each filter looks. A range is up to three layers: a histogram (now off unless you ask for it), the slider and the Min and Max inputs, so a range can be inputs only, a slider only, or a slider over its histogram. A list of values can be checkboxes, radio buttons or a grid of buttons, with how many are shown before "Show more", whether values stay listed when a search no longer holds them, a search field, and the counts. Set it per field with `display`, or for every range or list with `rangeDisplay` and `valueDisplay`. RangeFilterPanel takes `showInputs={false}` for a slider without Min and Max. `rangeControl="slider"` no longer adds the histogram: pass `rangeDisplay={{ histogram: true }}` to keep it.
- 81c86e5: AutoFilters puts a list of numbers in their own order: decades read 1970, 1980, 1990 rather than by how many records each holds. Text lists still show the values with the most records first. On a field where each record holds one value, such as a decade or a country, ticking two values now finds records with either of them. A field that holds several values per record, such as genres, still finds records with every value ticked. Three new display settings change this per field, or for every list with `valueDisplay`: `sort` ('count', 'alphabetical' or 'numeric'), `match` ('all' or 'any') and `keepOrder`, which keeps the values in the order they first came in. The category menu takes `sort: 'alphabetical'`. A switch panel now starts folded when it is set to. The same settings are in the console's Filter panels tab.
- 66cf603: AutoFilters takes `startCollapsed`: `true` starts every panel folded, or name the fields whose panels should start folded. It works beside `openFirst`.
- 4625d04: New bindings for a search page built from components of your own: `useSearchTextBinding()`, `useFacetBinding(field)`, `useRangeBinding(field)`, `useSortBinding()` and `useResultsBinding(title)` each give a controlled component the search as a `value`, an `onValueChange` and its choices as `items`, so UI SDK's, Base UI's or Radix's components search, filter and sort as intrface's own parts do. With UI SDK's components inside `SearchAgent`, agents can use them too.
- a08864d: `Breadcrumb` shows where the visitor is in a category hierarchy: "All / Clothing / Shoes", each step a way back up. Give it the same `fields` as `HierarchicalFilterPanel`. It follows the menu, the URL and an agent alike, and works without a menu on the page. In both looks, and as `useBreadcrumb` for a trail of your own.
- 1e4c371: New `@indxsearch/intrface/core`: the search without React. `createSearch` holds what a search page holds, the text, the filters, the order and the results, and knows when to search and which answer to keep, so you can build an Indx search in Vue, Svelte or a plain page and get the same behaviour intrface's components have. Subscribe to it, render its snapshot, and call its actions. It imports no React and no styles. `SearchProvider` now runs on it, and nothing changes for a React page.
- 066555d: One result per product. `<SearchProvider distinct="group_id">` shows the best match of each value of a field, so a shoe in ten sizes is one card rather than ten, or a book in four editions is one title. The order is the search's own, and pages never repeat a group. The field needs a role in the dataset (filterable, facetable, sortable or searched) and one value per record. Make it facetable too, and intrface counts the products beside each search, without slowing the results: the page numbers and Load more then go by products, with no empty pages at the end, and `resultCount(state)` gives a page its own line ("312 products", or "1,000+" past a thousand). The filter counts still count every record.
- a6dcf78: A value ticked from a `ValueFilterPanel`'s own search field is now reported to the dataset's statistics with the search the tick makes: the field, the value and what was typed, and whether the value came from the closest matches rather than an exact one. Statistics show it as a step of the visit in Journeys. `toggleFilter` takes the pick as an optional fourth argument for panels of your own. Nothing is sent for what is typed into a facet without a pick. Needs Indx 2.0; an older server ignores it.
- 6c1ae26: Facet counts now follow typing instead of waiting for a pause. While the visitor types, one search for the counts alone is always on its way, and the next goes as soon as it lands, so the filter panels move with the text a round trip behind. The results never wait for it. `facetTiming="debounce"` on `SearchProvider` keeps the earlier behaviour, one search with facets once typing pauses, for a page that wants fewer requests.
- 1e4c371: New `HierarchicalFilterPanel`: a category menu over one field per level, like InstantSearch's hierarchical menu. Choosing a category filters the search to it and opens its children; choosing it again goes back to its parent. Every level along the way keeps its other categories with their counts, so visitors can move sideways as well as down. Each level can hold its own name, or the whole path with a `separator` such as `" > "`. Taking a level away in the active filters takes the levels below it too. The search behind it is in `@indxsearch/intrface/core` as `setHierarchy`, so it works without React as well.
- 4f7e901: Results can show the words of the search marked. `<Highlight result={result} field="title" />` in a result template marks each word the search found whole, or as the start of a longer word, in the field it was found in: "Toy" in Toy Story, "Melk" in Melkesjokolade. Accents and letters such as æ and ø are matched as the search matches them. A page with a Highlight asks the server how each word was found; a page without one asks for nothing extra. Words found within a typo, as part of a compound or by a synonym are not marked yet. In both looks, and `useHighlight` gives the parts for a page that draws its own marks.
- a4e7247: Two new filter panels.

  `HistogramFilterPanel` shows a number field as at most ten bars with their counts. A click on a bar filters to it and splits it into bars again: 50 years, then 5, then single years. A trail leads back up, and two boxes take a range typed by hand. The levels come from the numbers, so there is nothing to set up. Set `order="descending"` for newest first, `format` for its own words, `most` for fewer bars. The field must be filterable and facetable.

  `NearFilterPanel` keeps the records within a distance of a point: the visitor's own location ("Near me", asked for only when clicked) or one of the page's `places`, with a choice of `distances`. The field holds a `latitude` and a `longitude`, both filterable. The filter stays while the visitor types. Once a point is chosen the panel draws the circle with the page's results as dots, those inside it filled. Give it an `outline` of your area, the water as rings of coordinates and a few place names, and it draws that underneath. `useDistance(result, field)` and `formatDistance` show how far each result is.

- 7c0f997: `useSearchOrAsk` says what each surface of Search or ask's offer should show, so a page drawing its own can follow the same rules: `door` (a quiet Ask in the field, wherever asking is allowed), `offerRow` (the row above the results, only when there is something to say: the early hint, the sure offer, or Thinking before a proactive answer), `offerKind` (what the sure offer can say: a question, what was asked about not being among the results, or a description to find matches for) and `enterAsks` (Enter asks on the sure offer only). `quick` and `askAnytime` are deprecated; the components move to the new fields in the next release.
- 1e4c371: New `SearchPagination`: numbered pages for the result list. Each page fetches only its own records, so moving between pages is quick, and the count and filters stay as they are. A new search, filter or sort goes back to the first page. Pages stop at 5,000 results, and the last page says so when there are more. `SearchResults` takes `loadMore={false}` for pages that use numbered pages instead of Load more. Without React, `setPage` and `pageCount` are in `@indxsearch/intrface/core`. The number beside each result is now its place in the whole list, counted from 1, so page 3 of 20 starts at 41.
- e4e2c78: AutoFilters shows a filter when it applies. In a shop of many kinds of things, shoe size is noise on an empty search and the first thing a visitor wants once the results are running shoes. A panel for a field few records have arrives when a good share of the results come to have it (30% by default, `appliesFrom`), or when it becomes far more common in the results than in the whole dataset (3 times by default, `jumpFrom`), as cleat mounts do once the search is about shoes. It is worked out from the search's own counts with no rules to set, and stays where it landed: it appears at the bottom of the column, so nothing on screen moves, or, with `arrive: 'unfold'`, it is there folded from the start and unfolds in its place. When the results no longer have its field it stays, quiet, in its place. While the visitor types, the column changes only once typing pauses (`settleMs`, 350 by default), so a word half typed does not flash panels past; a tick changes it at once. Set `when: 'always'` or `when: 'applies'` per field in `display`, or in the console's Filter panels.
- 7ae377c: `SearchPerPage` lets visitors choose how many results a page holds (10, 20 or 50 by default, plus your own `maxResults`). A choice searches again from the first page, `SearchResults` with `loadMore={false}` shows a page at the chosen size, and with `routing` the address keeps it as `per=20`. Without React, `state.pageSize` holds the choice and `defaultPageSize` the search's own size.
- ec67818: New `@indxsearch/intrface/react`: the provider, the hooks and the bindings without any components, for a React page that draws its own search. It brings no styles and does not load `@indxsearch/systm`, so nothing of intrface's look reaches your page. The main entry is unchanged and still has everything, and the package now tells bundlers which files have side effects, so components you do not use can be left out of your bundle.
- 45c7cc5: The search in the address: with `routing` on `SearchProvider`, the text, filters, order and page are kept in the page's URL, as `?q=shoes&f.brand=Nike&r.price=50..150&sort=-rating&page=2`. Back and Forward step through searches, a reload keeps the visitor's place, and a link opens the same search. Typing is one step in the history, not one per letter, and the page's own parameters are left alone. Without React, `connectRouting(search)` does the same, and a page with its own router uses `routeOf`, `routeToParams`, `routeFromParams` and `applyRoute`.
- 754ce42: New `SearchLayout`: put a search page together from intrface's parts, in one of three recipes. `component` for a search inside another page (on a systm Base, the filters on the right), `page` for a search page of its own (no background, the filters on the left) and `micro` for a search box in a site's header (its results in a panel under the field, with "See all"). Each area takes intrface's parts or your own, and each recipe draws filter panels and result rows for its ground. The filters fold behind a Filters button on narrow screens.
- 1cabfa6: New `SearchOrAsk`: Search or ask as a search component. It holds the field with its quiet Ask, `AskOffer` above the results, and beside them a column that two buttons switch between your filters and the assistant, while the list becomes what the assistant found. The wait after asking, an empty assistant with example questions, and a narrow screen are handled. Set the words with `words` and `labels`.
- 90b27a9: New `SearchPage`: Search or ask as a whole search page. A title, your filters on the left, and the search field and results on the right, with no background so it sits on your page as part of it. Asking switches the page to ask mode: the conversation takes the full width with the assistant's picks under it, and Back to search returns the page with the question in the field. `AskPanel` gets `showSearched`, to leave out what an answer searched with when the page shows it elsewhere.
- 496a2dc: The search state keeps the rest of what an Indx 2.0 search says about itself: `toleranceCounts` (the
  counted records by typo level, for "140 results, 45 with a typo"), `countedTolerance`, `ranked`,
  `reranked` and `fill`, beside `countedTotal` and `isFallback`.
- 4238951: `ValueFilterPanel` gets a search field at the top of the panel for a field with thousands of values: actors, authors, brands. What a visitor types is matched on the server with Indx's own matching, typos and word starts included, and the matching values are listed with their counts in the current search, the most first. Ticked values stay at the top, and when nothing in the results matches, the panel says whether other records hold it. `searchable` is `'auto'` by default, which shows the field from 50 values; set it to `true` or `false` to decide yourself, and `searchPlaceholder` to word it. Needs Indx 2.0 (`facets/{field}/search`); against an older server the field matches among the values the panel holds.
- 31def5c: Sections: one search field over several kinds of records. Put `<SearchSection>` parts inside `<SearchSections>`, each with a name, a heading and a filter that makes it (`type = "guide"`), and every keystroke asks all of them in one request. Each section lists its few best with its count, and shows "See all" when it holds more. A section with nothing steps aside, and `empty` shows when none has anything. Results sit as rows, a grid of cards (`layout="grid"`) or chips (`layout="chips"`), and the arrow keys move through every section's results. The page's own search stays the visitor's search in the statistics. In both looks, with `useSearchSection` for a page that draws its own.
- 0559798: Search pages can render on the server. `loadSearchState` from `@indxsearch/intrface/core` opens the dataset and runs the search the page's address asks for, on any server that runs JavaScript: Next.js, Remix, Astro, Express or a worker. Hand its result to `<SearchProvider serverState={state}>`, and the first HTML already holds the results, the filters and their counts, which suits category pages and search engines. In the browser the page takes over without fetching anything again, until the visitor types or ticks. Pass `highlight: true` when the page shows Highlights, so their marks come with it.

  ```tsx
  // app/search/page.tsx, a Next.js server component
  import { loadSearchState, routeFromParams } from "@indxsearch/intrface/core";
  import { Search } from "./Search"; // a client component with <SearchProvider serverState={state} routing>

  export default async function Page({ searchParams }) {
    const state = await loadSearchState({
      url: process.env.INDX_URL,
      team: "shop",
      dataset: "products",
      preAuthenticatedToken: process.env.INDX_SEARCH_KEY,
      allowEmptySearch: true,
      route: routeFromParams(new URLSearchParams(await searchParams)),
    });
    return <Search state={state} />;
  }
  ```

  The entries with components are marked as client modules, so Next.js's App Router can render them from a server component; `/core` is not, so the server can call it.

- 752a067: Snippets of long texts. `<Snippet result={result} field="description" />` shows about 30 words of a long field, cut where the search's words sit closest together, with them marked as `Highlight` marks them and "…" where the text is cut. It starts at a sentence when one starts nearby, and shows the text's beginning when nothing in it matched. `words` sets the length. In both looks, with `useSnippet` for a page that draws its own, and `snippetParts` in `/core`.
- 6d7c2fc: The search field can hold the sort order. With `showSort`, a quiet button at the end of SearchInput says what the results are ordered by, "Relevance" or a field with its direction, and opens the choices: Relevance, then each sortable field from lowest or highest first. Pass `sortOptions` to offer your own choices with your own labels, such as "Newest first". It is in both looks, and it takes the place of a Sort by panel among the filters.
- 1feb6a4: Records whose keys are text, such as SKUs or ISBNs, are looked up and reported by their key. Each result carries `key`, the key as the data writes it, beside `documentKey`, and selects, conversions and the assistant's picks are sent by it. `convertResult` takes the key as text as well as the number. A dataset with number keys works exactly as before. Needs Indx 2.0.
- 41716f4: A filter over tens of thousands of values, such as a film's cast or a shop's brands, no longer slows every search. With `valuesOnDemand`, ValueFilterPanel's values are not counted in the page's searches: the panel asks the server for its own, the commonest few in the current search and whatever the visitor types in its search field, counted in that search. What is ticked stays at the top. AutoFilters turns this on by itself for a text field with more values than it lists. `limit={0}`, or `shown: 0` in a display setting, lists no values before the visitor types: the panel is its search field and what is ticked. The console's Filter panels tab offers the same, as 0 values listed.
- 0240f2b: A sort the visitor picks now orders the list by that field. Choose "Price: low to high" and the matching products come cheapest first, with exact matches above those found with a typo. Your boost rules no longer decide the order before the field does; bury rules still apply, so sold-out items stay at the bottom.

  For an order of your own that should stay inside relevance (among equally good matches, the newest first), pass `defaultSort={{ field, ascending }}` to `SearchProvider`. It is used until the visitor picks a sort and is not shown as their choice.

  `RankingProxy` has `boostRules` and `buryRules`: send `false` to leave a dataset's stored rules out of one search.

- 698efc7: `SearchResults` takes the shape of your records: `<SearchResults<Film> fields={...}>` gives each row's template a `Film` instead of `Record<string, any>`.

### Patch Changes

- a127e45: Search or ask fits the page it is on. The number beside a result now sits just left of its text whatever padding the page gives the rows (`--result-row-padding`), where a page's own padding could put it under the text, and `SearchResults` takes `showIndex={false}` to leave it out. The assistant's column in `SearchOrAsk` follows the filter panels' look (`--filter-panel-background`, `--filter-panel-radius`, `--filter-panel-padding`), so on a page that restyles them it no longer shows as a dark block beside them. `SearchOrAsk`'s height for the assistant is `--search-or-ask-min-height` (600px by default), for a page that shows it smaller.
- d92d079: The search field at the top of a long facet is a plain micro search field again, without the filled background.
- bd39ebd: A search the server refuses, such as one asking for distinct on a field the dataset cannot use, now shows as an error with the server's reason instead of an empty "No results".
- 8ceb7ef: A result row takes its inset, its divider and its chips' background from CSS custom properties (`--result-row-padding`, `--result-row-divider`, `--result-chip-background`), so on a plain page the rows divide visibly and line up with the search field. Unset, they look as before.
- 342e1a4: A search asks the server to send the records with its answer, so each search is one call instead of a search followed by a lookup. A server that does not send them yet is asked for them as before.
- 2c89d15: Search or ask offers to answer once the question is whole. While a question is still being typed ("which school is"), the visitor sees the invitation, and the offer to answer follows when the rest is there.
- Updated dependencies [c53c26f]
- Updated dependencies [0b3925e]
- Updated dependencies [a880596]
- Updated dependencies [1a01c50]
- Updated dependencies [c69363a]
- Updated dependencies [9085f78]
- Updated dependencies [a394c82]
- Updated dependencies [1ba5cc7]
- Updated dependencies [c4ff027]
- Updated dependencies [c53c26f]
- Updated dependencies [0240f2b]
- Updated dependencies [ca34bec]
- Updated dependencies [4829cc7]
- Updated dependencies [a127e45]
- Updated dependencies [fff9a3e]
- Updated dependencies [8ceb7ef]
- Updated dependencies [1e4c371]
- Updated dependencies [ec67818]
- Updated dependencies [f231695]
- Updated dependencies [4b9a6b0]
- Updated dependencies [f289c8f]
- Updated dependencies [be3b894]
- Updated dependencies [3e4b1d4]
- Updated dependencies [1feb6a4]
- Updated dependencies [496a2dc]
  - @indxsearch/systm@3.0.0
  - @indxsearch/types@4.0.0

## 3.15.1

### Patch Changes

- `SearchResults` offers Load more whenever the server may hold more results, so the first page no longer ends without it when the provider fetches fewer results than the page shows.
- Clearing the search field with `allowEmptySearch` off keeps it clear: a search still on its way no longer brings the previous results back.
- Text typed before the provider has finished starting up is searched as soon as it is ready.
- `useVectorSearch` and `useHybridSearch` show the results of the latest search when several overlap, and their loading state follows that search.
- Search or ask shows an answer as it is being written even when a catalogue's answer starts before its sources arrive.
- Updated dependencies
  - @indxsearch/indx-types@3.1.0

## 3.15.0

### Minor Changes

- Search or ask follows the dataset's new mode, from the most careful to the most forward: `strict` shows only the full offer, `soft` (the default, as before) invites early, `open` keeps an Ask button in the field and lets Enter ask whatever the judge says, `inviting` adds an invitation that sweeps as soon as the judge reads a question starting, and `proactive` also starts the answer on its own once the judge is sure, reads the question as finished, and the visitor has stopped typing for a second (`answerAfterMs`). No word lists: the judge reads any language. `SearchInput` then calls `onAsk(text, { proactive: true })`; pass `proactive` on to `AskPanel` so the statistics count those answers apart. `useSearchOrAsk({ mode })` lets a page choose its own mode; `proactive` applies only where the dataset is set to proactive, and is `inviting` elsewhere.
- `SearchInput`'s filter count opens the active filters in a popover, to see them and remove them one by one; it closes once the last is gone.
- `QuickAnswer`, Search or ask's offer as a row of its own for above the results, as Notion's quick answer: "For a quick answer, type a bit more" sweeping while a question is typed, the full offer once it is sure, or in proactive "Thinking" until the answer starts on its own, never a button to press. `useSearchOrAsk` gives the one `quick` state it draws, which `SearchInput`'s chip and `askOffer="below"` draw too.
- `useSearchOrAsk` asks the judge while the visitor types too, so the offer to answer can appear as soon as they stop instead of a moment after. Pass `prefetch: false` to ask only on the pause.

### Patch Changes

- Updated dependencies
  - @indxsearch/systm@2.24.0

## 3.14.0

### Minor Changes

- 4aa88f7: `convertResult(documentKey, type, { quantity?, queryId? })` on the search context reports a conversion, such as an order or an add to cart, to the dataset's statistics. It is credited to the search the document was chosen from, even after the visitor has searched again. It never throws.

### Patch Changes

- Updated dependencies [ee2c6be]
- Updated dependencies [975a6fc]
- Updated dependencies [3aef120]
- Updated dependencies [42a4481]
- Updated dependencies [0aa041a]
- Updated dependencies [0245481]
- Updated dependencies [4aa88f7]
- Updated dependencies [b2a34bd]
- Updated dependencies [08dcd53]
- Updated dependencies [8aab4c1]
- Updated dependencies [3635b41]
- Updated dependencies [9b63f48]
  - @indxsearch/systm@2.23.0

## 3.13.2

### Patch Changes

- f7ff44a: `SearchInput` takes `askOffer="none"`: the field shows no offer to ask, for a page that shows the offer itself from `searchOrAsk`. Enter still asks on a strong offer. The Ask button's Enter hint is a key-cap reading Enter ↵.
- 4ba7f51: Every search carries `locale`, the page's language for the statistics: `SearchProvider`'s `locale` prop, else the document's `lang`, else the browser's. The dataset's Statistics overview shows which languages people search in. Nothing about where they are is sent.
- Updated dependencies [a848bf1]
- Updated dependencies [1bcaa7f]
- Updated dependencies [79f891e]
- Updated dependencies [029a381]
- Updated dependencies [a8c906a]
- Updated dependencies [c946a3c]
- Updated dependencies [1e09a2a]
- Updated dependencies [f684405]
- Updated dependencies [6e9b5f5]
- Updated dependencies [7a0fa0c]
- Updated dependencies [24d1515]
- Updated dependencies [2eb549c]
- Updated dependencies [9f9190f]
- Updated dependencies [e542d87]
- Updated dependencies [9e71991]
- Updated dependencies [0e126c1]
- Updated dependencies [3dcb304]
- Updated dependencies [13eb480]
- Updated dependencies [b6456d0]
- Updated dependencies [ce4a08f]
- Updated dependencies [373382a]
- Updated dependencies [c659761]
  - @indxsearch/systm@2.22.0

## 3.13.1

### Patch Changes

- When the page searches something other than what the visitor typed, the search also carries the typed text. The statistics then count a visitor's typing as one search, instead of a search for every step along the way.
- Updated dependencies
  - @indxsearch/systm@2.21.1

## 3.13.0

### Minor Changes

- SearchResults takes `showScore`, to show or hide each result's score from code. Given, it wins over the toggle in SearchSettingsPanel; left out, the toggle decides, as before.

### Patch Changes

- bac9b80: SearchField has a built-in Clear button. It shows while the field holds text and puts the focus back in the field. Turn it off with `clearable={false}`. SearchInput keeps its own Clear, which also resets the filters.
- Updated dependencies [ffda712]
- Updated dependencies
- Updated dependencies [bac9b80]
- Updated dependencies
- Updated dependencies [f1bb38b]
  - @indxsearch/systm@2.21.0

## 3.12.0

### Minor Changes

- 1533dad: SearchInput shows what the search is doing. A blue chip counts the active filters. A Nearest chip appears when nothing matched your words directly and the list holds the nearest results instead; its tooltip says so. A No results chip appears when a search returns nothing. There is one Clear button, and it now resets the query and the filters together, so it also shows on an empty search with filters set. `showStatus={false}` hides the chips.

  SearchField leaves room for what sits on its right, such as a Clear button or chips, so typed text no longer runs underneath them.

  The search icon lights up only while the input has focus. Clicking Clear used to light it for a moment.

- 43b8279: SearchResults shows a failed search as a state the visitor can read, not as an error message. Each kind of failure has its own icon and a short line: the server can't be reached, the key was not accepted or has no access, the dataset doesn't exist, the dataset is getting ready, too many searches, or a server error. Under it, a small technical line tells whoever built the page what happened and what to do. Where trying again can help there is a Try again button, and a dataset that is still loading or indexing is retried by itself when the server says it is ready.

  No results now shows nothing in the list, since SearchInput says it in the field.

  For your own components, the context has `retry()`, and `authErrorInfo` and `state.errorInfo` next to the existing messages, with the kind of failure, whether retrying can help, and the technical line. `describeSearchError` classifies any error the same way, and `SearchResultsMessage` is the component SearchResults uses, if you want it elsewhere.

  A key that cannot reach the dataset (403) used to be reported as a failed connection. The startup messages in `authError` now follow the same form as search errors, for example "Dataset status failed: HTTP 404".

### Patch Changes

- 383e0f5: Filter panels are calmer when something is wrong. A panel whose field isn't set up for it (not Filterable, or not Facetable for a value panel) no longer shows a red message: it keeps its title, says "Not available" in muted text, names the missing role in a small technical line, and tells the console what to change. When the search fails to start, the filter panels step aside instead of each reporting its field as broken or showing a loading skeleton that never ends; the results area explains the failure once.
- Updated dependencies [f9400f4]
- Updated dependencies [1533dad]
  - @indxsearch/systm@2.20.0

## 3.11.0

### Minor Changes

- 8052579: A search now sends only the coverage settings you set. Leave one out and the dataset decides it, from the new Query parameters tab on Indx server, so a site owner can tune typo tolerance, truncation and the rest without a new release of the page. What you pass in `initialCoverageSetup` or `coverageDepth` still wins, one setting at a time. Against a server without query parameters nothing changes: it fills in the same defaults this package used to send. `SearchSettingsPanel` shows where each value comes from and can hand them all back to the dataset. `SearchSettings.coverageSetup` holds only the values the page sets, and `coverageDepth` is optional; the `RequiredCoverageSetup` type is gone.

## 3.10.0

### Minor Changes

- a0c776b: `SearchProvider` takes two optional props for the dataset's statistics. `source` names the search surface when a dataset has more than one (`source="header"`, `source="app"`): it is sent with every search, and those searches are counted as usual. `count={false}` keeps a page's searches and the results chosen from them out of the statistics while they are still stored, for a test page or an internal tool. Without either, nothing changes.
- 5b50d4e: SortByPanel: offer your own sort choices with readable labels. Pass `options`, such as `{ field: 'votes', ascending: false, label: 'Most voted' }`, and the panel shows those choices in that order instead of every sortable field by its field name. `noneLabel` renames the choice that turns sorting off ("Relevance"), or drops it with `null`. Without `options` the panel works as before.

### Patch Changes

- 7cd07a7: RangeFilterPanel: a `step` that does not divide the field's range no longer breaks the page. Ratings from 5.3 to 8.7 with `step={0.5}` used to crash on load; now the slider works and still reaches the highest value. Histograms on narrow decimal ranges, such as ratings, now get about twenty bars without setting `resolution`, instead of three or four.
- Updated dependencies [257de84]
  - @indxsearch/indx-types@3.0.0

## 3.9.1

### Patch Changes

- 1c09506: ActiveFiltersPanel: the chips line up with the panel heading on every page. The list no longer picks up the browser's default indent and margins when the page does not reset lists itself.
- Updated dependencies [34c676b]
  - @indxsearch/systm@2.17.0

## 3.9.0

### Minor Changes

- c71faf3: Your search page now feeds the dataset's Statistics tab. Every search carries a session id for the page load, so the server counts the search a visitor settled on rather than every keystroke. And a result can report that it was chosen: the `SearchResults` render function gets a second argument with `select()`, and the context has `selectResult(result)`. Call it from the click that opens a result, and click-through and click position show up in Statistics. Each result now also carries its `position` in the list. Nothing to configure, and a page that never calls `select()` works as before.

### Patch Changes

- Updated dependencies
- Updated dependencies [c2443e5]
  - @indxsearch/systm@2.16.0

## 3.8.0

### Minor Changes

- d5e93d4: A selected value on a numeric field is sent as a range filter with equal limits instead of a value filter. A value filter compares text, so on a number it was slow and missed `129.0` when asked for `129`; a range with equal limits is numeric equality through the field's index. The field types come from `GET fields/configuration`, fetched once at start beside the three field lists, and are exposed as `fieldTypes` on the search state. Against an older server that still answers 403 to a Search key on that call, nothing changes: every selection stays a value filter.

## 3.7.2

### Patch Changes

- RangeFilterPanel: every value now owns a cell one step wide, and the upper thumb sits at the end of its value's cell, so the slider runs one step past the field's max. Histogram bars touch again instead of leaving a one-step gap between buckets, and a clicked bar's edges still sit exactly under both thumbs. The filter and the Min and Max inputs are unchanged: a 2004 to 2008 selection still filters on 2004 to 2008. When the thumbs meet, the selection stays one value wide.

## 3.7.1

### Patch Changes

- 657eb06: RangeFilterPanel: a histogram bar now ends at its last value instead of at the next bucket's first, so after clicking a bar its right edge sits under the max thumb and at the end of the track's highlight. Before, it ran one step past both. The step between buckets, which holds no values, is left empty with the separator in it.

## 3.7.0

### Minor Changes

- RangeFilterPanel: a new `stepMarks` prop draws a small bar at every step of the slider, `"below"` in a row under the track or `"inline"` across it, so a coarse `step` shows where the thumbs will snap. It is passed straight to the systm `Slider`, and like there it draws nothing past 50 steps.

### Patch Changes

- Updated dependencies [401b272]
- Updated dependencies
  - @indxsearch/systm@2.15.0

## 3.6.0

### Minor Changes

- 5ef6a54: `RangeFilterPanel` histogram bars are clickable. A click moves both slider thumbs onto that bar's bucket and applies it as the range filter; clicking the selected bucket again returns to the full range. Each bar is a button spanning the histogram's full height, so a one-pixel bar is as easy to hit as a tall one, with a hover tone, keyboard focus and an accessible label carrying the bucket's range and count.

  The histogram's highlight also follows the thumbs exactly now. It used to light whole buckets, so with a coarse histogram the lit region overshot the selection by up to a bucket; the bars are now drawn muted with a lit copy clipped to the span between the thumbs, so a bucket the thumb sits in is lit up to the thumb and no further. The lit span is the selection only; what is still reachable under other filters stays on the slider track's live overlay, where it was.

### Patch Changes

- 7a83d42: `RangeFilterPanel` inputs no longer change width on decimal fields. The Min input's `max` attribute was `sliderValue - 1` with floating-point noise (`7.712999999999999` on a rating of 8.713), and the browser sizes a number input to the longest value its bounds admit, so Min came out three times wider than Max until the first drag. Bounds now go out rounded to the field's precision and one step apart instead of one unit, and both inputs carry an explicit width from the field's bounds, so the browser's guess never applies and a typed value is never clipped either.

## 3.5.0

### Minor Changes

- b3a896a: One vocabulary for how the filter panels look. `control` replaces `displayType` on every panel and names the control each option renders as: `ValueFilterPanel` `checkbox | radio | button | toggle`, `BucketFilterPanel` `checkbox | radio | button`, `RangeFilterPanel` `slider | input`, `SortByPanel` `select | radio`. `displayType` still works as a deprecated alias (`'dropdown'` maps to `'select'`).

  `radio` on the value and bucket panels is single-select: a click replaces the selection, and the field's other options keep their counts so the user can switch. `BucketFilterPanel` now hides buckets that hold no values, as the server hides zero-count facet values; `showEmpty` (replacing 3.4.0's `hideEmpty`) keeps them, disabled, for a fixed set of named buckets. It also gains `limit`, and `showActivePanel` now does something: it tints the panel while it holds a selection, on the value, bucket and range panels. `toggleFilter` and `toggleBucketFilter` take an optional `exclusive` flag for callers building their own single-select controls.

## 3.4.0

### Minor Changes

- dcbbb78: New `BucketFilterPanel`: groups a numeric field into ranges the user can tick, several at once. Configure it with a bucket `width` (equal-width buckets over the field's range), an array of lower edges, or explicit `buckets` with labels and open ends. Each bucket is a range filter; buckets on one field are ORed and the field gets the same excluded-field facet search as `match="any"`, so the other buckets keep their counts after the first tick. Counts are summed client-side from the facet values, so no server change. `ActiveFiltersPanel` shows one chip per selected bucket, and `SearchState` gains `bucketFilters` with `toggleBucketFilter` / `resetBucketFilter` on the context.

## 3.3.1

### Patch Changes

- b37653f: `<ValueFilterPanel match="any" />` now works on scalar fields. Facet counts came from the filtered search, which included the field's own selection, so on a field where every document holds one value ticking "red" left only red in the panel and the second value could never be picked. Each `any` field with a selection now gets a facets-only search whose filter leaves that field out, sent in parallel with the main search, and the panel reads that field's counts from it. Fields with nothing selected, and `match="all"` fields, send nothing extra.

## 3.3.0

### Minor Changes

- Starting a search no longer sends `PUT …/datasets/{name}`. That is the server's create-or-open endpoint and needs write access, so every front-end had to ship a key that could change data. `SearchProvider` now calls only read endpoints (status, field lists, search, document lookup, filters), and works with a **Search only** API key. Servers without API key access levels are unaffected: the removed call returned 200 without doing anything for an existing dataset.
- README: use a Search only key, limited to the front-end's datasets.

## 3.2.0

### Minor Changes

- Failed requests now throw `IndxApiError` (exported) instead of a bare `Error`. It carries the server's RFC 9457 problem document: `status`, `code` (typed via `IndxProblemCode` from `@indxsearch/indx-types` 2.2.0), `problem`, and for `invalidState` a `retryable` flag with `retryAfterSeconds` from the `Retry-After` header. The `message` keeps the previous `"<label> failed: HTTP <status>"` form, with the server's detail appended when there is one, so existing string matching keeps working. Applies to search, document lookup, filter creation, vector search and hybrid search.
- Context: the server now answers a filter token it cannot honour with 400 `unknownFilter` rather than silently searching unfiltered. The text search path rebuilds its filter on every search and never holds a stale token, so this reaches consumers only through the `filter` option of `useVectorSearch` / `useHybridSearch`, where the token is the caller's own: on `unknownFilter`, re-create the filter and retry.

## 3.1.2

### Patch Changes

- A superseded search response can no longer overwrite range slider bounds or the per-query facet layer. The request-id guard in `performSearch` now runs before any state write, so when an older, slower response lands after a newer one, nothing from it reaches the UI. Previously its results were discarded but its bounds were not, leaving sliders and histograms scaled to an earlier query. No timing or request changes.

## 3.1.1

### Patch Changes

- Restore AND as the default for several selected values on one field. 3.1.0 switched this to OR, which broke narrowing on multi-valued fields (a movie tagged both "horror" and "comedy" must match both ticks). The OR behaviour is now opt-in per panel with `<ValueFilterPanel match="any" />` for scalar fields.

  Also fixes react-range's "`values` property is in conflict with the current `step`, `min`, and `max`" warning: `RangeFilterPanel` derives its slider `step` from the precision of the field's values (new `step` prop to override) and snaps thumbs onto the grid, and the Minimum Score slider in `SearchSettingsPanel` uses step 1. Requires `@indxsearch/systm` ^2.6.1.

  3.1.0 is deprecated on npm because of the OR default; upgrade to 3.1.1.

All notable changes to `@indxsearch/intrface` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## 3.1.0

### Minor Changes

- 04afd27: Filter, settings and error-handling fixes across the components.

  - Several selected values on the **same** field are now ORed (a document matches any of them) before the per-field results are ANDed together with the range filters. Previously every value was ANDed, so ticking a second box in one panel returned nothing.
  - A failed `/filters/*` call, search or document lookup now sets `state.error` instead of silently running an unfiltered search or showing an empty result. `SearchResults` renders `authError` / `state.error` in place of the idle placeholder.
  - `ValueFilterPanel` with `displayType="toggle"` stays on and clickable after the filtered response narrows the facet to `{ true }` only (or removes it). The `null → false` merge now applies to boolean toggles only, so `showNull` works on checkbox and button panels and no `false` option is fabricated for non-boolean fields.
  - `RangeFilterPanel` Min/Max inputs keep what you type and commit (clamp/revert) on blur or Enter instead of clamping every keystroke. The panel now reports a field that is not filterable instead of rendering a slider whose filter the server rejects.
  - `SearchSettingsPanel` changes now trigger a new search. A `maxNumberOfRecordsToReturn` set through `setSearchSettings` survives query changes; the "load more" expansion still resets.
  - Filter and sort changes refresh results when `enableFacets={false}`.
  - **Breaking:** `SearchResults` no longer splits string values that start with `[` into arrays. Opt in with the new `parseArrayStrings` prop, which parses only proper JSON or Python-style list literals.
  - `SearchErrorBoundary` documents that it catches render errors only and uses the systm `Button`.

## [3.0.1] - 2026-08-27

### Fixed

- `authError` was missing from the published type declarations (`SearchContextType` and
  `IndxAuthResult`) — the property existed at runtime in 3.0.0 but TypeScript consumers
  could not access it without a compile error. Types only; no runtime change.

---

## [3.0.0] - 2026-08-25

First stable release of the v3 line, for IndxCloudApi v2 (IndxSearchLib v5).
(Supersedes `3.0.0-alpha.20260617`, previously published under the `next` tag.)

### Changed

- **BREAKING**: All dataset operations use the team-scoped IndxCloudApi v2 routes
  (`/api/teams/{team}/datasets/{dataset}/…`). `SearchProvider` takes a required
  `team` prop alongside `dataset`.
- **BREAKING**: Authentication is token-only. The `email`/`password` props and the
  login flow are removed — pass `preAuthenticatedToken` (create a token on the
  IndxCloudApi API-Key page).
- Initialization now probes dataset **status before** opening the session, so a
  mistyped dataset name fails with a clear "not found" error instead of silently
  creating an empty dataset on the server.

### Added

- `authError` on the search context — set when initialization fails (bad token,
  unknown dataset, unreachable server). Previously such failures surfaced only as
  an unhandled promise rejection in the console.

### Compatibility

- Requires IndxCloudApi v2
- `@indxsearch/indx-types` ^2.0.0 · `@indxsearch/systm` ^2.2.0
- React ^19.0.0 · React DOM ^19.0.0

---

## [2.1.1] - 2026-01-21

### Fixed

- **CRITICAL**: Fixed missing TypeScript declaration files (.d.ts) in published package
  - v2.1.0 was published without declaration files, causing TypeScript compilation errors
  - All type definitions are now properly included in the npm package

## [2.1.0] - 2026-01-21

### Added

- Added dependency on `@indxsearch/indx-types` for centralized API type definitions
- Added `RequiredCoverageSetup` type for internal use (all properties guaranteed present)
- Added new CoverageSetup properties: `truncateWordHitLimit`, `truncateWordHitTolerance`, `includePatternMatches`
- Added "Include Pattern Matches" toggle to SearchSettingsPanel

### Fixed

- **BREAKING FIX**: Fixed `SystemStatus.state` → `systemStatus.systemState` to match actual API response
- **BREAKING FIX**: Fixed `SearchResult.documentKey` type from `string` to `number` (Int32) to match API
- Fixed SystemState enum usage with proper numeric comparisons
- Updated CoverageSetup defaults to match IndxCloudApi v1.0.2 specification
- Fixed `truncationScore` default value: 254 → 255

### Changed

- **BREAKING**: Updated CoverageSetup interface to match IndxCloudApi v1.0.2
  - Removed obsolete properties: `coverageMinWordHitsAbs`, `coverageMinWordHitsRelative`, `coverageLcsErrorToleranceRelativeq`, `coverageQLimitForErrorTolerance`
  - These properties no longer exist in the API specification
- Updated SearchSettingsPanel UI to reflect new CoverageSetup parameters
- Removed `truncationScore` input from SearchSettingsPanel UI (still sent to API with default value)
- Now imports `CoverageSetup` and `ScoreEntry` types from `@indxsearch/indx-types`
- Imports `SystemState` enum as value (not just type) for runtime comparisons

### Technical Details

This release aligns `@indxsearch/intrface` with the official IndxCloudApi v1.0.2 Swagger specification. The breaking changes fix discrepancies between the package and the actual API that could cause runtime errors or unexpected behavior.

### Migration Guide

If upgrading from 2.0.x:

1. **SystemStatus access**: Change `statusData.state` to `statusData.systemState`
2. **DocumentKey**: If you're manipulating `documentKey` values, they are now numbers instead of strings
3. **CoverageSetup**: Remove any usage of the deleted properties listed above

### Compatibility

- Requires IndxCloudApi v1.0.2
- Requires `@indxsearch/indx-types` ^1.0.0
- React ^19.0.0
- React DOM ^19.0.0

## [2.0.1] - 2026-01-16

### Fixed

- Fixed search firing 3 times per keystroke instead of 2 (immediate + debounced)
- Fixed reset filters not triggering new search when user clicks "Reset" button
- Fixed filter effect race conditions with automatic range filter cleanups
- Fixed range filter panel automatically triggering searches when cleaning up full-range filters

### Changed

- Added optional `isUserAction` parameter to `resetSingleFilter` method to distinguish between user-initiated actions and automatic code cleanups
- Optimized `coverageSetup` reference preservation in `setSearchSettings` to prevent unnecessary re-renders
- Removed verbose `useMemo` dependencies for `coverageSetup` (replaced with stable reference approach)

### Technical Details

The root cause of the 3-search bug was `RangeFilterPanel` automatically calling `resetSingleFilter` after every search to clean up full-range filters. This was setting the `filtersChangedByUser` flag, causing the filter effect to fire an extra search. The fix distinguishes between user-initiated resets (should trigger search) and automatic cleanups (should not trigger search).

### Compatibility

- Requires IndxCloudApi 1.0.0
- React ^19.0.0
- React DOM ^19.0.0

## [2.0.0] - [Previous Date]

### Added

- Initial public release with major architectural improvements
- Full TypeScript support
- Comprehensive authentication system (bearer token + email/password)
- Error boundary component with fallback UI
- Active filters panel for displaying and managing applied filters
- Range filter panel for numeric filtering
- Value filter panel with checkbox and button display modes
- Sort by panel with dropdown and radio display modes
- Debounced faceted search with optimized performance
- Real-time facet counts and aggregations
- Mobile-responsive design

### Compatibility

- Requires IndxCloudApi 1.0.0
- React ^19.0.0
- React DOM ^19.0.0

---

## How to Update

To update to the latest version:

```bash
npm install @indxsearch/intrface@latest
```

Or with a specific version:

```bash
npm install @indxsearch/intrface@2.1.0
```
