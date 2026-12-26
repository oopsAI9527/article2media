#!/usr/bin/env node
// README pictures, all from examples in the repo:
//   docs/hero.jpg       the header: one real output of each form
//   docs/social.jpg     the same at 1280 × 640, for GitHub's link preview (Settings → Social preview; there is no API)
//   docs/guide.jpg      illustrated manual, first sheet in the five looks
//   docs/x.jpg          X long image: split strips, and the text version in its five kinds
//   docs/notes.jpg      the lecture-notes example, three pages
//   docs/cards.jpg      the 16 structured card types, four in each of the four looks
//   docs/posters.jpg    the 14 posters
//   docs/openers.jpg    the 8 openers, each in another theme
// docs/themes.jpg (the phone long image in 13 themes) comes from theme-sheet.mjs. All use panel() in sheet.mjs.
//   node tests/showcase.mjs [输出目录]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, hero, panel, run } from './sheet.mjs';

const outDir = path.resolve(process.argv[2] || path.join(ROOT, 'docs'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'a2m-showcase-'));
const long = path.join(ROOT, 'skills', 'article-rewrite', 'examples', 'dan-koe.json');
const cards = path.join(ROOT, 'skills', 'knowledge-cards', 'examples', 'gallery');
const at = (...p) => path.join(tmp, ...p);
const CARD_LOOKS = [['pen', '手写手帐'], ['marker', '马克笔白板'], ['chalk', '黑板'], ['print', '精排']];
const deck = JSON.parse(fs.readFileSync(path.join(cards, 'cards.json'), 'utf8'));
const KINDS = { story: '故事', tutorial: '教程', list: '清单', report: '报告', news: '新闻' };
const LOOKS = { poster: '大字报', blocks: '色块', atlas: '图鉴', blueprint: '蓝图', mono: '白册' };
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
const NAMES = { book: '一本书', poster: '一张海报', number: '一个大数', specimen: '一件标本', screen: '一块屏幕', versus: '两边对照', stack: '一叠卡片', path: '一条路线' };
async function openers() {
  await Promise.all(OPEN.map(async ([theme, title, subtitle, opener], i) => {
    fs.mkdirSync(at('op', String(i)), { recursive: true });
    fs.copyFileSync(path.join(cards, 'article.md'), at('op', String(i), 'article.md'));
    fs.writeFileSync(at('op', String(i), 'cards.json'), JSON.stringify({ ...deck, cards: deck.cards.slice(0, 1), cover: { title, subtitle, kicker: '开场示例', opener } }));
    await run('cards.mjs', [at('op', String(i)), '--look', 'print', '--theme', theme, '--ratio', '4:5', '--out', at('op', String(i), 'o')]);
  }));
}
const nums = (i) => [1, 2, 3, 4].map((n) => i * 4 + n); // look i shows types 4i+1 … 4i+4
await Promise.all([
  run('render.mjs', [long, '--theme', 'dusk', '--x', '--page', '1', '--out', at('split')]),
  ...Object.keys(LOOKS).map((l) => run('guide.mjs', [path.join(ROOT, 'skills', 'long-image', 'examples', 'guide'), '--look', l, '--only', '1', '--out', at('guide', l)])),
  openers(),
  run('posters.mjs', [path.join(ROOT, 'skills', 'social-posters', 'examples', 'set-a'), '--out', at('posters')]),
  run('cards.mjs', [path.join(cards, '..', 'notes'), '--out', at('notes')]),
  ...CARD_LOOKS.map(([l], i) => run('cards.mjs', [cards, '--look', l, ...(l === 'print' ? ['--theme', 'dusk'] : []), '--only', nums(i).join(','), '--out', at(l)])),
  ...Object.keys(KINDS).map((k) => { fs.mkdirSync(at('xk', k), { recursive: true }); const c = JSON.parse(fs.readFileSync(long, 'utf8')); c.x.kind = k; fs.writeFileSync(at('xk', k, 'content.json'), JSON.stringify(c)); return run('render.mjs', [at('xk', k, 'content.json'), '--theme', 'editorial', '--x', 'text', '--out', at('xk', k, 'o')]); }),
]);
const files = (d, re) => fs.readdirSync(at(d)).filter((f) => re.test(f)).sort().map((f) => at(d, f));
const { TYPES } = await import('../skills/article2media/engine/scripts/lib/cards/schema.mjs');
const save = (name, title, sub, groups) => panel(title, sub, groups, path.join(outDir, name), tmp);

const HEAD = {
  name: 'article2media', title: '一篇文章，<br>做成读者愿意转发的图', sub: '给一个链接<br>Claude Code 或 Codex 来做',
  tiles: [{ t: '手机长图、X 长图', img: at('split', 'x-01-1.png') }, { t: '图解手册', img: at('guide', 'poster', 'page-01.png') }, { t: '知识卡片', img: at('notes', 'card-01.png') }, { t: '图文海报', img: at('posters', 'poster-01.png') }, { t: '&nbsp;', img: at('posters', 'poster-07.png') }],
};
await hero(HEAD, path.join(outDir, 'hero.jpg'), tmp);
await hero({ ...HEAD, height: 900, width: 1280 }, path.join(outDir, 'social.jpg'), tmp);
await save('guide.jpg', '图解手册', '5 套样式，一套编号的竖图', [{ cols: 5, ratio: 2.6, tiles: Object.entries(LOOKS).map(([k, t]) => ({ img: at('guide', k, 'page-01.png'), t, s: k })) }]);
await save('x.jpg', 'X 长图', '分屏版和文字版，按 X 的图片尺寸出图', [
  { name: '分屏版：内容和手机长图一样全', cols: 5, ratio: 1.35, tiles: files('split', /^x-01-\d+\.(png|jpe?g)$/).slice(0, 5).map((img, i) => ({ img, t: `第 ${i + 1} 张` })) },
  { name: '文字版：5 种稿子，5 种排法', cols: 5, ratio: 1.6, tiles: Object.entries(KINDS).map(([k, t]) => ({ img: at('xk', k, 'o', 'x-01-1.png'), t, s: k })) },
]);
await save('notes.jpg', '知识卡片 · 课堂笔记', '手写、荧光笔、多色批注、手绘图', [{ cols: 3, ratio: 4 / 3, tiles: files('notes', /^card-\d+\.png$/).slice(0, 3).map((img) => ({ img })) }]);
await save('cards.jpg', '知识卡片 · 结构卡', '16 种卡型，4 种外观', CARD_LOOKS.map(([l, name], i) => ({ name: `${name} ${l}`, cols: 4, ratio: 4 / 3, tiles: nums(i).map((n) => ({ img: at(l, `card-${String(n).padStart(2, '0')}.png`), t: TYPES[deck.cards[n - 1].type].zh })) })));
const { TYPES: POSTERS } = await import('../skills/article2media/engine/scripts/lib/posters/schema.mjs');
const sheet = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills', 'social-posters', 'examples', 'set-a', 'posters.json'), 'utf8')).posters.map((p, i) => ({ img: at('posters', `poster-${String(i + 1).padStart(2, '0')}.png`), t: POSTERS[p.type][0], s: p.type }));
// Rows by what the reader does with it; 5 + 5 + 4 keeps every tile large enough to read.
const posterRow = (name, ks) => ({ name, cols: ks.length, ratio: 4 / 3, tiles: ks.map((k) => sheet.find((t) => t.s === k)) });
await save('posters.jpg', '图文海报', '14 种，一张图讲完一件事', [posterRow('让人开口、让人记住你', ['tier', 'data', 'quiz', 'redline', 'frontpage']), posterRow('让人转给朋友', ['photo', 'idea', 'receipt', 'life', 'dialogue']), posterRow('让人存下来', ['atlas', 'anatomy', 'metro', 'calendar'])]);
await save('openers.jpg', '第一屏', '8 种开场，按内容的形状选', [{ cols: 8, ratio: 5 / 4, tiles: OPEN.map((o, i) => ({ img: at('op', String(i), 'o', 'card-00.png'), t: NAMES[o[3].kind] })) }]);
process.exit(0);
