// Copies the three mini games from the stav_arcade project into arcade/.
// Usage: node tools/sync-arcade.mjs <path to stav_arcade>
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
const src = path.resolve(process.argv[2] || ''), out = path.join(import.meta.dirname, '..', 'arcade');
const games = ['melon', 'stack', 'feed'], ok = /\.(html|js|css|woff2)$/;
if (!process.argv[2]) throw new Error('Usage: node tools/sync-arcade.mjs <path to stav_arcade>');
for (const d of ['shared', ...games]) await stat(path.join(src, d));
const swap = (s, from, to, where) => { if (!from.test(s)) throw new Error(`${where}: nothing matches ${from}`); return s.replace(from, to); };

await rm(out, { recursive: true, force: true }); await mkdir(out);
for (const d of ['shared', ...games]) {
  await mkdir(path.join(out, d));
  for (const f of await readdir(path.join(src, d))) if ((ok.test(f) && f !== 'icon.js') || f === 'icon-180.png') await cp(path.join(src, d, f), path.join(out, d, f));
}
// The home button goes back to the break page of this app, not to the arcade's own menu.
for (const g of games) {
  const f = path.join(out, g, 'index.html'); let s = await readFile(f, 'utf8');
  s = swap(s, /href="\.\.\/" aria-label="[^"]*"/, 'href="../../#break" aria-label="חזרה למצב הפסקה"', f);
  s = swap(s, /<link rel="manifest"[^>]*>\r?\n/, '', f);
  await writeFile(f, s);
}
// No service worker here: this app has none.
const kit = path.join(out, 'shared', 'kit.js');
await writeFile(kit, swap(await readFile(kit, 'utf8'), /\/\* -+ page -+ \*\/\s*if \('serviceWorker' in navigator[\s\S]*?\n\}\s*$/, '', kit));
console.log('arcade/ updated');
