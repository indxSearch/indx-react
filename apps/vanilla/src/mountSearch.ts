// A search page with no framework: the DOM, and createSearch from @indxsearch/intrface/core. This
// is the same thin layer SearchProvider is for React - subscribe, render the snapshot, call the
// actions - and the check that the search itself needs nothing of React (25 Nov 2026).
//
// Raw elements here, not systm components: systm's components are React's, and this page is the
// case without it. page.css copies systm's values for them, on systm's tokens.
import { connectRouting, createSearch, type SearchController, type SearchOptions, type SearchSnapshot } from '@indxsearch/intrface/core';

export interface MountedSearch {
  search: SearchController;
  /** Stops the search and empties the element. */
  destroy(): void;
}

interface FacetValue { key: string; value: number | null }

export function mountSearch(root: HTMLElement, options: SearchOptions): MountedSearch {
  const search = createSearch(options);

  root.innerHTML = `
    <div class="page">
      <header>
        <label class="search">
          <svg width="21" height="15" viewBox="0 0 7 5" aria-hidden="true"><path d="M2 0H4V1H5V3H4V4H2V3H1V1H2ZM3 1H2V3H4V1ZM5 4H6V5H5Z"/></svg>
          <input type="search" aria-label="Search" placeholder="Type to search" />
        </label>
        <span class="select">
          <select aria-label="Sort"></select>
          ${icon(CHEVRON_DOWN, 14)}
        </span>
      </header>
      <aside class="facets" aria-label="Filters"></aside>
      <section class="results" aria-live="polite">
        <div class="status"></div>
        <ol></ol>
      </section>
    </div>`;
  const input = root.querySelector<HTMLInputElement>('input[type="search"]')!;
  const sort = root.querySelector<HTMLSelectElement>('select')!;
  const facets = root.querySelector<HTMLElement>('.facets')!;
  const status = root.querySelector<HTMLElement>('.status')!;
  const list = root.querySelector<HTMLOListElement>('.results ol')!;

  // The visitor's actions go to the search; the search decides when to send.
  input.addEventListener('input', () => search.setQuery(input.value));
  sort.addEventListener('change', () => {
    const [field, direction] = sort.value.split(':');
    search.setSort(field || null, direction === 'asc');
  });
  facets.addEventListener('change', e => {
    const box = e.target as HTMLInputElement;
    if (box.dataset.field) search.toggleFilter(box.dataset.field, box.value);
  });
  // A panel's header opens and closes it; its last button shows more values. What the visitor
  // opened, closed and widened is the page's own, kept between redraws.
  const closed = new Set<string>();
  const shown = new Map<string, number>();
  facets.addEventListener('click', e => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-field]');
    if (!button) return;
    const field = button.dataset.field!;
    if (button.dataset.action === 'toggle') {
      if (closed.has(field)) closed.delete(field); else closed.add(field);
    } else {
      shown.set(field, (shown.get(field) ?? LIMIT) + MORE);
    }
    drawFacets(search.getSnapshot());
  });
  function drawFacets({ state }: SearchSnapshot) {
    facets.replaceChildren(...state.facetableFields
      .filter(field => state.fieldTypes[field] !== 'Number')
      .map(field => facetGroup(
        field,
        ((state.facets?.[field] ?? []) as FacetValue[]).filter(v => v.key !== 'null'),
        state.filters[field] ?? [],
        !closed.has(field),
        shown.get(field) ?? LIMIT,
      )));
  }

  // Each part is drawn again only when what it shows has changed.
  let drawn: SearchSnapshot | null = null;
  function render() {
    const snap = search.getSnapshot();
    const { state } = snap;
    const was = drawn?.state;
    drawn = snap;
    placeholder(snap);
    // The text from elsewhere (the address, on Back) shows in the field; what is typed is already there.
    if (input.value !== state.query) input.value = state.query;

    if (state.sortableFields !== was?.sortableFields || state.sortBy !== was?.sortBy || state.sortAscending !== was?.sortAscending) {
      sort.replaceChildren(
        option('', 'Relevance'),
        ...state.sortableFields.flatMap(f => [option(`${f}:asc`, `${f}, lowest first`), option(`${f}:desc`, `${f}, highest first`)]),
      );
      sort.value = state.sortBy ? `${state.sortBy}:${state.sortAscending ? 'asc' : 'desc'}` : '';
    }

    if (state.facets !== was?.facets || state.filters !== was?.filters) {
      // New counts start each list at its first values again, as ValueFilterPanel does.
      if (state.facets !== was?.facets) shown.clear();
      drawFacets(snap);
    }

    if (state.results !== was?.results || state.resultsSuppressed !== was?.resultsSuppressed) {
      const shown = state.resultsSuppressed ? [] : state.results ?? [];
      list.replaceChildren(...shown.map(r => {
        const li = document.createElement('li');
        li.textContent = titleOf(r.document);
        li.addEventListener('click', () => void search.selectResult(r));
        return li;
      }));
    }
  }

  function placeholder({ state, isFetchingInitial, authError }: SearchSnapshot) {
    status.classList.toggle('error', !!(authError || state.error));
    status.textContent =
      authError ? authError
        : state.error ? state.error
        : isFetchingInitial ? 'Opening the dataset'
        : state.resultsSuppressed ? 'Type to search'
        : state.isLoading && !state.results ? 'Searching'
        : state.results?.length === 0 ? 'No results'
        : state.countedTotal !== undefined ? `${state.countedTotal} results`
        : '';
  }

  const unsubscribe = search.subscribe(render);
  // The search in the address, read before the start so the first search is the address's.
  const unroute = connectRouting(search);
  render();
  search.start();

  return {
    search,
    destroy() {
      unsubscribe();
      unroute();
      search.stop();
      root.replaceChildren();
    },
  };
}

function option(value: string, label: string) {
  const o = document.createElement('option');
  o.value = value;
  o.textContent = label;
  return o;
}

// ValueFilterPanel's defaults: ten values, then fifty more at a time; no "null" value.
const LIMIT = 10;
const MORE = 50;

// pixl's icons (Chevron_down, Plus, Minus): 7 x 5 pixel paths.
const CHEVRON_DOWN = 'M1 1H2V2H3V3H4V2H5V1H6V2H5V3H4V4H3V3H2V2H1Z';
const PLUS = 'M3 0H4V2H6V3H4V5H3V3H1V2H3Z';
const MINUS = 'M1 2H6V3H1Z';

function icon(path: string, size: number) {
  return `<svg width="${size}" height="${Math.round(size * 5 / 7)}" viewBox="0 0 7 5" aria-hidden="true"><path d="${path}"/></svg>`;
}

/** A field's panel, as FilterPanelBase draws it: a header that opens and closes it, then the values. */
function facetGroup(field: string, values: FacetValue[], selected: string[], open: boolean, visible: number) {
  const panel = document.createElement('section');
  panel.className = 'panel';
  const header = document.createElement('button');
  header.type = 'button';
  header.className = 'panel-header';
  header.dataset.field = field;
  header.dataset.action = 'toggle';
  header.setAttribute('aria-expanded', String(open));
  header.setAttribute('aria-label', `${field}: ${open ? 'Collapse panel' : 'Expand panel'}`);
  header.innerHTML = `<span class="panel-title"></span>${icon(open ? MINUS : PLUS, 14)}`;
  header.querySelector('.panel-title')!.textContent = field;
  panel.append(header);
  if (!open) return panel;

  const body = document.createElement('div');
  body.className = 'panel-body';
  body.setAttribute('role', 'region');
  body.setAttribute('aria-label', field);
  // A ticked value stays in sight however far down the list it is.
  const listed = values.filter((v, i) => i < visible || selected.includes(v.key));
  for (const { key, value } of listed) {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = key;
    box.dataset.field = field;
    box.checked = selected.includes(key);
    const name = document.createElement('span');
    name.textContent = key;
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = value == null ? '' : String(value);
    label.append(box, name, count);
    body.append(label);
  }
  if (values.length > visible) {
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'ghost';
    more.dataset.field = field;
    more.dataset.action = 'more';
    more.textContent = `Show ${Math.min(MORE, values.length - visible)} more of ${values.length} total`;
    body.append(more);
  }
  panel.append(body);
  return panel;
}

/** A record's title: its `title` or `name`, else its first text. */
function titleOf(document: Record<string, unknown>): string {
  const named = document.title ?? document.name;
  if (typeof named === 'string') return named;
  const text = Object.values(document).find(v => typeof v === 'string');
  return typeof text === 'string' ? text : JSON.stringify(document);
}
