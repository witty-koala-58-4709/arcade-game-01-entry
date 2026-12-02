// main.ts — the hand-in program for the SALVAGE RUN arcade entry.
//
// It copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier from the kit's
// vendor/makefun-game.ts library. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output. Node 22, standard library only, no network.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));

// The grader mounts a writable /output; locally, MAKEFUN_OUTPUT_DIR stands in.
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The dossier caps this bounty gates on: 160 KiB of source text, at most 4
// screenshots of 256 KiB each, and the game tree limits from the rules.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

function copyTree(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  cpSync(sourceDir, targetDir, { recursive: true, dereference: false });
}

// Empty the output directory without removing the directory itself. In the
// grader /output is a mount point the program cannot delete, so removing it
// fails with EACCES and the whole run exits 1. Deleting only the entries
// inside is enough to keep a stale file from leaking in, and the mkdirSync
// afterwards is a harmless no-op when the directory already exists.
function clearOutputDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function main(): void {
  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');
  if (!existsSync(gameDir)) throw new Error('game/: no such directory in this repository');
  if (!existsSync(shotsDir)) throw new Error('screenshots/: no such directory in this repository');

  // Start from a clean output directory so a stale file can never leak in.
  clearOutputDir(OUTPUT_DIR);

  copyTree(gameDir, join(OUTPUT_DIR, 'game'));
  copyTree(shotsDir, join(OUTPUT_DIR, 'screenshots'));

  // The dossier is built from what was just copied, so it always describes
  // exactly what the grader will read.
  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);

  console.log(`SALVAGE RUN handed in: game/ + screenshots/ copied to ${OUTPUT_DIR}`);
  console.log(`dossier.json written (${dossier.length} bytes)`);
}

main();
