<h1><img src="docs/icon.svg" width="38" align="absmiddle" alt="Taxonomy Note-Taker icon"> Taxonomy Note-Taker for Obsidian</h1>

Keyboard-first **semantic text colors, background highlights, and colored underlines** (`Alt+1..9`, `Alt+R` repeat), a **fully customizable 3-mode floating selection palette** (`[A]` Text · `[🖍]` Highlight · `[U]` Colored Underline — show or hide any individual color swatch, mode button, or tool button for a sleek truncated bar) with an embedded **`Aa` text-formatting menu** and **5-tier studio audio pronunciation (`🔊`)**, an interactive **Taxonomy Digest, Colored Visual Summary Box & 1-click Visual Book exporter (`📊` / `🎨`)** for regular notes, **[ZotLit](https://github.com/PKM-er/obsidian-zotlit)**, and **[ZotFlow](https://github.com/duanxianpi/obsidian-zotflow)** PDFs, optional **softer dark-mode default prose**, and a **customizable 10-slot semantic palette** with JSON export/import.

Works standalone in **any** Obsidian vault (**Desktop & Mobile**, `isDesktopOnly: false`, zero hard Zotero dependency) — and stays in 1-to-1 parity with **[Taxonomy Note-Taker for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-notetaker)**.

> **Companion Research Suite:**
> - **[Taxonomy Note-Taker for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-notetaker)** — identical semantic palette, note fonts (`F`), colored summary notes, and 1-click Obsidian launch inside Zotero Desktop.
> - **[Taxonomy PDF Triage for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-triage)** & **[for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-triage)** — optional verbatim-grounded AI first-pass PDF highlighter that inherits your live custom palette automatically.
> - **[ZotLit + ZotFlow Bridge](https://github.com/Asstrole/obsidian-zotlit-zotflow-bridge)** — unified ZotLit + ZotFlow split-pane reader, 2-way PDF-to-note drag/paste, and inline citation popovers.

![Floating swatch bar preview](docs/preview.svg)

---

## Features

| Feature | What it does |
|---|---|
| **Customizable Truncated Floating Palette (`[A][🖍][U]`) & Cursor Trigger (`Alt+P` / `Ctrl+Shift+Click`)** | Select 2+ characters — OR invoke directly at your cursor with **zero text selected** via **`Alt+P`** or **`Ctrl+Shift+Click`** (toggleable in Settings) — to reveal a sleek floating pill. Switch in 1 click (or `Alt+M`) between **Text Color** (`<span style="color: …">`), **Background Highlight** (`<mark class="hl-…">` or Zotero-native `<span style="background-color: #hex80">`), and **Colored Underline** (`<u style="text-decoration-color: …">`). **Include/exclude checkmarks** in Settings let you hide unused colors (`1..9` + Soft Gray), hide individual modes (`[A]`, `[🖍]`, `[U]`), or toggle every tool button (`Aa`, `🔤`, `🧹`, `📊`, `🔊`) — automatically collapsing the mode switcher when only 1 mode is enabled and omitting redundant separators. |
| **1-Click `📊 Insert Taxonomy Card` (On-the-Fly SVG Image & Markdown)** | Click **`📊`** right on the floating selection palette (or editor right-click / Command Palette) to open a frosted-glass popover with a live **`🌙 Dark` / `☀️ Light`** toggle and 4 instant non-destructive insertions: **🖼️ Visual Summary Card (Compact SVG image)** grouped by your active custom taxonomy colors, **📝 Visual Summary Boxes (`[!tnt-1..9]`)**, **🎨 Compact Color Key Card (SVG image)**, or **📋 Color Key Table (Markdown)**. Works 100% offline on Desktop & Mobile (`isDesktopOnly: false`). |
| **Cross-App Copy for Zotero (Preserves Colors)** | Right-click any selection or note → **`📋 Copy Selection / Note for Zotero (Keep Colors)`** to write Zotero 7 ProseMirror-native `text/html` to the clipboard so pasting into Zotero preserves 100% of highlights, text colors, and colored underlines (paired with **`📋 Copy for Obsidian (Keep Colors)`** inside Zotero Note-Taker). |
| **Keyboard Shortcuts (`Alt+1..9`, `Alt+R`)** | Instant semantic text colors (`Alt+1`–`Alt+9`), explicit soft gray (`Alt+Shift+8`), large headword (`Alt+Shift+5`, no forced underline), **repeat last applied style (`Alt+R`)**, cycle mode (`Alt+M`), clear highlight only (`Alt+Shift+0`), and clear all (`Alt+0`). |
| **Taxonomy Digest, Summary Boxes & Visual Book Export (`📊` / `🎨`)** | Extract & filter color-coded passages from notes **or** PDF annotations (ZotLit Library/Annotation views, ZotFlow PDF Reader, ZotFlow child notes, or Zotero 7 Local API fallback). Jump to line/annotation, insert **Visual-Book-style Colored Summary Callout Boxes** (`[!tnt-1]`…`[!tnt-9]`, `[!tnt-soft]`, `[!tnt-custom]`), or click **🎨 Export as Visual Book** (hands off seamlessly to **[Taxonomy PDF Triage `1.2.1+`](https://github.com/Asstrole/obsidian-taxonomy-triage)** for full Excalidraw + PDF + 3 topologies + Zotero linking, or generates a clean built-in Excalidraw Bento canvas standalone with zero hard dependencies). |
| **ZotLit & ZotFlow Seamless Integration** | Zero hard dependencies. Adds passive right-click actions in ZotLit's Library View (`zotlit:item-menu`) and Annotation View (`zotlit:annotation-menu`), reads ZotFlow IndexedDB PDF annotations read-only, falls back to Zotero 7's Local HTTP API (`localhost:23119`) when ZotFlow isn't installed, and emits Zotero-native highlight markup automatically inside ZotFlow child-note tabs. |
| **Embedded `Aa` Formatting Menu & Curated / Per-Note `🔤 Note Font`** | Bold, Italic, Underline, Strikethrough, Sub/Superscript, Inline Code, Headings 1–3, Paragraph, Bulleted List, To-do List (`- [ ]`), Numbered List, Block Quote, Clear Formatting, AND a **`🔤 Note Font ▸`** flyout (also in editor right-click & Settings) for non-destructive **All Notes** or **This Note** font switching across 11 curated fonts + custom CSS stacks (with opt-in Google Fonts fallback). |
| **5-Tier Studio Audio Pronunciation (`🔊`)** | Click `🔊` in the floating palette, right-click menu, or **Reading View selection pill** (Google Dictionary Studio MP3 → Oxford MP3 → Free Dictionary API → Google Neural TTS → offline `speechSynthesis`, US/UK accent selectable). |
| **Editable 10-Slot Palette, Visibility Checkmarks & Shareable Codebook (`.md`)** | Customize every slot's **Show** checkmark, hex color, name, and semantic meaning in Settings with live dynamic CSS. Unchecked slots stay hidden from the floating bar, right-click menus, and legend table (while remaining recognized in Taxonomy Digest). Includes **📄 Save / Copy Shareable Taxonomy Codebook (`.md`)**, **Palette JSON Export**, and a **universal `📂 Import Shared Taxonomy (.md / Pack / JSON)…`** modal with vault note picker & live slot preview (accepts Codebook `.md`, Full Methodology Packs / Triage Reports from `Taxonomy PDF Triage 1.6.0+`, plain Markdown legend tables, or raw JSON). |
| **Below-Selection AI "Zing" Strip & Live Style Sample *(Optional, with Taxonomy PDF Triage ≥ 1.8.0)*** | Zero hard dependency & zero API keys stored here: when **[Taxonomy PDF Triage `1.8.0+`](https://github.com/Asstrole/obsidian-taxonomy-triage)** is also installed, selecting a sentence or paragraph (`≥ 60` chars, configurable) floats a high-contrast frosted-glass **AI Zing strip** *below* your selection (Full bar, Compact `✨ AI` pill, or Off) plus an **auto-displayed Live Style Sample Card** rendered in your real custom palette colors (updates instantaneously as you cycle styles/density, pauses on hover, auto-fades after ~7s, toggleable with `👁`). Click **`✨ Zing`** to apply verbatim-verified **Layered** (Highlight + matching or **`⇄ Cross-Code`** underline), **Highlight**, **Text**, or **Underline** coding with **`Sparse` / `Balanced` / `Thorough`** density, opt-in **`🔀 Layer`** orthogonal layering over existing manual highlights (toggleable right on the Zing bar when manual highlights are selected), hover rationales (`title="[AI] …"`), 1-click **`↩ Undo`**, and surgical **`🧹 AI`** clearing that never touches manual highlights. |
| **Optional Soft Dark-Mode Prose** | Softer dark-mode default prose (`#B0B4BC`, opt-in) so Pure White (`Alt+9`) stands out crisply without editing your Markdown files. |

![Taxonomy Digest Modal and Colored Summary Callout Boxes](docs/digest-modal.svg)

---

## How-To Workflows

### 1. Fast Color-Coding While Reading & Writing
- Select text and press `Alt+1`…`Alt+9` for semantic text colors, or click `[A]`, `[🖍]`, or `[U]` on the floating bar to layer text color, highlight, and colored underline independently.
- Press `Alt+R` on any new selection to repeat your previous color, highlight, or underline in one keystroke.

### 2. Building Visual Colored Summary Boxes (`[!tnt-1..9]`) & Visual Books (`🎨`)
- **From any Markdown note or ZotFlow child note:** Open Command Palette → **Taxonomy: 📊 Extract & Filter Coded Passages (Note / PDF)** (or right-click inside the editor) → switch between **📝 Note Passages** and **📄 PDF Annotations** → click **Insert Colored Summary Boxes** or **🎨 Export as Visual Book**.
- **From ZotLit:** Right-click any paper in ZotLit's Library View (`📊 Taxonomy Digest: Extract PDF Annotations`) or select highlights in ZotLit's Annotation View → right-click → **📊 Taxonomy Digest: Extract Selected Annotations**.
- **From ZotFlow PDF Reader:** Run **Taxonomy: 📊 Extract & Filter Coded Passages** while viewing any PDF.

### 3. Truncating the Floating Palette & Syncing Between Zotero 7 and Obsidian
1. Only use 3–4 highlight colors or prefer a minimal bar? Uncheck unused slots in the **Show** column of **Settings → Semantic color palette**, and toggle any mode (`[A]`, `[🖍]`, `[U]`) or tool (`Aa`, `🔤`, `🧹`, `🔊`) under **Floating selection palette**. Leaving just one mode checked automatically selects that mode and hides the mode switcher pill.
2. Click **📄 Save Codebook (.md)** (or **📋 Copy Codebook (.md)** / **Copy JSON**) in Settings — or run **Taxonomy: 📄 Save Shareable Taxonomy Codebook (.md)** from the Command Palette — to export a human-readable & reloadable Markdown Codebook (`tnt-palette-v1`). Click **📂 Import (.md / Pack / JSON)…** in **[Taxonomy Note-Taker for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-notetaker)** or Obsidian to preview and import any shared Codebook `.md`, Full Research Methodology Pack, plain Markdown legend table, or Palette JSON across both apps and **Taxonomy PDF Triage**.

---

## Sample Output (Colored Summary Callout Boxes)

```markdown
> [!tnt-4] 🟢 Green — Results, Findings, Assertions, Outcomes, Effects (2)
> - Survey responses from 212 gardeners indicate weekly participation raised neighbor trust. *(highlight)* ([p. 101](zotero://open-pdf/library/items/PDFKEY?page=1&annotation=ANNKEY))
>   - *Note:* Primary quantitative outcome; compare with lease tenure data.
> - Cross-age mentorship occurred spontaneously in 74% of observed weekend workdays. *(highlight)* ([p. 104](zotero://open-pdf/library/items/PDFKEY?page=4&annotation=ANNKEY2))
```

---

## Default Palette (All Editable in Settings)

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
1. Install **[BRAT](https://obsidian.md/plugins?id=obsidian42-brat)** from Community Plugins.
2. Open **Settings → BRAT → Add Beta plugin** and enter:
   ```text
   Asstrole/obsidian-taxonomy-notetaker
   ```
3. Enable **Taxonomy Note-Taker** under **Settings → Community plugins**.

### Option B — Manual Release Install
1. Download `main.js`, `manifest.json`, and `styles.css` from the [Latest Release](https://github.com/Asstrole/obsidian-taxonomy-notetaker/releases/latest).
2. Place all three files into `<YourVault>/.obsidian/plugins/taxonomy-notetaker/` and enable **Taxonomy Note-Taker** in Obsidian.

---

## Network & Privacy Disclosure

All core highlighting, formatting, Digest extraction, SVG Taxonomy Card generation, and Codebook sync work **100% offline** with zero analytics or telemetry. Optional network requests occur **only** for the user-initiated features below:

| Endpoint | When Used | Data Sent | How to Disable |
|---|---|---|---|
| `ssl.gstatic.com`, `lex-audio.useremarkable.com`, `api.dictionaryapi.dev`, `translate.google.com` | Only when you explicitly click **`🔊 Pronounce`** on a selected word or short phrase | Only the selected word/phrase (max 60 chars) to fetch studio pronunciation audio | Turn off **Show `🔊` audio pronunciation button** in Settings (or use offline browser `speechSynthesis`) |
| `fonts.googleapis.com` | Only when you choose a curated Google Font in **Note typography** that isn't installed locally | Standard CSS font stylesheet request (zero note content) | Toggle **Google Fonts fallback** OFF in Settings or leave Note Font on *Obsidian Default* |
| `http://127.0.0.1:23119` (Zotero Desktop Local HTTP API) | Only when running **Taxonomy Digest** on a Zotero-linked note while ZotFlow cache is unavailable | Local loopback read request only (never leaves your computer) | Only queried for notes containing Zotero metadata |

---

## License

[MIT](LICENSE)
