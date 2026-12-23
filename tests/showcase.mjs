#!/usr/bin/env node
// README pictures, all from examples in the repo:
//   docs/showcase.jpg   the three outputs side by side (long image, X strips, X text, cards in four looks)
//   docs/notes.jpg      the lecture-notes example, three pages
//   docs/cards.jpg      the 16 card types in the pen look
//   docs/guide.jpg      the illustrated-manual example, two sheets
//   node tests/showcase.mjs [输出目录]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, run, snap, url } from './sheet.mjs';

const outDir = path.resolve(process.argv[2] || path.join(ROOT, 'docs'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'a2m-showcase-'));
const long = path.join(ROOT, 'skills', 'article-rewrite', 'examples', 'dan-koe.json');
const cards = path.join(ROOT, 'skills', 'knowledge-cards', 'examples', 'gallery');
const at = (...p) => path.join(tmp, ...p);
const looks = [['marker', '6'], ['chalk', '4'], ['print', '7']];
await Promise.all([
  (async () => {
    await run('render.mjs', [long, '--theme', 'editorial', '--page', '1', '--scale', '1', '--out', at('long')]);
    await run('render.mjs', [long, '--theme', 'dusk', '--x', '--page', '1', '--out', at('split')]);
    await run('render.mjs', [long, '--theme', 'quiet', '--x', 'text', '--out', at('text')]);
  })(),
  run('cards.mjs', [cards, '--look', 'pen', '--out', at('pen')]),
  run('guide.mjs', [path.join(ROOT, 'skills', 'long-image', 'examples', 'guide'), '--out', at('guide')]),
  run('cards.mjs', [path.join(cards, '..', 'notes'), '--out', at('notes')]),
  (async () => { for (const [l, n] of looks) await run('cards.mjs', [cards, '--look', l, '--theme', 'dusk', '--only', n, '--out', at(l)]); })(),
]);
const files = (d, re) => fs.readdirSync(at(d)).filter((f) => re.test(f)).sort().map((f) => at(d, f));
const strips = files('split', /^x-01-\d+\.(png|jpe?g)$/), text = files('text', /^x-01-\d+\.(png|jpe?g)$/);
const card = (l, n) => at(l, `card-${n.padStart(2, '0')}.png`);

const tiles = [
  ['手机长图', '微信、朋友圈、微博', [at('long', 'page-01.png')], 'one'],
  ['图解手册', '一套编号的竖图，每张一个主题', [at('guide', 'page-01.png')], 'one'],
  ['X 分屏版', '内容和长图一样全，X 不压缩', strips.slice(0, 3), 'fan'],
  ['X 文字版', '以文字为主，短评和表格', text.slice(0, 3), 'fan'],
  ['知识卡片 · 课堂笔记', '荧光笔、多色批注、手绘图', [card('notes', '1'), card('notes', '2')], 'pair'],
  ['知识卡片 · 马克笔', '粗笔大字和色块', [card('marker', '6')], 'one'],
  ['知识卡片 · 黑板', '粉笔字和粉笔线', [card('chalk', '4')], 'one'],
  ['知识卡片 · 精排', '和长图同一套主题', [card('print', '7')], 'one'],
];
const css = `body{margin:0;background:#F2F1EC;font-family:'PingFang SC','Hiragino Sans GB','Noto Sans SC',sans-serif}
main{display:grid;grid-template-columns:repeat(4,400px);gap:38px 30px;padding:44px;width:max-content} figure{margin:0}
.shot{height:534px;border-radius:16px;overflow:hidden;position:relative;box-shadow:0 10px 30px rgba(40,36,28,.12);background:#E4E1D8} .shot img{display:block}
.one img{width:100%}
.fan img,.pair img{position:absolute;border-radius:8px;box-shadow:0 8px 22px rgba(40,36,28,.22)}
.fan img{width:50%} .fan img:nth-child(1){left:4%;top:5%;z-index:3} .fan img:nth-child(2){left:24%;top:16%;z-index:2} .fan img:nth-child(3){left:44%;top:27%}
.pair img{width:66%} .pair img:nth-child(1){left:4%;top:4%;z-index:2} .pair img:nth-child(2){right:4%;bottom:4%}
b{display:block;font-size:25px;color:#1d1d1b;margin:14px 0 3px} span{font-size:17px;color:#77746c}`;
await snap(`<!doctype html><meta charset="utf-8"><style>${css}</style><main>${tiles.map(([t, d, imgs, fit]) => `<figure><div class="shot ${fit}">${imgs.map((f) => `<img src="${url(f)}">`).join('')}</div><b>${t}</b><span>${d}</span></figure>`).join('')}</main>`, path.join(outDir, 'showcase.jpg'), tmp);
await snap(`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#D9D5CA} main{display:grid;grid-template-columns:repeat(4,440px);gap:20px;padding:24px;width:max-content} img{width:100%;display:block;border-radius:8px;box-shadow:0 6px 18px rgba(40,36,28,.16)}</style><main>${files('pen', /^card-(0[1-9]|1\d)\.png$/).map((f) => `<img src="${url(f)}">`).join('')}</main>`, path.join(outDir, 'cards.jpg'), tmp);
await snap(`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#D9D5CA} main{display:grid;grid-template-columns:repeat(3,600px);gap:24px;padding:28px;width:max-content} img{width:100%;display:block;border-radius:8px;box-shadow:0 6px 18px rgba(40,36,28,.16)}</style><main>${files('notes', /^card-\d+\.png$/).map((f) => `<img src="${url(f)}">`).join('')}</main>`, path.join(outDir, 'notes.jpg'), tmp);
await snap(`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#D9D5CA} main{display:grid;grid-template-columns:repeat(2,620px);gap:28px;padding:32px;width:max-content} img{width:100%;display:block;border-radius:8px;box-shadow:0 6px 18px rgba(40,36,28,.16)}</style><main>${files('guide', /^page-\d+\.png$/).map((f) => `<img src="${url(f)}">`).join('')}</main>`, path.join(outDir, 'guide.jpg'), tmp);
process.exit(0);
