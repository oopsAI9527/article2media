// Batch queue, publish checklist, publish records (offline: no Chrome, no network).
import fs from 'node:fs';
import path from 'node:path';
import { OUT, PNG, SKILL, check, exec, finish, gallery, lib, wrapper } from './lib.mjs';

{
  const STATS = wrapper('article2media', 'stats');
  const BATCH = wrapper('article2media', 'batch');
  const root = path.join(OUT, 'loop', 'out');
  const src = path.join(OUT, 'loop', 'src');
  fs.mkdirSync(src, { recursive: true });
  const para = '把选题、改写、出图、发布拆成固定的步骤，每一步只做一件事，流水线才跑得起来。';
  // A work directory as the renderers leave it: article, content.json, one set of knowledge cards with its QA file.
  const writeDraft = (dir, o, draft) => {
    fs.writeFileSync(path.join(dir, 'cards.json'), JSON.stringify(draft));
    fs.writeFileSync(path.join(o, 'caption.md'), `# 标题\n\n${draft.title}\n\n# 正文\n\n${draft.recommendation}\n\n#内容创作\n`);
  };
  const fakeDir = (slug, theme) => {
    const dir = path.join(root, slug);
    const o = path.join(dir, `cards-print-${theme}-3x4`);
    fs.mkdirSync(o, { recursive: true });
    fs.writeFileSync(path.join(dir, 'article.md'), `---\ntitle: "流水线 ${slug}"\nauthor: "测试"\nurl: "https://example.com/${slug}"\n---\n\n# 流水线 ${slug}\n\n${Array(12).fill(para).join('\n\n')}\n`);
    fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ title: `流水线 ${slug}`, url: `https://example.com/${slug}` }));
    fs.writeFileSync(path.join(dir, 'content.json'), JSON.stringify({ title: '内容\n**流水线**', theme, pages: [{ sections: [] }] }));
    writeDraft(dir, o, { title: '一个人的内容流水线', recommendation: '正文。' });
    for (const n of ['00', '01', '02']) fs.writeFileSync(path.join(o, `card-${n}.png`), PNG);
    fs.writeFileSync(path.join(o, 'qa.json'), JSON.stringify({ form: 'knowledge-cards', look: 'print', theme, ratio: '3:4', count: 3, errors: 0, warnings: [] }));
    return dir;
  };
  const dirs = ['a1', 'a2', 'a3', 'a4', 'a5'].map((s) => fakeDir(s, 'brutal'));
  const others = ['b1', 'b2'].map((s) => fakeDir(s, 'bento'));

  let r = exec(STATS, ['add', dirs[0], '--platform', '小红书', '--url', 'https://xhs.example/1', '--published', '2026-11-01', '--date', '2026-11-02', '--views', '1000', '--likes', '50', '--saves', '100']);
  let rec = JSON.parse(fs.readFileSync(path.join(dirs[0], 'publish.json'), 'utf8'));
  let p0 = rec.posts[0];
  check('发布记录：第一次 add 新建记录，形式、主题、张数、标题都从产物里读出来',
    r.code === 0 && rec.posts.length === 1 && p0.platform === 'xhs' && p0.form === 'knowledge-cards' && p0.theme === 'brutal' && p0.count === 3 && p0.ratio === '3:4'
    && p0.title === '一个人的内容流水线' && p0.snapshots.length === 1 && p0.snapshots[0].saves === 100, r.out + JSON.stringify(p0));
  exec(STATS, ['add', dirs[0], '--platform', 'xhs', '--date', '2026-11-05', '--views', '1.2万', '--likes', '300', '--saves', '600', '--comments', '20', '--shares', '40', '--follows', '9']);
  r = exec(STATS, ['add', dirs[0], '--platform', 'xhs', '--date', '2026-11-05', '--views', '2万']);
  p0 = JSON.parse(fs.readFileSync(path.join(dirs[0], 'publish.json'), 'utf8')).posts[0];
  check('发布记录：再 add 追加快照（不新建记录）；同一天覆盖；1.2万 / 2万 能读', r.code === 0 && p0.snapshots.length === 2 && p0.snapshots[1].views === 20000 && p0.snapshots[1].saves === 600 && p0.url === 'https://xhs.example/1', JSON.stringify(p0));
  r = exec(STATS, ['add', dirs[0], '--platform', 'myspace', '--views', '1']);
  const r2 = exec(STATS, ['add', dirs[0], '--platform', 'xhs', '--views', '很多']);
  check('发布记录：未知平台、不是数字的数据 → 拒绝，不写文件', r.code === 2 && r2.code === 2 && /✗/.test(r.out) && /✗/.test(r2.out), r.out + r2.out);
  r = exec(STATS, ['list', dirs[0]]);
  check('发布记录：list 列出快照、增量和收藏率', r.code === 0 && /xhs-1/.test(r.out) && /2026-11-05/.test(r.out) && /收藏率 3\.0%/.test(r.out), r.out);

  dirs.slice(1).forEach((d, i) => exec(STATS, ['add', d, '--platform', 'xhs', '--published', '2026-11-01', '--date', '2026-11-08', '--views', String(1000 * (i + 1)), '--likes', '10', '--saves', String(100 * (i + 1))]));
  others.forEach((d) => exec(STATS, ['add', d, '--platform', 'xhs', '--published', '2026-11-01', '--date', '2026-11-08', '--views', '500', '--likes', '5', '--saves', '5']));
  exec(STATS, ['add', others[0], '--platform', 'x']); // registered, no numbers yet
  r = exec(STATS, ['report', root, '--json']);
  let rep = null;
  try { rep = JSON.parse(r.out); } catch {}
  const brutal = rep?.by_platform?.xhs?.theme.find((g) => g.value === 'brutal');
  const bento = rep?.by_platform?.xhs?.theme.find((g) => g.value === 'bento');
  check('效果报告：按平台 × 主题汇总，取最新快照的中位数和最高值，收藏率 = 收藏 ÷ 阅读；n<5 标样本不足并排在后面；没数据的记录不计入',
    r.code === 0 && rep.posts === 8 && rep.measured === 7 && brutal?.n === 5 && brutal.small === false && brutal.metrics.views.median === 3000 && brutal.metrics.views.best === 20000
    && Math.abs(brutal.rates.save_rate.median - 0.1) < 1e-9 && bento?.n === 2 && bento.small === true && rep.by_platform.xhs.theme[0].value === 'brutal'
    && !rep.by_platform.x, r.out.slice(0, 600));
  const md = fs.existsSync(path.join(root, 'stats-report.md')) ? fs.readFileSync(path.join(root, 'stats-report.md'), 'utf8') : '';
  check('效果报告：写出 stats-report.md，样本不足的行有明确标注，够样本的行没有', /\| bento \| 2 \|.*样本不足（n<5），仅供参考/.test(md) && /\| brutal \| 5 \|[^\n]*\|  \|/.test(md), md.slice(0, 800));

  // Publish checklist: platform limits and publish.titles.
  const cardsOf = (dir) => path.join(dir, 'cards-print-brutal-3x4');
  writeDraft(dirs[1], cardsOf(dirs[1]), { title: '一个人的内容流水线', recommendation: '正文。', publish: { titles: { xhs: ['七步搭好内容流水线', '流水线不是多发，是少想'], x: ['把内容做成流水线的 7 步'] } } });
  r = exec(BATCH, ['checklist', dirs[1]]);
  const kit = fs.existsSync(path.join(dirs[1], 'publish.md')) ? fs.readFileSync(path.join(dirs[1], 'publish.md'), 'utf8') : '';
  check('发布清单：写 publish.md，列出上传顺序、当前标题和备选标题，小红书三项限制都 ✓', r.code === 0 && /发布检查：0 个错误/.test(r.out) && /1\. 一个人的内容流水线（9 \/ 20 字 ✓）〔当前〕/.test(kit) && /2\. 七步搭好内容流水线/.test(kit)
    && /✓ 标题 9 \/ 20/.test(kit) && /✓ 正文 3 \/ 1000/.test(kit) && /✓ 图片 3 \/ 18/.test(kit) && /card-00\.png/.test(kit) && /stats\.mjs/.test(kit), r.out + kit);
  writeDraft(dirs[1], cardsOf(dirs[1]), { title: '这个小红书标题故意写得很长很长超过二十个字符', recommendation: '正'.repeat(1001), publish: { titles: { xhs: ['这个备选标题同样故意写得很长很长超过二十个字符', '短的'], wechat: 'oops' } } });
  r = exec(BATCH, ['checklist', dirs[1]]);
  check('发布清单：标题 > 20、正文 > 1000、publish.titles 超长或类型不对 → ✗，退出码非零', r.code === 1 && /✗ 小红书：标题 22 \/ 20/.test(r.out) && /正文 1001 \/ 1000/.test(r.out) && /publish\.titles\.xhs\[0\]/.test(r.out) && /publish\.titles\.wechat 必须是非空字符串数组/.test(r.out), r.out);

  // Publish checklist for X: strips are grouped into posts; a long image over 4096 px offered for X is an error.
  const sized = (w, h) => { const b = Buffer.from(PNG); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };
  const xdir = fakeDir('x1', 'midnight');
  fs.rmSync(path.join(xdir, 'cards-print-midnight-3x4'), { recursive: true });
  fs.mkdirSync(path.join(xdir, 'midnight'));
  fs.writeFileSync(path.join(xdir, 'midnight', 'page-01.png'), sized(1080, 9000));
  fs.writeFileSync(path.join(xdir, 'midnight', 'qa.json'), JSON.stringify([{ theme: 'midnight', issues: [] }]));
  r = exec(BATCH, ['checklist', xdir]);
  let xkit = fs.existsSync(path.join(xdir, 'publish.md')) ? fs.readFileSync(path.join(xdir, 'publish.md'), 'utf8') : '';
  check('发布清单：只有手机长图（1080×9000）时，X 一节报 ✗ 并给出 --x', r.code === 1 && /✗ 这是 1080×9000 的长图：X 会把它压到约 492px 宽/.test(xkit) && /--x/.test(xkit), r.out + xkit);
  fs.mkdirSync(path.join(xdir, 'midnight-x-split'));
  const strips = [[1, 4], [2, 3], [3, 1], [4, 1]].flatMap(([p, n]) => Array.from({ length: n }, (_, k) => `x-0${p}-${k + 1}.png`));
  for (const f of strips) fs.writeFileSync(path.join(xdir, 'midnight-x-split', f), sized(1080, 2040));
  fs.writeFileSync(path.join(xdir, 'midnight-x-split', 'qa.json'), JSON.stringify([{ theme: 'midnight', issues: [] }]));
  r = exec(BATCH, ['checklist', xdir]);
  xkit = fs.existsSync(path.join(xdir, 'publish.md')) ? fs.readFileSync(path.join(xdir, 'publish.md'), 'utf8') : '';
  check('发布清单：有分屏版时 X 一节用它，9 张一帖发完、按页序上传', /## X（midnight-x-split，9 张 X 分屏版）/.test(xkit) && /✓ 9 张，都在 X 的 4096px 以内，分 1 帖（每帖最多 20 张）/.test(xkit)
    && /1\. 主帖：x-01-1\.png、x-01-2\.png、x-01-3\.png、x-01-4\.png、x-02-1\.png、x-02-2\.png、x-02-3\.png、x-03-1\.png、x-04-1\.png/.test(xkit), r.out + xkit);
  // Knowledge cards and strips are two ways to post on X: both are listed. Outputs made before 3.0 still read correctly.
  fs.cpSync(cardsOf(dirs[0]), path.join(xdir, 'cards-pen-3x4'), { recursive: true });
  r = exec(BATCH, ['checklist', xdir]);
  xkit = fs.readFileSync(path.join(xdir, 'publish.md'), 'utf8');
  check('发布清单：X 一节同时列出知识卡片和分屏版', /## X（cards-pen-3x4，3 张知识卡片）/.test(xkit) && /9 张 X 分屏版/.test(xkit), r.out + xkit);
  const { scanOutputs } = await lib('workdir.mjs');
  const old = path.join(OUT, 'old');
  for (const [d, files] of [['quiet-3x4', ['card-01.png']], ['notes-3x4', ['card-00.png']], ['quiet-x', ['x-01-1.png', 'x.html']], ['quiet-x-full', ['x-01-1.png']], ['quiet-x-split', ['x-01-1.png']], ['quiet', ['page-01.png']]]) {
    fs.mkdirSync(path.join(old, d), { recursive: true });
    for (const f of files) fs.writeFileSync(path.join(old, d, f), PNG);
    if (d === 'notes-3x4') fs.writeFileSync(path.join(old, d, 'qa.json'), JSON.stringify([{ theme: 'notes', issues: [] }]));
  }
  const forms = Object.fromEntries(scanOutputs(old).map((o) => [o.name, o.form]));
  check('旧产物照样认得：总结卡片、手写笔记、X 文字版、X 完整版、分屏版、手机长图', JSON.stringify(['quiet-3x4', 'notes-3x4', 'quiet-x', 'quiet-x-full', 'quiet-x-split', 'quiet'].map((k) => forms[k]))
    === JSON.stringify(['cards', 'notes', 'long-x', 'long-x-full', 'long-x-split', 'long']), JSON.stringify(forms));

  // Batch: local files as links, a video link (recorded, not fetched), a link that cannot be fetched, a stub article.
  fs.writeFileSync(path.join(src, 'pipeline.md'), `# Content Pipeline Notes\n\n${Array(20).fill(para).join('\n\n')}\n`);
  fs.writeFileSync(path.join(src, 'stub.md'), '# 预告\n\n完整内容请开通会员后查看。\n');
  fs.writeFileSync(path.join(src, 'links.txt'), '# 本周\npipeline.md\nstub.md\nhttps://www.bilibili.com/video/BV1NprhBPEtR\n');
  const bargs = ['--name', 't1', '--root', root, '--no-proxy'];
  r = exec(BATCH, ['init', path.join(src, 'links.txt'), path.join(src, 'missing.md'), '--spec', 'cards:3:4,long', ...bargs]);
  const queue = () => JSON.parse(fs.readFileSync(path.join(root, 'batches', 't1', 'queue.json'), 'utf8'));
  let qd = fs.existsSync(path.join(root, 'batches', 't1', 'queue.json')) ? queue() : { items: [] };
  const [i1, i2, i3, i4] = qd.items;
  check('批量 init：本地文件抓成工作目录；视频记为待转写而不是失败；抓不到的记下原因；正文偏短 / 疑似付费墙的等确认；有失败时退出码非零',
    r.code === 1 && qd.items.length === 4 && i1.state === 'todo' && i1.slug === 'content-pipeline-notes' && fs.existsSync(path.join(root, i1.slug, 'article.md')) && i1.step.stage === '改写'
    && i2.state === 'confirm' && i2.problems.length === 2 && i3.kind === 'video' && i3.state === 'todo' && /transcribe\.mjs/.test(i3.step.cmd) && i4.state === 'failed' && /抓取失败/.test(i4.problems[0])
    && fs.existsSync(path.join(root, 'batches', 't1', 'queue.md')) && !fs.readdirSync(root).some((f) => f.startsWith('.fetch-')), r.out);
  r = exec(BATCH, ['init', path.join(src, 'links.txt'), ...bargs]);
  check('批量 init：再跑一次不重复抓、不重复排队', r.code === 0 && queue().items.length === 4 && /已抓过，跳过/.test(r.out) && !/→ content-pipeline-notes/.test(r.out), r.out);
  // The model's work, simulated: a rewrite and both outputs appear on disk; one output carries a QA error.
  const d1 = path.join(root, i1.slug);
  fs.copyFileSync(path.join(dirs[0], 'content.json'), path.join(d1, 'content.json'));
  const noDraft = exec(BATCH, ['next', 't1', '--root', root]);
  fs.copyFileSync(path.join(dirs[0], 'cards.json'), path.join(d1, 'cards.json'));
  r = exec(BATCH, ['next', 't1', '--root', root]);
  check('批量 next：没有 cards.json 时提示先写，有了就给出能直接运行的命令；等确认的条目单独列出', /写 cards\.json/.test(noDraft.out) && /#1 /.test(r.out) && /cards\.mjs" ".*" --ratio 3:4/.test(r.out) && /2 条等用户确认/.test(r.out), r.out);
  fs.cpSync(cardsOf(dirs[0]), path.join(d1, 'cards-pen-3x4'), { recursive: true });
  fs.mkdirSync(path.join(d1, 'brutal'));
  fs.writeFileSync(path.join(d1, 'brutal', 'page-01.png'), PNG);
  fs.writeFileSync(path.join(d1, 'brutal', 'qa.json'), JSON.stringify([{ theme: 'brutal', issues: [{ level: 'error', where: '图', msg: '文字被截断' }] }]));
  exec(BATCH, ['status', 't1', '--root', root]);
  let it = queue().items[0];
  const stale = it.state === 'todo' && it.stages.rendered['cards:3:4'] === 'done' && it.stages.rendered.long === 'errors' && it.stages.checked === false && /1 个错误/.test(it.step.text);
  fs.writeFileSync(path.join(d1, 'brutal', 'qa.json'), JSON.stringify([{ theme: 'brutal', issues: [] }]));
  exec(BATCH, ['skip', 't1', '2', '3', '4', '--reason', '测试', '--root', root]);
  r = exec(BATCH, ['checklist', 't1', '--root', root]);
  exec(STATS, ['add', d1, '--platform', 'xhs']);
  const r3 = exec(BATCH, ['status', 't1', '--root', root]);
  it = queue().items[0];
  check('批量 status：状态从磁盘重新计算——有错误的产物不算检查通过，修好后变待发布，写了清单、记了发布后变已发布',
    stale && r.code === 0 && fs.existsSync(path.join(d1, 'publish.md')) && it.state === 'published' && it.stages.checked && it.stages.kit && it.stages.published && /已发布 1，已跳过 3/.test(r3.out), r.out + r3.out + JSON.stringify(it.stages));
  // batch.mjs carries a copy of fetch.mjs's slug rule (fetch.mjs is a script, not a module): the two must not drift.
  const fn = (f) => fs.readFileSync(path.join(SKILL, 'scripts', f), 'utf8').match(/function slugify\(meta\) \{[\s\S]*?\n\}/)?.[0];
  check('批量：batch.mjs 的目录命名规则和 fetch.mjs 一致', !!fn('fetch.mjs') && fn('fetch.mjs') === fn('batch.mjs'));
  // Batch spec x-text needs the X draft ("x" in content.json) first; spec x cuts the phone pages and needs nothing more.
  {
    const xr = path.join(OUT, 'batch-x');
    fs.mkdirSync(path.join(xr, 'src'), { recursive: true });
    fs.writeFileSync(path.join(xr, 'src', 'x.md'), `# X 长图\n\n${Array(20).fill(para).join('\n\n')}\n`);
    exec(BATCH, ['init', path.join(xr, 'src', 'x.md'), '--name', 'x', '--spec', 'x-text', '--root', xr, '--no-proxy']);
    const xq = JSON.parse(fs.readFileSync(path.join(xr, 'batches', 'x', 'queue.json'), 'utf8'));
    const xcj = path.join(xr, xq.items[0].slug, 'content.json');
    const gx = JSON.parse(fs.readFileSync(gallery, 'utf8'));
    fs.writeFileSync(xcj, JSON.stringify(gx));
    const rn = exec(BATCH, ['next', 'x', '--root', xr]);
    gx.x = { kind: 'report', blocks: [{ h: '小标题' }, { text: '一段正文。' }] };
    fs.writeFileSync(xcj, JSON.stringify(gx));
    const rx = exec(BATCH, ['next', 'x', '--root', xr]);
    check('批量：--spec x-text 先要 X 稿（还没有 x 时提示去写），有了以后下一步是 long.mjs … --x text', /还没有 x/.test(rn.out) && /long\.mjs" ".*content\.json" --x text/.test(rx.out), rn.out + rx.out);
    exec(BATCH, ['init', path.join(xr, 'src', 'x.md'), '--name', 'xf', '--spec', 'x', '--root', xr, '--no-proxy']);
    const rf = exec(BATCH, ['next', 'xf', '--root', xr]);
    check('批量：--spec x 的下一步是 long.mjs … --x', /long\.mjs" ".*content\.json" --x\s/.test(rf.out), rf.out);
    // A queue made before 3.0 may ask for forms that no longer exist.
    const qf = path.join(xr, 'batches', 'xf', 'queue.json');
    const oq = JSON.parse(fs.readFileSync(qf, 'utf8'));
    oq.spec.forms.push({ id: 'wechat', key: 'wechat', ratio: null });
    fs.writeFileSync(qf, JSON.stringify(oq));
    const ro = exec(BATCH, ['status', 'xf', '--root', xr]);
    check('批量：旧批次里已移除的形式给出提示并跳过，不报错', ro.code === 0 && /wechat 已在 3\.0 移除/.test(ro.out), ro.out);
  }
}

finish();
