// Snippets (30 Nov 2026): the window of a long text where the search's words sit closest together,
// marked, "…" where cut; the text's start when nothing is marked; back to a sentence's start when near.
import { describe, expect, it } from 'vitest';
import { snippetParts } from '../core/snippet';

const words = (n: number, from = 1) => Array.from({ length: n }, (_, i) => `w${from + i}`).join(' ');
const flat = (s: ReturnType<typeof snippetParts>) =>
  `${s.cutStart ? '… ' : ''}${s.parts.map(p => (p.hit ? `[${p.text}]` : p.text)).join('')}${s.cutEnd ? ' …' : ''}`;

describe('snippetParts', () => {
  it('a text no longer than the window is whole, marked', () => {
    expect(flat(snippetParts('A warm winter jacket.', [{ word: 'winter', whole: true }], 30))).toBe('A warm [winter] jacket.');
  });

  it('cuts where the words are, with a few words before them, and says it cut', () => {
    const text = `${words(60)} gore-tex membrane keeps you dry on winter rides ${words(60, 100)}`;
    const s = snippetParts(text, [{ word: 'winter', whole: true }, { word: 'membrane', whole: true }], 12);
    expect(s.cutStart).toBe(true);
    expect(s.cutEnd).toBe(true);
    const shown = flat(s);
    expect(shown).toContain('[membrane]');
    expect(shown).toContain('[winter]');
    expect(shown.split(' ').length).toBeLessThanOrEqual(12 + 2);
  });

  it('takes the window with the most of the words', () => {
    const text = `winter ${words(40)} winter jacket waterproof ${words(40, 200)}`;
    const s = snippetParts(text, [{ word: 'winter', whole: true }, { word: 'jacket', whole: true }, { word: 'waterproof', whole: true }], 10);
    expect(flat(s)).toContain('[winter] [jacket] [waterproof]');
  });

  it('starts at a sentence when one starts a few words back', () => {
    const text = `${words(40)}. The membrane is light and it keeps rain out ${words(40, 100)}`;
    const s = snippetParts(text, [{ word: 'rain', whole: true }], 12);
    expect(flat(s).startsWith('… The membrane')).toBe(true);
  });

  it('nothing marked: the start of the text', () => {
    const s = snippetParts(words(80), [], 10);
    expect(s.cutStart).toBe(false);
    expect(s.cutEnd).toBe(true);
    expect(flat(s)).toBe(`${words(10)} …`);
  });
});
