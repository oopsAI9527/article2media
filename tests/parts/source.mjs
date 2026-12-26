// A rewrite measured against its article (numbers, voice, pictures) + model-eval scoring.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { EXDIR, OUT, ROOT, SKILL, check, exec, finish, lib, run, wrapper } from './lib.mjs';

{
  const S = await import(pathToFileURL(path.join(SKILL, 'scripts', 'lib', 'source-check.mjs')).href);
  const art = '# T\n\nShe shipped 2,000+ PRs in December and managed 15 agents, now 200. About 977,930 characters, roughly 420M tokens. 三十五个人。\n\n![a](https://x/1.png)\n\n![b](https://x/2.png)\n';
  const sec = (extra = {}) => ({ heading: 'h', figures: [{ type: 'quote', text: 'x' }, { type: 'quote', text: 'y' }], ...extra });
  const base = { title: '他的团队', source: { author: 'Lingxi Li' }, pages: [{ sections: [sec()] }] };
  const nums = (c) => S.unsourcedNumbers(c, art).map((x) => x.value);
  check('数字来源：原文写过的、四舍五入的、换单位的、英文月份和中文数字都算有出处',
    nums({ ...base, pages: [{ sections: [sec({ paragraphs: ['2,000+ 个 PR，12 月，15 → 200，约 97.8 万字符，4.2 亿 token，35 人，这组 12 张图'] })] }] }).length === 0);
  check('数字来源：原文没有的数字被点名，note 写了"编者换算"的放过',
    JSON.stringify(nums({ ...base, pages: [{ sections: [sec({ paragraphs: ['效率提高 13 倍'], figures: [{ type: 'stats', items: [{ label: 'x', value: '88%' }], note: '编者换算' }, { type: 'quote', text: 'y' }] })] }] })) === '["13"]');
  const voice = (c, brand) => S.sourceChecks(c, art, { brand }).filter((w) => /第一人称/.test(w)).length;
  check('人称：别人的文章标题里写"我"会提示；引号里的原话、voice: self、作者就是品牌本人时不提示',
    voice({ ...base, publish: { titles: { x: ['我的团队全是 bot'] } } }) === 1 && voice({ ...base, publish: { titles: { x: ['他说「我整天都这么做」'] } } }) === 0 &&
    voice({ ...base, voice: 'self', publish: { titles: { x: ['我的团队'] } } }) === 0 && voice({ ...base, publish: { titles: { x: ['我的团队'] } } }, { name: 'Lingxi Li' }) === 0);
  check('原文配图：有 2 张以上而一张没用时提示，用了就不提示',
    S.sourceChecks(base, art).some((w) => /原文有 2 张配图/.test(w)) &&
    !S.sourceChecks({ ...base, pages: [{ sections: [sec({ figures: [{ type: 'image', src: 'https://x/1.png' }, { type: 'quote', text: 'y' }] })] }] }, art).some((w) => /配图/.test(w)));
  const { validate } = await import(pathToFileURL(path.join(SKILL, 'scripts', 'lib', 'validate.mjs')).href);
  const six = Array.from({ length: 7 }, (_, i) => sec({ heading: `第 ${i} 节` }));
  const vw = validate({ title: 't', pages: [{ sections: six }] }).warnings.join('\n');
  check('深度提示：数据面板偏少会提示', /数据面板/.test(vw), vw);
  const one = { title: 't', pages: [{ sections: [sec({ figures: [{ type: 'quote', text: 'x' }] })] }] }, asks = (o) => /只有 1 张图/.test(validate(one, o).warnings.join('\n'));
  check('配图提示：短文章每节一张图不提示，长文章照样提示',
    S.isShort(art) && S.isShort('word '.repeat(700)) && !S.isShort('word '.repeat(900)) && S.isShort('字'.repeat(1400)) && !S.isShort('字'.repeat(1600)) && !asks({ short: true }) && asks({}));
  check('英文普通词：开场的图标名不算正文', S.stray({ title: '这一周的六件事', opener: { cards: [{ t: '暂停', icon: 'warn' }, { t: '价格', icon: 'coin' }], mark: 'megaphone' } }, 'English article').length === 0);
  // eval-score runs on a finished work directory and reports a total.
  const wd = path.join(OUT, 'evalscore');
  fs.mkdirSync(wd, { recursive: true });
  fs.writeFileSync(path.join(wd, 'article.md'), art);
  fs.copyFileSync(path.join(EXDIR, 'dan-koe.json'), path.join(wd, 'content.json'));
  run([path.join(wd, 'content.json'), '--out', path.join(wd, 'editorial'), '--page', '1']);
  const es = spawnSync(process.execPath, [path.join(ROOT, 'tests', 'eval-score.mjs'), wd, '--json'], { encoding: 'utf8' });
  let ej = null; try { ej = JSON.parse(es.stdout); } catch {}
  check('eval-score：给出 0–100 的总分和四项分数', !!ej && ej.rows[0].total > 0 && Object.keys(ej.rows[0].parts).length === 4, es.stdout + es.stderr);
}

// A person's own file: saved by a Windows editor or not, its front matter is metadata and its title appears once.
{
  const own = ['---', 'title: "我的标题"', 'author: 张三', 'date: 2026-01-02', 'url: https://example.com/a', '---', '', '# 我的标题', '', '正文第一段。', '', '## 1. 小节', '', '- 列表', ''];
  const fetchFile = (name, data) => {
    const f = path.join(OUT, 'own', name), out = `${f}-out`;
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, data);
    const r = exec(wrapper('article-fetch', 'fetch'), [f, '--out', out]);
    return r.code === 0 ? fs.readFileSync(path.join(out, 'article.md'), 'utf8') : r.out;
  };
  const lf = fetchFile('lf.md', own.join('\n')), crlf = fetchFile('crlf.md', `\uFEFF${own.join('\r\n')}`);
  check('本地 Markdown：自带的作者、日期、链接写进头信息，正文里不重复，标题只出现一次',
    /^author: "张三"$/m.test(lf) && /^date: "2026-01-02"$/m.test(lf) && /^url: "https:\/\/example\.com\/a"$/m.test(lf) && lf.split('# 我的标题').length === 2 && lf.split('author:').length === 2 && lf.includes('## 1. 小节'), lf);
  check('Windows 编辑器存的文件（CRLF、带 BOM）结果一样', lf === crlf, crlf);
  const rule = fetchFile('rule.md', '---\n\n开头是一条分隔线。\n\n---\n\n后面是正文。\n');
  check('开头只是一条分隔线 → 正文一字不丢', rule.includes('开头是一条分隔线。') && rule.includes('后面是正文。'), rule);
  const html = fetchFile('a b#1 页.html', `<html><head><meta charset="utf-8"><title>页面标题</title></head><body><article><p>${'这是一段正文。'.repeat(80)}</p></article></body></html>`);
  check('本地网页：路径里有空格、# 和中文也能打开', html.includes('这是一段正文。') && /页面标题/.test(html), html);
}

finish();
