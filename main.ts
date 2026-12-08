// Derby Kilat — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file to /output and writes /output/dossier.json,
// the summary the judge reads, with the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program runs twice in the grader and both runs must write the same bytes: it only copies
// files and derives the dossier from them, so its output is a pure function of the repository.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this bounty: 4 screenshots at most 256 KiB each, game/ at most 993
// files and 48 MiB, every path under game/ at most 1000 bytes, dossier text at most 160 KiB.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written: ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(checkCaps(out));
  process.exitCode = 1;
}

// A short local report of what buildDossier would refuse, so a bad entry is caught here
// instead of at submission: screenshot count and sizes, game file count and bytes.
function checkCaps(outDir) {
  const lines = [];
  const shotsDir = join(outDir, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort()
    : [];
  lines.push(`screenshots: ${shots.length} files (max ${Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES)})`);
  for (const name of shots) {
    const size = lstatSync(join(shotsDir, name)).size;
    const over = size > Math.min(caps.screenshots.max_bytes, DOSSIER_MAX_BYTES) ? ' OVER CAP' : '';
    lines.push(`  ${name}: ${size} bytes${over}`);
  }
  let files = 0;
  let bytes = 0;
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.isFile()) {
        files += 1;
        bytes += lstatSync(p).size;
      }
    }
  };
  walk(join(outDir, 'game'));
  lines.push(`game/: ${files} files, ${bytes} bytes (max ${caps.game_max_files} files, ${caps.game_max_bytes} bytes)`);
  return lines.join('\n');
}
