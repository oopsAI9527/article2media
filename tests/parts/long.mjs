// Long image CLI: defaults, themes, X strips, X text draft, brand kit, local pictures, illustrations.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { OUT, PNG, ROOT, check, exec, finish, gallery, pngInfo, run, wrapper } from './lib.mjs';

// Without ffmpeg every strip says so, and that line mentions the cuts too; it is not a finding about where they fall.
const noCutHint = (out) => !/切口/.test(out.replace(/.*没有 ffmpeg.*/g, ''));
const tmpContent = (patch) => {
  const c = { ...JSON.parse(fs.readFileSync(gallery, 'utf8')), ...patch };
  const f = path.join(OUT, `content-${Object.keys(patch).join('-') || 'plain'}.json`);
  fs.writeFileSync(f, JSON.stringify(c));
  return f;
};
{
  const f = tmpContent({ theme: undefined });
  let r = run([f, '--check']);
  check('默认是手机长图（1080 宽）', r.code === 0 && /版式：手机长图/.test(r.out), r.out);
  r = run([f, '--out', path.join(OUT, 'd1'), '--page', '1']);
  check('不指定主题且 content 无 theme → editorial（默认）', r.code === 0 && /主题：editorial（默认）/.test(r.out) && fs.existsSync(path.join(OUT, 'd1', 'page-01.png')) && pngInfo(path.join(OUT, 'd1', 'page-01.png')).w === 1080, r.out);
  {
    // An opener takes the place of the plain header on page 1 only, and the X strips carry it too.
    const fo = tmpContent({ theme: 'brutal', opener: { kind: 'number', value: '8', unit: '种图', title: '所有图表一次看全', lead: '按内容挑一种。' } });
    const a = run([fo, '--out', path.join(OUT, 'op')]), h = (n) => fs.readFileSync(path.join(OUT, 'op', `page-0${n}.html`), 'utf8');
    check('开场：第 1 页换成主角，第 2 页保持普通页眉，0 错误', a.code === 0 && /<section class="opener op-number"/.test(h(1)) && !/<h1 class="pg-title"/.test(h(1)) && !/<section class="opener/.test(h(2)) && /<h1 class="pg-title"/.test(h(2)), a.out);
    const b = run([fo, '--x', '--page', '1', '--out', path.join(OUT, 'opx')]);
    check('开场 · X 分屏：0 错误，第一张 ≤ 2048', b.code === 0 && pngInfo(path.join(OUT, 'opx', 'x-01-1.png')).h <= 2048, b.out);
    const c = run([tmpContent({ opener: { kind: 'path', stops: [{ t: '只有一站' }] } }), '--check']);
    check('开场的项数不够 → 报错', c.code !== 0 && /opener\.stops 要 3–6 项/.test(c.out), c.out);
    check('没写开场 → 提示', /第一屏只有标题/.test(run([f, '--check']).out));
  }
  {
    const rl = run(['--list']);
    check('--list 先列 13 套主推主题，再列经典主题', rl.code === 0 && (rl.out.split('经典主题')[0].match(/^[\w-]+ /gm) || []).length === 13 && /cloud/.test(rl.out.split('经典主题')[1] || ''), rl.out);
    const rc = run([f, '--theme', 'cloud', '--out', path.join(OUT, 'd1c'), '--page', '1']);
    check('经典主题仍可按名字渲染', rc.code === 0 && /版面检查：0 个错误/.test(rc.out), rc.out);
    const bd = path.join(OUT, 'brandkit');
    fs.mkdirSync(bd, { recursive: true });
    const g = JSON.parse(fs.readFileSync(f, 'utf8'));
    fs.writeFileSync(path.join(bd, 'content.json'), JSON.stringify(g));
    fs.writeFileSync(path.join(bd, 'avatar.png'), PNG);
    fs.writeFileSync(path.join(bd, 'brand.json'), JSON.stringify({ name: '测试号', handle: '@test', avatar: 'avatar.png', tagline: '一行介绍', accent: '#FF5A1F', issue: 12 }));
    const bc = path.join(bd, 'content.json');
    // --x: the phone pages cut into 1080-wide strips no taller than 2048, PNG-8 (IHDR colour type 3) when ffmpeg is there.
    let rb = run([bc, '--x', '--out', path.join(bd, 'x')]);
    const xd = path.join(bd, 'x');
    const xs = fs.existsSync(xd) ? fs.readdirSync(xd).filter((x) => /^x-\d+-\d+\.png$/.test(x)) : [];
    const ihdr = xs.map((x) => pngInfo(path.join(xd, x)));
    const ff = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;
    const perPage = g.pages.map((_, i) => xs.filter((x) => x.startsWith(`x-${String(i + 1).padStart(2, '0')}-`)).length);
    check('--x：每页切成 1080 宽、高 ≤ 2048 的分屏，PNG-8，0 错误、没有切口提示', rb.code === 0 && /版面检查：0 个错误/.test(rb.out) && noCutHint(rb.out) && perPage.every((n) => n >= 1)
      && ihdr.every((d) => d.w === 1080 && d.h <= 2048 && d.h >= 300 && (!ff || d.type === 3)), rb.out + JSON.stringify(ihdr));
    check('--x：切得不碎（每张平均高 ≥ 1300）、列出发帖分组', ihdr.reduce((a, d) => a + d.h, 0) / Math.max(1, ihdr.length) >= 1300 && /发帖分组/.test(rb.out) && /第 1 帖/.test(rb.out), rb.out);
    const xh = fs.existsSync(path.join(xd, 'page-01.html')) ? fs.readFileSync(path.join(xd, 'page-01.html'), 'utf8') : '';
    check('--x：用的是手机版页面（同一套版式）', /class="page m"/.test(xh) && !/x-cols/.test(xh), xh.slice(0, 300));
    // A re-render that cuts a page into fewer strips must not leave the old extra strip behind (it would be uploaded).
    if (xs.length) {
      for (const stale of ['x-01-9.png', 'x-01-1.jpg']) fs.copyFileSync(path.join(xd, xs[0]), path.join(xd, stale));
      rb = run([bc, '--x', 'full', '--page', '1', '--out', xd]);
      const after = fs.readdirSync(xd).filter((x) => /^x-\d+-\d+\.(png|jpg)$/.test(x));
      check('--x：重渲时（旧写法 --x full 也认）删掉这一页上次多出来的旧竖条，别的页不动', rb.code === 0 && !after.includes('x-01-9.png') && !after.includes('x-01-1.jpg')
        && xs.every((x) => after.includes(x)), rb.out + after.join(' '));
    }
    // --x text: the model's text-first X draft (content.json "x"), laid out as one column and cut into strips about a
    // phone screen tall (≤ 2.6 × the width); excerpts marked 原文 are checked against article.md word for word.
    {
      const xd2 = path.join(OUT, 'xdraft');
      fs.mkdirSync(xd2, { recursive: true });
      const P = (i) => `第 ${i} 段原文：做内容最难的不是写，而是想清楚要说什么。想清楚以后，一句一句说清楚就行。`;
      fs.writeFileSync(path.join(xd2, 'article.md'), `---\ntitle: 测试\n---\n\n# 测试文章\n\n${[1, 2, 3, 4, 5, 6, 7, 8].map(P).join('\n\n')}\n`);
      fs.writeFileSync(path.join(xd2, 'pic.png'), PNG);
      const blocks = [
        { quote: [P(1), P(2)] },
        { note: '全文只讲一件事：先想清楚，再说清楚。', label: '解读' },
        ...[1, 2, 3, 4].flatMap((k) => [
          { h: `第 ${k} 部分：先想清楚再动笔` },
          { text: '这里是编者整理的一段正文，讲清这一部分的做法和理由。先写下要说的一句话，再补上为什么和怎么做。' },
          { quote: `第 ${k + 2} 段原文：做内容最难的不是写，……一句一句说清楚就行。` },
          { list: ['第一条做法：先写结论', '第二条做法：再写理由', '第三条做法：最后举例'], ordered: true },
          { table: { head: ['步骤', '做法', '用时'], rows: [['一', '先想', '十分钟'], ['二', '再写', '半小时']] } },
          { key: '先想清楚，再说清楚。' },
        ]),
        { figure: { type: 'image', src: 'pic.png', caption: '本地图片用相对路径' } },
      ];
      const xdraft = { title: '想清楚，\n再说清楚', source: g.source, x: { kind: 'report', intro: '一篇测试文章的 X 稿：原文节选加编者解读。', blocks } };
      const xc = path.join(xd2, 'content.json');
      fs.writeFileSync(xc, JSON.stringify(xdraft));
      const xo = path.join(xd2, 'out');
      fs.mkdirSync(xo, { recursive: true });
      fs.writeFileSync(path.join(xo, 'x-02-1.png'), PNG); // the full version's strip left in the folder
      fs.writeFileSync(path.join(xo, 'page-01.html'), '<p>old</p>');
      rb = run([xc, '--x', 'text', '--out', xo]);
      const bs = fs.readdirSync(xo).filter((x) => /^x-\d+-\d+\.png$/.test(x)).sort();
      const bi = bs.map((x) => pngInfo(path.join(xo, x)));
      check('--x text：只有 X 稿也能出；切成 1080 宽、高 ≤ 宽的 2.6 倍的竖条，PNG-8，0 错误、没有切口提示、列出发帖分组', rb.code === 0 && /只有 X 稿/.test(rb.out) && /版面检查：0 个错误/.test(rb.out) && noCutHint(rb.out)
        && bi.length >= 2 && bi.every((d) => d.w === 1080 && d.h <= Math.round(1080 * 2.6) + 40 && (!ff || d.type === 3)) && /第 1 帖/.test(rb.out), rb.out + JSON.stringify(bi));
      check('--x text：上次留下的旧竖条和完整版的 page-NN.html 删掉了', !fs.existsSync(path.join(xo, 'x-02-1.png')) && !fs.existsSync(path.join(xo, 'page-01.html')), fs.readdirSync(xo).join(' '));
      const bh = fs.existsSync(path.join(xo, 'x.html')) ? fs.readFileSync(path.join(xo, 'x.html'), 'utf8') : '';
      check('--x text：一整条页面，页眉写内容类型；原文节选带「原文」标签、短评、有序列表、表格、关键句、图都在；页脚说明原文只删不改',
        /class="page m xt xk-report"/.test(bh) && /要点 · 编者解读/.test(bh) && /class="xt-who">原文/.test(bh) && /class="xt-chip">解读/.test(bh) && /<ol class="xt-list">/.test(bh)
        && /class="xt-table"/.test(bh) && /class="xt-key/.test(bh) && /file:\/\/[^"]*\/xdraft\/pic\.png/.test(bh) && /标「原文」的段落摘自原文，只删不改/.test(bh), bh.slice(0, 600));
      rb = run([xc, '--x', 'text', '--page', '1', '--out', path.join(xd2, 'xp'), '--html-only']);
      check('--x text 加 --page → 报错：文字版是一整条，不分页', rb.code !== 0 && /--page/.test(rb.out), rb.out);
      rb = run([xc, '--check']);
      check('只有 X 稿时不加 --x text → 报错：要出长图先写 pages', rb.code !== 0 && /只有 X 稿/.test(rb.out) && /pages/.test(rb.out), rb.out);
      const xbad = JSON.parse(JSON.stringify(xdraft));
      xbad.x.blocks[0].quote[0] = P(1).replace('最难', '最苦');
      xbad.x.blocks.push({ figure: { type: 'image', src: 'missing.png' } });
      fs.writeFileSync(xc, JSON.stringify(xbad));
      rb = run([xc, '--x', 'text', '--check']);
      check('--x text：标了原文却改了字 → 报错并指出从哪里对不上；图片块找不到文件 → 报错', rb.code !== 0 && /x\.blocks\[0\]\.quote\[0\]: 标了「原文」，但原文里找不到/.test(rb.out)
        && /x\.blocks\[\d+\]\.figure：找不到图片文件 missing\.png/.test(rb.out), rb.out);
      const xwarn = JSON.parse(JSON.stringify(xdraft));
      xwarn.x.kind = 'story';
      xwarn.x.blocks.find((b) => b.table).table = { head: ['一', '二', '三', '四', '五'], rows: [['1', '2', '3', '4', '5']] };
      fs.writeFileSync(xc, JSON.stringify(xwarn));
      rb = run([xc, '--x', 'text', '--check']);
      check('--x text：故事配了图 → 提示删掉；表格超过 4 列 → 提示', rb.code === 0 && /故事用不上图/.test(rb.out) && /5 列在手机宽度放不下/.test(rb.out), rb.out);
      rb = run([bc, '--x', 'text', '--check']);
      check('有 pages 没有 x 时 --x → 报错：先判断内容类型写 X 稿，切分屏用 --x', rb.code !== 0 && /X 文字版要 content\.json 里的 "x"/.test(rb.out) && /切分屏用 --x/.test(rb.out), rb.out);
    }
    rb = run([bc, '--out', path.join(bd, 'long'), '--page', '1', '--issue', '13', '--html-only']);
    const lh = fs.existsSync(path.join(bd, 'long', 'page-01.html')) ? fs.readFileSync(path.join(bd, 'long', 'page-01.html'), 'utf8') : '';
    check('品牌包：长图页眉带期号（--issue 覆盖 brand.json）、页脚带头像', /第 13 期/.test(lh) && /pg-brand-ava/.test(lh), rb.out);
  }
}
{
  // image figures may point at local files, relative to content.json (e.g. frames cut from a source video).
  const dir = path.join(OUT, 'localimg');
  fs.mkdirSync(path.join(dir, 'pics'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'pics', 'a.png'), PNG);
  const c = JSON.parse(fs.readFileSync(gallery, 'utf8'));
  c.pages = [c.pages[0]];
  c.pages[0].sections[0].figures[0] = { type: 'image', src: 'pics/a.png', caption: '本地图片' };
  const f = path.join(dir, 'content.json');
  fs.writeFileSync(f, JSON.stringify(c));
  let r = run([f]);
  check('配图用本地文件（路径相对 content.json）：长图正常加载、0 错误', r.code === 0 && /版面检查：0 个错误/.test(r.out), r.out);
  c.pages[0].sections[0].figures[0].src = 'pics/missing.png';
  fs.writeFileSync(f, JSON.stringify(c));
  r = run([f, '--check']);
  check('配图的本地文件不存在 → 报错', r.code !== 0 && /找不到图片文件/.test(r.out), r.out);
}
{
  const f = tmpContent({ theme: 'notebook' });
  const r = run([f, '--out', path.join(OUT, 'd2'), '--page', '1']);
  check('content.json 的 theme 生效', r.code === 0 && /主题：notebook（content.json 指定）/.test(r.out), r.out);
  const f2 = tmpContent({ theme: { long: 'midnight', cards: 'brutal' } });
  const rl = run([f2, '--out', path.join(OUT, 'd5'), '--page', '1']);
  check('旧写法 theme: {long, cards} 仍然取 long', /主题：midnight/.test(rl.out), rl.out);
  const r2 = run([f, '--theme', 'swiss', '--out', path.join(OUT, 'd3'), '--page', '1']);
  check('--theme 覆盖 content.json', r2.code === 0 && /\[swiss\]/.test(r2.out), r2.out);
}
{
  let r = run([path.join(ROOT, 'README.md')]);
  check('给文章而不是 content.json → 报错并提示先改写', r.code !== 0 && /article-rewrite/.test(r.out), r.out);
  r = run([gallery, '--ratio', '3:4']);
  check('已移除的参数 → 报错退出', r.code === 2, r.out);
  r = run([tmpContent({ theme: 'nope' }), '--out', path.join(OUT, 'd4')]);
  check('content.json 里的未知主题 → 报错退出', r.code !== 0 && /没有主题/.test(r.out), r.out);
  r = run(['--list']);
  const n = (r.out.match(/^\w[\w-]*\s+/gm) || []).length;
  check(`--list 列出全部主题（${n} 个）`, r.code === 0 && n >= 21, r.out);
}

{
  const dir = path.join(OUT, 'ill');
  fs.mkdirSync(dir, { recursive: true });
  const c = JSON.parse(fs.readFileSync(gallery, 'utf8'));
  c.theme = 'dopamine';
  c.cover = { ...(c.cover || {}), illustration: { prompt: 'a paper plane flying over a city at dawn' } };
  c.pages[0].sections[0].figures[1] = { type: 'illustration', prompt: 'a small seedling growing out of a laptop keyboard', caption: '测试插画。' };
  const f = path.join(dir, 'content.json');
  fs.writeFileSync(f, JSON.stringify(c));
  let r = run([f, '--out', path.join(dir, 'before'), '--page', '1']);
  check('插画未生成 → 占位框 + 提示（不报错）', r.code === 0 && /插画还没生成/.test(r.out), r.out);
  const g = exec(wrapper('article-rewrite', 'illustrate'), [f, '--provider', 'mock']);
  const files = fs.existsSync(path.join(dir, 'illustrations')) ? fs.readdirSync(path.join(dir, 'illustrations')).filter((x) => x.endsWith('.svg')) : [];
  check(`illustrate.mjs --provider mock 生成 2 张（实际 ${files.length}）`, g.code === 0 && files.length === 2, g.out);
  for (const lay of [[], ['--x']]) {
    r = run([f, ...lay, '--out', path.join(dir, lay[0] || 'long')]);
    const m = r.out.match(/版面检查：(\d+) 个错误/);
    check(`有插画 · ${lay[0] || '手机长图'}：0 错误、无占位`, r.code === 0 && m && m[1] === '0' && !/插画还没生成/.test(r.out), r.out);
  }
  r = run([f, '--theme', 'brutal', '--out', path.join(dir, 'brutal'), '--page', '1']);
  check('别的主题没有专属插画 → 借用并提示', r.code === 0 && /借用了 dopamine 主题的插画/.test(r.out), r.out);

}

finish();
