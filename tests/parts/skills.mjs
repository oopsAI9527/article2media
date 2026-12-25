// Every capability is its own skill, all on one version, all reaching the shared engine.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { OUT, ROOT, SKILL, SKILLS, check, exec, finish, lib, wrapper } from './lib.mjs';

{
  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
  const market = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'marketplace.json'), 'utf8'));
  const dirs = fs.readdirSync(SKILLS).filter((d) => fs.statSync(path.join(SKILLS, d)).isDirectory());
  const bad = [];
  for (const d of dirs) {
    const f = path.join(SKILLS, d, 'SKILL.md');
    if (!fs.existsSync(f)) { bad.push(`${d}: 没有 SKILL.md`); continue; }
    const fm = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/)?.[1] || '';
    const get = (k) => fm.match(new RegExp(`^${k}:\\s*(.*)$`, 'm'))?.[1]?.replace(/^"|"$/g, '');
    if (get('name') !== d) bad.push(`${d}: name 是 ${get('name')}`);
    if (get('version') !== plugin.version) bad.push(`${d}: version ${get('version')} ≠ ${plugin.version}`);
    if (!get('description') || get('description').length > 1024) bad.push(`${d}: description 缺失或超过 1024 字符`);
    if (!fs.existsSync(path.join(SKILLS, d, 'agents', 'openai.yaml'))) bad.push(`${d}: 没有 agents/openai.yaml`);
    // Every ${CLAUDE_SKILL_DIR}/… path a SKILL.md or reference mentions must exist.
    for (const doc of [f, ...(fs.existsSync(path.join(SKILLS, d, 'references')) ? fs.readdirSync(path.join(SKILLS, d, 'references')).map((x) => path.join(SKILLS, d, 'references', x)) : [])]) {
      for (const m of fs.readFileSync(doc, 'utf8').matchAll(/\$\{CLAUDE_SKILL_DIR\}\/([\w./-]+\.(?:mjs|md|json))/g)) {
        if (!fs.existsSync(path.join(SKILLS, d, m[1]))) bad.push(`${d}: ${path.basename(doc)} 提到的 ${m[1]} 不存在`);
      }
    }
  }
  check(`${dirs.length} 个 skill：SKILL.md 名字与目录一致、版本都是 ${plugin.version}、描述 ≤ 1024 字符、引用的脚本和文档都存在`, dirs.length === 7 && !bad.length, bad.join('\n'));
  check('插件与市场版本一致', market.version === plugin.version && market.plugins.every((p) => p.version === plugin.version), JSON.stringify([plugin.version, market.version]));
  const wrappers = dirs.flatMap((d) => fs.existsSync(path.join(SKILLS, d, 'scripts')) ? fs.readdirSync(path.join(SKILLS, d, 'scripts')).filter((x) => x.endsWith('.mjs')).map((x) => path.join(SKILLS, d, 'scripts', x)) : []);
  const broken = wrappers.filter((w) => {
    const src = fs.readFileSync(w, 'utf8');
    const target = src.match(/new URL\('(\w+\.mjs)', engine\)/)?.[1];
    return !target || !fs.existsSync(path.join(SKILL, 'scripts', target));
  });
  check(`${wrappers.length} 个入口脚本都指向共享引擎里存在的脚本`, wrappers.length >= 14 && !broken.length, broken.join('\n'));
  let r = exec(wrapper('knowledge-cards', 'cards'), ['--help']);
  check('入口脚本的用法提示用自己的名字（cards.mjs）', /node cards\.mjs/.test(r.out), r.out);
  r = exec(wrapper('article-fetch', 'fetch'), ['https://www.bilibili.com/video/BV1NprhBPEtR']);
  check('文章抓取不处理视频 → 提示改用 video-transcript', r.code !== 0 && /video-transcript/.test(r.out), r.out);
  r = exec(wrapper('video-transcript', 'transcribe'), ['https://example.com/post']);
  check('视频转文字不处理文章链接 → 提示改用 article-fetch', r.code !== 0 && /article-fetch/.test(r.out), r.out);
  // A copy of one skill without the engine next to it must fail with a clear message, not a stack trace.
  const lone = path.join(OUT, 'lone', 'knowledge-cards');
  fs.mkdirSync(path.join(lone, 'scripts'), { recursive: true });
  fs.copyFileSync(wrapper('knowledge-cards', 'cards'), path.join(lone, 'scripts', 'cards.mjs'));
  r = exec(path.join(lone, 'scripts', 'cards.mjs'), ['--types']);
  check('单独拷走一个 skill、旁边没有 article2media → 明确提示要一起安装', r.code === 2 && /找不到共享引擎/.test(r.out), r.out);

  // X posts whose substance is in attached videos: no network, a FxTwitter-shaped fixture.
  const { postToMarkdown } = await import(pathToFileURL(path.join(SKILL, 'scripts', 'lib', 'x-post.mjs')).href);
  const st = {
    text: '標題の行\n\n本文です。',
    raw_text: { text: '標題の行\n\n本文です。 https://t.co/lnk https://t.co/pic', facets: [
      { type: 'url', original: 'https://t.co/lnk', replacement: 'https://example.com/page' },
      { type: 'media', original: 'https://t.co/pic' },
    ] },
    media: {
      photos: [{ type: 'photo', url: 'https://pbs.twimg.com/media/p1.jpg' }],
      all: [{ type: 'photo', url: 'https://pbs.twimg.com/media/p1.jpg' }, { type: 'video', url: 'https://video.twimg.com/v1.mp4', thumbnail_url: 'https://pbs.twimg.com/thumb1.jpg', duration: 6 }],
    },
  };
  const post = postToMarkdown(st, {}, { source: 'x' });
  check('X 帖子：视频写成封面图 + 视频链接（不当图片），图片和视频都在；媒体短链去掉、t.co 展开；标题行不重复',
    post.meta.title === '標題の行' && !post.body.startsWith('標題の行') && !/t\.co/.test(post.body) && post.body.includes('https://example.com/page')
    && post.body.includes('![图](https://pbs.twimg.com/media/p1.jpg)') && post.body.includes('![图](https://pbs.twimg.com/thumb1.jpg)')
    && post.body.includes('[▶ 视频（6 秒）](https://video.twimg.com/v1.mp4)') && !/!\[[^\]]*\]\([^)]*\.mp4/.test(post.body) && post.meta.videos?.length === 1, post.body);
}

finish();
