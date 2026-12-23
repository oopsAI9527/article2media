// The lecture-notes card (课堂笔记): its example in each hand and ratio, and drafts that must be refused.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { OUT, SKILLS, check, finish, lib, pngInfo, wrapper } from './lib.mjs';

const EX = path.join(SKILLS, 'knowledge-cards', 'examples', 'notes');
const deck = JSON.parse(fs.readFileSync(path.join(EX, 'cards.json'), 'utf8'));
const { LOOKS, RATIO_NAMES, ratioHeight, validateCards } = await lib('cards/schema.mjs');
const { DRAWINGS, bare } = await lib('cards/notebook.mjs');
const source = { text: fs.readFileSync(path.join(EX, 'article.md'), 'utf8') };
const run = (fn = () => {}, look = 'pen') => { const d = JSON.parse(JSON.stringify(deck)); fn(d); return validateCards(d, { source, dir: EX, ratio: '3:4', look }); };
const blocks = deck.cards.flatMap((c) => c.blocks);

check('示例内容检查 0 错误 0 提示', (() => { const r = run(); return !r.errors.length && !r.warnings.length; })(), JSON.stringify(run()));
check('示例用到每一种画', DRAWINGS.every((k) => blocks.some((b) => b.draw === k)));
check('去掉记号后是干净的文字', bare('★看[[这里|red:批注]]，==g:重点==、__波浪__、~~错~~、((圈))') === '★看这里，重点、波浪、错、圈');
for (const [name, fn, want, look] of [
  ['原话改了字', (d) => { d.cards[1].blocks.find((b) => b.say).say = '标题先说话题，读者才停下来'; }, /是原话/],
  ['一块里写了两种内容', (d) => { d.cards[0].blocks[0].mine = '又一句'; }, /正好有一种内容/],
  ['没有的画法', (d) => { d.cards[2].blocks[0].draw = 'pie'; }, /draw 应为/],
  ['曲线没有点', (d) => { d.cards[2].blocks[0].lines = []; }, /lines 至少一条/],
  ['用印刷体出笔记', () => {}, /只能手写/, 'print'],
]) check(`拒绝：${name}`, run(fn, look).errors.some((e) => want.test(e)), run(fn, look).errors.join('\n'));
check('没有荧光笔 → 提示', run((d) => { d.cards[0] = JSON.parse(JSON.stringify(d.cards[0]).replaceAll('==', '')); }).warnings.some((w) => /荧光笔/.test(w)));
check('原文没有的数字 → 提示；画图用的坐标不算', run((d) => { d.cards[0].blocks[0].p = '收藏涨了 37%'; }).warnings.some((w) => /37/.test(w)));

const jobs = [...RATIO_NAMES.map((r) => ['pen', r]), ...Object.keys(LOOKS).filter((l) => !['pen', 'print'].includes(l)).map((l) => [l, '3:4'])];
await Promise.all([0, 1, 2].map(async () => {
  for (let j; (j = jobs.shift());) {
    const [l, r] = j, out = path.join(OUT, `${l}-${r.replace(':', 'x')}`);
    const res = await new Promise((ok) => { const p = spawn(process.execPath, [wrapper('knowledge-cards', 'cards'), EX, '--look', l, '--ratio', r, '--out', out]); let t = ''; p.stdout.on('data', (b) => (t += b)); p.stderr.on('data', (b) => (t += b)); p.on('close', (code) => ok({ code, t })); });
    const pngs = res.code ? [] : fs.readdirSync(out).filter((f) => /^card-\d+\.png$/.test(f));
    check(`${l} ${r}：${pngs.length} 张，尺寸对，0 错误`, pngs.length === deck.cards.length && pngs.every((f) => pngInfo(path.join(out, f)).h === ratioHeight(r) * 2), res.t);
    const w = res.t.split('\n').filter((x) => x.startsWith('⚠')); if (w.length) console.log(`  ${l} ${r}：${w.join('；')}`);
  }
}));
finish();
