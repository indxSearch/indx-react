// Exact highlights (29 Nov 2026): the query's words marked in a result's field, where the engine met
// them whole or as the start of a longer word. Read from the search's match report (enableMatchReport),
// which says per record and query word which fields met it and how; the report does not say where in
// the text, so the field's words are folded as the engine folds them and compared. A word met within an
// edit, as a part of a compound, joined or split, or by a synonym is not marked yet: that needs the
// matched word and its place from the library.

/** How the engine met a query word in a field, as the match report names it. */
export type WordMatchHow =
  | 'NotFound' | 'Whole' | 'Prefix' | 'Suffix' | 'Joined' | 'RunTogether' | 'OneEdit' | 'TwoEdits' | 'ThreeEdits' | 'Synonym';

/** One query word in one result: the fields that met it, each with how. */
export interface MatchedWord {
  word: string;
  fields: { field: string; how: WordMatchHow }[];
}

/** A stretch of a field's text, marked or not. */
export interface HighlightPart {
  text: string;
  hit: boolean;
}

// The engine folds a letter to one letter: the Latin letters to their base, a few with no
// decomposition by its own table. Folding one character at a time keeps every mark at its place.
const OWN_FOLDS: Record<string, string> = { 'æ': 'a', 'œ': 'a', 'ø': 'o', 'þ': 'p', 'đ': 'd', 'ł': 'l', 'ħ': 'h' };
const MARKS = /\p{M}/gu;
function foldChar(c: string): string {
  const lower = c.toLowerCase();
  if (lower.length !== 1) return lower;
  return OWN_FOLDS[lower] ?? lower.normalize('NFD').replace(MARKS, '');
}

/** A word of the text: letters and digits, an apostrophe inside it dropped, as the engine reads it. */
const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
const APOSTROPHE = /['’]/;

/** The words a field should mark: those the engine met in it whole or as a word's start. */
export function wordsInField(match: MatchedWord[] | undefined, field: string): { word: string; whole: boolean }[] {
  const out: { word: string; whole: boolean }[] = [];
  for (const m of match ?? []) {
    for (const f of m.fields) {
      if (f.field !== field) continue;
      if (f.how === 'Whole' || f.how === 'Prefix') out.push({ word: m.word, whole: f.how === 'Whole' });
    }
  }
  return out;
}

/**
 * The text in parts, the words given marked: a word of the text equal to one of them, folded as the
 * engine folds, is marked whole; one that starts with a word met as a prefix has that start marked.
 * Nothing to mark gives the text as one part.
 */
export function highlightParts(text: string, words: { word: string; whole: boolean }[]): HighlightPart[] {
  if (!text || words.length === 0) return [{ text: text ?? '', hit: false }];
  const wanted = words.map(w => ({ word: Array.from(w.word).map(foldChar).join(''), whole: w.whole })).filter(w => w.word.length > 0);
  const parts: HighlightPart[] = [];
  let at = 0;
  const push = (to: number, hit: boolean) => {
    if (to <= at) return;
    const piece = text.slice(at, to);
    const last = parts[parts.length - 1];
    if (last && last.hit === hit) last.text += piece; else parts.push({ text: piece, hit });
    at = to;
  };
  for (const m of text.matchAll(WORD)) {
    const start = m.index!;
    // The word folded, with where each folded letter came from.
    let folded = '';
    const from: number[] = [];
    let i = start;
    for (const c of m[0]) {
      if (!APOSTROPHE.test(c)) {
        const f = foldChar(c);
        for (let k = 0; k < f.length; k++) { folded += f[k]; from.push(i); }
      }
      i += c.length;
    }
    const end = start + m[0].length;
    let markTo = -1;
    for (const w of wanted) {
      if (folded === w.word) { markTo = end; break; }
      if (!w.whole && folded.length > w.word.length && folded.startsWith(w.word)) {
        // The prefix's last letter, and the whole of the character it came from.
        const lastFrom = from[w.word.length - 1];
        const next = from.find(p => p > lastFrom) ?? end;
        markTo = Math.max(markTo, next);
      }
    }
    if (markTo < 0) continue;
    push(start, false);
    push(markTo, true);
  }
  push(text.length, false);
  return parts;
}
