// The facet list by keyboard (27 Nov 2026): radios are a radio group, one tab stop on the chosen value
// (or the first that can be chosen), the arrows moving between them and choosing as they go; checkboxes
// keep a stop each. Held to the WAI-ARIA patterns by UI SDK's checkPattern, on the neutral recipe, whose
// controls are the primitive's.
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { checkPattern } from '@ui-sdk/core/testing';
import { SearchProvider } from '../context/SearchContext';
import { ValueFilterPanel } from '../neutral/ValueFilterPanel';
import { server } from './mocks/server';
import { RECORDS } from './mocks/fixtures';

(globalThis as { __UI_SDK_STRICT__?: boolean }).__UI_SDK_STRICT__ = true;

const DS = 'http://localhost/api/teams/team/datasets/test';
const COLORS = [{ key: 'red', value: 2 }, { key: 'blue', value: 1 }, { key: 'green', value: 1 }, { key: 'mauve', value: 0 }];
const filtersSent: (string | undefined)[] = [];

function serve() {
  filtersSent.length = 0;
  server.use(
    http.get(`${DS}/fields/filterable`, () => HttpResponse.json(['color'])),
    http.get(`${DS}/fields/facetable`, () => HttpResponse.json(['color'])),
    http.post(`${DS}/search`, async ({ request }) => {
      const body = await request.json() as { filter?: { hashString: string }; maxNumberOfRecordsToReturn: number };
      if (body.maxNumberOfRecordsToReturn > 0) filtersSent.push(body.filter?.hashString);
      // The engine narrows a radio's field only in the main search; its counts come from one without it.
      return HttpResponse.json({ records: RECORDS, facets: { color: COLORS }, isFallback: false });
    }),
  );
}

function renderPanel(props: Partial<React.ComponentProps<typeof ValueFilterPanel>>) {
  return render(
    <SearchProvider url="http://localhost" team="team" dataset="test" preAuthenticatedToken="test-token" allowEmptySearch enableFacets facetDebounceDelayMillis={0}>
      <ValueFilterPanel field="color" label="Color" {...props} />
    </SearchProvider>,
  );
}

const stops = () => screen.getAllByRole('radio').filter(r => r.getAttribute('tabindex') !== '-1');

describe('radios', () => {
  it('are one radio group, named by the panel, held to the WAI-ARIA pattern', async () => {
    serve();
    renderPanel({ control: 'radio' });
    const group = await screen.findByRole('radiogroup', { name: 'Color' });
    await checkPattern(group, 'radio-group');
  });

  it('take one tab stop, on the first value until one is chosen, then on the chosen one', async () => {
    serve();
    renderPanel({ control: 'radio' });
    await screen.findByRole('radiogroup');
    expect(stops().map(r => r.getAttribute('aria-checked'))).toEqual(['false']);
    expect(stops()[0]).toBe(screen.getByRole('radio', { name: 'red' }));

    fireEvent.click(screen.getByRole('radio', { name: 'blue' }));
    await waitFor(() => expect(screen.getByRole('radio', { name: 'blue' }).getAttribute('aria-checked')).toBe('true'));
    expect(stops()).toEqual([screen.getByRole('radio', { name: 'blue' })]);
  });

  it('move with the arrows and choose as they go, searching with the value', async () => {
    serve();
    renderPanel({ control: 'radio' });
    const red = await screen.findByRole('radio', { name: 'red' });
    red.focus();
    fireEvent.keyDown(red, { key: 'ArrowDown' });
    await waitFor(() => expect(screen.getByRole('radio', { name: 'blue' }).getAttribute('aria-checked')).toBe('true'));
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'blue' }));
    await waitFor(() => expect(filtersSent.at(-1)).toBe('color=blue'));
  });
});

describe('checkboxes', () => {
  it('keep a tab stop each, and pass the checkbox pattern', async () => {
    serve();
    renderPanel({});
    const boxes = await screen.findAllByRole('checkbox');
    expect(boxes.filter(b => !b.hasAttribute('disabled')).every(b => b.getAttribute('tabindex') !== '-1')).toBe(true);
    await checkPattern(boxes[0], 'checkbox');
  });
});
