# Selection Mark Menu · 划词标注

[English](README.md) · [更新记录](CHANGELOG.md) · [开发说明](docs/development.md)

在 Obsidian 桌面端主窗口选中文字，松开鼠标左键，即可在指针旁的纵向菜单中选择标注。按 Esc 关闭菜单，按 Ctrl+Z 或 Cmd+Z 撤销编辑。

## 英文菜单范例 · 论文阅读

将默认的「小字」和「🟢 高亮」改成下表第一、第三项，再添加其余三项并调整顺序。蓝色标出想进一步了解的问题，红色标出对论证的疑惑。

| 英文菜单名 | 前缀 | 后缀 | 写入示例 |
| --- | --- | --- | --- |
| 🤏 Small Text | `<small>` | `</small>` | `<small>See Appendix A.</small>` |
| 🟣 Opinion | `==🟣` | `==` | `==🟣The sample is too small.==` |
| 🟢 Information | `==🟢` | `==` | `==🟢The study included 24 people.==` |
| 🔵 Explore Further | `==🔵` | `==` | `==🔵How were participants recruited?==` |
| 🔴 Doubt | `==🔴` | `==` | `==🔴Can we generalize these findings?==` |

## 安装与更新

适用于 Obsidian 桌面版 1.5.0 及以上版本。将安装包解压至笔记库的 `.obsidian/plugins/`，确保 `selection-mark-menu/` 下直接包含 `main.js`、`manifest.json`、`styles.css` 和 `LICENSE`。也可从源码目录手动复制这四个文件。重新加载 Obsidian，在第三方插件中启用 Selection Mark Menu。更新时保留原有的 `data.json`。

## 自定义标注

左侧预览菜单可选择、添加和排序标注。右侧修改名称、前缀与后缀，示例会实时显示写入笔记的原文。设置自动保存。名称留空或前后缀同时留空时隐藏该项。重复应用会嵌套标记。

支持实时预览和源码编辑模式。阅读模式、纯空白选区和多选区不触发菜单。

## 隐私与许可

规则保存在插件目录的 `data.json`。插件不联网、不收集统计数据，也不另存选中文本。

版权所有 © 2026 Chartreuse310。采用 [GNU GPL 第 3 版](LICENSE)（仅此版本，`GPL-3.0-only`），不提供担保。
