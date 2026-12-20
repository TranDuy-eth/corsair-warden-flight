import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const ROOT_DIR = resolve(import.meta.dirname ?? '.');
const OUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function copyDirectory(src: string, dest: string): void {
  if (!existsSync(src)) return;
  if (existsSync(dest)) {
    rmSync(dest, { recursive: true, force: true });
  }
  cpSync(src, dest, { recursive: true });
}

function main(): void {
  mkdirSync(OUT_DIR, { recursive: true });

  if (OUT_DIR !== ROOT_DIR) {
    copyDirectory(join(ROOT_DIR, 'game'), join(OUT_DIR, 'game'));
    copyDirectory(join(ROOT_DIR, 'screenshots'), join(OUT_DIR, 'screenshots'));
  }

  const dossierJson = buildDossier(OUT_DIR, CAPS);
  writeFileSync(join(OUT_DIR, 'dossier.json'), dossierJson);
  console.log(`Built dossier.json (${dossierJson.length} bytes) in ${OUT_DIR}`);
}

main();
