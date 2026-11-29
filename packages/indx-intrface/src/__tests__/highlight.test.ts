// Exact highlights (29 Nov 2026): the words the engine met whole or as a word's start, marked in the
// field it met them in, folded as the engine folds.
import { describe, expect, it } from 'vitest';
import { highlightParts, wordsInField, type MatchedWord } from '../core/highlight';

const marked = (text: string, words: { word: string; whole: boolean }[]) =>
  highlightParts(text, words).map(p => (p.hit ? `[${p.text}]` : p.text)).join('');

describe('highlightParts', () => {
  it('marks a whole word wherever the text holds it, in any case', () => {
    expect(marked('The Godfather and the godfather part II', [{ word: 'godfather', whole: true }]))
      .toBe('The [Godfather] and the [godfather] part II');
  });

  it('marks only the start of a longer word met as a prefix', () => {
    expect(marked('Melkesjokolade og melk', [{ word: 'melk', whole: false }])).toBe('[Melk]esjokolade og [melk]');
  });

  it('does not mark a word met whole inside a longer one', () => {
    expect(marked('Spiderman', [{ word: 'spider', whole: true }])).toBe('Spiderman');
  });

  it('folds as the engine folds: accents, and æ, ø and the like to one letter', () => {
    expect(marked('Amélie på Grünerløkka', [{ word: 'amelie', whole: true }, { word: 'grunerlokka', whole: true }]))
      .toBe('[Amélie] på [Grünerløkka]');
    expect(marked('Ærlig talt', [{ word: 'ar', whole: false }])).toBe('[Ær]lig talt');
  });

  it('reads an apostrophe inside a word as the engine does, joined', () => {
    expect(marked("Schindler's List", [{ word: 'schindlers', whole: true }])).toBe("[Schindler's] List");
  });

  it('leaves the text whole with nothing to mark', () => {
    expect(highlightParts('Alien', [])).toEqual([{ text: 'Alien', hit: false }]);
    expect(highlightParts('', [{ word: 'x', whole: true }])).toEqual([{ text: '', hit: false }]);
  });
});

describe('wordsInField', () => {
  const match: MatchedWord[] = [
    { word: 'tom', fields: [{ field: 'actors', how: 'Whole' }, { field: 'title', how: 'Prefix' }] },
    { word: 'hanks', fields: [{ field: 'actors', how: 'OneEdit' }] },
    { word: 'film', fields: [{ field: 'title', how: 'Synonym' }] },
  ];

  it('takes a field\'s exact hits only: whole and prefix, never an edit or a synonym', () => {
    expect(wordsInField(match, 'actors')).toEqual([{ word: 'tom', whole: true }]);
    expect(wordsInField(match, 'title')).toEqual([{ word: 'tom', whole: false }]);
    expect(wordsInField(match, 'description')).toEqual([]);
    expect(wordsInField(undefined, 'title')).toEqual([]);
  });
});
