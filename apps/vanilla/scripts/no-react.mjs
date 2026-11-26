// Fails if the built page carries React: the point of this app is a search page without it.
// React's runtime always contains these strings, minified or not.
import { readdirSync, readFileSync } from 'node:fs';
const dir = new URL('../dist/assets/', import.meta.url);
const marks = ['react.element', 'react.transitional.element', '__CLIENT_INTERNALS_DO_NOT_USE', 'react-dom'];
const js = readdirSync(dir).filter(f => f.endsWith('.js'));
let bytes = 0;
for (const f of js) {
  const text = readFileSync(new URL(f, dir), 'utf8');
  bytes += text.length;
  const hit = marks.find(m => text.includes(m));
  if (hit) { console.error(`${f} carries React ("${hit}")`); process.exit(1); }
}
console.log(`no React in ${js.length} file(s), ${(bytes / 1024).toFixed(1)} kB of script`);
