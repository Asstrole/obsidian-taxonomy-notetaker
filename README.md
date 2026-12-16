<h1><img src="docs/icon.svg" width="38" align="absmiddle" alt="Taxonomy Note-Taker icon"> Taxonomy Note-Taker for Obsidian (<code>v1.10.0</code>)</h1>

Keyboard-first **semantic text colors, background highlights, and colored underlines** (`Alt+1..9`, `Alt+R` repeat, `Alt+Shift+R` Sticky Format Painter), a **customizable 3-mode floating selection palette** (`[A]` Text · `[🖍]` Highlight · `[U]` Colored Underline, where you can show or hide any color swatch, mode button, or tool button for a compact bar) with an embedded **`Aa` text-formatting menu** and **5-tier studio audio pronunciation (`🔊`)**, an **in-app 60-Second Zero-Download Live Playground (`🧪`)**, a **Unified Researcher Suite Health Strip**, an interactive **Taxonomy Digest, Colored Visual Summary Card & 1-click Visual Book exporter (`📊` / `🎨`)** for regular notes, **[ZotLit](https://github.com/PKM-er/obsidian-zotlit)**, and **[ZotFlow](https://github.com/duanxianpi/obsidian-zotflow)** PDFs, optional **softer dark-mode default prose**, and a **customizable 10-slot semantic palette** with Codebook `.md` & JSON export/import.

Works standalone in **any** Obsidian vault (**Desktop & Mobile**, `isDesktopOnly: false`, zero hard Zotero dependency) and stays in 1-to-1 parity with **[Taxonomy Note-Taker for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-notetaker)**.

> **Asstrole Researcher Suite (4-Layer Local-First Architecture):**
> - **Layer 0 · [ZotLit + ZotFlow Bridge](https://github.com/Asstrole/obsidian-zotlit-zotflow-bridge):** Unified ZotLit + ZotFlow split-pane reader, 2-way PDF-to-note drag/paste, and inline citation popovers.
> - **Layer 1 · [Taxonomy Note-Taker for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-notetaker):** Identical semantic palette, note fonts (`F`), colored summary notes, 60-Second Live Playground, and 1-click Obsidian launch inside Zotero Desktop.
> - **Layer 2 · [Taxonomy PDF Triage for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-triage) & [for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-triage):** Optional verbatim-grounded AI first-pass PDF & Markdown highlighter, 5 Discipline Methodology Packs, and 4-topology Visual Book + 16:9 Seminar Slide Deck generator (`v1.10.0`).
> - **Layer 3 · [Taxonomy Constellation for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-constellation):** 100% offline cross-corpus Louvain clusters, Swanson A-B-C structural-hole bridges, Gap-to-Finding matchmaker, Track A Objective-Guided vs. Track B Epoché synthesis, and 5-Zone Panoramic Murals (`v1.1.0`).

![Floating swatch bar preview](docs/preview.svg)

![Researcher Suite 4-Layer Architecture & Unified Suite Health Strip](docs/suite-architecture-onboarding.svg)

---

## Try Everything in 60 Seconds (Zero Downloads Required)

Click **`🧪 Try 60-Second Live Playground`** inside **Settings → Taxonomy Note-Taker** (or **`? Quick Start`**, or run Command Palette → **`Taxonomy: 🧪 Launch 60-Second Live Playground`**):

1. Creates and opens `_Taxonomy_Playground/60-Second Researcher Suite Playground.md`, a self-contained CC-BY 4.0 sandbox note pre-loaded with 3 short academic paragraphs and inline step-by-step callouts.
2. **10s (Manual Coding):** Highlight any sentence in *Section 1* to test the floating 3-mode bar or press `Alt+6` (Methods), `Alt+4` (Findings), or `Alt+7` (Knowledge Gaps).
3. **25s (AI Semantic Zing):** Select *Section 2* (`≥ 60` characters) to test the below-selection **`✨ Zing`** strip when Taxonomy PDF Triage is installed.
4. **40s (Summary Card & Visual Book):** *Section 3* is pre-coded out of the box. Click **`📊`** on the floating bar (or run **`Taxonomy: 📊 Insert Taxonomy Card`**) to insert an instant SVG Visual Summary Card or `[!tnt-1..9]` callout boxes with **zero API key**.
5. **55s (Scholar Easter Egg · *Epoché!*):** Press **`Alt+Shift+E`** (or rapid-click the **`✨`** sparkle button 5 times) to trigger a 1.5s prismatic shimmer and permanently unlock the 4 museum-grade **Atelier Visual Book & Mural Themes** (*1890s Blueprint Cyanotype*, *Illuminated Manuscript Parchment*, *Swiss Bauhaus Grid*, and *Obsidian Synthwave*) across the Researcher Suite!

---

## Features

| Feature | What it does |
|---|---|
| **Unified Suite Health Strip & 1-Click Cross-Suite Palette Sync (`v1.10.0`)** | Passive header strip in Settings shows live companion status (`🟢/⚪ Bridge · Note-Taker · PDF Triage · Constellation`), active shared BYOK / Local Ollama provider awareness, **`🔄 Sync Palette Across Suite`** (pushes your live 9-slot palette to PDF Triage and Constellation in 1 click), **`? Quick Start`**, and **`🧪 Try 60-Second Live Playground`**. |
| **Customizable Truncated Floating Palette (`[A][🖍][U]`) & Cursor Trigger (`Alt+P` / `Ctrl+Shift+Click`)** | Select 2+ characters, or invoke directly at your cursor with **zero text selected** via **`Alt+P`** or **`Ctrl+Shift+Click`** (toggleable in Settings), to reveal a sleek floating pill. Switch in 1 click (or `Alt+M`) between **Text Color** (`<span style="color: …">`), **Background Highlight** (`<mark class="hl-…">` or Zotero-native `<span style="background-color: #hex80">`), and **Colored Underline** (`<u style="text-decoration-color: …">`). Per-slot **Show** checkmarks let you hide unused colors (`1..9` + Soft Gray), hide individual modes (`[A]`, `[🖍]`, `[U]`), or toggle every tool button (`Aa`, `🔤`, `🧹`, `📊`, `🔊`), automatically collapsing the mode switcher when only 1 mode is enabled. |
| **1-Click `📊 Insert Taxonomy Card` (On-the-Fly SVG Image & Markdown)** | Click **`📊`** right on the floating selection palette (or editor right-click / Command Palette) to open a frosted-glass popover with a live **`🌙 Dark` / `☀️ Light`** toggle and 4 instant non-destructive insertions: **🖼️ Visual Summary Card (Compact SVG image)** grouped by your active custom taxonomy colors, **📝 Visual Summary Boxes (`[!tnt-1..9]`)**, **🎨 Compact Color Key Card (SVG image)**, or **📋 Color Key Table (Markdown)**. Works 100% offline on Desktop & Mobile (`isDesktopOnly: false`). |
| **Cross-App Copy for Zotero (Preserves Colors)** | Right-click any selection or note → **`📋 Copy Selection / Note for Zotero (Keep Colors)`** to write Zotero 7 ProseMirror-native `text/html` to the clipboard so pasting into Zotero preserves 100% of highlights, text colors, and colored underlines (paired with **`📋 Copy for Obsidian (Keep Colors)`** inside Zotero Note-Taker). |
| **Keyboard Shortcuts (`Alt+1..9`, `Alt+R`, `Alt+Shift+R`, `Alt+Shift+E`)** | Instant semantic text colors (`Alt+1`–`Alt+9`), explicit soft gray (`Alt+Shift+8`), large headword (`Alt+Shift+5`, no forced underline), **repeat last applied style (`Alt+R`)**, **Sticky Format Painter (`Alt+Shift+R`)** to continuously paint selections on `mouseup` until `Escape`, cycle mode (`Alt+M`), clear highlight only (`Alt+Shift+0`), clear all (`Alt+0`), and *Epoché!* Atelier theme unlock (`Alt+Shift+E`). |
| **Taxonomy Digest, Keyboard Nav, Summary Boxes & Visual Book Export (`📊` / `🎨`)** | Extract & filter color-coded passages from notes **or** PDF annotations (ZotLit, ZotFlow, or Zotero 7 Local API fallback) using **keyboard-only navigation** (`j`/`k` move, `1..9` toggle slot filters, `0` reset, `Enter` jump, `c` copy quote+link, `/` search). Insert **Colored Summary Callout Boxes** (`[!tnt-1]`…`[!tnt-9]`) with **true-color exact-hex circular dots** (`<span style="color: #HEX;">●</span>` + `.tnt-dot-glyph` white contrast), or click **🎨 Export as Visual Book** (hands off seamlessly to **[Taxonomy PDF Triage `1.10.0+`](https://github.com/Asstrole/obsidian-taxonomy-triage)** for Excalidraw, PDF, 16:9 Seminar Slide Decks & Atelier themes, or generates a clean built-in Excalidraw Bento canvas standalone). |
| **ZotLit & ZotFlow Seamless Integration** | Zero hard dependencies. Adds passive right-click actions in ZotLit's Library View (`zotlit:item-menu`) and Annotation View (`zotlit:annotation-menu`), reads ZotFlow IndexedDB PDF annotations read-only, falls back to Zotero 7's Local HTTP API (`localhost:23119`) when ZotFlow isn't installed, and emits Zotero-native highlight markup automatically inside ZotFlow child-note tabs. |
| **Embedded `Aa` Formatting Menu & Curated / Per-Note `🔤 Note Font`** | Bold, Italic, Underline, Strikethrough, Sub/Superscript, Inline Code, Headings 1–3, Paragraph, Bulleted List, To-do List (`- [ ]`), Numbered List, Block Quote, Clear Formatting, plus a **`🔤 Note Font ▸`** flyout (also in editor right-click & Settings) for non-destructive **All Notes** or **This Note** font switching across 11 curated fonts + custom CSS stacks (with opt-in Google Fonts fallback). |
| **5-Tier Studio Audio Pronunciation (`🔊`)** | Click `🔊` in the floating palette, right-click menu, or **Reading View selection pill** (Google Dictionary Studio MP3 → Oxford MP3 → Free Dictionary API → Google Neural TTS → offline `speechSynthesis`, US/UK accent selectable). |
| **Multi-Profile Palette Presets, Editable 10-Slot Palette & Shareable Codebook (`.md`)** | Switch instantly between 4 built-in named presets (**Full 9-Slot**, **Minimal 4-Slot**, **Qualitative Coding**, **Peer Review**) or save/delete your own custom named presets, all portable inside your shareable Codebook `.md` JSON. Customize every slot's **Show** checkmark, hex color, name, and semantic meaning in Settings with live dynamic CSS and universal **true-color circular dots** (`<span style="color: #HEX;">●</span>`). Includes **📄 Save / Copy Shareable Taxonomy Codebook (`.md`)**, **Palette JSON Export**, and universal **`📂 Import Shared Taxonomy (.md / Pack / JSON)…`**. |
| **Below-Selection AI "Zing" Strip & Human-in-the-Loop Promotion Controls *(Optional, with Taxonomy PDF Triage ≥ 1.10.0)*** | Zero hard dependency & zero API keys stored here: when **[Taxonomy PDF Triage `1.10.0+`](https://github.com/Asstrole/obsidian-taxonomy-triage)** is also installed, selecting a sentence or paragraph (`≥ 60` chars) floats a frosted-glass **AI Zing strip** *below* your selection plus a **Live Style Sample Card** rendered in your custom palette colors. Hovering or right-clicking any `data-tnt-ai="1"` AI span exposes 1-click **`✓ Promote to Manual`** (strips AI tag while keeping the highlight), **`🎨 Re-Slot`**, or **`× Dismiss`** alongside surgical **`🧹 AI`** clearing that never touches manual highlights. |
| **Optional Soft Dark-Mode Prose** | Softer dark-mode default prose (`#B0B4BC`, opt-in) so Pure White (`Alt+9`) stands out crisply without editing your Markdown files. |

![Taxonomy Digest Modal and Colored Summary Callout Boxes](docs/digest-modal.svg)

---

## How-To Workflows

### 1. Fast Color-Coding While Reading & Writing
- Select text and press `Alt+1`…`Alt+9` for semantic text colors, or click `[A]`, `[🖍]`, or `[U]` on the floating bar to layer text color, highlight, and colored underline independently.
- Press `Alt+R` on any new selection to repeat your previous color, highlight, or underline in one keystroke, or press `Alt+Shift+R` to arm the Sticky Format Painter until `Escape`.

### 2. Building Visual Colored Summary Boxes (`[!tnt-1..9]`) & Visual Books (`🎨`)
- **From any Markdown note or ZotFlow child note:** Open Command Palette → **Taxonomy: 📊 Extract & Filter Coded Passages (Note / PDF)** (or right-click inside the editor) → switch between **📝 Note Passages** and **📄 PDF Annotations** → click **Insert Colored Summary Boxes** or **🎨 Export as Visual Book**.
- **From ZotLit:** Right-click any paper in ZotLit's Library View (`📊 Taxonomy Digest: Extract PDF Annotations`) or select highlights in ZotLit's Annotation View → right-click → **📊 Taxonomy Digest: Extract Selected Annotations**.
- **From ZotFlow PDF Reader:** Run **Taxonomy: 📊 Extract & Filter Coded Passages** while viewing any PDF.

### 3. Truncating the Floating Palette & Syncing Across the Researcher Suite
1. Prefer 3–4 highlight colors or a minimal bar? Uncheck unused slots in the **Show** column of **Settings → Semantic color palette**, and toggle any mode (`[A]`, `[🖍]`, `[U]`) or tool (`Aa`, `🔤`, `🧹`, `📊`, `🔊`) under **Floating selection palette**.
2. Click **`🔄 Sync Palette Across Suite`** in the Settings Suite Health Strip to propagate your live 9-slot palette immediately to **Taxonomy PDF Triage** and **Taxonomy Constellation**.
3. Click **📄 Save Codebook (.md)** (or **📋 Copy Codebook (.md)** / **Copy JSON**) to export a human-readable & reloadable Markdown Codebook (`tnt-palette-v1`), and import it into **[Taxonomy Note-Taker for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-notetaker)** via **📂 Import (.md / Pack / JSON)…**.

---

## Sample Output (Colored Summary Callout Boxes)

```markdown
> [!tnt-4] <span style="color: #5FB236;">●</span> Green: Results, Findings, Assertions, Outcomes, Effects (2)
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
| `Alt+Shift+E` | *Epoché!* Unlock | - | Unlock 4 collector Atelier Visual Book & Mural themes across the Suite |
| `Alt+0` | - | - | Clear color, highlight, and colored underline |

---

## Installation

### Option A: Install via BRAT (1-Click Auto-Updates)
1. Install **[BRAT](https://obsidian.md/plugins?id=obsidian42-brat)** from Community Plugins.
2. Open **Settings → BRAT → Add Beta plugin** and enter:
   ```text
   Asstrole/obsidian-taxonomy-notetaker
   ```
3. Enable **Taxonomy Note-Taker** under **Settings → Community plugins**.

### Option B: Manual Release Install
1. Download `main.js`, `manifest.json`, and `styles.css` from the [Latest Release](https://github.com/Asstrole/obsidian-taxonomy-notetaker/releases/latest).
2. Place all three files into `<YourVault>/.obsidian/plugins/taxonomy-notetaker/` and enable **Taxonomy Note-Taker** in Obsidian.

---

## Network & Privacy Disclosure

All core highlighting, formatting, Digest extraction, SVG Taxonomy Card generation, 60-Second Live Playground, and Codebook sync work **100% offline** with zero analytics or telemetry. Optional network requests occur **only** for the user-initiated features below:

| Endpoint | When Used | Data Sent | How to Disable |
|---|---|---|---|
| `ssl.gstatic.com`, `lex-audio.useremarkable.com`, `api.dictionaryapi.dev`, `translate.google.com` | Only when you explicitly click **`🔊 Pronounce`** on a selected word or short phrase | Only the selected word/phrase (max 60 chars) to fetch studio pronunciation audio | Turn off **Show `🔊` audio pronunciation button** in Settings (or use offline browser `speechSynthesis`) |
| `fonts.googleapis.com` | Only when you choose a curated Google Font in **Note typography** that isn't installed locally | Standard CSS font stylesheet request (zero note content) | Toggle **Google Fonts fallback** OFF in Settings or leave Note Font on *Obsidian Default* |
| `http://127.0.0.1:23119` (Zotero Desktop Local HTTP API) | Only when running **Taxonomy Digest** on a Zotero-linked note while ZotFlow cache is unavailable | Local loopback read request only (never leaves your computer) | Only queried for notes containing Zotero metadata |

---

## License

[MIT](LICENSE)
