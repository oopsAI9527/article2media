<div align="center">

# article2media

**把一篇文章或一条视频，做成读者愿意收藏、愿意转发的知识图。**

给 Claude Code 或 Codex 一个链接，拿回可以直接发布的中文图。

[![version](https://img.shields.io/badge/version-3.2.0-1f6feb)](CHANGELOG.md)
[![license](https://img.shields.io/badge/license-MIT-2ea043)](LICENSE)
[![node](https://img.shields.io/badge/node-%E2%89%A5%2022-339933)](#依赖)
[![npm deps](https://img.shields.io/badge/npm%20dependencies-0-2ea043)](#工作原理)

[快速开始](#快速开始) · [知识卡片](#知识卡片) · [长图](#长图) · [批量和数据](#批量发布清单和数据) · [安装](#安装) · [English](#english)

</div>

![手机长图、X 长图和知识卡片](docs/showcase.jpg)

| 成品 | 特点 | 适合发到 |
|---|---|---|
| **[知识卡片](#知识卡片)** | 像学生听课记的笔记：手写、手绘、荧光笔、多色批注。也有 16 种整齐的结构卡 | 小红书、X、Instagram、朋友圈 |
| **[手机长图](#长图)** | 1080 宽单栏，不用放大就能读，每节配图表 | 微信、朋友圈、微博 |
| **[图解手册](#图解手册)**（长图的一种） | 一套带编号的竖图，每张讲一个主题，开头是占满一屏的主角，下面有流程图、步骤、表格和可以抄走的句子。5 套样式 | X、微博 |
| **[X 长图](#x-长图)** | 切成 X 不会压缩的分屏，内容和手机长图一样全；另有以文字为主的版本 | X（推特） |

原文可以是 X 长文和线程、网页、公众号文章、本地 Markdown，也可以是抖音、YouTube、B 站或本地的视频。

## 快速开始

在终端里安装 Claude Code 插件（Codex 和其他方式见[安装](#安装)）：

```bash
claude plugin marketplace add threerocks/article2media
claude plugin install article2media@article2media
```

然后在 Claude Code 里说你要什么：

| 你输入 | 你得到 |
|---|---|
| `/article2media <链接> 知识卡片` | 一组课堂笔记，附总览图和发帖文案 |
| `/article2media <链接>` | 手机长图 |
| `/article2media <链接> 发 X` | 手机长图和 X 分屏版 |
| `/article2media <链接> 图解手册` | 一套带编号的竖图，附总览图和发帖文案 |
| `/article2media <链接> 长图和知识卡片都要` | 一篇文章，两种成品 |
| `/article2media <B 站链接> 知识卡片` | 先转逐字稿，再做卡片 |
| `/article2media links.txt 批量，每篇出长图` | 逐篇做完，附发布清单 |

图片存在当前目录的 `article2media-out/<文章名>/`。不满意就接着说，例如“换成黑板外观”“第 2 张字太多”。

## 第一屏

读者先看到缩略图，再决定点不点开。所以每份成品的第一屏只放一个主角，按内容的形状选：

![8 种开场：书、海报、大数、标本、屏幕、对照、卡片、路线](docs/openers.jpg)

| 内容是 | 开场 | 内容是 | 开场 |
|---|---|---|---|
| 一整套方法、合集 | 一本书 | 工具、提示词，要照着做 | 一块屏幕 |
| 一句判断 | 一张海报 | 二选一、前后对比 | 两边对照 |
| 一个数字，或“N 条” | 一个大数 | 几样并列的东西 | 一叠卡片 |
| 一个东西由哪几处组成 | 一件标本 | 有先后的过程 | 一条路线 |

三种成品都能用：手机长图和 X 分屏版的第 1 页、图解手册的每一张、精排知识卡片的封面。字和底色分不分得开、手机上看不看得清、第一屏有没有主角，由脚本量数值；其余的看图规则写在[审美规则](skills/article2media/references/aesthetics.md)里。

## 知识卡片

### 课堂笔记（默认）

![课堂笔记：手写、荧光笔、多色批注和手绘图](docs/notes.jpg)

一页纸上有几种颜色的笔，各写各的：

| 笔 | 写什么 |
|---|---|
| 黑 | 原文讲的内容 |
| 红 | 重点、圈画和批注 |
| 蓝 | 自己的理解 |
| 绿 | 例子 |
| 铅笔 | 疑问，和还要核对的地方 |

另外还有荧光笔、便签和 5 种手绘图：曲线、循环、分类、小图串、台阶。每个字、每条线都略有不同，同一个字写两遍也不一样。

> 蓝笔和铅笔的内容由 Claude 代写。发布前请改成你自己的想法。

### 结构卡

想要能反复查的工具卡，就说“做成速查表”“做成决策树”。一张卡只用一种结构，共 16 种，★ 是读者会回来查的：

| 卡型 | 用在 | 卡型 | 用在 |
|---|---|---|---|
| 概念 | 一个陌生的词 | 时间线 | 先后和转折 |
| 流程 ★ | 有先后的做法 | 全景图 ★ | 先看全貌 |
| 对比 | 两样选一样 | 公式 ★ | 几个因素得到一个结果 |
| 清单 ★ | 照着做、照着查 | 误区 | 很多人信但不对的说法 |
| 速查表 ★ | 同类条目多 | 数据 | 一个数字立住一个判断 |
| 决策树 ★ | 看情况决定 | 案例 | 一件事的前后 |
| 四象限 ★ | 两个变量切出四种情况 | 金句 | 值得单独记住的一句 |
| 层级 | 有排序依据的几层 | 模板 ★ | 能直接抄走的话术、提示词 |

<details>
<summary><b>看 16 种结构卡的样子</b></summary>

手写外观是一本手帐：

![16 种结构卡各一张，手写外观](docs/cards.jpg)

精排外观里，每种卡型有自己的版面：

![16 种结构卡各一张，精排外观](docs/cards-print.jpg)

</details>

### 外观、纸张和比例

| 选项 | 可选值 |
|---|---|
| 外观 | 手写 `pen`、马克笔 `marker`、黑板 `chalk`、精排 `print`（只用于结构卡，可以和长图配成一套） |
| 手写纸张 | 活页、点阵、方格、横线、白纸、牛皮纸 |
| 比例 | 3:4、4:5、1:1、9:16 |

马克笔像会议白板，黑板带木框和粉笔花饰：

![马克笔和黑板外观](docs/card-looks.jpg)

每张卡都要附上依据的原文片段，脚本会逐字核对。卡上的数字如果在原文里找不到，脚本会提示。

写法见 [`cards-schema.md`](skills/knowledge-cards/references/cards-schema.md)，示例见 [`examples/notes`](skills/knowledge-cards/examples/notes/cards.json)（课堂笔记）和 [`examples/gallery`](skills/knowledge-cards/examples/gallery/cards.json)（结构卡）。

## 长图

### 手机长图

内容和样式分开存放，换主题不用重写内容。共有 13 套主推主题，不指定时 Claude 按[选择指南](skills/article2media/references/styles.md)挑一套。

![13 套主推主题的手机长图](docs/themes.jpg)

### X 长图

X 手机 App 默认只显示长边 2048 px 的版本。一张 1080×9000 的长图传上去，宽度只剩两百多 px，看不清。所以 X 要单独出图：

- **分屏版**：在内容块之间切开，每张 1080 宽、最高 2048，X 不再缩小。内容和手机长图一样全。
- **文字版**：另写一份以文字为主的稿子，适合在时间线里直接读。标“原文”的段落会和文章逐字核对。故事、教程、清单、报告、新闻各有一套排法。

![X 文字版的 5 种排法：故事、教程、清单、报告、新闻](docs/x-kinds.jpg)

### 图解手册

把一套方法拆成几张编号的图，读者存下来按编号查。适合教程、规则和工具用法。

![图解手册的 5 套样式：大字报、色块、图鉴、蓝图、白册](docs/guide.jpg)

- 5 套样式：大字报、色块、图鉴、蓝图、白册。说“换成图鉴样式”就行，不用重写内容。

- 每张固定 940×4096，正好是 X 保留的最长边，原图不会被缩小。X 手机 App 默认先显示较小的版本，点开载入原图最清楚。
- 张数由内容决定。每张有一个流程图，再从步骤、表格、对照、数字、可抄走的句子里按内容选几块。
- 每张都要附上依据的原文，脚本逐字核对。流程图通常是 Claude 归纳的，发布前请看一遍。

写法见 [`guide-schema.md`](skills/long-image/references/guide-schema.md)，示例见 [`examples/guide`](skills/long-image/examples/guide/guide.json)。

## 批量、发布清单和数据

- **批量**：一次给多个链接，自动抓取、排队，并记录每篇做到哪一步。
- **发布清单**：列出每个平台按什么顺序传哪些图，附标题候选、文案和标签，并检查平台的张数上限。
- **发布数据**：发完把数字告诉 Claude，它按平台汇总哪种形式、哪个主题的收藏和转发更多。数据只存在本机。
- **品牌**：在 `~/.config/article2media/brand.json` 写上名称、账号、头像和品牌色，页脚会自动带上。

## 工作原理

```mermaid
flowchart LR
  IN["文章链接 / 文件 / 正文"] --> F["article-fetch"]
  VIN["视频链接 / 音视频 / 字幕"] --> T["video-transcript"]
  F & T --> A["article.md"]
  A --> RW["article-rewrite<br/>→ content.json"]
  RW --> LI["long-image<br/>手机长图 · X 分屏版 · X 文字版"]
  A --> GU["long-image<br/>→ guide.json → 图解手册"]
  A --> KC["knowledge-cards<br/>→ cards.json → 卡片"]
  LI & GU & KC --> QA["自动验收<br/>不合格即非零退出"]
  QA --> PB["发布清单 publish.md<br/>发布数据 → 报告"]
```

- **分工**：Claude 负责读懂和写作，脚本负责抓取、排版、截图和核对。
- **渲染**：内容先排成网页，再用本机的 Chrome 截图。图上的文字都是真字体，不是 AI 画的，不会出现乱码。
- **验收**：文字溢出、元素重叠、字体没加载、原文摘录对不上，都会报错。

<details>
<summary><b>视频的文字从哪来</b></summary>

| 来源 | 文字从哪来 |
|---|---|
| YouTube | 人工字幕 → 原语言自动字幕 → 本地语音识别 |
| B 站 | 人工字幕 / AI 字幕 → 本地语音识别 |
| 抖音 | 下载视频 → 本地语音识别 |
| 本地视频 / 音频 | 本地语音识别（mlx-whisper，Apple Silicon） |
| `.srt` / `.vtt` | 直接解析 |

自动转简体、补标点、分段，不改字。细节见 [`video-input.md`](skills/video-transcript/references/video-input.md)。

</details>

## 安装

6 个 skill 共用一套脚本，要一起装在同一个 skills 目录里。

**Claude Code 插件**（推荐）

```bash
claude plugin marketplace add threerocks/article2media
claude plugin install article2media@article2media
```

**skills CLI**（Claude Code 和 Codex 都支持）

```bash
npx skills add threerocks/article2media -g -a claude-code -a codex -y
```

**手动安装**

```bash
git clone --depth 1 https://github.com/threerocks/article2media.git ~/code/article2media
rsync -a ~/code/article2media/skills/ ~/.claude/skills/     # Claude Code
rsync -a ~/code/article2media/skills/ ~/.agents/skills/     # Codex
```

在 Codex 里用 `$article2media`、`$knowledge-cards` 调用。Codex 的默认沙箱不允许启动 Chrome，出图这一步要放行。

### 依赖

| 需要 | 用途 |
|---|---|
| **必需**：Node 22+，Chrome 或 Chromium | 全部能力 |
| 建议：ffmpeg | 视频转文字；压缩 X 分屏图 |
| 可选：yt-dlp | YouTube、B 站的字幕和音频；抖音的备用下载方式 |
| 可选：mlx-whisper | 没有字幕的视频 |
| 可选：Codex CLI，或 OpenAI / Gemini 付费 key | 长图里的 AI 插画 |
| 可选：本地字体（`fonts.mjs`，约 65 MB） | 长图主题的字体不再联网加载 |

在仓库里运行 `bash scripts/install.sh`，会告诉你缺什么，不会自动下载。知识卡片的手写字体已经随包附带。找不到 Chrome 时，设置 `ARTICLE2MEDIA_CHROME=/path/to/chrome`。

### 从 2.x 升级

3.0 只保留长图、X 长图和知识卡片，去掉了公众号排版、口播视频、全文翻译、白板、漫画和原文排版。还要用它们，请留在 [v2.5.0](https://github.com/threerocks/article2media/tree/v2.5.0)。

- 用插件安装的，更新即可。
- 手动安装的，请自己删掉这 6 个旧目录：`article-comic`、`article-translate`、`explainer-video`、`image-cards`、`logic-whiteboard`、`wechat-layout`。
- 旧的 `content.json` 照样能用；`notes.json` 要按新格式重写成 `cards.json`。

## 开发

<details>
<summary><b>单独使用脚本</b></summary>

```bash
K=skills
node $K/article-fetch/scripts/fetch.mjs "https://x.com/…/status/…"               # → article2media-out/<slug>/article.md
node $K/video-transcript/scripts/transcribe.mjs "https://www.bilibili.com/video/BV…"
node $K/article-rewrite/scripts/check.mjs <slug>/content.json                   # 只校验改写稿（--x text 检查 X 稿）
node $K/article-rewrite/scripts/illustrate.mjs <slug>/content.json              # AI 插画
node $K/long-image/scripts/long.mjs <slug>/content.json --theme quiet           # 手机长图；--list 列出主题
node $K/long-image/scripts/long.mjs <slug>/content.json --x                     # X 分屏版；--x text 文字版
node $K/long-image/scripts/guide.mjs <slug>                                     # 图解手册；--look 换样式，--openers 列出开场
node $K/knowledge-cards/scripts/cards.mjs --types                               # 列出卡型、外观和小图
node $K/knowledge-cards/scripts/cards.mjs <slug> --check                        # 只检查 cards.json
node $K/knowledge-cards/scripts/cards.mjs <slug> --look marker --ratio 4:5      # 出图
node $K/article2media/scripts/batch.mjs init links.txt --name 本周 --spec "long,x,cards:3:4"
node $K/article2media/scripts/batch.mjs next 本周                               # 下一条该做什么
node $K/article2media/scripts/batch.mjs checklist <slug 目录或批次名>            # 发布清单 publish.md
node $K/article2media/scripts/stats.mjs add <slug 目录> --platform x --views 1.2万 --likes 300 --saves 620
node $K/article2media/scripts/stats.mjs report                                  # 发布数据报告
node $K/article2media/scripts/fonts.mjs                                         # 下载主题字体（--list / --clean / --mirror）
```

</details>

<details>
<summary><b>测试</b></summary>

```bash
node tests/run-all.mjs                          # 全部检查，几组同时跑
node tests/run-all.mjs --quick                  # 不跑主题矩阵
node tests/run-all.mjs --only cards-1,long      # 只跑其中几组
node tests/visual.mjs                           # 和 tests/baseline/ 逐像素对比（需要本地字体）
node tests/eval-score.mjs <目录> --ref <目录>    # 换模型回归（流程见 tests/model-eval.md）
node tests/theme-sheet.mjs                      # 重新生成 docs/themes.jpg
node tests/showcase.mjs                         # 重新生成 docs/ 里的 showcase、openers、notes、cards、guide 五张图
claude plugin validate .
```

</details>

开发约定见 [`CLAUDE.md`](CLAUDE.md)，版本历史见 [`CHANGELOG.md`](CHANGELOG.md)。

## English

**article2media** is a set of open-source Claude Code / Codex skills (also a Claude Code plugin) that turns one article or video into Chinese knowledge images people save and share. Three outputs:

- **Phone long image**: 1080 px single column with charts and data panels, in 13 themes.
- **Illustrated manual** (a kind of long image): a numbered set of 940 × 4096 sheets, one topic each, with a flow diagram, steps, tables and lines to copy.
- **X long image**: `--x` cuts the phone pages between blocks into 1080-wide strips at most 2048 px tall, so X never downsizes them; `--x text` is a text-first piece with quotes checked word for word against the article.
- **Knowledge cards**: by default, a page of handwritten **lecture notes** — highlighter, margin remarks, hand-drawn figures and sticky notes, with one pen colour for each voice (source, key point, own words, example, question). Or 16 structured card types chosen by the structure of the knowledge (steps, comparison, checklist, lookup table, decision tree, matrix, formula, template, …). Looks: pen on notebook paper, marker, chalkboard, and print for structured cards; four ratios. Every card names the passage it is based on, and the passage is checked against the source.

Inputs are X posts and threads, web pages, WeChat articles, Markdown, and videos (Douyin, YouTube, Bilibili, local media, subtitles). Batch queue, publish checklist and local publish stats included. Zero npm dependencies: Node.js 22 and Chrome. Version 3.0 removed the WeChat layout, narrated video, translation, whiteboard, comic and verbatim layouts; they remain in [v2.5.0](https://github.com/threerocks/article2media/tree/v2.5.0).

## 致谢

- **主题灵感**：aps 主题库、lanshu-html-ppt-templates 的版式手法，以及 Canva、Pinterest Predicts、小红书的趋势报告。只借鉴思路，CSS 全部重新编写。
- **工具与服务**：Whisper（mlx-whisper）、yt-dlp、FxTwitter、r.jina.ai、defuddle。
- **繁简转换**：字表取自 [OpenCC](https://github.com/BYVoid/OpenCC)（Apache License 2.0）。
- **随包字体**：悠哉字体、霞鹜漫黑（SIL OFL 1.1，许可证在 [`card-fonts`](skills/article2media/engine/assets/card-fonts)）。
- **主题字体**：思源宋体与思源黑体、站酷系列、霞鹜文楷、京华老宋体、得意黑、缝合像素、龙藏体。

## 许可

代码采用 [MIT](LICENSE) 许可。`skills/article-rewrite/examples/` 和 `docs/` 里的长图示例整理自公开文章，版权归原作者，只用于测试和演示。
