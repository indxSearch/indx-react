// Snippets (30 Nov 2026): a short window of a long text, cut where the search's words sit closest
// together, with them marked, "…" where it is cut. On top of the exact highlights (highlight.ts): the
// same words, met whole or as a word's start, in the field they were met in. With nothing marked, the
// text's start. A window that can start at a sentence's start, a few words back, does, so it reads.
import { highlightParts, type HighlightPart } from './highlight';

export interface Snippet {
  /** The window in parts, the search's words marked. */
  parts: HighlightPart[];
  /** Text was cut before the window ("…" before it). */
  cutStart: boolean;
  /** Text was cut after the window ("…" after it). */
  cutEnd: boolean;
}

/** How many words back the window may move to start at a sentence. */
const SENTENCE_REACH = 6;

/**
 * The window of `size` words of the text holding the most of the marked words, nearest the start on a
 * tie; the text whole when it is no longer. A window that can start at a sentence's start within
 * a few words before it does.
 */
export function snippetParts(text: string, words: { word: string; whole: boolean }[], size = 30): Snippet {
  if (!text) return { parts: [{ text: '', hit: false }], cutStart: false, cutEnd: false };
  // Each word of the text with where it starts and ends.
  const spans: { start: number; end: number }[] = [];
  for (const m of text.matchAll(/\S+/g)) spans.push({ start: m.index!, end: m.index! + m[0].length });
  if (spans.length <= size) return { parts: highlightParts(text, words), cutStart: false, cutEnd: false };

  // Which words hold a mark: the marked parts' places, read back onto the words.
  const marked = new Array<boolean>(spans.length).fill(false);
  let at = 0;
  for (const part of highlightParts(text, words)) {
    if (part.hit) {
      const from = at, to = at + part.text.length;
      spans.forEach((s, i) => { if (s.start < to && s.end > from) marked[i] = true; });
    }
    at += part.text.length;
  }

  // The window with the most marks, sliding a word at a time.
  let best = 0, bestCount = -1, count = 0;
  for (let i = 0; i < spans.length; i++) {
    if (marked[i]) count++;
    if (i >= size && marked[i - size]) count--;
    const start = i - size + 1;
    if (start >= 0 && count > bestCount) { bestCount = count; best = start; }
  }
  if (bestCount <= 0) best = 0;
  else {
    // The marks the window holds, centred in it, all of them kept inside.
    const inside = marked.map((m, i) => (m && i >= best && i < best + size ? i : -1)).filter(i => i >= 0);
    const firstMark = inside[0], lastMark = inside[inside.length - 1];
    const centred = Math.floor((firstMark + lastMark) / 2) - Math.floor(size / 2);
    best = Math.max(lastMark - size + 1, Math.min(firstMark, centred));
    best = Math.max(0, Math.min(best, spans.length - size));
    // A sentence's start near it, before or up to the first mark, the nearest, the marks still inside.
    const isStart = (i: number) => i === 0 || /[.!?]["')\]]?$/.test(text.slice(spans[i - 1].start, spans[i - 1].end));
    let chosen = -1;
    for (let i = Math.max(0, best - SENTENCE_REACH); i <= firstMark; i++) {
      if (i < lastMark - size + 1 || !isStart(i)) continue;
      if (chosen < 0 || Math.abs(i - best) < Math.abs(chosen - best)) chosen = i;
    }
    if (chosen >= 0) best = chosen;
  }
  const last = Math.min(spans.length - 1, best + size - 1);
  const from = spans[best].start, to = spans[last].end;
  return {
    parts: highlightParts(text.slice(from, to), words),
    cutStart: best > 0,
    cutEnd: last < spans.length - 1,
  };
}
