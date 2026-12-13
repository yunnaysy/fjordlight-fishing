// Fjordlight submission builder: a tiny Node 22 program using only the standard library.
// It assembles the hand-in directory, then fingerprints it with make.fun's own dossier writer.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output directory defaults to /output when MAKEFUN_OUTPUT_DIR is not set.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's limits for this bounty: 4 screenshots of at most 256 KiB, and game/ within
// 993 entries (game/ plus screenshots/ and dossier.json must fit the platform's 1000-entry cap)
// and 48 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy the playable game and its four screenshots into the hand-in directory. */
function copyDeliverables(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

/** Ask make.fun's library to describe the copied files, refusing bad input with a clear reason. */
function writeDossier(): void {
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error('main.ts: the dossier could not be written because ' + err.message);
    process.exitCode = 1;
  }
}

copyDeliverables();
writeDossier();
