# Selection Mark Menu

[简体中文](README.zh-CN.md) · [Changelog](CHANGELOG.md) · [Development](docs/development.md)

Select text with the mouse in Obsidian’s main desktop window. Release the left button to open a vertical menu beside the pointer. Choose a rule to wrap the selection, or press Esc to dismiss it. The interface is in Chinese.

| Menu item | Result |
| --- | --- |
| 小字 | `<small>example</small>` |
| 🟢 高亮 | `==🟢example==` |

## Install

Requires Obsidian desktop 1.5.0 or later. Copy `main.js`, `manifest.json`, `styles.css` and `LICENSE` into `.obsidian/plugins/selection-mark-menu/` in your vault, or extract the packaged ZIP into `.obsidian/plugins/`. Reload Obsidian and enable **Selection Mark Menu** under Community plugins. Keep your existing `data.json` when updating.

## Configure

Choose a rule in the left preview. Edit the label, prefix and suffix on the right. The example shows the literal text that will be written. Changes save automatically. A blank name or two empty delimiters hide a rule. Reapplying a rule nests the markup. Use the editor’s Undo command to revert a change.

Works in Live Preview and Source mode. Reading view, whitespace-only selections and multiple selections are excluded.

## Privacy

Rules are saved locally in the plugin’s `data.json`. The plugin sends no network requests, collects no analytics and does not store selected text separately.

## License

Copyright © 2026 Chartreuse310. [GNU GPL version 3 only](LICENSE) (`GPL-3.0-only`). Provided without warranty.
