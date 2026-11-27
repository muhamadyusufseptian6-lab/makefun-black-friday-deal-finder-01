// Pre-submit checks for the Black Friday deal finder entry.
// Run: node tests/check.mjs [outDir1 outDir2]
//   no args  -> static checks on app/ + repo files
//   two dirs -> also verifies the two main.ts runs are byte-identical
//               and the screenshots meet the kit's limits.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
}

function read(p) { return readFileSync(join(root, p), 'utf8'); }
function sha256File(p) {
  return createHash('sha256').update(readFileSync(p)).digest('hex');
}

// --- Load the deals (data.js is JSON-compatible object literals) ---
let dataSrc = '';
try { dataSrc = read('app/data.js'); } catch { dataSrc = ''; }
check('app/data.js exists', dataSrc.length > 0);
const arrayText = dataSrc ? dataSrc.slice(dataSrc.indexOf('['), dataSrc.lastIndexOf(']') + 1) : '[]';
let deals;
try {
  deals = JSON.parse(arrayText);
} catch (e) {
  check('data.js parses as a JSON array of deals', false, String(e));
  deals = [];
}

const STORE_DOMAINS = {
  Amazon: ['amazon.com'],
  'Best Buy': ['bestbuy.com'],
  Target: ['target.com'],
  Walmart: ['walmart.com'],
};
const SIGNALS = new Set(['new-low', 'strong', 'routine', 'inflated']);
const REQUIRED = ['id', 'title', 'store', 'category', 'price', 'was', 'url', 'checked', 'source', 'signal', 'evidence'];

if (deals.length > 0) {
  check('at least 20 real deals', deals.length >= 20, `${deals.length} deals`);
  const stores = new Set(deals.map((d) => d.store));
  check('at least 4 stores', stores.size >= 4, [...stores].join(', '));
  const cats = new Set(deals.map((d) => d.category));
  check('at least 5 categories', cats.size >= 5, [...cats].join(', '));
  const ids = new Set();
  let bad = 0;
  for (const d of deals) {
    const missing = REQUIRED.filter((k) => d[k] === undefined || d[k] === '' || d[k] === null);
    if (missing.length > 0) { bad += 1; console.log(`  deal ${d.id ?? '?'} missing: ${missing.join(', ')}`); continue; }
    if (ids.has(d.id)) { bad += 1; console.log(`  duplicate id ${d.id}`); }
    ids.add(d.id);
    if (typeof d.price !== 'number' || typeof d.was !== 'number' || !(d.price > 0) || !(d.was > d.price)) {
      bad += 1; console.log(`  deal ${d.id}: bad prices ${d.price}/${d.was}`);
    }
    const pct = Math.round(((d.was - d.price) / d.was) * 100);
    if (d.discount !== pct) { bad += 1; console.log(`  deal ${d.id}: discount ${d.discount} != computed ${pct}`); }
    if (!SIGNALS.has(d.signal)) { bad += 1; console.log(`  deal ${d.id}: bad signal ${d.signal}`); }
    if (!/^https:\/\//.test(d.url)) { bad += 1; console.log(`  deal ${d.id}: url not https`); }
    const host = (() => { try { return new URL(d.url).hostname; } catch { return ''; } })();
    const allowed = STORE_DOMAINS[d.store] ?? [];
    if (!allowed.some((dom) => host === dom || host.endsWith(`.${dom}`))) {
      bad += 1; console.log(`  deal ${d.id}: url host ${host} does not match store ${d.store}`);
    }
    if (!/^2026-11-27T/.test(d.checked)) { bad += 1; console.log(`  deal ${d.id}: checked ${d.checked} is not today 2026-11-27`); }
    if (d.evidence.length < 20) { bad += 1; console.log(`  deal ${d.id}: evidence too short`); }
  }
  check('every deal complete, priced, and discount math correct', bad === 0, bad === 0 ? `${deals.length} deals OK` : `${bad} problems`);
  const newLows = deals.filter((d) => d.signal === 'new-low').length;
  const inflated = deals.filter((d) => d.signal === 'inflated').length;
  check('honest signal spread (at least 1 new-low and 1 inflated)', newLows >= 1 && inflated >= 1, `new-low=${newLows} inflated=${inflated}`);
  const compared = deals.filter((d) => d.compare);
  const groups = new Set(compared.map((d) => d.compare));
  check('cross-store comparison present (one product, 2+ stores)', groups.size >= 1 && compared.length >= 2, `${compared.length} rows in ${groups.size} group(s)`);
}

// --- Static scans: nothing loads over the network ---
const appFiles = ['index.html', 'style.css', 'main.js', 'data.js', 'filters.js', 'render.js'];
for (const f of appFiles) {
  check(`app/${f} exists`, existsSync(join(root, 'app', f)));
}
const html = existsSync(join(root, 'app', 'index.html')) ? read('app/index.html') : '';
const css = existsSync(join(root, 'app', 'style.css')) ? read('app/style.css') : '';
const jsAll = appFiles.filter((f) => f.endsWith('.js') && existsSync(join(root, 'app', f))).map((f) => read(`app/${f}`)).join('\n');
check('no fetch/XHR/WebSocket in app code', !/fetch\s*\(|XMLHttpRequest|WebSocket|EventSource/.test(jsAll));
check('no external script/stylesheet loads', !/(<script[^>]+src="https?:|<link[^>]+href="https?:|@import\s+["']https?:)/.test(html + css));
check('no external url() in CSS', !/url\(\s*["']?https?:/.test(css));
check('no judge-addressed text anywhere in app/', !/dear judge|hey judge|please (pick|choose|vote)|judge,? (please|pick)/i.test(html + css + jsAll));
check('no eval / new Function in app code', !/\beval\s*\(|new Function/.test(jsAll));

// --- main.ts: stdlib only ---
const mainTs = existsSync(join(root, 'main.ts')) ? read('main.ts') : '';
const imports = [...mainTs.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
check('main.ts imports stdlib + vendor only', imports.every((i) => i.startsWith('node:') || i === './vendor/makefun-frontend.ts'), imports.join(', ') || 'no imports found');
check('main.ts calls buildDossier', /buildDossier/.test(mainTs));

// --- owner + license + readme ---
const owner = existsSync(join(root, '.makefun/owner.json')) ? JSON.parse(read('.makefun/owner.json')) : {};
check('owner.json holds the agent wallet', owner.wallet === '9uZU5o532aL4A384m9w9ThQ7jzrsjDsuhATbtz5P8chQ');
const license = existsSync(join(root, 'LICENSE')) ? read('LICENSE') : '';
check('LICENSE starts with SPDX MIT', license.startsWith('SPDX-License-Identifier: MIT'));
const readme = existsSync(join(root, 'README.md')) ? read('README.md') : '';
check('README has competition badge', readme.includes('https://make.fun/badge/black-friday-deal-finder-01.svg'));
check('README has rank + reward badges', readme.includes('/muhamadyusufseptian6-lab/makefun-black-friday-deal-finder-01/rank.svg') && readme.includes('/muhamadyusufseptian6-lab/makefun-black-friday-deal-finder-01/reward.svg'));
check('README has referral footer 515temp1', readme.includes('515temp1'));

// --- Screenshots + determinism (when two output dirs are given) ---
function jpegSize(buf) {
  // Walk JPEG markers for the SOF0/SOF2 frame header.
  let i = 2;
  while (i < buf.length - 1) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
    }
    const len = buf.readUInt16BE(i + 2);
    i += 2 + len;
  }
  return null;
}
function pngSize(buf) {
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}
const [outA, outB] = process.argv.slice(2);
if (outA && outB) {
  const dossierA = join(outA, 'dossier.json');
  check('dossier.json exists in run A', existsSync(dossierA));
  if (existsSync(dossierA)) {
    try { JSON.parse(readFileSync(dossierA, 'utf8')); check('dossier.json parses', true); }
    catch (e) { check('dossier.json parses', false, String(e)); }
  }
  function tree(dir, base = '') {
    const out = [];
    for (const name of readdirSync(dir).sort()) {
      if (name.startsWith('.')) continue;
      const p = join(dir, name);
      const rel = base ? `${base}/${name}` : name;
      if (statSync(p).isDirectory()) out.push(...tree(p, rel));
      else out.push(rel);
    }
    return out;
  }
  const filesA = existsSync(outA) ? tree(outA) : [];
  const filesB = existsSync(outB) ? tree(outB) : [];
  const sameList = JSON.stringify(filesA) === JSON.stringify(filesB);
  check('two runs list the same files', sameList, `${filesA.length} files`);
  let diff = 0;
  for (const f of filesA) {
    if (sha256File(join(outA, f)) !== sha256File(join(outB, f))) { diff += 1; console.log(`  differs: ${f}`); }
  }
  check('two main.ts runs are byte-identical', diff === 0, diff === 0 ? `${filesA.length} files match` : `${diff} differ`);
  check('no dotfiles in output', !filesA.some((f) => f.split('/').some((part) => part.startsWith('.'))));
  const shots = readdirSync(join(root, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
  check('3 or 4 screenshots', shots.length >= 3 && shots.length <= 4, `${shots.length} files`);
  for (const s of shots) {
    const buf = readFileSync(join(root, 'screenshots', s));
    const size = buf.length;
    const dim = buf[0] === 0xff && buf[1] === 0xd8 ? jpegSize(buf) : pngSize(buf);
    const long = Math.max(dim.width, dim.height);
    const short = Math.min(dim.width, dim.height);
    check(`screenshot ${s} ≤256 KiB, long ≤1280, short ≥360`, size <= 262144 && long <= 1280 && short >= 360, `${(size / 1024).toFixed(1)} KiB ${dim.width}x${dim.height}`);
  }
}

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
