// The Black Friday Ledger — entry program (Node 22, standard library only).
//
// Hands the site in: copies this repository's app/ and screenshots/ into the
// output directory and writes /output/dossier.json with the vendored make.fun
// dossier library, exactly as the scorer rebuilds it. The copy skips dotfiles
// (the scorer refuses an output holding one) and walks every directory in
// sorted order, so two runs write the same bytes. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy one tree into another, skipping dotfiles and dot-directories,
// visiting entries in sorted order so the result is deterministic.
function copyTree(fromDir, toDir) {
  mkdirSync(toDir, { recursive: true });
  const names = readdirSync(fromDir).sort();
  for (const name of names) {
    if (name.startsWith('.')) continue;
    const from = join(fromDir, name);
    const to = join(toDir, name);
    if (statSync(from).isDirectory()) copyTree(from, to);
    else copyFileSync(from, to);
  }
}

mkdirSync(out, { recursive: true });
copyTree(join(here, 'app'), join(out, 'app'));
copyTree(join(here, 'screenshots'), join(out, 'screenshots'));

// The scorer's own caps for this bounty: the dossier text holds at most
// 160 KiB of source, at most 4 screenshots of at most 256 KiB each, app/
// at most 993 files and directories and 16 MiB in all.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);
