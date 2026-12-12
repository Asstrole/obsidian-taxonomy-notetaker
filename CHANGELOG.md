# Changelog

## 1.0.1 — 2026-12-12

- Shortened `manifest.json` description under Obsidian's 250-character Community Plugin limit (`191` chars).
- Removed all `!important` overrides and `text-decoration-thickness` from `styles.css` (using high-specificity selectors and `border-bottom`) to pass Obsidian CSS Lint with zero warnings.

## 1.0.0 — 2026-12-12

- Initial standalone release of **Taxonomy Note-Taker for Obsidian** (desktop & mobile compatible, zero Zotero dependency, automatic ZotFlow child-note highlight compatibility).
- 3-mode floating selection palette (`[A]` Text Color · `[🖍]` Background Highlight · `[U]` Colored Underline) with optional shortcut digits (`1..9`), Soft Gray swatch, embedded `Aa` Text Formatting dropdown, `🔤` Large Headword (no forced underline), `🧹` Clear, and `🔊` 5-tier Studio Audio Pronunciation (US/UK accent).
- Keyboard shortcuts (`Alt+1..9`, `Alt+Shift+8`, `Alt+Shift+5`, `Alt+0`), Command Palette commands for all 9 highlights and 9 colored underlines, and organized right-click submenus.
- Full Settings tab with editable 10-slot palette (hex, name, semantic meaning), dynamic highlight/underline/soft-prose CSS generation, highlight format selector (`Auto` / `<mark>` / Zotero `<span>`), and 1-click Palette JSON Export / Import.
