// Post-build step: inline the Vite IIFE bundle + CSS into ONE self-contained
// HTML file that runs by double-clicking in any modern browser — no server,
// no npm, no internet. Run automatically by `npm run build:standalone`.
//
// The JS bundle is emitted as a classic IIFE (vite.config.ts), so it is
// inlined as a plain <script> (NOT type="module"). Inline classic scripts
// execute fine from the file:// protocol, which is what makes the
// double-click workflow work.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = resolve(root, 'dist');
const jsPath = resolve(distDir, 'app.js');
const cssPath = resolve(distDir, 'app.css');
const outPath = resolve(root, 'a321neo-fuel-simulator.html');

if (!existsSync(jsPath)) {
  console.error('Missing dist/app.js — run `vite build` first.');
  process.exit(1);
}

const js = readFileSync(jsPath, 'utf8');
const css = existsSync(cssPath) ? readFileSync(cssPath, 'utf8') : '';

// Guard against accidentally inlining a chunk that still uses ES-module syntax
// (would not run as a classic script). Our IIFE build should never trip this.
if (/^\s*(import|export)\s/m.test(js)) {
  console.warn(
    'Warning: bundle appears to contain ES-module syntax; ' +
      'the standalone file may not run from file://.',
  );
}

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta
      name="description"
      content="Educational A321neo-inspired automated fuel system simulator dashboard."
    />
    <title>A321neo Automated Fuel System Simulator</title>
    <style>${css}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>${js}</script>
  </body>
</html>
`;

writeFileSync(outPath, html, 'utf8');
const kb = (Buffer.byteLength(html) / 1024).toFixed(0);
console.log(`Wrote standalone ${outPath} (${kb} kB, fully self-contained).`);
