# Selection Mark Menu

[简体中文](README.zh-CN.md) · [Changelog](CHANGELOG.md) · [Development](docs/development.md)

Select text with the mouse in Obsidian’s main desktop window. Release the left button to open a vertical menu beside the pointer. Choose a rule to wrap the selection, or press Esc to dismiss it. Settings and built-in labels follow Obsidian’s language. Chinese locales use Simplified Chinese and other locales use English. Custom labels, labels saved before 0.2.0, prefixes and suffixes stay as entered.

## Example menu for reading research papers

The plugin starts with two rules (Small Text and 🟢 Highlight). Rename those rules and add three more to create this English menu. Use blue for a topic to explore and red for a claim you question.

| Menu label | Prefix | Suffix | Example output |
| --- | --- | --- | --- |
| 🤏 Small Text | `<small>` | `</small>` | `<small>See Appendix A.</small>` |
| 🟣 Opinion | `==🟣` | `==` | `==🟣The sample is too small.==` |
| 🟢 Information | `==🟢` | `==` | `==🟢The study included 24 people.==` |
| 🔵 Explore Further | `==🔵` | `==` | `==🔵How were participants recruited?==` |
| 🔴 Doubt | `==🔴` | `==` | `==🔴Can we generalize these findings?==` |

## Install

Requires Obsidian desktop 1.5.0 or later. Copy `main.js`, `manifest.json`, `styles.css` and `LICENSE` into `.obsidian/plugins/selection-mark-menu/` in your vault, or extract the packaged ZIP into `.obsidian/plugins/`. Reload Obsidian and enable **Selection Mark Menu** under Community plugins. Keep your existing `data.json` when updating.

Native highlight colors require [Obsidian 1.14.0](https://obsidian.md/changelog/2026-09-02-desktop-v1.14.0/) or later. Earlier versions keep the emoji in a regular highlight. Common inline marks wrap each nonblank line separately, preserving indentation and blank lines. Custom block wrappers surround the full selection.

## Configure

Choose a rule in the left preview. Edit the label, prefix and suffix on the right. Source Mode shows the exact text written to the note. Editing Mode shows the formatting with visible delimiters. Reading Mode hides recognized delimiters. These examples approximate common inline styles such as highlights and small text. Unsupported syntax stays visible. Changes save automatically. A blank name or two empty delimiters hide a rule. Reapplying a rule nests the markup. Use the editor’s Undo command to revert a change.

Works in Live Preview and Source mode. Reading view, whitespace-only selections and multiple selections are excluded.

## Privacy

Rules are saved locally in the plugin’s `data.json`. The plugin sends no network requests, collects no analytics and does not store selected text separately.

## License

Copyright © 2026 Chartreuse310. [GNU GPL version 3 only](LICENSE) (`GPL-3.0-only`). Provided without warranty.
