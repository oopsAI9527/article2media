#!/usr/bin/env node
// README pictures, all from examples in the repo:
//   docs/showcase.jpg   the three outputs side by side (long image, X strips, X text, cards in four looks)
//   docs/notes.jpg      the lecture-notes example, three pages
//   docs/cards.jpg      the 16 card types in the pen look
//   docs/cards-print.jpg, docs/card-looks.jpg   the 16 types in print; whiteboard and blackboard
//   docs/x-kinds.jpg    the same X draft set as each of the five kinds
//   docs/openers.jpg    the 8 openers, each in another theme
//   docs/guide.jpg      the first illustrated-manual sheet in the five looks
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
const looks = [['marker', '0,3,6,12'], ['chalk', '0,4,5,12'], ['print', '']];
const KINDS = ['story', 'tutorial', 'list', 'report', 'news'];
const LOOKS = ['poster', 'blocks', 'atlas', 'blueprint', 'mono'];
/** The 8 openers as covers of a one-card set, each in the theme that suits it. */
const OPEN = [
  ['bento', '先认门，再分工', '70 条技巧，归到五个入口就好记了', { kind: 'book', book: 'AI 工具实用手册', by: '五个入口，五张图', tabs: ['办公', '学习', '开发', '生活', '安全'] }],
  ['brutal', '答不上谁会用，\n就先别做', '读者收藏，多半是为了以后用', { kind: 'poster', mark: 'target' }],
  ['dusk', '只记五个入口', '其余的，用到哪条再翻哪条', { kind: 'number', value: '70', unit: '条技巧' }],
  ['editorial', '一张好卡的四处', '缺一处，读者就不会存', { kind: 'specimen', icon: 'idea', parts: [{ t: '谁会用', s: '先想读者', at: [24, 20] }, { t: '标题', s: '写结论', at: [34, 14] }, { t: '结构', s: '跟着内容选', at: [20, 38] }, { t: '来源', s: '敢担保', at: [27, 41] }] }],
  ['midnight', '把这句话\n直接发给 AI', '让它先提问，再动手', { kind: 'screen', bar: '提示词', lines: ['读完这篇文章，', '列出 5 个读者以后会用到的问题。', '每个问题写一句带结论的答案。', '不要写原文没有的数字。'] }],
  ['dopamine', '同一件事，换个说法', '标题先说结论，读者才停下来', { kind: 'versus', left: { t: '写话题', s: '关于标题的几点思考', icon: 'cross' }, right: { t: '写结论', s: '标题先说结论，读者才停下来', icon: 'check' }, pick: 'right' }],
  ['guochao', '五个入口，各管一摊', '先记名字，再学用法', { kind: 'stack', cards: [{ t: '聊天', icon: 'chat' }, { t: '办公', icon: 'laptop' }, { t: '搜索', icon: 'search' }, { t: '开发', icon: 'gear' }, { t: '安全', icon: 'lock' }] }],
  ['swiss', '一组卡，五天做完', '第三天最关键，别跳过', { kind: 'path', stops: [{ t: '圈内容', s: '周一' }, { t: '写标题', s: '周二' }, { t: '出第一版', s: '周三，给外行看' }, { t: '重写', s: '周四' }, { t: '发出去', s: '周五' }] }],
];
async function openers() {
  const deck = JSON.parse(fs.readFileSync(path.join(cards, 'cards.json'), 'utf8'));
  await Promise.all(OPEN.map(async ([theme, title, subtitle, opener], i) => {
    fs.mkdirSync(at('op', String(i)), { recursive: true });
    fs.copyFileSync(path.join(cards, 'article.md'), at('op', String(i), 'article.md'));
    fs.writeFileSync(at('op', String(i), 'cards.json'), JSON.stringify({ ...deck, cards: deck.cards.slice(0, 1), cover: { title, subtitle, kicker: '开场示例', opener } }));
    await run('cards.mjs', [at('op', String(i)), '--look', 'print', '--theme', theme, '--ratio', '4:5', '--out', at('op', String(i), 'o')]);
  }));
}
await Promise.all([
  (async () => {
    await run('render.mjs', [path.join(path.dirname(long), '29meat-claude-code.json'), '--theme', 'midnight', '--page', '1', '--scale', '1', '--out', at('long')]);
    await run('render.mjs', [long, '--theme', 'dusk', '--x', '--page', '1', '--out', at('split')]);
    await run('render.mjs', [long, '--theme', 'editorial', '--x', 'text', '--out', at('text')]);
  })(),
  run('cards.mjs', [cards, '--look', 'pen', '--out', at('pen')]),
  ...LOOKS.map((l) => run('guide.mjs', [path.join(ROOT, 'skills', 'long-image', 'examples', 'guide'), '--look', l, '--only', '1', '--out', at('guide', l)])),
  openers(),
  run('cards.mjs', [path.join(cards, '..', 'notes'), '--out', at('notes')]),
  (async () => { for (const [l, n] of looks) await run('cards.mjs', [cards, '--look', l, '--theme', 'dusk', ...(n ? ['--only', n] : []), '--out', at(l)]); })(),
  ...KINDS.map((k) => { fs.mkdirSync(at('xk', k), { recursive: true }); const c = JSON.parse(fs.readFileSync(long, 'utf8')); c.x.kind = k; fs.writeFileSync(at('xk', k, 'content.json'), JSON.stringify(c)); return run('render.mjs', [at('xk', k, 'content.json'), '--theme', 'editorial', '--x', 'text', '--out', at('xk', k, 'o')]); }),
]);
const files = (d, re) => fs.readdirSync(at(d)).filter((f) => re.test(f)).sort().map((f) => at(d, f));
const strips = files('split', /^x-01-\d+\.(png|jpe?g)$/), text = files('text', /^x-01-\d+\.(png|jpe?g)$/);
const card = (l, n) => at(l, `card-${n.padStart(2, '0')}.png`);

const tiles = [
  ['手机长图', '微信、朋友圈、微博', [at('long', 'page-01.png')], 'one'],
  ['图解手册', '一套编号的竖图，每张一个主题', [at('guide', 'blocks', 'page-01.png')], 'one'],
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
const grid = (n, w, list, name) => snap(`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#D9D5CA} main{display:grid;grid-template-columns:repeat(${n},${w}px);gap:20px;padding:24px;width:max-content;align-items:start} img{width:100%;display:block;border-radius:8px;box-shadow:0 6px 18px rgba(40,36,28,.16)}</style><main>${list.map((f) => `<img src="${url(f)}">`).join('')}</main>`, path.join(outDir, name), tmp);
await grid(4, 440, files('print', /^card-(0[1-9]|1\d)\.png$/), 'cards-print.jpg');
await grid(4, 440, [...files('marker', /^card-\d+\.png$/), ...files('chalk', /^card-\d+\.png$/)], 'card-looks.jpg');
await grid(5, 400, KINDS.map((k) => at('xk', k, 'o', 'x-01-1.png')), 'x-kinds.jpg');
await snap(`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#D9D5CA} main{display:grid;grid-template-columns:repeat(3,600px);gap:24px;padding:28px;width:max-content} img{width:100%;display:block;border-radius:8px;box-shadow:0 6px 18px rgba(40,36,28,.16)}</style><main>${files('notes', /^card-\d+\.png$/).map((f) => `<img src="${url(f)}">`).join('')}</main>`, path.join(outDir, 'notes.jpg'), tmp);
await snap(`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#D9D5CA} main{display:grid;grid-template-columns:repeat(5,380px);gap:20px;padding:24px;width:max-content} img{width:100%;display:block;border-radius:8px;box-shadow:0 6px 18px rgba(40,36,28,.16)}</style><main>${LOOKS.map((l) => at('guide', l, 'page-01.png')).map((f) => `<img src="${url(f)}">`).join('')}</main>`, path.join(outDir, 'guide.jpg'), tmp);
await snap(`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#D9D5CA} main{display:grid;grid-template-columns:repeat(4,440px);gap:20px;padding:24px;width:max-content} img{width:100%;display:block;border-radius:8px}</style><main>${OPEN.map((_, i) => `<img src="${url(at('op', String(i), 'o', 'card-00.png'))}">`).join('')}</main>`, path.join(outDir, 'openers.jpg'), tmp);
process.exit(0);
