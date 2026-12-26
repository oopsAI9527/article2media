# CLAUDE.md

Guidance for Claude Code when working on this repository (not when using the skills — those are `skills/*/SKILL.md`).

## Overview

A skills repository and Claude Code plugin (`.claude-plugin/`, `"skills": "./skills"`). It makes **four outputs only** — phone long image (手机长图), X long image (X 长图), knowledge cards (知识卡片) and, since 3.3, posters (图文海报) — because those are the ones that get saved and shared. **7 skills**: six independent capabilities and one entry skill. Everything else 2.x made (公众号, video, translation, whiteboard, comic, verbatim layouts, `--wide`) was removed; it lives in tag `v2.5.0`. Don't add it back piecemeal.

| skill | capability | input → output |
|---|---|---|
| `article-fetch` | fetch an article | URL / file → `article.md` |
| `video-transcript` | video → transcript | link / media / .srt → `article.md` + `transcript/` |
| `article-rewrite` | rewrite (summary) | `article.md` → `content.json` |
| `long-image` | long images | `content.json` → phone pages; `--x` split strips; `--x text` text-first piece; `article.md` → `guide.json` (model writes) → illustrated manual |
| `knowledge-cards` | knowledge cards | `article.md` → `cards.json` (model writes) → cards, overview, caption |
| `social-posters` | posters | `article.md` → `posters.json` (model writes) → 3:4 posters, 14 types |
| `article2media` | entry + shared engine | combos, batch, publish checklist, stats; `engine/` holds all code, layouts, themes, fonts |

## Repository structure

```
article2media/
├── .claude-plugin/              # plugin.json, marketplace.json, icon.png
├── .claude/skills/<name>        # symlinks to skills/<name> for local use in this repo
├── skills/
│   ├── article2media/
│   │   ├── SKILL.md             # combos and routing
│   │   ├── scripts/             # wrappers: stats.mjs, batch.mjs, fonts.mjs
│   │   ├── references/          # pipeline.md (handoff files, calling siblings), styles.md (theme choice), aesthetics.md (first screen, colour, how to look)
│   │   └── engine/
│   │       ├── scripts/         # Node 22 CLIs, zero npm deps: fetch, render (long images), cards, guide (illustrated manual), posters, illustrate, doctor, batch, stats, fonts; lib/ (lib/cards/, lib/guide/, lib/posters/, lib/media/)
│   │       ├── layouts/         # components, long, long-mobile, long-x, guide, guide-looks, openers, cards, posters (fonts only)
│   │       ├── themes/          # first-line comment = name | description; catalog.json = 13 main + 9 legacy; illustration-styles.json
│   │       └── assets/card-fonts/  # bundled OFL handwriting fonts (GB2312 subsets)
│   └── <capability>/            # SKILL.md, agents/openai.yaml, references/, scripts/ (thin wrappers), examples/ (fixtures used by tests and as model examples)
├── tests/                       # run-all.mjs (parallel runner) → parts/*.mjs; unit.mjs, visual.mjs + baseline/, eval-score.mjs + model-eval.md, theme-sheet.mjs, showcase.mjs
├── scripts/install.sh           # dependency check; downloads nothing
├── .github/                     # test.yml (Ubuntu, Windows, macOS), issue and PR templates
├── CONTRIBUTING.md              # for people; this file is for Claude
├── experiments/, examples-work/, article2media-out/   # gitignored
```

## Architecture

- **Skills share one engine, hand off through files.** Every capability's `scripts/*.mjs` is a ~10-line wrapper that locates `../../article2media/engine/scripts/` (or `$ARTICLE2MEDIA_ENGINE`), sets `A2M_CLI` (its name for usage text), then imports the engine script. Skills never import each other. Installing a capability without `article2media` next to it fails with a clear message (tested).
- **Knowledge cards** (`cards.mjs`, `lib/cards/`): two kinds of card. **Lecture notes** (`notes`, the default for 知识卡片; `lib/cards/notebook.mjs`): a page of blocks, each written in the pen of who is speaking (black = the source, red = important, blue = own words, green = example, pencil = question), with inline marks and five hand-drawn figures; blocks snap to the ruled lines (`snap()`), paper defaults to `leaf`, never the print look. **Structured cards**: `schema.mjs` holds the 16 types (the shape of the knowledge, not a decoration), their required fields and the checks against `article.md` (every card's `excerpt` word for word, unsourced numbers). `layout.mjs` writes markup that only says what a thing is (`data-box`, `data-ring`, `data-ul`, `data-hl`, arrows, doodles); `hand.js` runs in the page, splits text into characters, varies each one, draws every stroke as SVG in the look's pen, scales type to fill the card (`--k`), and reports overflow. Looks: pen (6 papers), marker, chalk, print (a long-image theme, no wobble). Structured cards do not share one frame: `frames.mjs` + `layouts/cards-drawn.css` (scoped to `.dr`) give whiteboard, blackboard and journal their own title, takeaway and cover, and print has its own markup for each of the 16 types (`print.mjs`, `layouts/cards-print.css`; classes prefixed `p-` because cards.css and themes share the page; fills bleed to the edge, so hand.js measures words, not boxes). Notes pages (`.nt`) take none of this. Randomness is seeded, so a re-render is identical.
- **X versions.** X shrinks every picture to a 4096 px long side and its phone app shows a 2048 px version by default, so a phone page arrives unreadable. `--x` cuts the phone pages into 1080-wide strips ≤ 2048 px (`X_SPLIT` in `lib/x-strips.mjs`) → `<theme>-x-split/`. `--x text` lays out content.json's `x` (`{kind, title?, intro?, blocks[], footnote?}`) as one column (`buildX`, `layouts/long-x.css`) → `<theme>-x/`; quotes are checked word for word by `xVerbatimChecks`; `x.kind` picks one of five typographies (`.xk-<kind>`; no line may run across sections, the cut planner needs gaps). `measureCuts` finds gaps by ink (text, backgrounds, borders — not box edges) and prefers section boundaries; `planStrips` (pure, DP) picks the cuts; `groupPosts` packs strips into ≤ 20-picture posts. Strips are PNG-8 (needs ffmpeg).
- **Illustrated manual** (图解手册, `guide.mjs`, `lib/guide/`): a form of long image, not a fourth output. `guide.json` → numbered sheets of exactly 940 × 4096 (`PAGE`; the longest side X keeps). The skeleton is fixed; `BLOCKS` in `schema.mjs` lists the 11 block kinds. `draw()` in `layout.mjs` runs in the page: it fits the type size to the height within a narrow range, spreads the rest between sections, draws the flow's connectors as SVG and reports overflow. Five looks (`LOOKS`, `layouts/guide-looks.css`, `body.g-<look>`) plus `classic`, the 3.1 look: it is what an old guide.json without `look` gets, and its output must not change. Base rules of the new looks sit in `:where(body:not(.g-classic))` so a look always wins.
- **Posters** (`posters.mjs`, `lib/posters/`): one 1080 × 1440 picture, one idea, 14 types that share no template. `layout.mjs` holds a function per type that computes the layout from the data (inline styles, because nothing is shared) and `settle()`, which runs in the page: shrinks `data-fit` text, hangs the margin notes, scales specimens by their ink, and reports what does not fit, overlaps or crosses a line. `palettes.mjs` has 3 palettes per type, `figures.mjs` the drawings, `place.mjs` puts labels next to points (metro, life), `schema.mjs` the fields and the checks (quotes, the original of a redline and every `excerpt` word for word; `derived` declares computed numbers). The photo poster (`photo.mjs`) is the exception to computing in Node: `placePhotos()` reads the picture's pixels in the page, marks 8 px cells that must stay clear (`keep`, percent of the source picture), are busy, or are too close in colour, and searches for the largest lead words that fit by ink; words are SVG text, so `settle()` and `measureLook` skip them and it reports its own errors. `--paint`, `--grid` and `--versions` run before the normal render. A new type needs all of: `TYPES`, `PALETTES`, `POSTERS`, a `case` in the schema, an alt text in `posters.mjs`, both example sets, the schema doc.
- **The first screen has one lead object** (`lib/openers.mjs`, `layouts/openers.css`): 8 openers chosen by the shape of the content, shared by manual sheets (`pages[].opener`), page 1 of a long image (`content.opener`) and the print cover of a card set (`cover.opener`). Everything is sized in cqw, so one markup works at 540 and 940 px; hand.js scales the whole opener down on a 1:1 card. Colours come from `--op-*`, set by every theme (legacy ones too) or look; print cards, X text and the loud panels of a long image use the same set. Classes are all prefixed `op-` because layouts share the page. `breakLines` breaks titles between words.
- **Looks are measured** (`lib/aesthetics.mjs`): contrast, smallest print on a phone, size of the lead against the body. They print as ⚠ 观感 for long images, X text, print cards (contrast only) and new manual looks; words over a gradient are skipped. A bright accent stays as a fill; text uses `--accent-N-text`. What a script can't measure is in `references/aesthetics.md`.
- **Old names are read, not written.** `workdir.mjs` still recognises output folders and publish records of removed forms, so stats keep working; `batch.mjs` skips removed specs in old queues with a notice.
- **Batch and feedback live in the entry skill.** `batch.mjs` fetches links, keeps `article2media-out/batches/<name>/queue.json` + `queue.md`, and recomputes every status from disk; writing stays model work. `batch.mjs checklist` writes `publish.md`. `stats.mjs` records posts and metric snapshots in `<workdir>/publish.json` and aggregates them; groups with n<5 are marked 样本不足.
- **A rewrite is checked against its article** (`lib/source-check.mjs`): numbers the article never states, first-person headlines, unused article pictures, coverage. All are ⚠ — tested models drive every ⚠ to 0, so a requirement that matters belongs in a check, not only in prose.
- **Content and style are separate.** Layout CSS + theme CSS (variables plus small overrides, loaded last), screenshotted in headless Chrome via the DevTools protocol (`lib/chrome.mjs`).
- **Fonts.** Themes `@import` web fonts; `fonts.mjs` (an explicit command) mirrors them into `<cache>/fonts` and `goto` swaps them in. Rendering never downloads. Card fonts are bundled.
- **Image generation** (`lib/imagegen.mjs`): Codex CLI → OpenAI → Gemini, configurable; falls back on auth / quota / availability errors, never on a refusal. Optional: nothing requires it.
- **Text files are read through `lib/text.mjs`** (`readClean`, `splitFrontMatter`): it removes the BOM and CRLF that Windows editors write. Don't match front matter by hand.
- **Input:** `fetch.mjs` (`--kind article|video`) turns every source into `article.md`. Videos go through `lib/media/` (platform subtitles via yt-dlp, else local Whisper).

## Conventions

- User-facing text (CLI output, references, SKILL.md) is Simplified Chinese; code comments are English.
- Scripts print `✓ / ⚠ / ✗` lines and end with a `版面检查：N 个错误，M 个提示` summary; errors exit non-zero.
- Generated images never contain text; all words are HTML. Image prompts name observable properties, never artists.
- Don't put production notes, disclaimers or QA status inside the images beyond the source credit; report them in the delivery reply.
- SKILL.md paths use `${CLAUDE_SKILL_DIR}/…`; references to another skill use `../<skill>/…`. The test suite checks every `${CLAUDE_SKILL_DIR}` path exists.
- New capability = new `skills/<name>/` (SKILL.md, agents/openai.yaml, wrapper scripts), a row in `pipeline.md` and the entry SKILL.md, a symlink in `.claude/skills/`.
- `batch.mjs` carries a copy of `fetch.mjs`'s `slugify()` (tested to be identical) — change both.
- Version lives in every `skills/*/SKILL.md` frontmatter, `.claude-plugin/plugin.json` and `marketplace.json` — bump all (the tests check they match), and add a `CHANGELOG.md` entry.

## Testing changes

```bash
node tests/run-all.mjs                    # every part, in parallel (about 2 minutes)
node tests/run-all.mjs --quick            # without the theme matrix
node tests/run-all.mjs --only cards-1,long   # some parts
node tests/run-all.mjs --themes quiet     # the matrix for some themes (new theme)
node tests/visual.mjs [--update]          # pixel regression against tests/baseline/ (needs local fonts)
node tests/eval-score.mjs <dir> --ref <dir>   # score a model's 改写 → 手机长图 run (see tests/model-eval.md)
node tests/theme-sheet.mjs                # regenerate docs/themes.jpg
node tests/showcase.mjs                   # regenerate docs/{hero,social,guide,x,notes,cards,posters,openers}.jpg (hero() is the README header, the rest share one frame: panel(); both in tests/sheet.mjs)
claude plugin validate .
```

CI runs everything except the theme matrix and the pixel comparison, on three systems (structured cards on Linux and Windows only).

Pass = every check ✓ and 0 layout errors per render. With local fonts installed (`fonts.mjs`) each render has its own Chrome cache and renders can run in parallel; without them they share `<cache>/http-cache`, so run one at a time. After changing a layout or theme, look at the rendered PNGs (and `review/` slices / `overview.jpg`), not just the test result.
