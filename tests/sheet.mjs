// Shared by theme-sheet.mjs and showcase.mjs: run an engine script, and save an HTML page as one JPEG.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ENGINE = path.join(ROOT, 'skills', 'article2media', 'engine');
const { launchBrowser } = await import(pathToFileURL(path.join(ENGINE, 'scripts', 'lib', 'chrome.mjs')).href);

export const run = (script, args) => new Promise((ok) => {
  const p = spawn(process.execPath, [path.join(ENGINE, 'scripts', script), ...args]);
  let out = '';
  p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  p.on('close', (code) => { if (code) { console.error(out); process.exit(1); } ok(out); });
});
export const url = (file) => pathToFileURL(file).href;

export async function snap(html, out, tmp) {
  const page = path.join(tmp, `${path.basename(out)}.html`);
  fs.writeFileSync(page, html);
  const b = await launchBrowser();
  const p = await b.newPage();
  await p.setViewport(1800, 1000, 1);
  await p.goto(url(page));
  await p.settle(20000);
  const s = await p.evaluate(() => { const m = document.querySelector('main').getBoundingClientRect(); return { w: Math.ceil(m.width), h: Math.ceil(m.height) }; });
  await p.setViewport(s.w, s.h, 1);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, await p.screenshot({ clip: { x: 0, y: 0, width: s.w, height: s.h }, format: 'jpeg', quality: 84 }));
  await b.close();
  console.log(`✓ ${path.relative(ROOT, out)}（${s.w}×${s.h}）`);
}
