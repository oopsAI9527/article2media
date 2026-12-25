#!/usr/bin/env node
// Offline unit checks for the engine helpers that talk to the network in real use: local fonts (lib/fonts.mjs) and
// image generation (lib/imagegen.mjs: configuration, size mapping, request construction, provider fallback).
// Nothing here downloads or spends quota: fetch is replaced by a recorder.
//
//   node tests/unit.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(process.env.ARTICLE2MEDIA_ENGINE || path.join(ROOT, 'skills', 'article2media', 'engine'), 'scripts', 'lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'a2m-unit-'));
// Isolate from the machine: own cache, own config file, no Codex CLI, fake keys. Set before the modules load.
for (const k of Object.keys(process.env)) if (/^ARTICLE2MEDIA_(IMAGE|CODEX|FONT)/.test(k) || /^(OPENAI|GOOGLE_GEMINI)_BASE_URL$/.test(k)) delete process.env[k];
Object.assign(process.env, { ARTICLE2MEDIA_CACHE: path.join(TMP, 'cache'), ARTICLE2MEDIA_CONFIG: path.join(TMP, 'config.json'), CODEX_BIN: path.join(TMP, 'no-codex'), OPENAI_API_KEY: 'sk-test', GEMINI_API_KEY: 'g-test' });
delete process.env.GOOGLE_API_KEY;

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${ok ? '' : `\n    ${String(detail).slice(0, 600)}`}`); if (!ok) failed++; };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- openers and look checks ----------
{
  const O = await import(pathToFileURL(path.join(LIB, 'openers.mjs')).href);
  const { lookIssues } = await import(pathToFileURL(path.join(LIB, 'aesthetics.mjs')).href);
  const { unsourcedNumbers } = await import(pathToFileURL(path.join(LIB, 'source-check.mjs')).href);
  check('断行：优先断在标点后，不拆词', eq(O.breakLines('先认门，再分工', 2, 5), ['先认门，', '再分工']) && !O.breakLines('一头管住预算与行程，一头把修图剪片缩成一句话。', 3, 20, 5).some((l) => /，一$/.test(l)));
  check('断行：自己写的换行照办，放得下就不断', eq(O.breakLines('把这句话\n直接发给 AI', 2, 8), ['把这句话', '直接发给 AI']) && O.breakLines('五天做完', 2, 8).length === 1);
  const num = (value, unit) => O.openerHtml({ kind: 'number', value, unit, title: '标题' });
  check('大数：量词跟在数字后面，名称太宽时放到上面', !/op-nu up/.test(num('70', '条技巧')) && /op-nu up/.test(num('96.3%', '通过率')));
  check('开场的文字会转义', !/<img/.test(O.openerHtml({ kind: 'poster', title: '<img src=x>', lead: '<img src=y>' })));
  check('开场检查：每种都有说明；缺项、超长、没有的图标都报错', Object.values(O.OPENERS).every((x) => x.length === 3)
    && [{ kind: 'stack', cards: [{ t: '一' }] }, { kind: 'poster', mark: 'dragon' }, { kind: 'versus', left: { t: '好' } }, { kind: 'path', stops: [{ t: '一二三四五六七八' }, { t: '二' }, { t: '三' }] }, null].every((o) => O.checkOpener(o).length) && !O.checkOpener({ kind: 'poster' }).length);
  check('开场里的数字也和原文核对', unsourcedNumbers({ opener: { kind: 'number', value: '4321' } }, '原文只提到 12 个。').some((x) => /4321/.test(x.value)));
  const m = { contrast: [{ text: '甲', ratio: 2 }], small: [{ text: '乙', pt: 5 }], hero: 2 };
  check('观感：对比度、小字、主角各有提示；主角只在第一屏查', lookIssues(m, { first: true }).length === 3 && lookIssues(m).length === 2 && !lookIssues({ contrast: [], small: [], hero: 5 }, { first: true }).length);
  // Loud panels (openers, print cards, X text, closings) take their colours from every theme, so every theme must have them, readable.
  const lum = (h) => { const v = h.length === 4 ? [...h.slice(1)].map((c) => c + c) : h.slice(1).match(/../g); const [r, g, b] = v.map((c) => { const x = parseInt(c, 16) / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const dir = path.join(LIB, '..', '..', 'themes'), weak = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.css'))) {
    const css = fs.readFileSync(path.join(dir, f), 'utf8'), v = (k) => css.match(new RegExp(`--op-${k}: (#[0-9a-fA-F]{3,6});`))?.[1];
    for (const [ink, ground, min] of [['i', 'g', 4.5], ['pi', 'p', 4.5], ['ai', 'a', 4.5], [v('n') ? 'n' : 'a', 'g', 3]]) if (!v(ink) || !v(ground) || cr(v(ink), v(ground)) < min) weak.push(`${f} ${ink}/${ground} ${v(ink) && v(ground) ? cr(v(ink), v(ground)).toFixed(1) : '缺'}`);
  }
  check('每套主题都有重色面板的配色，字读得清', !weak.length, weak.join('；'));
}

// ---------- rewrite vs article: English words ----------
{
  const { stray } = await import(pathToFileURL(path.join(LIB, 'source-check.mjs')).href);
  const links = Array.from({ length: 12 }, (_, i) => `https://example.com/docs/some-long-path-${i}/index.html`).join('\n');
  const article = `# 教程\n\n子 Agent 跑完任务之后，默认进入 idle 常驻待命状态，而不是直接销毁；改文件之前，建议先开一个独立的 worktree 让它在里面慢慢折腾，主工作区保持干净。\n\n${links}\n\n\`\`\`\ncurl -fsSL https://example.com/install.sh | bash\n\`\`\`\n`;
  const content = { pages: [{ part: '用法', sections: [{ heading: '待命', paragraphs: ['跑完进入 idle 状态，主工作区不受影响，可以开 worktree。'] }] }] };
  check('中文原文里链接和代码再多：作者自己用的英文词（idle、worktree）不算夹杂', eq(stray(content, article), []), JSON.stringify(stray(content, article)));
  // An English article: the X draft quotes it word for word, the rest is Chinese.
  const en = '# Note\n\nHow humanity acts over the next year will have great consequence on what future world we live in.\n';
  const quote = 'How humanity acts over the next year will have great consequence on what future world we live in.';
  const zh = '他说，人类接下来一年怎么做，会决定我们活在什么样的未来。这是全文的核心判断，后面的推理都从这里出发。';
  const xq = { x: { kind: 'report', blocks: [{ quote, who: 'A' }, { text: zh }, { code: quote }] } };
  check('英文原文的 X 稿：标「原文」的英文节选和代码不算夹杂英文', eq(stray(xq, en), []), JSON.stringify(stray(xq, en)));
  const xt = { x: { kind: 'report', blocks: [{ quote, who: 'A' }, { text: `${zh}（next year will have great consequence）` }] } };
  check('英文原文的 X 稿：同样的英文写进正文（text）照样提示', stray(xt, en).length >= 3, JSON.stringify(stray(xt, en)));
}

// ---------- rewrite vs article: English number words, italics in excerpts ----------
{
  const { unsourcedNumbers, verbatimKey } = await import(pathToFileURL(path.join(LIB, 'source-check.mjs')).href);
  const en = '# Note\n\nClosing in on 5 million followers, $10m from the brand, 260 million views, that’s $3.9 million. Homo sapiens are 300k years old. It took 5 minutes.\n';
  const said = (s) => unsourcedNumbers({ pages: [{ sections: [{ paragraphs: [s] }] }] }, en).map((x) => x.value);
  check('英文的 million / m / k 换算成万、亿：500 万、1000 万、2.6 亿、390 万、30 万都算原文的数字',
    eq(said('粉丝接近 500 万，收入约 1000 万美元，2.6 亿次浏览，390 万美元，智人 30 万年。'), []), JSON.stringify(said('粉丝接近 500 万，收入约 1000 万美元，2.6 亿次浏览，390 万美元，智人 30 万年。')));
  const mins = unsourcedNumbers({ pages: [{ sections: [{ paragraphs: ['只花了 500 万分钟。'] }] }] }, '# Note\n\nIt took 5 minutes.\n').map((x) => x.value);
  check('「5 minutes」里的 m 不是百万：500 万照样提示', eq(mins, ['500 万']), JSON.stringify(mins));
  check('原文节选：原文里的斜体 *…* 不影响逐字核对', verbatimKey('everyone building *their one thing* and trading') === verbatimKey('everyone building their one thing and trading'));
}

// ---------- X strips: where to cut, how to group ----------
{
  const { planStrips, groupPosts, X_STRIP, stripName, parseStripName } = await import(pathToFileURL(path.join(LIB, 'x-strips.mjs')).href);
  // A 6200 px (CSS) page: a cut every 100 px inside sections, section boundaries at 1500 / 3100 / 4600.
  const secs = [1500, 3100, 4600];
  const cands = [...Array.from({ length: 61 }, (_, i) => ({ y: 50 + i * 100, gap: 12, level: 1 })), ...secs.map((y) => ({ y, gap: 40, level: 3 }))];
  let s = planStrips(6200, cands);
  check('竖条：6200 高的页切 4 张，切口都落在节与节之间，每张 ≤ 4096、末张到页底', s.length === 4 && eq(s.slice(0, 3).map((x) => x.y1), secs) && s.at(-1).y1 === 6200 && s.every((x) => x.px <= X_STRIP.maxPx), JSON.stringify(s));
  s = planStrips(1700, cands.filter((c) => c.y < 1700));
  check('竖条：不到宽的 3.3 倍的页不切', s.length === 1 && s[0].y0 === 0 && s[0].y1 === 1700, JSON.stringify(s));
  s = planStrips(3000, [{ y: 1500, gap: 4, level: 1 }]);
  check('竖条：缝太窄时补边距（18 − 缝的一半），算进高度', s.length === 2 && s[0].padBot === 16 && s[1].padTop === 16 && s[0].px === (1500 + 16) * 2, JSON.stringify(s));
  s = planStrips(5000, []);
  check('竖条：一大块中间没有缝时强行切开（标 level -1），仍不超过 4096', s.length >= 3 && s.every((x) => x.px <= X_STRIP.maxPx) && s.slice(0, -1).every((x) => x.level === -1), JSON.stringify(s));
  s = planStrips(4000, [{ y: 2000, gap: 0, level: 0, box: 'panel' }, { y: 1300, gap: 20, level: 1 }, { y: 2700, gap: 20, level: 1 }]);
  check('竖条：能不切开卡片就不切（宁可多一张）', s.every((x) => x.level !== 0), JSON.stringify(s));
  const sizes = (posts) => posts.map((p) => p.length);
  check('分帖：X 一帖 20 张，14 张一帖发完', X_STRIP.perPost === 20 && eq(sizes(groupPosts([{ page: 1, n: 4 }, { page: 2, n: 4 }, { page: 3, n: 3 }, { page: 4, n: 3 }])), [14]));
  check('分帖（每帖 4 张时）：4/3/3/3 → 每页一帖', eq(sizes(groupPosts([{ page: 1, n: 4 }, { page: 2, n: 3 }, { page: 3, n: 3 }, { page: 4, n: 3 }], 4)), [4, 3, 3, 3]));
  check('分帖：小页并进一帖，帖数最少且更均匀（4 / 3 / 1+1，不是 4 / 3+1 / 1）', eq(groupPosts([{ page: 1, n: 4 }, { page: 2, n: 3 }, { page: 3, n: 1 }, { page: 4, n: 1 }], 4).map((p) => p.map((x) => `${x.page}-${x.k}`)), [['1-1', '1-2', '1-3', '1-4'], ['2-1', '2-2', '2-3'], ['3-1', '4-1']]));
  check('分帖：一页 6 张拆成 3 + 3；1+1+1 并成一帖', eq(sizes(groupPosts([{ page: 1, n: 6 }], 4)), [3, 3]) && eq(sizes(groupPosts([{ page: 1, n: 1 }, { page: 2, n: 1 }, { page: 3, n: 1 }], 4)), [3]));
  check('文件名：x-01-2.png ↔ 第 1 页第 2 张', stripName(1, 2) === 'x-01-2.png' && eq(parseStripName('x-01-2.png'), { page: 1, k: 2 }) && parseStripName('page-01.png') === null);
  // X version (text first): strips about a phone screen tall (≤ 2.6 × the width); a forced cut ([data-x-break]) still
  // ends a picture whatever the heights, and sections are whole blocks.
  const { X_TEXT, X_SPLIT } = await import(pathToFileURL(path.join(LIB, 'x-strips.mjs')).href);
  const capPx = Math.round(1080 * X_TEXT.capRatio) + 1;
  const bc = [{ y: 500, gap: 30, level: 3, forced: true }, ...[1100, 1700, 2300, 2900, 3500].map((y) => ({ y, gap: 30, level: 3 }))];
  s = planStrips(4000, bc, X_TEXT);
  check('X 版：强制切口处单独成一张，其余按节切，每张 ≤ 宽的 2.6 倍', s[0].y0 === 0 && s[0].y1 === 500 && s[1].y0 === 500 && s.at(-1).y1 === 4000
    && s.every((x) => x.px <= capPx) && s.slice(1).every((x) => [1100, 1700, 2300, 2900, 3500, 4000].includes(x.y1)), JSON.stringify(s));
  check('X 版：强制切口两边各补边距（18 − 缝的一半 = 3）', s[0].padBot === 3 && s[1].padTop === 3, JSON.stringify(s.slice(0, 2)));
  s = planStrips(3200, [{ y: 1100, gap: 30, level: 3 }, { y: 1500, gap: 0, level: 0, box: 'fig' }, { y: 2300, gap: 30, level: 3 }], X_TEXT);
  check('竖条：最少张数只能切开图时，多切一张换来切口都在节之间', s.every((x) => x.level !== 0) && s.every((x) => x.px <= capPx), JSON.stringify(s));
  s = planStrips(6200, cands, X_SPLIT);
  check('分屏版：每张 ≤ 2048、切口都在内容块之间、张数不多切', s.every((x) => x.px <= 2048) && s.slice(0, -1).every((x) => x.level >= 1) && s.length <= Math.ceil(6200 / 1024) + 1, JSON.stringify(s));
  const { oneLine, xBlockType, xSections, quoteParas, X_KINDS } = await import(pathToFileURL(path.join(LIB, 'layout-long.mjs')).href);
  check('X 稿的块：每块恰好一种内容；五种内容类型', eq(xBlockType({ quote: 'a', who: 'b' }), ['quote']) && eq(xBlockType({ text: 'a', key: 'b' }), ['text', 'key'])
    && eq(xBlockType('a'), []) && eq(Object.keys(X_KINDS), ['story', 'tutorial', 'list', 'report', 'news']));
  check('X 稿分节：每个小标题开一节，开头没有小标题的也算一节；quote 可以是一段或几段',
    eq(xSections([{ text: 'a' }, { h: 'b' }, { text: 'c' }, { h: 'd' }]).map((x) => x.length), [1, 2, 1]) && eq(quoteParas(['a', '', 'b']), ['a', 'b']) && eq(quoteParas('a'), ['a']));
  const { xVerbatimChecks } = await import(pathToFileURL(path.join(LIB, 'source-check.mjs')).href);
  const art = '---\ntitle: t\n---\n\n# 标题\n\n过去二十年，**最优质的资产**是长期低息负债。房子只是载体。\n\n- 第二段在列表里，也算原文。\n';
  const vx = (blocks) => xVerbatimChecks({ x: { blocks } }, art);
  check('原文节选：一字不差（不管换行、粗体、列表符号）、用「……」删句都通过',
    vx([{ quote: '过去二十年，最优质的资产是长期低息负债。' }, { quote: ['过去二十年，……房子只是载体。', '第二段在列表里，也算原文。'] }]).errors.length === 0);
  const bad = vx([{ quote: '过去二十年，最好的资产是长期低息负债。' }, { code: 'npm i nothing' }]);
  check('原文节选：改了字 → 错误，指出从哪里开始对不上；代码对不上 → 提示', bad.errors.length === 1 && /x\.blocks\[0\]\.quote/.test(bad.errors[0]) && /过去二十年，最/.test(bad.errors[0])
    && bad.warnings.length === 1 && /x\.blocks\[1\]\.code/.test(bad.warnings[0]), JSON.stringify(bad));
  check('标题合成一行：中文之间去掉换行，英文单词之间留空格', oneLine('护照落在飞机上\n在马德里') === '护照落在飞机上在马德里' && oneLine('Claude\nCode 实战') === 'Claude Code 实战' && oneLine('**AI**\n智能体') === 'AI智能体');
}

// ---------- fonts ----------
{
  const F = await import(pathToFileURL(path.join(LIB, 'fonts.mjs')).href);
  const G = 'https://fonts.googleapis.com/css2?family=ZCOOL+KuaiLe&family=Noto+Sans+SC:wght@400;700&display=block';
  const J = 'https://cdn.jsdelivr.net/npm/lxgw-wenkai-webfont@1.7.0/lxgwwenkai-bold.css';
  const css = `/* t */\n@import url('${G}');\n@import url("${J}");\n:root{--x:1}`;
  check('没有本地字体时 @import 原样保留', F.localizeFonts(css) === css);
  const dir = F.fontsDir();
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'css', 'a.css'), "@font-face{font-family:'ZCOOL KuaiLe';src:url('../files/a.woff2')}");
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({ version: 1, imports: { [G]: { css: 'css/a.css', families: ['ZCOOL KuaiLe'] }, [J]: { css: 'css/gone.css' } } }));
  F.readManifest({ fresh: true });
  const out = F.localizeFonts(css);
  const local = pathToFileURL(path.join(dir, 'css', 'a.css')).href;
  check('清单里有的 @import 换成本地 file: 样式表，其余（文件不在）保持远程', out.includes(`@import url('${local}');`) && !out.includes(G) && out.includes(J) && out.endsWith(':root{--x:1}'), out);
  check('字体文件缺失时 importComplete 为假（fonts.mjs 会补下）', F.localCssFor(G) && !F.importComplete(G));
  const html = path.join(TMP, 'p.html');
  fs.writeFileSync(html, `<style>${css}</style><pre>@import url('${G}');</pre>`);
  const n = F.localizeHtmlFile(html);
  const h = fs.readFileSync(html, 'utf8');
  check('页面文件只改 <style> 里的 @import，正文里的同样文字不动', n === 1 && h.includes(`<pre>@import url('${G}');</pre>`) && h.includes(local), h);
  process.env.ARTICLE2MEDIA_FONTS = 'remote';
  check('ARTICLE2MEDIA_FONTS=remote 时不用本地字体', F.localizeFonts(css) === css);
  delete process.env.ARTICLE2MEDIA_FONTS;
  check('--mirror 只换主机，路径和参数不变', F.mirrorUrl(G, { google: 'fonts.example.cn' }) === G.replace('fonts.googleapis.com', 'fonts.example.cn')
    && F.mirrorUrl('https://fonts.gstatic.com/s/a.woff2', { google: 'fonts.example.cn' }) === 'https://fonts.gstatic.com/s/a.woff2'
    && F.mirrorUrl(J, { jsdelivr: 'http://127.0.0.1:8080' }) === J.replace('https://cdn.jsdelivr.net', 'http://127.0.0.1:8080'));
  const imports = F.collectImports();
  check(`引擎里的字体 @import 都能识别（${imports.length} 组）`, imports.length >= 10 && imports.every((w) => /^https:\/\/(fonts\.googleapis\.com|cdn\.jsdelivr\.net)\//.test(w.url)), JSON.stringify(imports.map((w) => w.url)));
}

// ---------- image generation ----------
{
  const I = await import(pathToFileURL(path.join(LIB, 'imagegen.mjs')).href);
  const calls = [];
  let respond = () => ({ status: 500, body: {} });
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const r = respond(String(url), init);
    return { ok: r.status >= 200 && r.status < 300, status: r.status, statusText: 'x', json: async () => r.body, arrayBuffer: async () => new ArrayBuffer(0) };
  };
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const ref = path.join(TMP, 'anchor.png');
  fs.writeFileSync(ref, PNG);
  const okOpenai = { status: 200, body: { data: [{ b64_json: PNG.toString('base64') }] } };
  const okGemini = { status: 200, body: { candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: PNG.toString('base64') } }] } }] } };
  const quiet = { log: () => {} };

  // configuration
  let c = I.imageConfig();
  check('默认模型只有一处来源', eq(c.models, I.IMAGE_DEFAULTS.models) && c.provider === null && c.quality === 'medium');
  fs.writeFileSync(process.env.ARTICLE2MEDIA_CONFIG, JSON.stringify({ image: { provider: 'gemini', models: { openai: 'cfg-openai', gemini: 'cfg-gemini' } } }));
  process.env.ARTICLE2MEDIA_IMAGE_MODEL_OPENAI = 'env-openai';
  c = I.imageConfig();
  check('模型：环境变量 > 配置文件 > 默认', c.models.openai === 'env-openai' && c.models.gemini === 'cfg-gemini' && c.models.codex === I.IMAGE_DEFAULTS.models.codex && c.provider === 'gemini');
  check('配置文件指定的服务生效；--provider 参数优先', I.pickImageProvider() === 'gemini' && I.pickImageProvider('openai') === 'openai');
  process.env.ARTICLE2MEDIA_IMAGE_PROVIDER = 'openai';
  check('ARTICLE2MEDIA_IMAGE_PROVIDER 覆盖配置文件', I.pickImageProvider() === 'openai' && I.describeImageSetup().forced);
  process.env.ARTICLE2MEDIA_IMAGE_PROVIDER = 'dalle';
  let threw = ''; try { I.imageConfig(); } catch (e) { threw = e.message; }
  check('无效的服务名给出明确报错', /图像服务设置无效：dalle/.test(threw), threw);
  delete process.env.ARTICLE2MEDIA_IMAGE_PROVIDER; delete process.env.ARTICLE2MEDIA_IMAGE_MODEL_OPENAI;
  fs.rmSync(process.env.ARTICLE2MEDIA_CONFIG);
  process.env.ARTICLE2MEDIA_CODEX_IMAGE_MODEL = 'old-name';
  check('旧环境变量 ARTICLE2MEDIA_CODEX_IMAGE_MODEL 仍然有效', I.imageConfig().models.codex === 'old-name');
  delete process.env.ARTICLE2MEDIA_CODEX_IMAGE_MODEL;
  check('没装 / 没登录的 Codex 不算可用，自动选到 OpenAI', I.codexStatus() === 'missing' && !I.detectImageProviders().codex && I.pickImageProvider() === 'openai');

  // sizes
  const sz = (p, a) => { const s = I.sizeFor(p, a); return [s.size, Math.round(s.crop * 100), s.side]; };
  check('比例映射 OpenAI / Codex：9:16、3:4、4:5 → 1024x1536，16:9、4:3 → 1536x1024，并给出裁切量',
    eq(sz('openai', '9:16'), ['1024x1536', 16, 'width']) && eq(sz('openai', '3:4'), ['1024x1536', 11, 'height']) && eq(sz('codex', '4:5'), ['1024x1536', 17, 'height'])
    && eq(sz('openai', '16:9'), ['1536x1024', 16, 'height']) && eq(sz('codex', '4:3'), ['1536x1024', 11, 'width']) && eq(sz('openai', '1:1'), ['1024x1024', 0, 'height']) && eq(sz('openai', '2:3'), ['1024x1536', 0, 'height']),
    JSON.stringify(['9:16', '3:4', '4:5', '16:9', '4:3', '1:1', '2:3'].map((a) => sz('openai', a))));
  check('比例映射 Gemini：常用比例原生支持，不裁切；没有的取最接近的', ['9:16', '3:4', '4:5', '16:9', '1:1', '2:3'].every((a) => eq(sz('gemini', a).slice(0, 2), [a, 0])) && I.sizeFor('gemini', '5:7').size === '3:4' && /裁掉约/.test(I.sizeFor('openai', '9:16').note));

  // request construction
  let q = I.openaiRequest('a cat', '3:4', {});
  let body = JSON.parse(q.init.body);
  check('OpenAI 无参考图：POST images/generations，JSON，尺寸取最接近的并在 prompt 里说明裁切',
    q.url === 'https://api.openai.com/v1/images/generations' && q.init.headers.authorization === 'Bearer sk-test' && body.model === 'gpt-image-1' && body.size === '1024x1536' && body.quality === 'medium' && body.n === 1
    && body.prompt.startsWith('a cat') && /center-cropped to 3:4/.test(body.prompt), q.init.body);
  q = I.openaiRequest('a cat', '2:3', { refs: [{ path: ref, note: 'the hero' }] });
  const form = q.init.body;
  const img = form instanceof FormData ? form.getAll('image[]') : [];
  check('OpenAI 有参考图：POST images/edits，multipart，image[] 带参考图文件，不手写 content-type',
    q.url === 'https://api.openai.com/v1/images/edits' && form instanceof FormData && img.length === 1 && img[0].size === PNG.length && img[0].type === 'image/png' && img[0].name === 'anchor.png'
    && form.get('model') === 'gpt-image-1' && form.get('size') === '1024x1536' && form.get('quality') === 'medium' && /image 1 = the hero/.test(form.get('prompt')) && /a cat$/.test(form.get('prompt')) && !q.init.headers['content-type'],
    form instanceof FormData ? JSON.stringify([...form.keys()]) : typeof form);
  q = I.openaiRequest('a cat', '16:9', { model: 'dall-e-3' });
  body = JSON.parse(q.init.body);
  check('OpenAI 换成非 gpt-image 模型：不带 quality，要求 b64_json，尺寸表跟着换', body.size === '1792x1024' && body.response_format === 'b64_json' && !('quality' in body), q.init.body);
  process.env.OPENAI_BASE_URL = 'https://gw.example.com/v1/';
  check('OPENAI_BASE_URL 可以换网关', I.openaiRequest('x', '1:1').url === 'https://gw.example.com/v1/images/generations');
  delete process.env.OPENAI_BASE_URL;
  q = I.geminiRequest('a cat', '9:16', { refs: [{ path: ref }] });
  body = JSON.parse(q.init.body);
  const parts = body.contents[0].parts;
  check('Gemini：generateContent，参考图是 inlineData 图片 part，比例走 imageConfig.aspectRatio',
    q.url === 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-image:generateContent' && q.init.headers['x-goog-api-key'] === 'g-test'
    && parts.length === 2 && /a cat/.test(parts[0].text) && parts[1].inlineData.mimeType === 'image/png' && parts[1].inlineData.data === PNG.toString('base64')
    && eq(body.generationConfig, { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '9:16' } }), q.init.body);

  // fallback
  const logs = [];
  const run = async (provider, opts = {}) => { calls.length = 0; try { return await I.generateImage(provider, 'p', '1:1', { log: (s) => logs.push(s), ...opts }); } catch (e) { return e; } };
  I.resetImageState(); I.pickImageProvider();
  respond = (url) => (/openai/.test(url) ? { status: 401, body: { error: { message: 'Incorrect API key provided' } } } : okGemini);
  let r = await run('openai');
  check('OpenAI 401 → 自动改用 Gemini，并说明用了哪个', r.provider === 'gemini' && r.fallbackFrom === 'openai' && r.model === 'gemini-3.1-flash-image' && calls.length === 2 && logs.some((l) => /⚠ 图像服务 openai 用不了.*改用 gemini \/ gemini-3\.1-flash-image/.test(l)), r.message || JSON.stringify(logs));
  logs.length = 0;
  r = await run('openai');
  check('同一次运行里失效的服务不再重试，也不重复提示', r.provider === 'gemini' && calls.length === 1 && !logs.length, JSON.stringify([calls.length, logs]));
  I.resetImageState(); I.pickImageProvider();
  respond = (url) => (/openai/.test(url) ? { status: 400, body: { error: { message: 'Your request was rejected by the safety system.', code: 'moderation_blocked' } } } : okGemini);
  r = await run('openai');
  check('内容被拒绝：不换服务，直接报告', r instanceof Error && r.kind === 'refused' && calls.length === 1, r.message || JSON.stringify(r));
  respond = (url) => (/openai/.test(url) ? { status: 400, body: { error: { message: 'Invalid size' } } } : okGemini);
  r = await run('openai');
  check('请求本身有错（400）：不换服务', r instanceof Error && r.kind === 'request' && calls.length === 1, r.message);
  I.resetImageState(); I.pickImageProvider();
  respond = (url) => (/openai/.test(url) ? { status: 429, body: { error: { message: 'You exceeded your current quota', code: 'insufficient_quota' } } } : { status: 429, body: { error: { message: 'Quota exceeded for metric … free_tier … limit: 0' } } });
  r = await run('openai');
  check('所有服务都失败：报错里列出每一个的原因', r instanceof Error && r.kind === 'quota' && /openai：.*备用 gemini：.*免费层/.test(r.message), r.message);
  I.resetImageState(); I.pickImageProvider('openai');
  respond = (url) => (/openai/.test(url) ? { status: 401, body: { error: { message: 'bad key' } } } : okGemini);
  r = await run('openai');
  check('--provider 指定了服务：失败时不自动换', r instanceof Error && r.kind === 'auth' && calls.length === 1, r.message);
  I.resetImageState(); I.pickImageProvider();
  respond = (url) => (/googleapis/.test(url) ? { status: 200, body: { candidates: [{ finishReason: 'IMAGE_SAFETY', content: { parts: [] } }] } } : okOpenai);
  r = await run('gemini');
  check('Gemini 因安全策略没出图：算拒绝，不换服务', r instanceof Error && r.kind === 'refused' && calls.length === 1, r.message);
  respond = (url) => (/googleapis/.test(url) ? { status: 503, body: { error: { message: 'overloaded' } } } : okOpenai);
  r = await run('gemini', { refs: [{ path: ref }] });
  check('Gemini 503 → 这一张改用 OpenAI，参考图一起带过去（images/edits）', r.provider === 'openai' && /images\/edits$/.test(calls[1].url) && calls[1].init.body instanceof FormData, r.message);
  respond = () => okGemini;
  r = await run('gemini');
  check('临时故障不会把服务标记为失效，下一张照常先用它', r.provider === 'gemini' && calls.length === 1, r.message);
}

fs.rmSync(TMP, { recursive: true, force: true });
console.log(failed ? `\n✗ 失败 ${failed} 项` : '\n✓ 全部通过');
process.exit(failed ? 1 : 0);
