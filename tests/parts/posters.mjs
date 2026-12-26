// The posters (图文海报): both example sets, drafts that must be refused, every palette and figure, and how the work directory reads them.
import fs from 'node:fs';
import path from 'node:path';
import { OUT, PNG, SKILLS, check, exec, execAsync, finish, lib, pngInfo, wrapper } from './lib.mjs';

const EX = path.join(SKILLS, 'social-posters', 'examples');
const POSTERS = wrapper('social-posters', 'posters');
const { TYPES, validatePosters } = await lib('posters/schema.mjs');
const { PALETTES } = await lib('posters/palettes.mjs');
const { CHARACTERS, IDEAS, PARTS } = await lib('posters/figures.mjs');
const { redlineOriginal, redlineResult } = await lib('posters/layout.mjs');
const sets = Object.fromEntries(['set-a', 'set-b'].map((s) => [s, { d: JSON.parse(fs.readFileSync(path.join(EX, s, 'posters.json'), 'utf8')), source: { text: fs.readFileSync(path.join(EX, s, 'article.md'), 'utf8') } }]));
const kinds = Object.keys(TYPES);

check('两组示例各含 14 种，配色和图形表都和类型对得上', Object.values(sets).every(({ d }) => d.posters.map((p) => p.type).sort().join() === [...kinds].sort().join()) && Object.keys(PALETTES).sort().join() === [...kinds].sort().join() && Object.values(PALETTES).every((p) => Object.keys(p).length === 3));
for (const [s, { d, source }] of Object.entries(sets)) { const r = validatePosters(d, { source, dir: path.join(EX, s) }); check(`${s}：0 错误，除了「请核对日期」没有别的提示`, !r.errors.length && r.warnings.every((w) => /日期请对着原文/.test(w)), JSON.stringify(r)); }

const one = (type, fn, set = 'set-a') => { const { d, source } = sets[set], c = structuredClone(d); c.posters = [c.posters.find((p) => p.type === type)]; fn(c.posters[0], c); return validatePosters(c, { source, dir: path.join(EX, set) }); };
for (const [name, type, fn, want] of [
  ['没有的类型', 'idea', (p) => { p.type = 'meme'; }, /type 应为/],
  ['没有的配色', 'idea', (p) => { p.palette = 'gold'; }, /没有配色/],
  ['摘录不在原文里', 'idea', (p) => { p.excerpt = '这句话原文没有写过。'; }, /在 article\.md 里找不到/],
  ['标题太长', 'tier', (p) => { p.title = '字'.repeat(27); }, /最多 26 字/],
  ['只有两档', 'tier', (p) => { p.tiers.length = 2; }, /3–5 项/],
  ['负数', 'data', (p) => { p.bars[1].value = -3; }, /不小于 0/],
  ['五个格子', 'quiz', (p) => { delete p.x; delete p.y; p.cells.push({ name: '猫', text: '看心情', figure: 'cat' }); }, /4 个或 6 个/],
  ['角色重复', 'quiz', (p) => { p.cells[1].figure = 'hamster'; }, /用了两次/],
  ['改稿的原稿被改过', 'redline', (p) => { p.text = p.text.replace('信息爆炸', '信息过剩'); }, /对不上（要逐字）/],
  ['批改符号没配对', 'redline', (p) => { p.text += '[-多余的'; }, /没配对/],
  ['没有的图形', 'idea', (p) => { p.figure = 'toString'; }, /没有「toString」/],
  ['账单的行太长', 'receipt', (p) => { p.groups[0][0] = ['一个特别特别长的名目', '一百二十三万四千五百']; }, /太长/],
  ['引文改了字', 'life', (p) => { p.quote = '问汝平生功业，黄州惠州杭州。'; }, /和 article\.md 对不上/],
  ['年份倒着排', 'life', (p) => { p.points.reverse(); }, /从早到晚/],
  ['原话改了字', 'dialogue', (p) => { p.lines[1].text = '微微一笑。'; }, /原话要逐字/],
  ['没选主角', 'dialogue', (p) => { delete p.lines[3].lead; }, /lead/],
  ['图鉴排不满', 'atlas', (p) => { p.items.pop(); }, /排得满/],
  ['手绘零件夹带标签', 'anatomy', (p) => { p.parts[0] = { name: '键帽', text: '面', draw: [{ d: 'M0 0"/><script>' }] }; }, /draw 每项写/],
  ['站不在线上', 'metro', (p) => { p.stops.push({ name: '多余', at: [12, 12] }); }, /不在任何一条线上/],
  ['两条线走同一段', 'metro', (p) => { p.lines[1].stops.push('配文案'); }, /画了两次/],
  ['日期不存在', 'calendar', (p) => { p.off[0].to = '2027-02-30'; }, /日期写成/],
  ['头版没有配图', 'frontpage', (p) => { p.art = { kind: 'gif' }; }, /art\.kind/],
  ['照片海报没圈出不能挡的地方', 'photo', (p) => { p.keep = []; }, /keep（不能挡的地方） 要 1–8 项/],
  ['圈的坐标超出 100', 'photo', (p) => { p.keep[0].points[0] = [7, 170]; }, /百分比 0–100/],
  ['底图还没有', 'photo', (p) => { p.src = 'none.jpg'; p.prompt = 'a cup'; }, /--paint/],
  ['底图在工作目录外', 'photo', (p) => { p.src = '../set-b/telescope.jpg'; }, /src 要写工作目录内/],
  ['主角没写内容', 'photo', (p) => { delete p.number; p.lead = 'number'; }, /没写 number/],
  ['带英文的名字竖排', 'photo', (p) => { p.title = 'AI 热茶'; }, /竖排的 title/],
  ['图片在工作目录外', 'frontpage', (p) => { p.art = { kind: 'image', src: '../../../../docs/x.jpg' }; }, /找不到/],
]) { const r = one(type, fn); check(`拒绝：${name}`, r.errors.some((e) => want.test(e)), r.errors.join('\n')); }
{ const r = one('calendar', (p) => { p.days.pop(); }, 'set-b'); check('拒绝：一月只写了 30 天', r.errors.some((e) => /31 天/.test(e)), r.errors.join('\n')); }
{ const r = one('data', (p) => { p.lead = '分量是点赞的 37 倍。'; }); check('原文没有的数字 → 提示；写了 derived 就不提示', r.warnings.some((w) => /37/.test(w)) && !one('data', (p) => { p.lead = '分量是点赞的 37 倍。'; p.derived = '37 倍，0.7'; }).warnings.some((w) => /37/.test(w)), JSON.stringify(r)); }
check('改稿：能还原原稿，也能算出改完的稿子', redlineOriginal('[-很-](垫话)好[+极了+]。') === '很好。' && redlineResult('[-很-](垫话)好[+极了+]。') === '好极了。');

const png = (d) => fs.readdirSync(d).filter((f) => /^poster-\d+\.png$/.test(f)).sort();
const clean = (r) => r.code === 0 && /版面检查：0 个错误，0 个提示/.test(r.out);
// Each palette on every type, in both sets; the default run also writes the caption, alt text and overview.
const work = (name, d, article) => { const dir = path.join(OUT, name); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'posters.json'), JSON.stringify(d)); if (article) fs.writeFileSync(path.join(dir, 'article.md'), article); for (const [s, f] of [['set-a', 'tea.jpg'], ['set-b', 'telescope.jpg']]) fs.copyFileSync(path.join(EX, s, f), path.join(dir, f)); return dir; };
const jobs = Object.entries(sets).flatMap(([s, { d, source }]) => [0, 1, 2].map((k) => { const c = structuredClone(d); if (k || s === 'set-a') for (const p of c.posters) p.palette = Object.keys(PALETTES[p.type])[k]; return [`${s} 第 ${k + 1} 套配色`, work(`${s}-${k}`, c, source.text)]; }));
// Every figure, and the shortest and longest drafts the schema lets through.
const chars = Object.keys(CHARACTERS), parts = Object.keys(PARTS), N = (n, s = '字') => s.repeat(n);
const tea = sets['set-a'].d.posters.find((p) => p.type === 'photo'), star = sets['set-b'].d.posters.find((p) => p.type === 'photo');
const extra = [
  ...Object.keys(IDEAS).map((figure) => ({ type: 'idea', figure, title: '短', a: N(12), b: N(12), mid: '交集' })),
  { type: 'idea', figure: 'inside', title: N(26), a: '一', b: '二', note: '口径', source: '来源' },
  ...[0, 6].map((i) => ({ type: 'quiz', title: '角色', cells: chars.slice(i, i + 6).map((figure) => ({ name: N(6), text: N(14), figure })) })),
  ...[0, 8, 16].map((i) => ({ type: 'anatomy', title: '零件', parts: [...parts, ...parts].slice(i, i + 8).map((shape) => ({ name: N(7), text: N(20), shape })) })),
  { type: 'tier', title: N(26), tiers: Array.from({ length: 5 }, (_, i) => ({ items: i < 2 ? [N(16), N(16), N(16)] : [N(16)] })), note: '说明' },
  { type: 'tier', title: '短', tiers: Array.from({ length: 3 }, () => ({ items: ['甲', '乙', '丙', '丁', '戊', '己'] })) },
  { type: 'data', title: N(26), lead: N(60), bars: Array.from({ length: 9 }, (_, i) => ({ name: N(6), value: 9 - i })), source: '来源' },
  { type: 'data', title: '都差不多', bars: [{ name: '甲', value: 98 }, { name: '乙', value: 100 }, { name: '丙', value: 99 }], source: '来源' },
  { type: 'dialogue', title: '英文', lines: [{ who: 'Alice', text: 'Which way ought I to go from here?' }, { who: 'Cat', text: 'It depends.', lead: true }], source: '第六章' },
  { type: 'dialogue', title: N(8), lines: Array.from({ length: 6 }, (_, i) => ({ who: '某人', text: N(24), lead: i === 5 })), source: '示例' },
  ...[4, 6, 8, 16].map((n) => ({ type: 'atlas', title: '图鉴', items: Array.from({ length: n }, (_, i) => ({ mark: '永', name: N(4), text: i % 2 ? N(8) : '' })) })),
  { type: 'receipt', title: '最长', groups: [1, 2, 3].map(() => Array.from({ length: 4 }, () => [N(7), N(10)])), total: { label: '合计', value: '1234567', unit: '元' }, note: N(40) },
  { type: 'frontpage', paper: N(8), date: '2026 年', title: N(20), art: { kind: 'image', src: 'a.png', caption: N(34) }, stories: [1, 2].map(() => ({ title: N(14), text: N(70) })), source: '来源' },
  { type: 'photo', src: 'tea.jpg', keep: tea.keep, title: '茶' },
  { type: 'photo', src: 'telescope.jpg', keep: star.keep, title: N(12), line: N(22), number: { label: N(6), value: '1234567', unit: '元' }, facts: [N(16), N(16), N(16)], brand: N(12), tag: N(10) },
  { type: 'photo', src: 'tea.jpg', keep: tea.keep, title: '一二三', line: '短句', field: '#E9572B', number: { value: '7', unit: '天' }, face: 'sans', lead: 'number' },
];
const ex = work('extra', { version: 1, title: '极限', recommendation: '测试', posters: extra });
fs.writeFileSync(path.join(ex, 'a.png'), PNG);
fs.writeFileSync(path.join(ex, 'brand.json'), JSON.stringify({ handle: '@example' }));
const rs = await Promise.all([...jobs.map(([, dir]) => execAsync(POSTERS, [dir])), execAsync(POSTERS, [ex])]);
jobs.forEach(([name], i) => check(`${name}：14 张，0 错误 0 提示`, clean(rs[i]), rs[i].out));
check(`最短、最长的稿子和全部图形，共 ${extra.length} 张：0 错误 0 提示`, clean(rs.at(-1)), rs.at(-1).out);

const dir = jobs[0][1], out = path.join(dir, 'posters');
check('每张 1080×1440，附总览、文案、图片描述和检查结果', png(out).length === 14 && png(out).every((f) => { const i = pngInfo(path.join(out, f)); return i.w === 1080 && i.h === 1440; }) && ['overview.jpg', 'caption.md', 'alt.md', 'qa.json', 'posters.html'].every((f) => fs.existsSync(path.join(out, f))));
check('图片描述写出每张的内容，品牌名印在来源旁', /1\. 锐评榜《开头第一句，从夯到拉》。夯：一个具体的数字/.test(fs.readFileSync(path.join(out, 'alt.md'), 'utf8')) && fs.readFileSync(path.join(ex, 'posters', 'posters.html'), 'utf8').includes('@example'));

let r = exec(POSTERS, [dir, '--only', '2', '--palette', 'night', '--scale', '2', '--out', path.join(OUT, 'big')]);
check('--only 2 --palette night --scale 2：只出第 2 张，两倍大小', r.code === 0 && png(path.join(OUT, 'big')).join() === 'poster-02.png' && pngInfo(path.join(OUT, 'big', 'poster-02.png')).w === 2160, r.out);
const before = fs.statSync(path.join(out, 'poster-01.png')).mtimeMs;
fs.writeFileSync(path.join(dir, 'posters.json'), JSON.stringify({ ...sets['set-a'].d, posters: [{ type: 'metro', excerpt: '两条线在定稿汇合', title: '太挤', stops: Array.from({ length: 12 }, (_, i) => ({ name: `${i}${N(7)}`.slice(0, 8), at: [i % 6 * 1.2, Math.floor(i / 6) * 1.2] })), lines: [{ name: '线', stops: Array.from({ length: 12 }, (_, i) => `${i}${N(7)}`.slice(0, 8)) }] }] }));
r = exec(POSTERS, [dir]);
check('放不下或叠在一起 → 报错，上一套图保留', r.code === 1 && /叠在一起|放不下/.test(r.out) && fs.statSync(path.join(out, 'poster-01.png')).mtimeMs === before && !fs.existsSync(path.join(out, '.posters.html')), r.out);

// The photo poster: the picture inside every keep area must come out untouched, measured on the pixels and not on what the layout says.
{
  const { launchBrowser } = await lib('chrome.mjs'), uri = (f) => `data:image/${/png$/.test(f) ? 'png' : 'jpeg'};base64,${fs.readFileSync(f).toString('base64')}`, b = await launchBrowser(), changed = [];
  try {
    const page = await b.newPage();
    for (const [set, k, c, src] of [['set-a', 1, tea, 'tea.jpg'], ['set-b', 3, star, 'telescope.jpg']]) changed.push(await page.evaluate(async ([a, z, keep]) => {
      const get = async (u) => { const i = new Image(); i.src = u; await i.decode(); const x = Object.assign(document.createElement('canvas'), { width: 1080, height: 1440 }).getContext('2d'); x.drawImage(i, 0, 0, 1080, 1440); return x.getImageData(0, 0, 1080, 1440).data; };
      const p = await get(a), q = await get(z), m = document.createElement('canvas').getContext('2d'), path = new Path2D(); for (const s of keep) { s.points.forEach(([x, y], i) => path[i ? 'lineTo' : 'moveTo'](x * 10.8, y * 14.4)); path.closePath(); }
      let inside = 0, out = 0; for (let y = 0; y < 1440; y += 3) for (let x = 0; x < 1080; x += 3) { const i = (y * 1080 + x) * 4; if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 90) { if (m.isPointInPath(path, x, y)) inside++; else out++; } } return { inside, out };
    }, [uri(path.join(EX, set, src)), uri(path.join(jobs[k][1], 'posters', 'poster-14.png')), c.keep]));
  } finally { await b.close(); }
  check('照片海报：圈出来的地方一个字都没压到', changed.every((c) => c.inside === 0 && c.out > 3000), JSON.stringify(changed));
  const d1 = (p, name) => work(name, { version: 1, title: '照片', recommendation: '测试', posters: [p] });
  let v = exec(POSTERS, [d1(tea, 'photo'), '--versions']); const vd = path.join(OUT, 'photo', 'posters', 'versions');
  check('--versions：名字、数字、一句话各出一版，附对照图', v.code === 0 && ['poster-01-title.png', 'poster-01-number.png', 'poster-01-line.png', 'versions-01.jpg'].every((f) => fs.existsSync(path.join(vd, f))) && !fs.existsSync(path.join(vd, '.versions.html')), v.out);
  v = exec(POSTERS, [d1({ ...tea, keep: [] }, 'photo-grid'), '--grid']); check('--grid：还没圈 keep 也能看坐标', v.code === 0 && fs.existsSync(path.join(OUT, 'photo-grid', 'posters', 'grid-01.jpg')), v.out);
  v = exec(POSTERS, [path.join(OUT, 'photo'), '--paint']); check('--paint：底图已经有了就不生成', v.code === 0 && /没有要生成的底图/.test(v.out), v.out);
  v = exec(POSTERS, [d1({ ...tea, keep: [{ name: '全部', box: [0, 0, 100, 100] }] }, 'photo-full')]); check('没有地方放字 → 报错，不硬压上去', v.code === 1 && /找不到能放大字的地方/.test(v.out), v.out);
  v = exec(POSTERS, [d1({ ...tea, src: 'telescope.jpg', keep: [{ name: '一角', box: [90, 95, 100, 100] }], title: '望远镜', dir: 'across' }, 'photo-loose')]); check('keep 圈漏了，字也不压到底图上花的地方', v.code === 0, v.out);
}

{
  const { buildPublishKit, scanOutputs } = await lib('workdir.mjs');
  const o = scanOutputs(dir)[0], kit = buildPublishKit(jobs[3][1]);
  check('工作目录认得图文海报，发布清单有小红书和 X 两节', o?.form === 'posters' && o.count === 14 && kit.platforms.join() === 'xhs,x' && /张 3:4 海报/.test(kit.md) && /张图文海报/.test(kit.md) && kit.md.includes('在 posters.json 写 publish.titles.xhs'), kit.md);
}

finish();
