/** Gzipped JS and CSS each route needs on a cold load, from the Vite manifest. Run after `pnpm build`. */
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'));
const gzipped = (file) => gzipSync(readFileSync(`dist/${file}`), { level: 9 }).length;
const kb = (bytes) => `${(bytes / 1000).toFixed(1)} kB`;

function files(key, seen = new Set()) {
  if (seen.has(key)) return seen;
  seen.add(key);
  for (const next of manifest[key].imports ?? []) files(next, seen);
  return seen;
}
const total = (keys) => [...keys].reduce((sum, key) => sum + gzipped(manifest[key].file), 0);

const entry = Object.keys(manifest).find((key) => manifest[key].isEntry);
const shell = files(entry);
console.log(`shell JS (every route)  ${kb(total(shell))}`);
console.log(`CSS (every route)       ${kb(manifest[entry].css.reduce((sum, file) => sum + gzipped(file), 0))}`);
for (const key of manifest[entry].dynamicImports) {
  const all = files(key, new Set(shell));
  console.log(`${key.replace(/.*\/|\.tsx/g, '').padEnd(20)} ${kb(total(all)).padStart(9)} total, ${kb(total(all) - total(shell)).padStart(8)} own`);
}
