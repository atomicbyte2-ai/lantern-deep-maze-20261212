// LANTERN DEEP hand-in (Node 22, standard library only): copies game/ and
// screenshots/ from beside this file to /output (MAKEFUN_OUTPUT_DIR outside
// the grader) and writes dossier.json there with the vendored library.
// Paths resolve from this file's own directory, never the working directory,
// and nothing is ever written next to this file.
import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const dossier = buildDossier(out, caps);
const DOSSIER_LIMIT = 1572864; // 1.5 MiB gate cap
if (dossier.byteLength > DOSSIER_LIMIT) {
  console.error(`dossier.json would be ${dossier.byteLength} bytes, over the 1.5 MiB cap — trim game source or screenshots`);
  process.exit(1);
}
writeFileSync(join(out, 'dossier.json'), dossier);
const shotBytes = statSync(join(out, 'screenshots')).isDirectory()
  ? 'screenshots copied' : 'no screenshots';
console.log(`LANTERN DEEP handed in to ${out} · dossier.json ${dossier.byteLength} bytes · ${shotBytes}`);
