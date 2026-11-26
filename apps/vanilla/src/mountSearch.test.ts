// The no-framework page against a mock Indx server: a visitor types, ticks a facet, sorts, and the
// page shows what the server answered. That the bundle holds no React is checked on the build
// (`npm run check:no-react`).
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { mountSearch, type MountedSearch } from './mountSearch';

const DS = 'http://indx.test/api/teams/team/datasets/shop';
const FACETS = { category: [{ key: 'running', value: 30 }, { key: 'trail', value: 15 }] };
const sent: any[] = [];

const server = setupServer(
  http.get(`${DS}/status`, () => HttpResponse.json({ systemState: 'Ready', documentCount: 2 })),
  http.get(`${DS}/fields/filterable`, () => HttpResponse.json(['category'])),
  http.get(`${DS}/fields/facetable`, () => HttpResponse.json(['category'])),
  http.get(`${DS}/fields/sortable`, () => HttpResponse.json(['price'])),
  http.get(`${DS}/fields/configuration`, () => HttpResponse.json([
    { fieldName: 'category', fieldType: 'String' },
    { fieldName: 'price', fieldType: 'Number' },
  ])),
  http.post(`${DS}/filters/value`, async ({ request }) => {
    const { fieldName, value } = await request.json() as { fieldName: string; value: string };
    return HttpResponse.json({ hashString: `${fieldName}=${value}` });
  }),
  http.post(`${DS}/search`, async ({ request }) => {
    const body = await request.json() as any;
    if (body.text) sent.push(body);
    const trail = body.filter !== undefined;
    return HttpResponse.json({
      records: [{ documentKey: 1, score: 90 }, ...(trail ? [] : [{ documentKey: 2, score: 80 }])],
      documents: [{ title: 'Trail shoe' }, ...(trail ? [] : [{ title: 'Road shoe' }])],
      facets: FACETS,
      count: trail ? 1 : 2,
      isFallback: false,
    });
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
// The page keeps its search in the address (connectRouting): each test starts from a clean one.
afterEach(() => { server.resetHandlers(); sent.length = 0; mounted?.destroy(); window.history.replaceState(null, '', '/'); });
afterAll(() => server.close());

let mounted: MountedSearch | undefined;

function mount() {
  const root = document.createElement('main');
  document.body.append(root);
  mounted = mountSearch(root, { url: 'http://indx.test', team: 'team', dataset: 'shop', preAuthenticatedToken: 'key' });
  return root;
}

async function until(ok: () => boolean, ms = 2000) {
  const end = Date.now() + ms;
  while (!ok()) {
    if (Date.now() > end) throw new Error('timed out');
    await new Promise(r => setTimeout(r, 10));
  }
}

const titles = (root: HTMLElement) => [...root.querySelectorAll('.results li')].map(li => li.textContent);
const status = (root: HTMLElement) => root.querySelector('.status')!.textContent;

function type(root: HTMLElement, text: string) {
  const input = root.querySelector<HTMLInputElement>('input[type="search"]')!;
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('a search page with no framework', () => {
  it('opens the dataset and waits for typing', async () => {
    const root = mount();
    expect(status(root)).toBe('Opening the dataset');
    await until(() => status(root) === 'Type to search');
    expect([...root.querySelectorAll('select option')].map(o => o.textContent))
      .toEqual(['Relevance', 'price, lowest first', 'price, highest first']);
  });

  it('searches what is typed and shows the records with the facets', async () => {
    const root = mount();
    await until(() => status(root) === 'Type to search');
    type(root, 'shoe');
    await until(() => titles(root).length === 2);
    expect(titles(root)).toEqual(['Trail shoe', 'Road shoe']);
    expect(status(root)).toBe('2 results');
    await until(() => root.querySelectorAll('.facets input').length === 2);
    expect(root.querySelector('.facets .panel-title')!.textContent).toBe('category');
  });

  it('a ticked facet value filters the list', async () => {
    const root = mount();
    await until(() => status(root) === 'Type to search');
    type(root, 'shoe');
    await until(() => root.querySelectorAll('.facets input').length === 2);
    const trail = root.querySelector<HTMLInputElement>('.facets input[value="trail"]')!;
    trail.checked = true;
    trail.dispatchEvent(new Event('change', { bubbles: true }));
    await until(() => titles(root).length === 1);
    expect(sent.at(-1).filter).toBeDefined();
    expect(root.querySelector<HTMLInputElement>('.facets input[value="trail"]')!.checked).toBe(true);
    expect(status(root)).toBe('1 results');
  });

  it('a panel opens and closes from its header', async () => {
    const root = mount();
    await until(() => status(root) === 'Type to search');
    type(root, 'shoe');
    await until(() => root.querySelectorAll('.facets input').length === 2);
    const header = () => root.querySelector<HTMLButtonElement>('.panel-header')!;
    header().click();
    expect(root.querySelectorAll('.facets input')).toHaveLength(0);
    expect(header().getAttribute('aria-expanded')).toBe('false');
    header().click();
    expect(root.querySelectorAll('.facets input')).toHaveLength(2);
  });

  it('lists ten values, then more on asking, and never "null"', async () => {
    const many = [...Array.from({ length: 25 }, (_, i) => ({ key: `v${i}`, value: 25 - i })), { key: 'null', value: 99 }];
    server.use(http.post(`${DS}/search`, () => HttpResponse.json({
      records: [{ documentKey: 1, score: 90 }], documents: [{ title: 'Trail shoe' }],
      facets: { category: many }, count: 1, isFallback: false,
    })));
    const root = mount();
    await until(() => status(root) === 'Type to search');
    type(root, 'shoe');
    await until(() => root.querySelectorAll('.facets input').length === 10);
    const more = root.querySelector<HTMLButtonElement>('.facets .ghost')!;
    expect(more.textContent).toBe('Show 15 more of 25 total');
    more.click();
    expect(root.querySelectorAll('.facets input')).toHaveLength(25);
    expect(root.querySelector('.facets .ghost')).toBeNull();
    expect(root.querySelector('.facets input[value="null"]')).toBeNull();
  });

  it('a chosen order is sent with the search', async () => {
    const root = mount();
    await until(() => status(root) === 'Type to search');
    type(root, 'shoe');
    await until(() => titles(root).length === 2);
    const sort = root.querySelector('select')!;
    sort.value = 'price:desc';
    sort.dispatchEvent(new Event('change', { bubbles: true }));
    await until(() => sent.some(b => b.sortBy === 'price'));
    expect(sent.at(-1)).toMatchObject({ sortBy: 'price', sortAscending: false });
    expect(sort.value).toBe('price:desc');
  });

});
