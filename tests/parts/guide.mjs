// The illustrated manual (图解手册): its example, drafts that must be refused, the fixed size, and how the work directory reads it.
import fs from 'node:fs';
import path from 'node:path';
import { OUT, SKILLS, check, exec, execAsync, finish, lib, pngInfo, wrapper } from './lib.mjs';

const EX = path.join(SKILLS, 'long-image', 'examples', 'guide');
const GUIDE = wrapper('long-image', 'guide');
const deck = JSON.parse(fs.readFileSync(path.join(EX, 'guide.json'), 'utf8'));
const { BLOCKS, LOOKS, PAGE, kindOf, validateGuide } = await lib('guide/schema.mjs');
const source = { text: fs.readFileSync(path.join(EX, 'article.md'), 'utf8') };
const draft = (fn = () => {}) => { const d = structuredClone(deck); fn(d); return d; };
const run = (fn) => validateGuide(draft(fn), { source });
const block = (d, kind) => d.pages.flatMap((p) => p.blocks).find((b) => b[kind]);

check('示例内容检查 0 错误 0 提示', !run().errors.length && !run().warnings.length, JSON.stringify(run()));
check('示例用到每一种积木', Object.keys(BLOCKS).every((k) => deck.pages.some((p) => p.blocks.some((b) => kindOf(b)[0] === k))));
for (const [name, fn, want] of [
  ['摘录不在原文里', (d) => { d.pages[0].excerpt = '这句话原文没有写过。'; }, /excerpt 在 article\.md 里找不到/],
  ['一块里写了两种内容', (d) => { d.pages[0].blocks[1].rule = '又一条'; }, /正好有一种内容/],
  ['没有的图标', (d) => { d.pages[0].points[0].icon = 'unicorn'; }, /没有图标/],
  ['重点不在部件里', (d) => { d.pages[0].focus = ['nobody']; }, /不在 cast 里/],
  ['照抄的提示词改了字', (d) => { block(d, 'copy').copy = ['请读完这篇文章，列出 50 个问题。']; }, /写了 verbatim/],
  ['分支上的字和节点个数不一样', (d) => { block(d, 'flow').flow.rows[1].edges.pop(); }, /edges 的个数/],
  ['表格缺一格', (d) => { block(d, 'table').table.rows[0].pop(); }, /table\.rows/],
  ['一张里两个流程图', (d) => { d.pages[0].blocks.push(structuredClone(block(d, 'flow'))); }, /只放一个流程图/],
  ['没有的样式', (d) => { d.look = 'fancy'; }, /look/],
  ['没有的开场', (d) => { d.pages[0].opener = { kind: 'balloon' }; }, /opener\.kind 应为/],
  ['开场的数字太长', (d) => { d.pages[0].opener = { kind: 'number', value: '1234567' }; }, /1–5 个字符/],
  ['超过 20 张', (d) => { d.pages = Array(21).fill(d.pages[0]); }, /20 张的上限/],
]) { const r = run(fn); check(`拒绝：${name}`, r.errors.some((e) => want.test(e)), r.errors.join('\n')); }
check('原文没有的数字 → 提示', run((d) => { d.pages[0].blocks.at(-1).rule = '收藏涨了 37%。'; }).warnings.some((w) => /37/.test(w)));
check('没有能照着做的内容 → 提示', run((d) => { d.pages[0].blocks = d.pages[0].blocks.filter((b) => !b.table); }).warnings.some((w) => /照着做/.test(w)));

for (const [name, fn, want] of [
  ['没写开场', (d) => { delete d.pages[0].opener; }, /没有写 opener/],
  ['没写样式（旧稿）', (d) => { delete d.look; for (const p of d.pages) delete p.opener; }, /look/],
  ['相邻两张同一种开场', (d) => { d.pages[1].opener = structuredClone(d.pages[0].opener); }, /像同一张/],
]) { const r = run(fn); check(`提示：${name}`, !r.errors.length && r.warnings.some((w) => want.test(w)), JSON.stringify(r)); }

const dir = path.join(OUT, 'work'), out = path.join(dir, 'guide');
fs.cpSync(EX, dir, { recursive: true });
const pages = (d) => fs.readdirSync(d).filter((f) => /^page-\d+\.png$/.test(f)).sort();
let r = exec(GUIDE, [dir]);
check(`出图：${deck.pages.length} 张，都是 ${PAGE.w}×${PAGE.h}，0 错误 0 提示`, r.code === 0 && /0 个错误，0 个提示/.test(r.out) && pages(out).length === deck.pages.length
  && pages(out).every((f) => { const i = pngInfo(path.join(out, f)); return i.w === PAGE.w && i.h === PAGE.h; }), r.out);
check('附总览图、发帖文案和检查结果', ['overview.jpg', 'caption.md', 'qa.json', 'guide.html'].every((f) => fs.existsSync(path.join(out, f))));

// Too much for a sheet: the run fails and the last good set stays.
const before = fs.statSync(path.join(out, 'page-01.png')).mtimeMs;
fs.writeFileSync(path.join(dir, 'guide.json'), JSON.stringify(draft((d) => { const t = block(d, 'table'); d.pages[0].blocks.push(...Array.from({ length: 6 }, () => structuredClone(t))); })));
r = exec(GUIDE, [dir]);
check('放不下 → 报错并说明多出多少，上一套图保留', r.code === 1 && /第 1 张：放不下，多出约 \d+px/.test(r.out) && fs.statSync(path.join(out, 'page-01.png')).mtimeMs === before && !fs.existsSync(path.join(out, '.guide.html')), r.out);
fs.copyFileSync(path.join(EX, 'guide.json'), path.join(dir, 'guide.json'));

r = exec(GUIDE, [dir, '--only', '2', '--scale', '2', '--out', path.join(OUT, 'big')]);
check('--only 2 --scale 2：只出第 2 张，两倍大小', r.code === 0 && pages(path.join(OUT, 'big')).join() === 'page-02.png' && pngInfo(path.join(OUT, 'big', 'page-02.png')).w === PAGE.w * 2, r.out);

// Every look with every opener: nothing leaves the sheet, and the look measurements are clean.
{
  const { OPENERS } = await lib('openers.mjs');
  const item = (t, icon) => ({ t, icon });
  const O = [
    { kind: 'book' }, { kind: 'poster', mark: 'target' }, { kind: 'number', value: '96.3%', unit: '通过率' },
    { kind: 'specimen', icon: 'lock', parts: [{ t: '标题', s: '写结论' }, { t: '结构' }, { t: '来源' }] },
    { kind: 'screen', bar: '提示词', lines: ['读完这篇文章，', '先问我三个问题。'] },
    { kind: 'versus', left: item('写话题', 'cross'), right: item('写结论', 'check'), pick: 'right' },
    { kind: 'stack', cards: [item('标题', 'pen'), item('结构', 'layers'), item('来源', 'link')] }, { kind: 'path', stops: [{ t: '圈内容' }, { t: '写标题' }, { t: '发出去' }] },
  ];
  check('每一种开场都测到', O.map((o) => o.kind).sort().join() === Object.keys(OPENERS).sort().join());
  const od = path.join(OUT, 'looks');
  fs.cpSync(EX, od, { recursive: true });
  const slim = deck.pages[1].blocks.filter((b) => b.flow || b.steps || b.rule);
  fs.writeFileSync(path.join(od, 'guide.json'), JSON.stringify(draft((d) => { d.pages = O.map((opener) => ({ ...structuredClone(d.pages[1]), blocks: slim, opener })); })));
  const looks = Object.keys(LOOKS).filter((l) => l !== 'classic');
  const rs = await Promise.all(looks.map((l) => execAsync(GUIDE, [od, '--look', l, '--out', path.join(OUT, 'looks', l)])));
  looks.forEach((l, i) => check(`样式 ${l} × ${O.length} 种开场：0 错误，没有「观感」提示`, rs[i].code === 0 && !/「[^」]*」和底色太接近|磅，太小|没有主角/.test(rs[i].out), rs[i].out));
  const old = exec(GUIDE, [dir, '--look', 'classic', '--out', path.join(OUT, 'classic')]);
  check('原版样式仍能出图', old.code === 0 || /放不下/.test(old.out), old.out);
}

const { scanOutputs } = await lib('workdir.mjs');
const o = scanOutputs(dir).find((x) => x.form === 'guide');
check('工作目录认得图解手册：形式、张数、文件', o?.count === 2 && o.files.join() === 'page-01.png,page-02.png' && !o.errors, JSON.stringify(o));
r = exec(wrapper('article2media', 'batch'), ['checklist', dir]);
const kit = fs.existsSync(path.join(dir, 'publish.md')) ? fs.readFileSync(path.join(dir, 'publish.md'), 'utf8') : '';
check('发布清单：X 一节列出 2 张图解手册、文案候选，没有 ✗', r.code === 0 && /2 张图解手册/.test(kit) && kit.includes(deck.publish.titles.x[0]) && kit.includes(deck.recommendation) && !/✗/.test(kit), r.out + kit);

// Batch: the spec is known, and the next step says what to write.
const root = path.join(OUT, 'batch');
const link = path.join(OUT, 'post.md');
fs.writeFileSync(link, source.text);
r = exec(wrapper('article2media', 'batch'), ['init', link, '--name', 't', '--spec', 'guide', '--root', root]);
const next = exec(wrapper('article2media', 'batch'), ['next', 't', '--root', root]);
check('批量：--spec guide 可用，下一步是写 guide.json', r.code === 0 && /guide\.json/.test(next.out) && /guide-schema\.md/.test(next.out), r.out + next.out);
finish();
