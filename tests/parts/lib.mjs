// Shared by the test parts: paths, a CLI runner, a checker and a temporary folder removed when every check passed.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SKILLS = path.join(ROOT, 'skills');
export const SKILL = path.join(SKILLS, 'article2media', 'engine'); // shared engine: scripts, layouts, themes, assets
export const EXDIR = path.join(SKILLS, 'article-rewrite', 'examples');
export const EXAMPLES = fs.readdirSync(EXDIR).filter((f) => f.endsWith('.json')).map((f) => path.join(EXDIR, f));
export const gallery = path.join(EXDIR, 'gallery.json');
export const wrapper = (skill, name) => path.join(SKILLS, skill, 'scripts', `${name}.mjs`);
export const lib = (name) => import(pathToFileURL(path.join(SKILL, 'scripts', 'lib', name)).href);
export const exec = (file, args = [], timeout = 600000) => {
  const r = spawnSync(process.execPath, [file, ...args], { encoding: 'utf8', timeout });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
};
/** The same without blocking, for runs that go side by side. */
export const execAsync = (file, args = []) => new Promise((done) => {
  const p = spawn(process.execPath, [file, ...args]);
  let out = ''; p.stdout.on('data', (b) => { out += b; }); p.stderr.on('data', (b) => { out += b; });
  p.on('close', (code) => done({ code, out }));
});
export const run = (args) => exec(path.join(SKILL, 'scripts', 'render.mjs'), args);
export const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'a2m-test-'));
// A 1×1 PNG for tests that need a local picture.
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
export const pngInfo = (file) => { const b = fs.readFileSync(file); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), type: b[25] }; };

let failed = 0, n = 0;
export const check = (name, ok, detail = '') => {
  n++;
  console.log(`${ok ? '✓' : '✗'} ${name}${ok ? '' : `\n    ${String(detail).split('\n').slice(-6).join('\n    ')}`}`);
  if (!ok) failed++;
};
export const finish = () => {
  if (failed) console.log(`输出留在 ${OUT}`);
  else fs.rmSync(OUT, { recursive: true, force: true });
  console.log(`${failed ? '✗' : '✓'} ${n - failed} / ${n} 项通过`);
  process.stdout.write('', () => process.exit(failed ? 1 : 0));
};
