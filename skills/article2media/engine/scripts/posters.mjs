#!/usr/bin/env node
// Posters: posters.json (next to article.md) → <dir>/posters/poster-01.png …, overview.jpg, caption.md, alt.md.
//   node posters.mjs <dir | posters.json> [--only 1,3] [--palette NAME] [--scale 1|2] [--out DIR] [--check] [--types] [--palettes] [--figures]
// Every poster is 1080 × 1440 (3:4), one idea a picture. Each of the 13 types has a layout of its own.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { loadBrand, resolveBrand } from './lib/brand.mjs';
import { findSource } from './lib/source-check.mjs';
import { launchBrowser } from './lib/chrome.mjs';
import { ICONS } from './lib/guide/icons.mjs';
import { lookIssues, measureLook } from './lib/aesthetics.mjs';
import { CHARACTERS, IDEAS, PARTS } from './lib/posters/figures.mjs';
import { buildPosters, redlineResult, settle, SIZE } from './lib/posters/layout.mjs';
import { PALETTES } from './lib/posters/palettes.mjs';
import { TYPES, validatePosters } from './lib/posters/schema.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = process.env.A2M_CLI || 'posters.mjs';
const die = (m, code = 2) => { console.error(`✗ ${m}`); process.exit(code); };
let opt, positionals;
try {
  ({ values: opt, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      only: { type: 'string' }, palette: { type: 'string', short: 'p' }, scale: { type: 'string' }, out: { type: 'string', short: 'o' }, brand: { type: 'string' },
      check: { type: 'boolean' }, types: { type: 'boolean' }, palettes: { type: 'boolean' }, figures: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
    },
  }));
} catch (e) { die(e.message); }
if (opt.types) { for (const [k, [zh, use, why, f]] of Object.entries(TYPES)) console.log(`  ${k.padEnd(10)} ${zh}：${use}（${why}）\n${' '.repeat(13)}字段：${f}`); process.exit(0); }
if (opt.palettes) { for (const [k, v] of Object.entries(PALETTES)) console.log(`  ${k.padEnd(10)} ${Object.entries(v).map(([n, p]) => `${n} ${p.zh}`).join('、')}`); process.exit(0); }
if (opt.figures) {
  console.log(`对号入座的角色（figure）：\n  ${Object.entries(CHARACTERS).map(([k, v]) => `${k} ${v[0]}`).join('\n  ')}`);
  console.log(`一图一理的图形（figure）：\n  ${Object.entries(IDEAS).map(([k, v]) => `${k} ${v[0]}。${v[1]}`).join('\n  ')}`);
  console.log(`拆解图的零件（shape）：\n  ${Object.entries(PARTS).map(([k, v]) => `${k} ${v[0]}`).join('\n  ')}`);
  console.log(`图鉴的图标（icon）：\n  ${Object.entries(ICONS).map(([k, v]) => `${k} ${v.zh}`).join('、')}`);
  process.exit(0);
}
if (opt.help || !positionals[0]) { console.error(`用法：node ${CLI} <工作目录 | posters.json> [--only 1,3] [--palette 配色] [--scale 2] [--out 目录] [--check] [--types] [--palettes] [--figures]`); process.exit(opt.help ? 0 : 2); }
const S = Number(opt.scale || 1);
if (![1, 2].includes(S)) die('--scale 只能是 1（发布用）或 2（打印、放大看）');

const input = path.resolve(positionals[0]);
const file = fs.statSync(input, { throwIfNoEntry: false })?.isDirectory() ? path.join(input, 'posters.json') : input;
if (!fs.existsSync(file)) die(`找不到 ${file}。先按 social-posters 的 references/posters-schema.md 从 article.md 写 posters.json`, 1);
const dir = path.dirname(file);
let d;
try { d = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { die(`读不了 ${file}：${e.message}`, 1); }

const { errors, warnings } = validatePosters(d, { source: findSource(dir), dir });
if (warnings.length) { console.log(`⚠ 内容提示（${warnings.length}）：`); for (const m of warnings) console.log(`  - ${m}`); }
if (errors.length) {
  console.log(`✗ 内容错误（${errors.length}），请修正 ${path.basename(file)}：`);
  for (const m of errors) console.log(`  - ${m}`);
  console.log(`\n内容检查：${errors.length} 个错误，${warnings.length} 个提示。`);
  process.exit(1);
}
console.log(`✓ ${path.basename(file)} 校验通过：${d.posters.length} 张`);
if (opt.check) { console.log(`\n内容检查：0 个错误，${warnings.length} 个提示。`); process.exit(0); }
const pick = opt.only ? new Set(opt.only.split(',').map(Number)) : null;
if (pick && ![...pick].every((n) => d.posters[n - 1])) die(`--only 只能写 1–${d.posters.length}`);
const shown = d.posters.map((c, i) => ({ c, n: i + 1 })).filter(({ n }) => !pick || pick.has(n));
if (opt.palette) for (const { c, n } of shown) { if (!PALETTES[c.type][opt.palette]) die(`第 ${n} 张（${TYPES[c.type][0]}）没有配色 "${opt.palette}"，可用：${Object.keys(PALETTES[c.type]).join('、')}`); c.palette = opt.palette; }
for (const { c } of shown) if (c.art?.kind === 'image') c.art.href = pathToFileURL(path.resolve(dir, c.art.src)).href;

const outDir = path.resolve(opt.out || path.join(dir, 'posters'));
fs.mkdirSync(outDir, { recursive: true });
const brand = resolveBrand(loadBrand({ file: opt.brand, dir }));
// Renamed only when the check passes: a failed run leaves the last good set alone.
const work = path.join(outDir, '.posters.html');
fs.writeFileSync(work, buildPosters(shown.map(({ c }) => c), { css: fs.readFileSync(path.join(ROOT, 'layouts', 'posters.css'), 'utf8'), handle: brand.handle || brand.name || '' }));
const issues = [], files = [];
const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  await page.setViewport(SIZE.w, SIZE.h, S);
  await page.goto(pathToFileURL(work).href);
  if (await page.settle(25000) === 'timeout') issues.push(['warn', '等字体超时，部分文字可能用了系统字体']);
  const seen = await page.evaluate(settle);
  for (const [i, { n }] of shown.entries()) {
    const r = seen[i], at = `第 ${n} 张：`;
    for (const t of r.over) issues.push(['error', `${at}「${t}」放不下，缩短文字或减少条目`]);
    for (const t of r.tight) issues.push(['error', `${at}「${t}」超出了自己的格子，缩短文字`]);
    for (const t of r.hits) issues.push(['error', `${at}「${t}」叠在一起了，缩短其中一处${shown[i].c.type === 'metro' ? '，或把站挪开' : ''}`]);
    for (const t of r.cross) issues.push(['warn', `${at}「${t}」压到线或别的点，${shown[i].c.type === 'metro' ? '调整 at，给它留一边空位' : '删掉一个相邻的点'}`]);
    const m = await page.evaluate(`(${measureLook})({ root: document.querySelectorAll('.poster')[${i}], width: ${SIZE.w}, skip: '[data-on]' })`);
    for (const t of lookIssues(m)) issues.push(['warn', at + t]);
  }
  if (!issues.some(([l]) => l === 'error')) {
    for (const [i, { n }] of shown.entries()) {
      const f = `poster-${String(n).padStart(2, '0')}.png`;
      fs.writeFileSync(path.join(outDir, f), await page.screenshot({ clip: { x: 0, y: i * SIZE.h, width: SIZE.w, height: SIZE.h } }));
      files.push(f);
    }
    if (!pick) {
      const cols = Math.min(5, shown.length), rows = Math.ceil(shown.length / cols), w = cols * SIZE.w + (cols - 1) * 48, h = rows * SIZE.h + (rows - 1) * 48;
      await page.evaluate(`document.body.style.cssText = 'display:grid;grid-template-columns:repeat(${cols},1080px);gap:48px;width:max-content;background:#fff'`);
      await page.setViewport(w, 1440, 1);
      fs.writeFileSync(path.join(outDir, 'overview.jpg'), await page.screenshot({ clip: { x: 0, y: 0, width: w, height: h, scale: 0.4 }, format: 'jpeg', quality: 88 }));
    }
  }
  await page.close();
} finally { await browser.close(); }

/** One line a screen reader can say: the type, the headline and what the picture shows. */
const alt = (c) => {
  const t = String(c.title || c.name || `${c.year} 年历`).replace(/\n/g, ''), b = {
    tier: () => c.tiers.map((x, i) => `${x.name || `第 ${i + 1} 档`}：${x.items.map((v) => v.t || v).join('、')}`).join('；'), data: () => c.bars.map((x) => `${x.name} ${x.label ?? x.value}`).join('，'),
    quiz: () => c.cells.map((x) => `${x.name}：${x.text}`).join('；'), redline: () => `改完：${redlineResult(c.text)}`, idea: () => `${c.a}，${c.b}`, receipt: () => `${c.total.label} ${c.total.value}${c.total.unit || ''}`,
    life: () => `${c.lead}。${c.points.map((x) => `${x.year} ${x.place}`).join('，')}`, dialogue: () => c.lines.map((x) => `${x.who}：${x.text}`).join(' '), atlas: () => c.items.map((x) => x.name).join('、'), anatomy: () => c.parts.map((x) => `${x.name}：${x.text}`).join('；'),
    metro: () => c.lines.map((x) => `${x.name}：${x.stops.join(' → ')}`).join('；'), calendar: () => (c.month ? c.days.map((x, i) => `${i + 1} 日 ${x}`).join('，') : c.off.map((x) => `${x.name} ${x.from}${x.to ? ` 至 ${x.to}` : ''}`).join('；')), frontpage: () => c.stories.map((x) => x.title).join('；'),
  }[c.type]();
  return `${TYPES[c.type][0]}《${t}》。${b.replace(/\n/g, '')}`;
};
const bad = issues.filter(([l]) => l === 'error').length;
for (const [l, m] of issues) console.log(`${l === 'error' ? '✗' : '⚠'} ${m}`);
if (bad) {
  fs.rmSync(work, { force: true });
  if (!fs.readdirSync(outDir).length) fs.rmdirSync(outDir);
} else {
  if (pick) fs.rmSync(work, { force: true }); // the page of a full run stays as it is
  else {
    fs.renameSync(work, path.join(outDir, 'posters.html'));
    for (const f of fs.readdirSync(outDir)) if (/^poster-\d+\.png$/.test(f) && !files.includes(f)) fs.rmSync(path.join(outDir, f)); // posters a longer earlier run left behind
    fs.writeFileSync(path.join(outDir, 'caption.md'), `# 标题\n\n${d.title}\n\n# 正文\n\n${d.recommendation.trim()}\n${(d.tags || []).length ? `\n${d.tags.map((t) => '#' + t.replace(/^#/, '').replace(/\s+/g, '')).join(' ')}\n` : ''}`);
    fs.writeFileSync(path.join(outDir, 'alt.md'), d.posters.map((c, i) => `${i + 1}. ${alt(c)}`).join('\n') + '\n');
    fs.writeFileSync(path.join(outDir, 'qa.json'), JSON.stringify({ form: 'posters', size: `${SIZE.w * S}×${SIZE.h * S}`, count: files.length, types: d.posters.map((c) => c.type), errors: 0, warnings: issues.map(([, m]) => m) }, null, 2) + '\n');
  }
  console.log(`✓ ${files.length} 张 ${SIZE.w * S}×${SIZE.h * S}：${path.join(outDir, files[0])}${files.length > 1 ? ' …' : ''}${pick ? '' : `\n  总览：${path.join(outDir, 'overview.jpg')}\n  发帖文案：${path.join(outDir, 'caption.md')}`}`);
}
console.log(`\n版面检查：${bad} 个错误，${issues.length - bad} 个提示。`);
process.exitCode = bad ? 1 : 0;
