// Merges every question file into data/all.json (the only file the app loads) and validates it.
// Run:  node scripts/build.mjs
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sources = [
  ['real', ['real']],
  ['practice', ['practice']],
  ['new', ['ei-1', 'ei-2', 'ei-3', 'ai-1', 'ai-2', 'ai-3', 'si-1', 'si-2', 'si-3', 'mc-1', 'mc-2', 'mc-3', 'calc']],
  ['web', ['web-ei-1', 'web-ei-2', 'web-ai-1', 'web-ai-2', 'web-si-1', 'web-si-2', 'web-mc-1', 'web-mc-2']],
];
const CATS = new Set(['EI', 'AI', 'SI', 'MC']);
const all = [], ids = new Set(), texts = new Map(), problems = [];

for (const [src, files] of sources) {
  for (const f of files) {
    const p = join(root, 'data', f + '.json');
    if (!existsSync(p)) { problems.push(`missing file ${f}.json`); continue; }
    for (const x of JSON.parse(readFileSync(p, 'utf8'))) {
      const bad = (m) => problems.push(`${x.id}: ${m}`);
      if (!x.id || ids.has(x.id)) bad('missing/duplicate id');
      ids.add(x.id);
      if (!CATS.has(x.cat)) bad('bad cat');
      if (!x.q || !x.qt || !x.e) bad('missing text');
      if (!Array.isArray(x.c) || x.c.length !== 4 || new Set(x.c.map((s) => s.trim().toLowerCase())).size !== 4) bad('choices');
      if (!Array.isArray(x.ct) || x.ct.length !== 4) bad('thai choices');
      if (!Number.isInteger(x.a) || x.a < 0 || x.a > 3) bad('answer index');
      const key = x.q.trim().toLowerCase();
      if (texts.has(key)) bad(`same question text as ${texts.get(key)}`);
      texts.set(key, x.id);
      all.push({ id: x.id, cat: x.cat, src, q: x.q, qt: x.qt, c: x.c, ct: x.ct, a: x.a, e: x.e });
    }
  }
}

const count = (fn) => all.filter(fn).length;
console.log('total', all.length, '| real', count((x) => x.src === 'real'), '| practice', count((x) => x.src === 'practice'), '| new', count((x) => x.src === 'new'), '| web', count((x) => x.src === 'web'));
for (const c of CATS) console.log(' ', c, count((x) => x.cat === c));
if (problems.length) { console.log('PROBLEMS:\n' + problems.join('\n')); process.exitCode = 1; }
writeFileSync(join(root, 'data/all.json'), JSON.stringify(all));

// reference pages consulted for the web-researched set (deduplicated by URL)
const srcDir = join(root, 'data/sources'), refs = new Map();
if (existsSync(srcDir)) {
  for (const f of readdirSync(srcDir).filter((f) => f.endsWith('.json')).sort()) {
    for (const r of JSON.parse(readFileSync(join(srcDir, f), 'utf8'))) {
      if (r && /^https?:\/\//.test(r.url || '') && !refs.has(r.url)) refs.set(r.url, { url: r.url, title: r.title || r.url });
    }
  }
}
writeFileSync(join(root, 'data/sources.json'), JSON.stringify([...refs.values()]));
console.log('reference pages', refs.size);
