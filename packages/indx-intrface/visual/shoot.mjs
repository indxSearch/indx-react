// Screenshots of visual/facet-list.tsx, and the difference between two (27 Nov 2026).
//
//   node visual/shoot.mjs shoot <name> <recipe-module> [--theme=<css file>] [--page=<fixture>] [--fake=<src path>:<stand-in>]
//   node visual/shoot.mjs compare <a> <b>
//
// `shoot` bundles the page with `recipe` resolved to the module given (a path from the package root,
// exporting ValueFilterPanel), inlines it into one HTML file and pictures it with Chromium's headless
// shell: no server, no browser download, the shell Playwright already keeps. `compare` counts the
// pixels that differ between visual/out/<a>.png and <b>.png and writes <a>-vs-<b>.png, where they
// show light on black. Out of the build and the tests; run on purpose, as a migration's proof.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const out = join(here, 'out');
mkdirSync(out, { recursive: true });

function shell() {
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  const linux = join(homedir(), '.cache', 'ms-playwright');
  for (const base of [cache, linux]) {
    if (!existsSync(base)) continue;
    for (const d of readdirSync(base).filter(d => d.startsWith('chromium_headless_shell-')).sort().reverse()) {
      for (const sub of readdirSync(join(base, d))) {
        const exe = join(base, d, sub, 'chrome-headless-shell');
        if (existsSync(exe)) return exe;
      }
    }
  }
  throw new Error('No chromium_headless_shell in the Playwright cache (npx playwright install chromium-headless-shell).');
}

function picture(html, png, width = 1400, height = 1300) {
  execFileSync(shell(), ['--headless', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${width},${height}`, '--virtual-time-budget=3000', `--screenshot=${png}`, `file://${html}`],
    { stdio: 'ignore' });
}

const PAGE_CSS = `
  *, *::before, *::after { animation: none !important; transition: none !important; }
  body { margin: 0; padding: 24px; background: #fff; }
  .grid { display: grid; grid-template-columns: repeat(var(--columns, 4), var(--column, 300px)); gap: 28px 32px; align-items: start; }
  .case h2 { font: 600 11px/1.4 system-ui, sans-serif; color: #888; text-transform: uppercase; letter-spacing: .04em; margin: 0 0 8px; }
`;

async function shoot(name, recipe, theme, page = 'visual/facet-list.tsx', fake) {
  // A stand-in for one module of src (`hooks/useAsk:visual/fake-useAsk.ts`), so a fixture can picture
  // states that otherwise need a server.
  const [fakePath, fakeWith] = fake ? fake.split(':') : [];
  const plugins = fake ? [{
    name: 'fake',
    setup(b) {
      b.onResolve({ filter: new RegExp(`${fakePath.split('/').pop()}$`) }, args =>
        args.importer.includes('/src/') && !args.importer.endsWith(fakeWith) ? { path: resolve(root, fakeWith) } : undefined);
    },
  }] : [];
  const result = await build({
    entryPoints: [resolve(root, page)],
    bundle: true, write: false, format: 'iife', jsx: 'automatic', outdir: out, minify: false,
    alias: { recipe: resolve(root, recipe) },
    plugins,
    loader: { '.module.css': 'local-css', '.css': 'css', '.svg': 'dataurl', '.woff2': 'dataurl' },
    // Vite's import.meta.env, which a plain bundle lacks; read by the packages for their dev warnings.
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{"DEV":false,"PROD":true,"MODE":"production"}' },
    logLevel: 'error',
  });
  const js = result.outputFiles.find(f => f.path.endsWith('.js')).text;
  const css = result.outputFiles.find(f => f.path.endsWith('.css'))?.text ?? '';
  const themed = theme ? readFileSync(resolve(root, theme), 'utf8') : '';
  const html = join(out, `${name}.html`);
  writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style><style>${PAGE_CSS}</style><style>${themed}</style></head>`
    + `<body><div id="root"></div><script>${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`);
  picture(html, join(out, `${name}.png`));
  console.log(`visual/out/${name}.png`);
}

function compare(a, b) {
  const data = n => 'data:image/png;base64,' + readFileSync(join(out, `${n}.png`)).toString('base64');
  if (readFileSync(join(out, `${a}.png`)).equals(readFileSync(join(out, `${b}.png`)))) {
    console.log(`${a} and ${b}: identical`);
    return;
  }
  const html = join(out, `${a}-vs-${b}.html`);
  writeFileSync(html, `<!doctype html><html><body style="margin:0;background:#000"><canvas id="c"></canvas><pre id="r"></pre><script>
    const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = s; });
    Promise.all([load(${JSON.stringify(data(a))}), load(${JSON.stringify(data(b))})]).then(([x, y]) => {
      const w = Math.max(x.width, y.width), h = Math.max(x.height, y.height);
      const c = document.getElementById('c'); c.width = w; c.height = h;
      const g = c.getContext('2d');
      const read = img => { g.clearRect(0, 0, w, h); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h); };
      const p = read(x).data, q = read(y).data, d = g.createImageData(w, h);
      let n = 0;
      for (let i = 0; i < p.length; i += 4) {
        const diff = Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]);
        if (diff > 0) n++;
        const v = diff > 0 ? 255 : 0; d.data[i] = v; d.data[i + 1] = v * 0.4; d.data[i + 2] = 0; d.data[i + 3] = 255;
      }
      g.putImageData(d, 0, 0);
      document.getElementById('r').textContent = 'DIFF ' + n;
    });
  </script></body></html>`);
  const dom = execFileSync(shell(), ['--headless', '--virtual-time-budget=3000', '--dump-dom', `file://${html}`]).toString();
  const n = /DIFF (\d+)/.exec(dom)?.[1];
  picture(html, join(out, `${a}-vs-${b}.png`));
  console.log(`${a} and ${b}: ${n ?? '?'} pixels differ; visual/out/${a}-vs-${b}.png`);
}

const [cmd, x, y, ...rest] = process.argv.slice(2);
const theme = rest.find(r => r.startsWith('--theme='))?.slice('--theme='.length);
const page = rest.find(r => r.startsWith('--page='))?.slice('--page='.length);
const fake = rest.find(r => r.startsWith('--fake='))?.slice('--fake='.length);
if (cmd === 'shoot') await shoot(x, y, theme, page, fake);
else if (cmd === 'compare') compare(x, y);
else console.log('node visual/shoot.mjs shoot <name> <recipe-module> [--theme=<css>] | compare <a> <b>');
