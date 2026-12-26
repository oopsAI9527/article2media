# article2media

把一篇文章或一条视频，做成读者愿意收藏和转发的中文图。用在 Claude Code 或 Codex 里，给一个链接就行。

[![版本](https://img.shields.io/github/v/release/threerocks/article2media?label=%E7%89%88%E6%9C%AC&color=1c1c1a)](https://github.com/threerocks/article2media/releases) [![自测](https://github.com/threerocks/article2media/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/threerocks/article2media/actions/workflows/test.yml) [![许可](https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF-MIT-1c1c1a)](LICENSE) ![Node 22+](https://img.shields.io/badge/Node-22%2B-1c1c1a)

[示例](#示例) · [安装](#安装) · [使用](#使用) · [常见问题](#常见问题) · [更新记录](CHANGELOG.md) · [English](#english)

![一篇文章，做成手机长图、图解手册、知识卡片和图文海报](docs/hero.jpg)

## 示例

### 手机长图

整篇文章，一栏读完，不用放大。每节配图表，13 套主题。

![手机长图的 13 套主题](docs/themes.jpg)

想做成教程，就用**图解手册**：一套带编号的竖图，每张讲一个主题，5 套样式。

![图解手册的 5 套样式](docs/guide.jpg)

长图和手册的第一屏，按内容从 8 种开场里选。

![第一屏的 8 种开场](docs/openers.jpg)

### X 长图

按 X 的图片尺寸出图，上传后不会被缩小。分屏版内容和手机长图一样全；文字版以文字为主，在时间线里直接读。

![X 长图的分屏版，和文字版的 5 种排法](docs/x.jpg)

### 知识卡片

只挑读者以后用得上的内容，一张卡回答一个问题。默认是手写的课堂笔记。

![课堂笔记样子的知识卡片](docs/notes.jpg)

也可以做成结构卡：清单、流程、对比、速查表等 16 种，4 种外观。

![16 种结构卡和 4 种外观](docs/cards.jpg)

### 图文海报

一张图讲完一件事，14 种，每种单独设计，各有 3 套配色。

其中的照片海报用你的照片或 AI 生成的无字底图：先圈出不能挡的地方，再把字放到最大，还能出三版对照着选。

![14 种图文海报](docs/posters.jpg)

## 安装

**1. 准备环境**

| 需要 | 什么时候用 |
|---|---|
| Node 22 以上、Chrome 或 Chromium | 必需 |
| ffmpeg | 处理视频、出 X 长图 |
| yt-dlp | 读取 YouTube、B 站视频 |
| mlx-whisper（Apple 芯片的 Mac） | 视频没有字幕时，在本机识别语音 |

Mac、Windows、Linux 都能用。

**2. 安装插件**

Claude Code，在终端里运行：

```bash
claude plugin marketplace add threerocks/article2media
claude plugin install article2media@article2media
```

Codex，或者不想装插件：

```bash
npx skills add threerocks/article2media -g -a claude-code -a codex -y
```

**3. 试一次**

打开 Claude Code，输入 `/article2media`，后面跟一个文章链接。在 Codex 里用 `$article2media`。

## 使用

在链接后面写你要什么。不写就出手机长图。

| 你想要 | 这样说 | 适合发到 |
|---|---|---|
| 手机长图 | `/article2media <链接>` | 微信、朋友圈、微博 |
| 图解手册 | `/article2media <链接> 图解手册` | X、公众号 |
| X 长图 | `/article2media <链接> 发 X` | X |
| 课堂笔记 | `/article2media <链接> 知识卡片` | 小红书、X |
| 结构卡 | `/article2media <链接> 做成速查表` | 小红书、X、Instagram |
| 图文海报 | `/article2media <链接> 做一张锐评榜` | 小红书、X |

- **原文**：X 长文和线程、网页、公众号文章、本地 Markdown；抖音、YouTube、B 站和本地视频。
- **样式**：默认按内容挑。想自己定，就说示例图里的名字，例如“用暮色主题”“黑板外观”。换样式不用重写内容。
- **批量**：把链接写进 `links.txt`，每行一个，再说 `/article2media links.txt 批量出长图`。做完附一份发布清单。
- **产出**：在当前目录的 `article2media-out/<文章名>/`。卡片、海报和手册附发帖文案。

## 内容可靠吗

- **字是真字体排的**，不是 AI 画的，不会糊成乱码。
- **和原文核对**：卡片、手册和海报的每一张都附原文依据，脚本逐字比对；原文没有的数字会提示。
- **先检查再交付**：文字溢出、元素重叠、和原文对不上，都会报错。

有些内容由 Claude 代写或归纳，发布前请看一遍：课堂笔记里的“自己的理解”和疑问，手册里的流程图，海报里的排名、分类和改稿旁批。

## 常见问题

**怎么更新？** 依次运行下面两行，再重启 Claude Code：

```bash
claude plugin marketplace update article2media
claude plugin update article2media@article2media
```

用 `npx skills` 装的，重新运行一次安装命令。

**在 Codex 里出不了图？** Codex 默认不允许启动 Chrome，出图时要放行。

**能印上自己的名字吗？** 可以。告诉 Claude 你的品牌名或 @账号，它会存下来，以后每次都用。

**以前的公众号排版、口播视频、翻译、白板和漫画呢？** 3.0 去掉了。还要用，请装 [v2.5.0](https://github.com/threerocks/article2media/tree/v2.5.0)。

## English

Claude Code / Codex skills that turn an article or video into Chinese images people save and share: phone long images, illustrated manuals, X long images, knowledge cards and single-idea posters. Needs Node.js 22 and Chrome, with no npm dependencies. Install with the commands above, then run `/article2media <url>`.

## 致谢与许可

代码采用 [MIT](LICENSE) 许可，参与开发见 [CONTRIBUTING.md](CONTRIBUTING.md)。

用到了 Whisper（mlx-whisper）、yt-dlp、FxTwitter、r.jina.ai 和 defuddle；繁简字表取自 [OpenCC](https://github.com/BYVoid/OpenCC)（Apache 2.0）；随包字体是悠哉字体和霞鹜漫黑（[SIL OFL 1.1](skills/article2media/engine/assets/card-fonts)）；主题参考了 aps 主题库和 lanshu-html-ppt-templates 的版式思路，CSS 全部重新编写。

示例图里的长图内容整理自公开文章，版权归原作者，只用于演示。
