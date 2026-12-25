// Shared by theme-sheet.mjs and showcase.mjs: run an engine script, save an HTML page as one JPEG,
// and the one frame every README picture sits in.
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

export async function snap(html, out, tmp, { width } = {}) {
  const page = path.join(tmp, `${path.basename(out)}.html`);
  fs.writeFileSync(page, html);
  const b = await launchBrowser();
  const p = await b.newPage();
  await p.setViewport(1800, 1000, 1);
  await p.goto(url(page));
  await p.settle(20000);
  const s = await p.evaluate(() => { const m = document.querySelector('main').getBoundingClientRect(); return { w: Math.ceil(m.width), h: Math.ceil(m.height) }; });
  const k = width ? width / s.w : 1; // the picture can be smaller than the page it is laid out on
  await p.setViewport(s.w, s.h, k);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, await p.screenshot({ clip: { x: 0, y: 0, width: s.w, height: s.h }, format: 'jpeg', quality: 84 }));
  await b.close();
  console.log(`✓ ${path.relative(ROOT, out)}（${Math.round(s.w * k)}×${Math.round(s.h * k)}）`);
}

const W = 1800, PAD = 56, GAP = 24;
/**
 * One README picture. All share width, ground, heading and caption, so the README reads as one set.
 * groups: [{ name?, cols, ratio (tile height / width), tiles: [{ img, t, s? }] }]
 */
export const panel = (title, sub, groups, out, tmp) => snap(`<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box} body{margin:0;background:#EFEEE9;font-family:'PingFang SC','Hiragino Sans GB','Noto Sans SC',sans-serif;color:#1c1c1a}
main{width:${W}px;padding:52px ${PAD}px 56px} header{display:flex;align-items:baseline;gap:26px;padding-bottom:22px;border-bottom:3px solid #1c1c1a}
h1{margin:0;font-size:56px;line-height:1.15;font-weight:700} header p{margin:0;font-size:30px;color:#5f5d56}
h2{margin:36px 0 0;font-size:32px;font-weight:600} .g{display:grid;gap:30px ${GAP}px;margin-top:32px} h2+.g{margin-top:20px} figure{margin:0;min-width:0}
.s{overflow:hidden;border-radius:10px;box-shadow:0 6px 20px rgba(40,36,28,.15)} .s img{width:100%;display:block}
figcaption{margin-top:12px;font-size:26px;line-height:1.3;font-weight:600;white-space:nowrap} figcaption i{display:block;font-style:normal;font-weight:400;font-size:22px;color:#5f5d56}
</style><main><header><h1>${title}</h1><p>${sub}</p></header>${groups.map((g) => {
    const w = (W - PAD * 2 - GAP * (g.cols - 1)) / g.cols;
    return `${g.name ? `<h2>${g.name}</h2>` : ''}<div class="g" style="grid-template-columns:repeat(${g.cols},1fr)">${g.tiles.map((x) => `<figure><div class="s" style="height:${Math.round(w * g.ratio)}px"><img src="${url(x.img)}"></div>${x.t ? `<figcaption>${x.t}${x.s ? `<i>${x.s}</i>` : ''}</figcaption>` : ''}</figure>`).join('')}</div>`;
  }).join('')}</main>`, out, tmp);

/**
 * The picture at the top of the README: the name, what it does, and one real output of each form, standing on the
 * lower edge. tiles: [{ img, t }]
 */
export const hero = ({ name, title, sub, tiles, height = 930, width }, out, tmp) => snap(`<!doctype html><meta charset="utf-8"><style>
@import url("https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700;900&display=swap");
@import url("https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap");
*{box-sizing:border-box} body{margin:0;background:#EFEEE9;font-family:'Noto Sans SC','PingFang SC',sans-serif;color:#1c1c1a}
main{width:${W}px;height:${height}px;padding:64px ${PAD}px 0;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between}
header{display:grid;grid-template-columns:1fr auto;align-items:end;gap:40px} b{display:block;font:800 40px/1 'Archivo',sans-serif;margin-bottom:34px}
h1{margin:0;font-size:112px;line-height:1.16;font-weight:900;letter-spacing:-.02em;white-space:nowrap} header p{margin:0 0 16px;font-size:32px;line-height:1.6;text-align:right;color:#4d4b45}
.g{display:grid;grid-template-columns:repeat(${tiles.length},1fr);gap:${GAP}px;align-items:end} figure{margin:0;min-width:0} figcaption{font-size:28px;font-weight:700;margin-bottom:14px;white-space:nowrap}
.s{height:420px;overflow:hidden;border-radius:12px 12px 0 0;box-shadow:0 8px 30px rgba(40,36,28,.2)} img{width:100%;display:block}
</style><main><header><div><b>${name}</b><h1>${title}</h1></div><p>${sub}</p></header><div class="g">${tiles.map((x) => `<figure><figcaption>${x.t}</figcaption><div class="s"><img src="${url(x.img)}"></div></figure>`).join('')}</div></main>`, out, tmp, { width });
