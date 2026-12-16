# Changelog

## 0.2.3 — 2026-12-16

- Keep focus in the editor when the selection menu opens. Typing closes the menu immediately and lets Obsidian handle input such as `==`.
- Close the menu on Escape, cursor movement or window blur. Choose marks with the mouse.

## 0.2.2 — 2026-12-15

- Keep settings fields aligned with dedicated CSS classes and standard grid spacing.
- Add a reproducible build and automated release verification with GitHub artifact attestations.

## 0.2.1 — 2026-12-15

- Simplified bilingual settings controls and aligned rule fields.
- Added source, editing and reading previews with theme-aware highlight colors.
- Fixed character-by-character wrapping in the editing preview.
- Guard against stale selections, invalid rules and writes after switching notes or closing windows.
- Handle multiline marks, toggle complete pairs, and keep ordinary highlights on older hosts.
- Support pop-out windows, coalesce saves, allow undoing the last deletion and render supported reading samples with Obsidian.
- Dismiss the selection menu when typing, composing, pasting, cutting, deleting or editing via a shortcut or plugin command.
- Change existing highlight colors without nesting delimiters, including multiple spans and multiline selections with hidden outer delimiters.

## 0.2.0 — 2026-12-15

- Follow Obsidian’s language for settings and built-in menu labels. Chinese locales use Simplified Chinese. Other locales use English.
- Preserve previously saved labels and all custom delimiters.

## 0.1.0 — 2026-12-15

- Added a native selection menu with small-text and green-dot highlight rules.
- Added a two-pane rule editor with live examples, reordering and local persistence.
- Added desktop installation instructions and packaging checks.
