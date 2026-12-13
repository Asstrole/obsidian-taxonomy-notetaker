<h1><img src="docs/icon.svg" width="38" align="absmiddle" alt="Taxonomy Note-Taker icon"> Taxonomy Note-Taker for Obsidian</h1>

Keyboard-first **semantic text colors, background highlights, and colored underlines** (`Alt+1..9`), a **3-mode floating selection palette** (`[A]` Text · `[🖍]` Highlight · `[U]` Colored Underline) with an embedded **`Aa` text-formatting menu** and **5-tier studio audio pronunciation (`🔊`)**, optional **softer dark-mode default prose**, and a **customizable 10-slot semantic palette** with JSON export/import.

Works standalone in **any** Obsidian vault (desktop & mobile, zero Zotero dependency) — and automatically adapts highlight syntax when editing [ZotFlow](https://github.com/duanxianpi/obsidian-zotflow) child notes for lossless round-trip sync with **[Taxonomy Note-Taker for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-notetaker)**.

> **Using Zotero 7 too?** Pair with **[Taxonomy Note-Taker for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-notetaker)** and **[ZotLit + ZotFlow Bridge](https://github.com/Asstrole/obsidian-zotlit-zotflow-bridge)** for an identical cross-app note-taking palette.

![Floating swatch bar preview](docs/preview.svg)

---

## Features

| Feature | What it does |
|---|---|
| **3-Mode Floating Palette (`[A][🖍][U]`)** | Select 2+ characters to reveal a sleek floating pill. Switch in 1 click (or `Alt+M`) between **Text Color** (`<span style="color: …">`), **Background Highlight** (`<mark class="hl-…">` or Zotero-native `<span style="background-color: #hex80">`), and **Colored Underline** (`<u style="text-decoration-color: …">`). All 3 layers compose independently without overwriting each other. |
| **Keyboard Shortcuts (`Alt+1..9`, `Alt+R`)** | Instant semantic text colors (`Alt+1`–`Alt+9`), explicit soft gray (`Alt+Shift+8`), large headword (`Alt+Shift+5`, without forced underline), **repeat last applied style (`Alt+R`)**, cycle mode (`Alt+M`), clear highlight only (`Alt+Shift+0`), and clear all (`Alt+0`). |
| **Taxonomy Digest & Colored Summary Boxes (`📊`)** | Run **Taxonomy: 📊 Extract & Filter Coded Passages (Note / PDF)** (or right-click anywhere in a note) to filter color-coded text, highlights, colored underlines, or ZotFlow PDF annotations by live semantic category, jump to line or PDF annotation, copy grouped Markdown, or insert **Visual-Book-style Colored Summary Callout Boxes** (`[!tnt-1]`…`[!tnt-9]`, `[!tnt-soft]`, `[!tnt-custom]`) with preserved `zotero://` / `obsidian://zotflow` `(p. X)` back-links. |
| **Embedded `Aa` Text Formatting Menu** | Format selections without reaching for toolbars: Bold, Italic, Underline, Strikethrough, Subscript, Superscript, Inline Code, Headings 1–3, Paragraph, Bulleted List, To-do List (`- [ ]`), Numbered List, Block Quote, and Clear Formatting. |
| **5-Tier Studio Audio Pronunciation (`🔊`)** | Click `🔊` in the floating palette, right-click menu, or **Reading View selection pill** to hear words or phrases pronounced via Google Dictionary Studio MP3 → Oxford MP3 → Free Dictionary API → Google Neural TTS → offline `speechSynthesis` (US/UK accent selectable). |
| **Fully Editable 10-Slot Palette & Legend** | Customize every slot's hex color, name, and semantic meaning in **Settings → Taxonomy Note-Taker** (with dynamic `<mark>` highlight CSS, 1-click JSON Export / Import directly compatible with Zotero 7, and an **Insert Semantic Palette Legend Table** command). |
| **Optional Soft Dark-Mode Prose** | Enable softer default dark-mode prose (`#B0B4BC`, configurable) so Pure White (`Alt+9`) stands out cleanly without modifying your Markdown files. |
| **Clean Right-Click Submenus** | Organized `🎨 Taxonomy Text Color`, `🖍️ Taxonomy Highlight`, `🖊️ Taxonomy Colored Underline`, `🔤 Large Headword`, `🧹 Clear`, and `🔊 Pronounce` right-click items. |
| **Automatic ZotFlow Compatibility** | Zero hard dependency on Zotero. If editing inside a ZotFlow child-note tab, Auto highlight mode emits native Zotero `<span style="background-color: #hex80">` markup automatically; if ZotFlow's IndexedDB is present, the Digest modal also reads color-coded PDF annotations directly from ZotFlow PDF Reader tabs or `zotero-key` literature notes. |

### Default Palette (All Editable in Settings)

| Shortcut | Color | Hex | Default Meaning |
|---|---|---|---|
| `Alt+1` | Yellow | `#FFD400` | Noteworthy, Emphasis, Important, Directives |
| `Alt+2` | Orange | `#F19837` | Questions, Ethics, Conflict, Doubt, Ambiguity, Speculation |
| `Alt+3` | Red | `#FF6666` | Reserved, Consequential Emphasis, Imperatives |
| `Alt+4` | Green | `#5FB236` | Results, Findings, Assertions, Outcomes, Effects |
| `Alt+5` | Blue | `#2EA8E5` | Framework, Theories, Concepts, Variables, Terms |
| `Alt+6` | Deep Violet | `#9956BE` | Purpose, Methods, Procedures, Research Questions, Hypotheses |
| `Alt+7` | Bright Magenta | `#E56EEE` | Knowledge Gaps, Further Research |
| `Alt+8` | Slate Gray | `#7E8386` | Manavelins, Literature Abstracts, Archival Context |
| `Alt+9` | Pure White | `#FFFFFF` | Crisp White Standout Emphasis |
| `Alt+Shift+8` | Default Soft Gray | `#B0B4BC` | Explicit Soft Gray |
| `Alt+Shift+5` | Large Headword | `#2EA8E5` | Large colored headword (`<span class="onenote-headword-lg">`, no forced underline) |
| `Alt+0` | — | — | Clear color, highlight, and colored underline |

---

## Installation

### Option A — Install via BRAT (1-Click Auto-Updates)
1. Install **[BRAT](https://obsidian.md/plugins?id=obsidian42-brat)** from Obsidian's Community Plugins browser.
2. Open **Settings → BRAT → Add Beta plugin** and enter:
   ```text
   Asstrole/obsidian-taxonomy-notetaker
   ```
3. Enable **Taxonomy Note-Taker** under **Settings → Community plugins**.

### Option B — Manual Release Install
1. Download `main.js`, `manifest.json`, and `styles.css` from the [Latest Release](https://github.com/Asstrole/obsidian-taxonomy-notetaker/releases/latest).
2. Place all three files into `<YourVault>/.obsidian/plugins/taxonomy-notetaker/` and enable **Taxonomy Note-Taker** in Obsidian.

---

## License

[MIT](LICENSE)
