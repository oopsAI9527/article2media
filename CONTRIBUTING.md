# 参与开发

欢迎报问题、提想法、发 PR。小修直接发 PR；要加新的类型或改版式，先开一个 issue 说说读者拿到这张图做什么。

## 跑起来

需要 Node 22 以上和 Chrome，没有 npm 依赖。

```bash
git clone https://github.com/threerocks/article2media
cd article2media
bash scripts/install.sh                          # 检查环境，不下载东西
node skills/article2media/scripts/fonts.mjs      # 下载字体，约 80 MB，出图更快更稳
node tests/run-all.mjs --quick                   # 自测
```

在这个目录里打开 Claude Code，用的就是你改过的版本。

## 代码在哪

所有代码、版式和主题都在 `skills/article2media/engine/`。别的 skill 只有说明文档和一个很薄的入口脚本。结构和约定写在 [CLAUDE.md](CLAUDE.md)。

## 常见的改动

- **新主题**：在 `engine/themes/` 加一个 CSS 文件，在 `catalog.json` 登记，再跑 `node tests/run-all.mjs --themes <名字>`。
- **新海报类型**：要改的地方列在 CLAUDE.md 的 Posters 一条。
- **修问题**：补一条会失败的测试，再修。

## 提交前

1. 自测全部通过。推送后 GitHub 会在 Ubuntu、Windows 和 macOS 上再跑一遍。
2. 改了版式或主题，打开出的图看一遍。检查脚本看不出丑。
3. 给用户看的文字用简体中文，代码注释用英文。
4. 不加 npm 依赖，出图时不下载东西。

3.0 去掉的形式（公众号排版、口播视频、翻译、白板、漫画）不再加回来，它们在 [v2.5.0](https://github.com/threerocks/article2media/tree/v2.5.0)。
