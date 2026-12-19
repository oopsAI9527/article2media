// Exercise the published example and the real renderer, including source mismatches and layout-only failures.
import assert from 'node:assert/strict';
import { xhsPost } from '../skills/article2media/engine/scripts/lib/workdir.mjs';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'notes-test-'));
const guide = fs.readFileSync(new URL('../skills/image-cards/references/handwritten-notes.md', import.meta.url), 'utf8');
const draft = JSON.parse(guide.split('```json\n')[1].split('\n```')[0]);
const renderer = fileURLToPath(new URL('../skills/image-cards/scripts/cards.mjs', import.meta.url));
const render = (...args) => spawnSync(process.execPath, [renderer, dir, '--form', 'notes', ...args], { encoding: 'utf8' });
const save = () => fs.writeFileSync(path.join(dir, 'notes.json'), JSON.stringify(draft));
const original = draft.notes[0];
const target = path.join(dir, 'notes-3x4');
try {
  fs.writeFileSync(path.join(dir, 'article.md'), original.excerpt);
  assert.match(render('--check').stderr, /缺少 notes.json/);
  draft.notes = ['flow', 'compare', 'layers', 'timeline', 'evidence'].map(kind => ({
    ...original, diagram: { ...original.diagram, kind },
  }));
  save();
  const result = render();
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const [qa] = JSON.parse(fs.readFileSync(path.join(target, 'qa.json')));
  assert.equal(qa.size, '1080×1440');
  assert.equal(qa.fonts['正文'][0].postScriptName, 'Xiaolai');
  assert.equal(qa.fonts['图内标签'][0].postScriptName, 'LXGWMarkerGothic-Regular');
  assert.ok(fs.existsSync(path.join(target, 'card-05.png')));
  assert.ok(fs.existsSync(path.join(target, 'card-00.png')));
  assert.equal(fs.readFileSync(path.join(target, '推荐话术.txt'), 'utf8').trim(), draft.recommendation);
  assert.equal(fs.readFileSync(path.join(target, '推荐序.txt'), 'utf8').trim(), draft.recommendation);
  const post = xhsPost({ xhs: { caption: '另一套卡片的文案' } }, { path: target, form: 'notes' });
  assert.equal(post.body, draft.recommendation);
  assert.ok(fs.readFileSync(path.join(target, 'cards.html'), 'utf8').includes(draft.cover.subtitle));
  draft.notes = [{ ...original, excerpt: '原文没有这句话' }];
  save();
  assert.notEqual(render('--check').status, 0);
  const acceptedHtml = fs.readFileSync(path.join(target, 'cards.html'));
  draft.notes = [{ ...original, intro: original.intro.repeat(40) }];
  save();
  assert.notEqual(render().status, 0);
  assert.deepEqual(fs.readFileSync(path.join(target, 'cards.html')), acceptedHtml);
  delete draft.recommendation;
  delete draft.cover;
  draft.notes = [original];
  save();
  const missing = render('--check');
  assert.notEqual(missing.status, 0);
  for (const field of ['cover.title', 'cover.subtitle', 'recommendation']) assert.ok(missing.stdout.includes(field));
  delete draft.version;
  save();
  assert.equal(render().status, 0);
  assert.ok(!fs.existsSync(path.join(target, 'card-05.png')));
  assert.ok(fs.readFileSync(path.join(target, '推荐话术.txt'), 'utf8').includes(original.intro));
  assert.ok(fs.readFileSync(path.join(target, '推荐序.txt'), 'utf8').includes(original.details[0].items[0]));
  console.log('✓ 新稿封面和推荐序、旧稿补全、发布文案、五种手写笔记版式、字形回读、原文摘录、超长页与旧页清理');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
