---
title: Selection Mark Menu
aliases: [划词标注菜单]
description: 桌面版 Obsidian 划词标注插件
topics: [Obsidian]
created: 2026-12-15T12:26
updated: 2026-12-15T12:26
---

将压缩包解压至笔记库的 .obsidian/plugins/ 下，确保 selection-mark-menu 文件夹直接包含 main.js、manifest.json 和 styles.css。重启 Obsidian，在第三方插件中启用 Selection Mark Menu。

在主窗口的实时预览或源码编辑模式用鼠标选中文字，松开左键后点击小字或绿点高亮。Esc 取消，Ctrl+Z 撤销。设置左侧点击菜单项，右侧编辑名称、前后缀并查看写入示例。左侧可调整顺序。重复应用会嵌套。阅读模式、多选区和纯空白选区不触发。

无需构建。在项目目录运行 node test.cjs 进行模拟测试。


