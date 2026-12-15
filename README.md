# Selection Mark Menu

[简体中文](README.zh-CN.md) · [Changelog](CHANGELOG.md) · [Development](docs/development.md)

Select text with the mouse in the main window or a pop-out window on desktop. Release the left button to open a vertical menu beside the pointer. Choose a rule to wrap the selection, or press Esc to dismiss it. Settings and built-in labels follow Obsidian’s language. Chinese locales use Simplified Chinese and other locales use English. Custom labels, labels saved before 0.2.0, prefixes and suffixes stay as entered.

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

Requires Obsidian desktop 1.5.0 or later. From the [latest release](https://github.com/Chartreuse310/obsidian-selection-mark-menu/releases/latest), copy `main.js`, `manifest.json`, `styles.css` and `LICENSE` into `.obsidian/plugins/selection-mark-menu/` in your vault, or extract the packaged ZIP into `.obsidian/plugins/`. Reload Obsidian and enable **Selection Mark Menu** under Community plugins. Keep your existing `data.json` when updating.

Native highlight colors require [Obsidian 1.14.0](https://obsidian.md/changelog/2026-09-02-desktop-v1.14.0/) or later. Earlier versions keep the emoji in a regular highlight. Common inline marks wrap each nonblank line separately, preserving indentation and blank lines. Custom block wrappers surround the full selection.

## Configure

Choose a rule in the left preview. Edit the label, prefix and suffix on the right. Source Mode shows the exact text written to the note. Editing Mode shows the formatting with visible delimiters. Reading Mode hides recognized delimiters. Reading Mode uses Obsidian’s renderer for supported inline examples. Editing Mode is an approximation. Unknown syntax is shown as text. Changes save automatically. A blank name or two empty delimiters hide a rule. Select the full marked text, including its delimiters, and choose the same rule to remove an unambiguous pair. Choosing a different highlight color replaces the existing color. If every nonblank line contains highlights and all match the chosen color, applying it again removes them. Separate highlights on a line keep the text between them intact. Unmarked lines receive the selected color. One-sided rules always insert text. Use the editor’s Undo command to revert a change.

In Live Preview, you can select from the first character of one highlight through the last character of another, even across lines. The plugin includes hidden outer delimiters automatically. If a selection cuts through a highlighted word or leaves part of a highlighted span outside the selection, the plugin skips the edit.

Works in Live Preview and Source mode. Reading view, whitespace-only selections and multiple selections are excluded.

Settings changes are saved together after a short pause. **Undo Delete** restores the most recently deleted rule for eight seconds while settings stay open. If loading fails, back up and check data.json before re-enabling the plugin. An omitted prefix or suffix is treated as empty.

## Privacy

Rules are saved locally in the plugin’s `data.json`. The plugin sends no network requests, collects no analytics and does not store selected text separately.

## License

Copyright © 2026 Chartreuse310. [GNU GPL version 3 only](LICENSE) (`GPL-3.0-only`). Provided without warranty.
