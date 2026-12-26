---
title: "article2media：把一篇文章，做成读者愿意收藏和转发的图"
description: "article2media 是开源的 Claude Code / Codex Skill：给一个文章或视频链接，做成手机长图、X 长图、知识卡片和图文海报。字用真字体排，内容和原文逐条核对。"
author: "LeiLiu"
tags: [article2media, Claude Code, Codex, Skill, 手机长图, 知识卡片, 图文海报, X 长图, 视频转文字, 开源]
date: 2026-12-26
---

# article2media：把一篇文章，做成读者愿意收藏和转发的图

> 适用版本 3.3。介绍 1.6 的旧文在 [v2.5.0](https://github.com/threerocks/article2media/blob/v2.5.0/docs/introducing-article2media.md)。

一篇好文章写完，难的是让更多人读到它。链接很少有人点开，一张能看懂的图更容易被存下来、转出去。

article2media 是一个开源的 Claude Code / Codex Skill。给它一个链接，它读懂文章，再做成图。

![一篇文章，做成手机长图、图解手册、知识卡片和图文海报](https://raw.githubusercontent.com/threerocks/article2media/main/docs/hero.jpg)

## 四种图，四种用处

| 图 | 读者拿它做什么 |
|---|---|
| **手机长图** | 不点链接，在手机上读完整篇。教程可以做成**图解手册**，一套带编号的竖图 |
| **X 长图** | 在 X 上点开就清楚。X 会压缩太高的图，所以按它的尺寸切好再发 |
| **知识卡片** | 存下来，以后查。默认是手写的课堂笔记，也有清单、流程、对比等 16 种结构卡 |
| **图文海报** | 一眼看懂一件事，转给朋友。锐评榜、数据故事、年历、照片海报等 14 种 |

原文可以是 X 长文、网页、公众号文章或本地 Markdown，也可以是抖音、YouTube、B 站的视频。视频会先转成逐字稿。

## 它和“让 AI 画张图”有什么不同

**字不是画出来的。** 图里所有文字都用真字体排版，再截图。不会有错字和乱码，也随时能改。

**先读懂，再排版。** Claude 负责理解和写作：挑哪些内容，每节配什么图。排版、截图和检查交给脚本。所以换一套样式不用重写内容。

**和原文核对。** 卡片、手册和海报的每一张都附原文依据，脚本逐字比对。原文没有的数字会提示。

**先检查再交付。** 文字溢出、元素重叠、字太小、颜色看不清，脚本都会查出来。

有些内容是 Claude 代写或归纳的，比如课堂笔记里的“自己的理解”、海报里的排名。发布前请看一遍。

## 一路上的取舍

**从七种产出减到三种，再加一种。** 2.x 能做公众号排版、口播视频、白板和漫画，样样都有，样样都要维护。3.0 只留下会被收藏和转发的图，其余全部去掉。3.3 加了图文海报，因为它回答的是同一个问题：读者为什么要转。

**一个“回”字。** 有一款标题字体很好看，检查也全部通过，可成品里每个“回”字都是一个黑块：字体文件本身是坏的。从那以后，新字体都要先试几个字，改了版式也一定打开图看。机器检查必须有，人眼也省不掉。

**不套模板。** 早期的卡片共用一个框，换换颜色就是另一种。看多了很单调。现在每种卡型、每种海报都有自己的版面：对比把页面切成两半，金句就是一张海报。

**把“感觉不对”变成规则。** “太散”“太单调”“看不清”都是有用的反馈。能量的就写进检查，比如对比度、手机上的最小字号；不能量的写进指南。这样它不会在下一版里又出现。

## 现在做不到的

- 默认出中文图，英文原文会改写成中文。
- 本地语音识别要用 Apple 芯片的 Mac。别的电脑只能处理有字幕的视频。
- 有的 YouTube 和抖音视频要登录才能取，这时把视频存到本地，再交给它。
- X 的内容靠 FxTwitter 读取。它不可用时，要手动粘贴正文。

## 开始用

需要 Node 22 以上和 Chrome。

```bash
claude plugin marketplace add threerocks/article2media
claude plugin install article2media@article2media
```

打开 Claude Code，输入 `/article2media`，后面跟一个文章链接。Codex 的装法和更多用法见 [README](https://github.com/threerocks/article2media#readme)。

项目以 MIT 许可开源：[github.com/threerocks/article2media](https://github.com/threerocks/article2media)。
