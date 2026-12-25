// Knowledge cards: every type in every look and ratio, drafts that must be refused, and what a failed run leaves behind.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { OUT, SKILLS, check, exec, execAsync, finish, lib, pngInfo, wrapper } from './lib.mjs';

const CARDS = wrapper('knowledge-cards', 'cards');
const EX = path.join(SKILLS, 'knowledge-cards', 'examples', 'gallery');
const dir = path.join(OUT, 'deck');
fs.cpSync(EX, dir, { recursive: true });
const file = path.join(dir, 'cards.json');
const deck = JSON.parse(fs.readFileSync(file, 'utf8'));
const { TYPES, LOOKS, RATIO_NAMES, PAPERS, ratioHeight, validateCards } = await lib('cards/schema.mjs');
const SLOTTED = Object.keys(TYPES).filter((t) => t !== 'notes'); // the lecture-notes page has its own part
const source = { text: fs.readFileSync(path.join(dir, 'article.md'), 'utf8') };
const clone = () => JSON.parse(JSON.stringify(deck));
const errs = (fn) => { const d = clone(); fn(d); return validateCards(d, { source, dir, ratio: '3:4', look: 'pen' }).errors; };
const card = (d, t) => d.cards.find((c) => c.type === t);

check(`示例用到全部 ${SLOTTED.length} 种卡型，内容检查 0 错误 0 提示`, (() => {
  const r = validateCards(deck, { source, dir, ratio: '3:4', look: 'pen' });
  return !r.errors.length && !r.warnings.length && new Set(deck.cards.map((c) => c.type)).size === SLOTTED.length;
})());
for (const [name, fn, want] of [
  ['摘录改了一个字', (d) => { d.cards[0].excerpt = d.cards[0].excerpt.replace('答案', '解答'); }, /excerpt 在 article\.md 里找不到/],
  ['没有摘录', (d) => { delete d.cards[0].excerpt; }, /缺少 excerpt/],
  ['不存在的卡型', (d) => { d.cards[0].type = 'poem'; }, /type 应为/],
  ['对比只写了一边', (d) => { delete card(d, 'compare').right; }, /right/],
  ['误区没写正确说法', (d) => { delete card(d, 'myth').pairs[0].right; }, /right/],
  ['表格少一格', (d) => { card(d, 'table').rows[0].pop(); }, /rows/],
  ['象限不是四格', (d) => { card(d, 'matrix').cells.pop(); }, /cells/],
  ['金句改了原话', (d) => { card(d, 'quote').text = '能留的都留下。'; }, /金句和原文对不上/],
  ['图片在工作目录外', (d) => { d.cards[0].image = { src: '../../x.png', alt: 'x' }; }, /image/],
  ['没有的小图', (d) => { d.cards[0].doodle = 'dragon'; }, /没有小图/],
  ['超过 20 张', (d) => { d.cards = [...d.cards, ...d.cards.slice(0, 4)]; }, /20 张/],
  ['没有推荐文字', (d) => { delete d.recommendation; }, /recommendation/],
  ['备选标题超过 20 字符', (d) => { d.publish.titles.xhs = ['一个写得特别长特别长长到超过二十个字符的标题']; }, /20/],
]) check(`拒绝：${name}`, errs(fn).some((e) => want.test(e)), errs(fn).join('\n'));
{
  const d = clone(); card(d, 'number').label = '卡型能让收藏涨 37%';
  check('原文没有的数字 → 提示', validateCards(d, { source, dir, ratio: '3:4', look: 'pen' }).warnings.some((x) => /37/.test(x)));
}

// Every look × ratio, plus the other papers. Each run is its own Chrome. `--part 1|2|3|4` does a quarter of them
// (one ratio in every look), so run-all can put the quarters side by side.
const part = Number(process.argv[process.argv.indexOf('--part') + 1]) || 0;
const all = [
  ...Object.keys(LOOKS).flatMap((l) => RATIO_NAMES.map((r) => ({ l, r, a: ['--look', l, '--ratio', r, ...(l === 'print' ? ['--theme', 'midnight'] : [])] }))),
  ...PAPERS.slice(1).map((p) => ({ l: `pen·${p}`, r: '3:4', a: ['--paper', p, '--only', '1'] })),
];
const jobs = part ? all.filter((_, i) => i % 4 === part - 1) : all; // part 1 holds pen 3:4, which the checks below use
const go = (j, i) => new Promise((done) => {
  j.out = path.join(OUT, `r${i}`);
  const p = spawn(process.execPath, [CARDS, dir, ...j.a, '--out', j.out]);
  let out = ''; p.stdout.on('data', (b) => { out += b; }); p.stderr.on('data', (b) => { out += b; });
  p.on('close', (code) => done({ ...j, code, text: out }));
});
const queue = jobs.map((j, i) => () => go(j, i)), results = [];
await Promise.all(Array.from({ length: part ? 2 : 4 }, async () => { while (queue.length) results.push(await queue.shift()()); }));
for (const j of results.sort((a, b) => (a.l + a.r).localeCompare(b.l + b.r))) {
  const pngs = j.code === 0 ? fs.readdirSync(j.out).filter((f) => /^card-\d+\.png$/.test(f)) : [];
  const want = j.a.includes('--only') ? 1 : deck.cards.length + 1;
  check(`${j.l} ${j.r}：${pngs.length} 张，尺寸对，0 错误`, pngs.length === want && pngs.every((f) => { const s = pngInfo(path.join(j.out, f)); return s.w === 1080 && s.h === ratioHeight(j.r) * 2; }), j.text);
}
// Openers on the print cover: the tallest ones on every ratio (the square card scales them down), with the theme's fonts kept.
if (!part || part === 2) {
  const cd = path.join(OUT, 'openers'), O = { book: { kind: 'book', tabs: ['流程', '对比', '清单'] }, versus: { kind: 'versus', left: { t: '写话题' }, right: { t: '写结论' }, pick: 'right' }, path: { kind: 'path', stops: ['圈内容', '写标题', '出第一版', '重写', '发出去'].map((t) => ({ t })) } };
  const runs = await Promise.all(Object.entries(O).flatMap(([k, opener]) => {
    const at = path.join(cd, k);
    fs.cpSync(EX, at, { recursive: true });
    fs.writeFileSync(path.join(at, 'cards.json'), JSON.stringify({ ...deck, cards: deck.cards.slice(0, 1), cover: { title: '一张卡片\n凭什么**被收藏**', subtitle: '一句话', opener } }));
    return (k === 'book' ? RATIO_NAMES : ['1:1']).map(async (r) => ({ k, r, ...(await execAsync(CARDS, [at, '--look', 'print', '--theme', 'dopamine', '--ratio', r, '--out', path.join(at, r.replace(':', '-'))])) }));
  }));
  for (const x of runs) check(`精排封面开场 ${x.k} ${x.r}：0 错误`, x.code === 0, x.out);
  const page = fs.readFileSync(path.join(cd, 'book', '3-4', 'cards.html'), 'utf8');
  check('开场的样式不会挡住主题字体的 @import', page.indexOf('class="opener') > 0 && /<style>\s*(\/\*[\s\S]*?\*\/\s*)*@(import|font-face)/.test(page.slice(page.indexOf('</style>') + 8)), page.slice(0, 200));
  // Every type has a composition of its own in print, and a frame of its own in each drawn look.
  const pr = fs.readFileSync(path.join(results.find((j) => j.l === 'print').out, 'cards.html'), 'utf8');
  check('精排：16 种卡型各有自己的版面，强调色对比度达标', deck.cards.every((x) => pr.includes(`class="pr pr-${x.type}`)) && !results.some((j) => j.l === 'print' && /观感/.test(j.text)));
  const c = clone(); c.cover = { title: '标题', opener: { kind: 'poster' } };
  check('手写外观写了 cover.opener → 提示只用于精排', validateCards(c, { source, dir, ratio: '3:4', look: 'pen' }).warnings.some((x) => /精排/.test(x)));
}
if (part > 1) finish();
else {
const full = results.find((j) => j.l === 'pen' && j.r === '3:4').out;
check('附带文件：总览、发帖文案（含标签）、图片说明、qa.json', ['overview.jpg', 'alt.md', 'cards.html'].every((f) => fs.existsSync(path.join(full, f)))
  && /#知识卡片 #信息设计/.test(fs.readFileSync(path.join(full, 'caption.md'), 'utf8')) && JSON.parse(fs.readFileSync(path.join(full, 'qa.json'), 'utf8')).form === 'knowledge-cards');

// A card that cannot fit stops the run, and the last good set stays as it was.
const before = fs.readFileSync(path.join(full, 'card-05.png'));
const html = fs.readFileSync(path.join(full, 'cards.html'));
const d = clone();
card(d, 'steps').steps.forEach((s) => { s.text = '这一步写得太长了，长到不可能放得下。'.repeat(9); });
fs.writeFileSync(file, JSON.stringify(d));
let r = exec(CARDS, [dir, '--look', 'pen', '--out', full]);
check('放不下 → 报错并说出是哪一张；上次的成品原样保留', r.code !== 0 && /第 5 张：字缩到最小仍放不下/.test(r.out) && before.equals(fs.readFileSync(path.join(full, 'card-05.png'))) && html.equals(fs.readFileSync(path.join(full, 'cards.html'))), r.out);
fs.writeFileSync(file, JSON.stringify({ ...deck, cards: deck.cards.slice(0, 3) }));
r = exec(CARDS, [dir, '--look', 'pen', '--out', full]);
check('张数变少后重出：多余的旧图删掉', r.code === 0 && fs.readdirSync(full).filter((f) => /^card-\d+\.png$/.test(f)).length === 4, r.out);
r = exec(CARDS, [dir, '--wat']);
check('不认识的参数 → 一行说明，不是堆栈', r.code === 2 && /^✗/.test(r.out) && !/\n\s+at /.test(r.out), r.out);

finish();
}
