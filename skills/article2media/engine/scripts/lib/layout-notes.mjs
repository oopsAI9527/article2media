// Handwritten reading notes share the same layout for a source article and a video transcript.
import fs from 'node:fs';
import path from 'node:path';
import { esc, md } from './markup.mjs';

const nodeCounts = { flow: [2, 4], compare: [2, 2], layers: [2, 6], timeline: [2, 5], evidence: [1, 4] };
const hasText = (s) => typeof s === 'string' && !!s.trim();
const excerptKey = (s) => s.replace(/\s+/gu, ' ').trim();

// Spots are author-selected source illustrations. Only embed local raster assets from the draft folder.
const spotTypes = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
function spotFile(src, dir) {
  if (!hasText(src) || !Object.hasOwn(spotTypes, path.extname(src).toLowerCase()) || path.isAbsolute(src)) return null;
  const file = path.resolve(dir, src);
  if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) return null;
  const relative = path.relative(fs.realpathSync(dir), fs.realpathSync(file));
  return !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative) ? file : null;
}

export function validateNotes(draft, source, dir) {
  const errors = [];
  for (const field of ['title', 'credit']) if (!hasText(draft?.[field])) errors.push('缺少 ' + field);
  if (!Array.isArray(draft?.notes) || !draft.notes.length) errors.push('notes 至少需要一页');
  if (!source) errors.push('找不到配套的 article.md 原文或视频逐字稿');
  // Unversioned drafts predate the cover and preface and can still be re-exported.
  if (draft?.version !== undefined && draft.version !== 2) errors.push('无法识别 notes.json 的 version');
  if (draft?.version === 2) {
    for (const field of ['title', 'subtitle']) {
      if (draft.cover?.[field] === undefined) errors.push('新稿缺少 cover.' + field);
    }
    if (draft.recommendation === undefined) errors.push('新稿缺少 recommendation 推荐序，请根据本文的一个具体细节撰写');
  }
  if (draft?.recommendation !== undefined && !hasText(draft.recommendation)) errors.push('recommendation 需要一段可发布的推荐话术');
  if (draft?.cover !== undefined) {
    const cover = draft.cover;
    if (!cover || typeof cover !== 'object' || Array.isArray(cover)) errors.push('cover 应为封面对象');
    for (const field of ['title', 'subtitle']) if (cover?.[field] !== undefined && !hasText(cover[field])) errors.push('cover.' + field + ' 需要非空文字');
    if (cover?.spot && (!hasText(cover.spot.alt) || !spotFile(cover.spot.src, dir))) errors.push('封面插图需要 alt 和工作目录内的图片');
  }
  const original = excerptKey(source?.text || '');
  for (const [i, note] of (Array.isArray(draft?.notes) ? draft.notes : []).entries()) {
    const error = (msg) => errors.push('第 ' + (i + 1) + ' 页：' + msg);
    for (const field of ['heading', 'intro', 'takeaway', 'excerpt']) if (!hasText(note?.[field])) error('缺少 ' + field);
    if (hasText(note?.excerpt) && source && !original.includes(excerptKey(note.excerpt))) error('excerpt 在原文中找不到');
    if (note?.spot && (!hasText(note.spot.alt) || !spotFile(note.spot.src, dir))) error('spot 需要 alt 和工作目录内可读取的 PNG、JPEG 或 WebP 图片');
    const diagram = note?.diagram;
    const range = Object.hasOwn(nodeCounts, diagram?.kind) && nodeCounts[diagram.kind];
    if (!range) { error('diagram.kind 应为 ' + Object.keys(nodeCounts).join(' / ')); continue; }
    if (!hasText(diagram.title)) error('缺少 diagram.title');
    if (!Array.isArray(diagram.nodes) || diagram.nodes.length < range[0] || diagram.nodes.length > range[1]) error('图解节点数量应为 ' + range.join('–'));
    else for (const node of diagram.nodes) {
      if (!hasText(node?.label) || !hasText(node?.text)) error('每个节点需要 label 和 text');
      if (node?.cycle !== undefined && (diagram.kind !== 'compare' || !Array.isArray(node.cycle) || node.cycle.length !== 3 || !node.cycle.every(hasText))) error('对照循环的 cycle 需要三个短标签');
      if (node?.loop !== undefined && (diagram.kind !== 'flow' || typeof node.loop !== 'boolean')) error('流程节点 loop 应为布尔值');
      if (node?.repeat !== undefined && (diagram.kind !== 'compare' || !hasText(node.repeat))) error('repeat 仅用于对照中的循环说明');
    }
    if (!Array.isArray(note.details) || note.details.length < 1 || note.details.length > 2) error('details 需要一或两组证据、例子或解释');
    else for (const group of note.details) {
      if (!hasText(group?.heading) || !Array.isArray(group?.items) || !group.items.length || !group.items.every(hasText)) error('每组说明需要 heading 和非空文本数组 items');
    }
  }
  return { errors, warnings: [], info: { cards: draft?.notes?.length || 0 } };
}

function diagramHtml({ kind, title, nodes }) {
  const rows = nodes.map((node, i) => {
    const className = node.loop ? 'loop-node' : node.cycle ? 'cycle-node' : '';
    const tierWidth = 100 - i * 54 / Math.max(1, nodes.length - 1);
    const steps = node.cycle?.map((step, index) => `<div class="step s${index}">${md(step)}</div>`).join('');
    return `<li class="${className}" style="--tier:${tierWidth}%">
      <strong>${md(node.label)}</strong>${steps ? `<div class="cycle-ring">${steps}</div>` : ''}
      <span>${md(node.text)}</span>${node.repeat ? `<small>↺ ${md(node.repeat)}</small>` : ''}</li>`;
  });
  return `<figure class="${kind}"><figcaption><mark>${md(title)}</mark></figcaption><ol>${rows.join('')}</ol></figure>`;
}

function spotHtml(spot, dir) {
  if (!spot) return '';
  const file = spotFile(spot.src, dir);
  const mime = spotTypes[path.extname(file).toLowerCase()];
  return `<img class="spot" src="data:${mime};base64,${fs.readFileSync(file).toString('base64')}" alt="${esc(spot.alt)}">`;
}

export function buildNoteCards(draft, css, dir) {
  // Embed once per deck. Exported HTML stays portable and Chrome needs no network or host font installation.
  const faces = [['NoteMarker', 'LXGWMarkerGothic-gb'], ['NoteHand', 'Xiaolai']].map(([family, name]) => {
    const font = fs.readFileSync(new URL('../../assets/note-fonts/' + name + '.woff2', import.meta.url));
    return '@font-face{font-family:' + family + ';src:url(data:font/woff2;base64,' + font.toString('base64') + ') format("woff2")}';
  }).join('');
  const licenses = ['LXGWMarkerGothic-OFL', 'Xiaolai-OFL'].map(name =>
    fs.readFileSync(new URL('../../assets/note-fonts/' + name + '.txt', import.meta.url), 'utf8')).join('\n');
  const cards = draft.notes.map((note, i) => {
    const spot = spotHtml(note.spot, dir);
    const details = note.details.map(group => `<section><h2>${md(group.heading)}</h2><ul>${
      group.items.map(text => `<li>${md(text)}</li>`).join('')}</ul></section>`).join('');
    return `<article data-card="${i + 1}" data-kind="notes"><div class="c-body">
      <header><span>${md(draft.title)}</span><h1>${md(note.heading)}</h1></header>
      <p class="intro">${md(note.intro)}</p>${diagramHtml(note.diagram)}
      <div class="details">${details}${spot}</div><aside>${md(note.takeaway)}</aside></div>
      <footer><span>${md(draft.credit)}</span><span>${i + 1} / ${draft.notes.length}</span></footer></article>`;
  });
  const cover = draft.cover || {};
  const coverSpot = spotHtml(cover.spot || draft.notes.find(n => n.spot)?.spot, dir);
  cards.unshift(`<article class="note-cover" data-card="0" data-kind="notes-cover"><div class="c-body">
    <div class="cover-heading"><p class="cover-credit">${md(draft.credit)}</p>
    <h1><mark>${md(cover.title || draft.title)}</mark></h1></div>${coverSpot}
    <p class="cover-subtitle">${md(cover.subtitle || draft.notes[0].heading)}</p></div>
    <footer><span>手写阅读笔记</span><span>共 ${draft.notes.length} 页正文</span></footer></article>`);
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>${esc(draft.title)}</title>
    <!--${licenses.replaceAll('-->', '--&gt;')}--><style>${faces}${css}</style><body><main>${cards.join('')}</main></body></html>`;
  return { count: cards.length, html };
}

export function checkNoteLayout() {
  const errors = [];
  for (const family of ['NoteMarker', 'NoteHand']) {
    if (![...document.fonts].some(face => face.family === family && face.status === 'loaded')) errors.push('内置字体加载失败：' + family);
  }
  for (const card of document.querySelectorAll('[data-card]')) {
    const body = card.querySelector('.c-body');
    const footer = card.querySelector('footer');
    for (const ring of card.querySelectorAll('.cycle-ring')) {
      const bounds = ring.getBoundingClientRect();
      const steps = [...ring.children].map(step => step.getBoundingClientRect());
      if (steps.some(r => r.left < bounds.left - 1 || r.right > bounds.right + 1) ||
          steps.some((r, i) => steps.slice(i + 1).some(s => r.left < s.right && s.left < r.right && r.top < s.bottom && s.top < r.bottom))) {
        errors.push('第 ' + card.dataset.card + ' 页循环图标签重叠或超宽，请缩短标签');
      }
    }
    if (body.scrollHeight > body.clientHeight + 1 || footer.scrollHeight > footer.clientHeight + 1 ||
        [...card.querySelectorAll('h1,h2,.details li,span,strong,p,aside,figcaption,small')].some(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1)) {
      errors.push('第 ' + card.dataset.card + ' 页文字超出版心，请拆页或缩短标签');
    }
  }
  return errors;
}
