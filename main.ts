import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const appSrc = join(__dirname, 'app');
const shotsSrc = join(__dirname, 'screenshots');

const appDest = join(outputDir, 'app');
const shotsDest = join(outputDir, 'screenshots');

mkdirSync(outputDir, { recursive: true });
mkdirSync(appDest, { recursive: true });
mkdirSync(shotsDest, { recursive: true });

if (existsSync(appSrc)) {
  cpSync(appSrc, appDest, { recursive: true });
}

if (existsSync(shotsSrc)) {
  cpSync(shotsSrc, shotsDest, { recursive: true });
}

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

// Verify source directories exist
if (!existsSync(appDest) || !existsSync(join(appDest, 'index.html'))) {
  console.warn(`[WARN] Destination app or index.html missing at: ${appDest}`);
}

console.log(`[INFO] Building dossier with outputDir=${outputDir}`);
console.log(`[INFO] Caps configured: max_files=${caps.app_max_files}, max_bytes=${caps.app_max_bytes}, max_screenshots=${caps.screenshots?.max}`);

const dossierBytes = buildDossier(outputDir, caps);
const dossierDest = join(outputDir, 'dossier.json');
writeFileSync(dossierDest, dossierBytes);

if (!existsSync(dossierDest)) {
  throw new Error(`[FATAL] Failed to generate dossier.json at ${dossierDest}`);
}

console.log(`[SUCCESS] Dossier successfully generated at ${dossierDest} (${dossierBytes.length} bytes)`);

