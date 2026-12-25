# article2media

把一篇文章或一条视频，做成读者愿意收藏和转发的中文知识图。给 Claude Code 或 Codex 一个链接就行。

![手机长图的 13 套主题](docs/themes.jpg)
![图解手册的 5 套样式](docs/guide.jpg)
![X 长图：分屏版，和文字版的 5 种排法](docs/x.jpg)
![知识卡片：课堂笔记](docs/notes.jpg)
![知识卡片：16 种结构卡和 4 种外观](docs/cards.jpg)
![图文海报：13 种](docs/posters.jpg)
![第一屏的 8 种开场](docs/openers.jpg)

## 能做什么

- **手机长图**：1080 宽的单栏长图，不用放大就能读，每节配图表。适合微信、朋友圈和微博。
- **图解手册**：一套带编号的竖图，每张讲一个主题，有流程图、步骤、表格和可以抄走的句子。适合教程、规则和工具用法。
- **X 长图**：分屏版把手机长图切成 X 不会缩小的尺寸，内容一样全；文字版另写一份以文字为主的稿子，适合在时间线里直接读。
- **知识卡片**：默认是一页手写的课堂笔记；也可以做成 16 种结构卡，例如流程、清单、速查表、决策树。适合小红书、X 和 Instagram。
- **图文海报**：一张图讲完一件事，共 13 种，例如锐评榜、数据故事、一图一理、路线图、年历。适合在小红书和 X 上让人评论、转发。

原文可以是 X 长文和线程、网页、公众号文章、本地 Markdown，也可以是抖音、YouTube、B 站或本地的视频。

## 安装

在终端里安装 Claude Code 插件：

```bash
claude plugin marketplace add threerocks/article2media
claude plugin install article2media@article2media
```

用 Codex，或者不想装插件：

```bash
npx skills add threerocks/article2media -g -a claude-code -a codex -y
```

必需 Node 22 以上和 Chrome（或 Chromium）。做视频和 X 分屏图，建议装 ffmpeg；YouTube 和 B 站视频要用 yt-dlp；没有字幕的视频要用 mlx-whisper（Apple 芯片的 Mac）。Codex 默认不允许启动 Chrome，出图时要放行。

## 使用

在 Claude Code 里输入链接，后面写你要什么：

| 输入 | 得到 |
|---|---|
| `/article2media <链接>` | 手机长图 |
| `/article2media <链接> 知识卡片` | 课堂笔记，附发帖文案 |
| `/article2media <链接> 做成速查表` | 结构卡 |
| `/article2media <链接> 图解手册` | 一套编号的竖图 |
| `/article2media <链接> 做一张锐评榜` | 图文海报，13 种都可以点名 |
| `/article2media <链接> 发 X` | 手机长图和 X 分屏版 |
| `/article2media links.txt 批量出长图` | 逐篇做完，附发布清单 |

在 Codex 里把 `/article2media` 换成 `$article2media`。图片存在当前目录的 `article2media-out/<文章名>/`。

样式不用指定，Claude 会按内容挑。想自己定，就说示例图里的名字，例如“用暮色主题”“换成图鉴样式”“黑板外观”。换样式不用重写内容。卡片还能选比例：3:4、4:5、1:1、9:16。

## 为什么可以放心发

- **字不会乱**：图上的文字都是真字体排出来的，不是 AI 画的。
- **能对上原文**：卡片、手册和海报的每一张都附原文依据，脚本逐字核对；原文没有的数字会提示。
- **先检查再交付**：文字溢出、元素重叠、原文对不上，都会报错。

有些内容是 Claude 代写或归纳的，发布前请看一遍：课堂笔记里蓝笔写的“自己的理解”、铅笔写的疑问，手册里的流程图，以及海报里的排名、分类和改稿旁批。

## 更多

- 版本历史见 [CHANGELOG](CHANGELOG.md)，参与开发见 [CLAUDE.md](CLAUDE.md)。
- 公众号排版、口播视频、翻译、白板和漫画在 3.0 去掉了，还要用请装 [v2.5.0](https://github.com/threerocks/article2media/tree/v2.5.0)。

**English**: Claude Code / Codex skills that turn an article or video into Chinese knowledge images: phone long images, illustrated manuals, X long images, knowledge cards and single-idea posters. Needs Node.js 22 and Chrome, with no npm dependencies.

## 致谢与许可

代码采用 [MIT](LICENSE) 许可。用到了 Whisper（mlx-whisper）、yt-dlp、FxTwitter、r.jina.ai 和 defuddle；繁简字表取自 [OpenCC](https://github.com/BYVoid/OpenCC)（Apache 2.0）；随包字体是悠哉字体和霞鹜漫黑（[SIL OFL 1.1](skills/article2media/engine/assets/card-fonts)）；主题参考了 aps 主题库和 lanshu-html-ppt-templates 的版式思路，CSS 全部重新编写。

示例图里的长图内容整理自公开文章，版权归原作者，只用于演示。
