// Arvud hand-in program (Node 22, standard library only). It copies the static site app/ and the
// screenshots/ beside this file to the output directory (/output, or $MAKEFUN_OUTPUT_DIR outside the
// grader), then writes dossier.json with the vendored make.fun library and prints a short summary.
// Run it with `node main.ts`; serve the site itself with `node serve.ts`.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(out, 'dossier.json'), dossier);

const appFiles = readdirSync(join(here, 'app'), { recursive: true }).filter((entry) => statSync(join(here, 'app', entry.toString())).isFile());
const appBytes = appFiles.reduce((total, entry) => total + statSync(join(here, 'app', entry.toString())).size, 0);
const shots = readdirSync(join(here, 'screenshots')).filter((name) => /\.(jpe?g|png)$/i.test(name));
const dossierText = JSON.parse(Buffer.from(dossier).toString('utf8')).text;
console.log(`copied app/ (${appFiles.length} files, ${appBytes} bytes) and screenshots/ (${shots.length} files) to ${out}`);
console.log(`wrote ${join(out, 'dossier.json')} (${dossier.length} bytes); text block ${Buffer.byteLength(dossierText)} bytes, cut=${dossierText.includes('[Cut at')}`);
console.log(`URLs in the source: ${dossierText.split('\n').find((line) => line.startsWith('URLs in the source:')) ?? 'unknown'}`);
for (const name of shots) console.log(`  screenshots/${name}: ${statSync(join(here, 'screenshots', name)).size} bytes`);
