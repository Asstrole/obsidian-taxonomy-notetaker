<div align="center">

<img src="docs/aporia-atelier-pill.svg" width="308" alt="Aporia Atelier">
<br>
<img src="docs/aporia-atelier-orb.svg" width="140" alt="Aporia Atelier Emblem (Beta)">
<br>
<img src="docs/release-date-badge.svg" height="26" alt="Public Beta · Zotero 7–11 &amp; Obsidian">

<h1>Taxonomy Note-Taker</h1>

<img src="docs/layer-badge.svg" height="26" alt="L1 · CODING">

<p><strong>Layer 1 · Semantic Coding Suite Plugin for Aporia Atelier</strong><br>
<sub>Obsidian (Desktop &amp; Mobile) · <code>v1.16.12</code> · Local-First · Verbatim-Grounded · Companion: <a href="https://github.com/Asstrole/zotero-taxonomy-notetaker">Zotero 7–11 Edition</a></sub></p>

<p><sub><a href="https://github.com/Asstrole/obsidian-taxonomy-zotero-sync">L0 · Zotero Desk</a> · <a href="https://github.com/Asstrole/zotero-library-sentinel">L0 · Sentinel</a> · <strong>L1 · Note-Taker</strong> · <a href="https://github.com/Asstrole/obsidian-qualitative-studio">L1.5 · Qualitative</a> · <a href="https://github.com/Asstrole/obsidian-taxonomy-triage">L2 · Triage</a> · <a href="https://github.com/Asstrole/obsidian-taxonomy-constellation">L3 · Constellation</a> · <a href="https://github.com/Asstrole/obsidian-evidence-loom">L3.5 · Loom</a> · <a href="https://github.com/Asstrole/obsidian-citation-provenance">L4 · Provenance</a> · <a href="https://github.com/Asstrole/obsidian-atelier-organon">L5 · Organon</a> · <a href="https://github.com/Asstrole/obsidian-vault-fleet-sync">Fleet Sync</a> · <a href="https://github.com/Asstrole/aporia-atelier-mcp">MCP</a></sub></p>

<p><sub><strong>Jump to:</strong> <a href="#whats-new-in-v11612">What's New</a> · <a href="#installation">Install</a> · <a href="#try-everything-in-60-seconds-zero-downloads-required">60s Demo &amp; Quick Start</a> · <a href="#features">Features</a> · <a href="#network--privacy-disclosure">Privacy &amp; Security</a> · <a href="TESTING.md">Testing &amp; Status</a> · <a href="#citing-in-academic-work-apa-7th--bibtex">Cite (APA 7)</a> · <a href="CHANGELOG.md">Changelog</a></sub></p>

</div>

<!-- AA_BETA_CALLOUTS_START -->
<table>
  <tr>
    <td width="86" align="center" valign="middle"><img src="docs/bento-beta-alert.svg" width="72" alt="Beta Alert"></td>
    <td valign="middle"><strong>ALERT:</strong> This software is in <strong>Public Beta</strong>. Core workflows are feature-complete and heavily tested, though rough edges may remain: back up your vault and Zotero library first, and press <code>F4</code> (<strong>Organon Suite Doctor</strong>) or use the built-in reporting tools to file PII-scrubbed feedback effortlessly.</td>
  </tr>
  <tr>
    <td width="86" align="center" valign="middle"><img src="docs/bento-suite-install.svg" width="72" alt="Suite Quick Install"></td>
    <td valign="middle"><strong>NOTE:</strong> Bootstrap <strong>Vault Fleet Sync</strong> or <strong>Taxonomy Triage</strong> via <strong>BRAT</strong> (or a GitHub Release <code>.xpi</code> / <code>.zip</code>), then copy companion BRAT slugs in 1 click (or download Zotero <code>.xpi</code> releases) from <strong>Vault Fleet Sync</strong> or <strong>Taxonomy Triage&#39;s Command Center (Cockpit Tab)</strong>. Suggestions and feedback are encouraged for future updates.</td>
  </tr>
</table>
<!-- AA_BETA_CALLOUTS_END -->

Keyboard-first **semantic text colors, background highlights, and colored underlines** (`Alt+1..9`, `Alt+R` repeat, `Alt+Shift+R` Sticky Format Painter), a **customizable 3-mode floating selection palette** (`[A]` Text · `[🖍]` Highlight · `[U]` Colored Underline, where you can show or hide any color swatch, mode button, or tool button for a compact bar) with an embedded **`Aa` text-formatting menu** and **5-tier studio audio pronunciation (`🔊`)**, an **in-app 60-Second Zero-Download Live Playground (`🧪`)**, a **Unified Aporia Atelier Suite Health Strip**, an interactive **Taxonomy Digest, Colored Visual Summary Card & 1-click Visual Book exporter (`📊` / `🎨`)** for regular notes, **[ZotLit](https://github.com/PKM-er/obsidian-zotlit)**, and **[ZotFlow](https://github.com/duanxianpi/obsidian-zotflow)** PDFs, optional **softer dark-mode default prose**, and a **customizable 10-slot semantic palette** with Codebook `.md` & JSON export/import.

Works standalone in **any** Obsidian vault (**Desktop & Mobile**, `isDesktopOnly: false`, zero hard Zotero dependency) and stays in 1-to-1 parity with **[Taxonomy Note-Taker for Zotero 7–11](https://github.com/Asstrole/zotero-taxonomy-notetaker)**.

> **Aporia Atelier Suite (Full Local-First Architecture):**
> - **L0 · [Zotero Desk](https://github.com/Asstrole/obsidian-taxonomy-zotero-sync) (`v1.18.15`) & [Library Sentinel](https://github.com/Asstrole/zotero-library-sentinel) (`v1.3.14`):** Native 3-pane Zotero 7–11 Local HTTP API library browser, Living Frontier snowballing & Multi-Reference Bibliography Chaser, in-tab PDF reader with exact-coordinate deep links, WYSIWYG Zotero notes, Visual Import Template Studio, and right-sidebar Hygiene Sentinel.
> - **L1 · [Taxonomy Note-Taker for Zotero 7–11](https://github.com/Asstrole/zotero-taxonomy-notetaker) (`v1.16.11`):** Identical semantic palette, `#subcode` chips, dockable edge rail, Nested Tag Tree Explorer, 2-way Obsidian ↔ Zotero color paste, and colored summary notes inside Zotero Desktop.
> - **L1.5 · [Qualitative Studio for Obsidian](https://github.com/Asstrole/obsidian-qualitative-studio) (`v1.3.12`) & [for Zotero 7–11](https://github.com/Asstrole/zotero-qualitative-studio) (`v1.0.7`):** Plain-Markdown & Zotero CAQDAS indexing Note-Taker `<mark>` & `#subcode` chips with playable 24s audio waveform demo, draggable Bento co-occurrence/saturation grids, IRB Shield, and bidirectional REFI-QDA `.qdpx`.
> - **L2 · [Taxonomy Triage for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-triage) (`v1.33.12`) & [for Zotero](https://github.com/Asstrole/zotero-taxonomy-triage) (`v1.32.12`):** Verbatim-grounded multimodal AI & `$0.00` offline highlighter, Aporia Atelier Command Center + 6-Bay Package & Share Console, Research Radar V2, FSRS-4.5 + native Anki `.apkg` export, and 4-topology Visual Books.
> - **L3–L5 · [Taxonomy Constellation](https://github.com/Asstrole/obsidian-taxonomy-constellation) (`v1.12.13` / [Zotero](https://github.com/Asstrole/zotero-taxonomy-constellation) `v1.6.12`), [Evidence Loom](https://github.com/Asstrole/obsidian-evidence-loom) (`v1.4.12` / [Zotero](https://github.com/Asstrole/zotero-evidence-loom) `v1.0.7`), [Citation Provenance](https://github.com/Asstrole/obsidian-citation-provenance) (`v1.7.12` / [Zotero](https://github.com/Asstrole/zotero-citation-provenance) `v1.1.12`), [Atelier Organon](https://github.com/Asstrole/obsidian-atelier-organon) (`v1.0.12` / [Zotero](https://github.com/Asstrole/zotero-atelier-organon) `v1.1.11`), [Vault Fleet Sync](https://github.com/Asstrole/obsidian-vault-fleet-sync) (`v2.0.12`) & [Aporia Atelier MCP](https://github.com/Asstrole/aporia-atelier-mcp) (`v1.2.0`):** Cross-corpus synthesis & 5-Lens Synthesis Matrix, zero-CLI `.docx` manuscript compilation & R&R Studio, Ambient Gutter verbatim auditing, multi-model AI workbench, encrypted multi-vault sync, and 33 MCP tools · 6 resources.

![Floating swatch bar preview](docs/preview.svg)

![Live WCAG 2.1 AA/AAA Contrast Auditor, 4-Tab Interactive WCAG Guide & Aporia Atelier Research Pipeline Navigator](docs/wcag-auditor-and-pipeline.gif)

![Layer 1 Power-Ups: Hierarchical Subcode Chips, Dockable Vertical Edge Rail, Batch Recolor & WCAG 2.1 Auditor](docs/notetaker-sprint4-powerups.svg)

![Aporia Atelier Architecture & Unified Suite Health Strip](docs/suite-architecture-onboarding.svg)

---

### What's New in v1.16.12

- **Slim Avionics Sidebar Accordion Infrastructure & Illuminated Channel Tabs:** Synced the `9`-way single-line sidebar accordion rack (`pipeline-guide-ui.js` & `APORIA_UNIFIED_HEADER_CSS`), content-aware bounded sidebar height rebalancing, dynamic `.status-bar` bottom clearance, and illuminated `.aa-underline-tab.is-active` channel keys across dialogs and `[?]` Visual Studio Guides.
- **VS-Code-Style Native Top-Tab Click-to-Fold (`aporia-ui-prefs.json`):** Clicking an already-selected native Obsidian sidebar tab icon folds that pane down to its `40px` icon bar (also accessible from the sidebar header context menu) to reclaim vertical screen space for suite instruments.

### What's New in v1.16.11

- **Unified `[Ⓐ]` Orb Menu Routing Across Floating Toolbar & Edge Rail + Avionics `TaxonomyDigestModal` (`820px`):** Wired Note-Taker's floating selection Orb (with upward-flip clearance near bottom viewport edges), docked Vertical Edge Rail Orb, and header seals directly to the **`L0 → L5 Suite & Active Study`** menu (`Shift+Click` → Command Center), widened `TaxonomyDigestModal` to `820px` with wrapped title/subtitle masthead, rectangular LED slot filter keys, Dual-Open **`[Open Note | ⧉]`** pop-out clusters, and wrapped footer actions.
- **`100%` Wayland Zero-`<select>` Avionics Selectors, Atomic `.tmp`/`.bak` Atelier Cart Persistence & Upgraded `[?]` Studio Guides:** Replaced all native HTML `<select>` dropdowns in Note-Taker dialogs and Settings with custom Dark/Light Avionics selectors (featuring Modal `Escape`-key popover isolation), added crash-safe `.tmp`/`.bak` cross-session `[🛒]` Atelier Cart persistence, synced the `41`-module in-suite Organon Component Picker, and refreshed in-suite `[?]` Visual Studio Guides.

### What's New in v1.16.0

- **Live WCAG 2.1 AA/AAA Contrast Auditor + 4-Tab Interactive Help Guide:** Inspect Dark/Light text & highlight contrast ratios for all 9 slots, click **`Fix Dark`** / **`Fix Light`** for hue-preserving AA compliance, and click the purple **`?`** button inside the auditor for a 4-tab visual guide (*Contrast Ratios · Colorblindness · How to Fix · Standards*).
- **Interactive `L0–L5` Research Pipeline Stage Navigator Pill:** Click the `L1 · CODING` stage pill in any dialog or settings header to open the interactive **Aporia Atelier Research Pipeline Guide** with stage-by-stage walkthrough tabs, live plugin status, and 1-click **Guide** / **Open** launchers across all 18 repositories.
- **`📜 L1 Study Chronicle` Tracking, Wrong-File Codebook Guards & `F4` Suite Doctor:** Records `L1 · CODING` active palette configuration, `#subcode` depth, and WCAG audit health into the Study Chronicle (`L0 → L5`), blocks binary/wrong-schema files during palette import with destination hints, and binds **`F4` Organon Suite Doctor + Privacy Capture Cart**.
- **Stable Hover Re-Slot Bridge & 2-Way Obsidian ↔ Zotero Color Paste:** Added an invisible mouse hover bridge between existing highlights and the floating recolor/re-slot popover so moving your pointer never prematurely dismisses the bar, alongside `convertObsidianMarkdownToZoteroHtml` (`cmp -s` with Zotero Note-Taker `v1.16.0`).

### What's New in v1.15.0

- **Sprint 4 & Wave A Branded Dialog Unification:** Upgraded `renderTntModalHeader` and Settings headers to pair the full `Aporia Atelier` pill banner with the Organon-sized (`28×28` button / `24px` vector emblem) clickable top-right corner seal.
- **Standalone Aporia Fallback:** Clicking any Aporia Atelier emblem opens the Aporia Atelier Command Center when installed, or falls back cleanly to the built-in Taxonomy Note-Taker Quick-Start Guide (`taxonomy-notetaker:taxonomy-quick-start-guide`).
- **Hierarchical `#subcode` Chips, Edge Rail, Preview-First Batch Recolor & WCAG 2.1 AA Contrast Auditor:** Shared `notetaker-core.js` byte-identical (`cmp -s`) with Zotero Desktop Note-Taker `v1.15.0`.

## Try Everything in 60 Seconds (Zero Downloads Required)

Click **`🧪 Try 60-Second Live Playground`** inside **Settings → Taxonomy Note-Taker** (or **`? Quick Start`**, or run Command Palette → **`Taxonomy: 🧪 Try 60-Second Live Playground (CC-BY Sandbox Note)`**):

1. Creates and opens `_Taxonomy_Playground/60-Second Aporia Atelier Playground.md`, a self-contained CC-BY 4.0 sandbox note pre-loaded with 3 short academic paragraphs and inline step-by-step callouts.
2. **10s (Manual Coding):** Highlight any sentence in *Section 1* to test the floating 3-mode bar or press `Alt+6` (Methods), `Alt+4` (Findings), or `Alt+7` (Knowledge Gaps).
3. **25s (AI Semantic Zing):** Select *Section 2* (`≥ 60` characters) to test the below-selection **`✨ Zing`** strip when Taxonomy Triage is installed.
4. **40s (Summary Card & Visual Book):** *Section 3* is pre-coded out of the box. Click **`📊`** on the floating bar (or run **`Taxonomy: 🖼️ Insert Visual Taxonomy Summary Card (Compact SVG)`**) to insert an instant SVG Visual Summary Card or `[!tnt-1..9]` callout boxes with **zero API key**.
5. **55s (Scholar Easter Egg · *Epoché!*):** Press **`Alt+Shift+E`** (or rapid-click the **`✨`** sparkle button 5 times) to trigger a 1.5s prismatic shimmer and permanently unlock the 4 museum-grade **Atelier Visual Book & Mural Themes** (*1890s Blueprint Cyanotype*, *Illuminated Manuscript Parchment*, *Swiss Bauhaus Grid*, and *Obsidian Synthwave*) across Aporia Atelier!

---

## Features

| Feature | What it does |
|---|---|
| **Hierarchical `#subcode` Chips & Reading-View Post-Processor (`v1.15.0`)** | Pair macro color slots (`1..9`) with up to 6-level inductive sub-codes (e.g., `#theory/authenticity/adjuvant` or `theory::phenomenology`). Click `#` on the floating palette or vertical edge rail (or run **Insert Hierarchical `#subcode` Chip**) to browse your live vault sub-code tree, auto-wrap selected text, and render high-contrast WCAG AAA chips in Reading View — indexed automatically by **Qualitative Studio** and **Aporia Atelier MCP**. |
| **Dockable Collapsible Vertical Edge Rail (`v1.15.0`)** | Switch seamlessly between **Floating above selection**, **Left Vertical Edge Rail**, and **Right Vertical Edge Rail** (`Cycle Palette Dock Mode`). Dynamically pads the editor scroller gutter so docked rails never overlap prose, and collapses to a slim pin rail in 1 click. |
| **Preview-First Note / Folder / Vault Batch Recolor (`v1.15.0`)** | Safely recolor or strip semantic text colors, highlights, colored underlines, and `#subcode` chips across the current note, folder, or entire vault. Strictly skips YAML frontmatter, fenced code blocks, and inline code, and keeps **Apply Changes** locked until a dry-run preview completes. |
| **Live WCAG 2.1 AA/AAA Contrast Auditor (`v1.15.0`)** | Audits every active slot's text color and alpha-blended highlight background against both Dark and Light themes, displaying live contrast ratios (`AA`, `AA+`, `AAA`) and hue-preserving 1-click **Auto-Fix** suggestions. |
| **Unified Suite Health Strip & 1-Click Cross-Suite Palette Sync (`v1.15.0`)** | Passive header strip in Settings shows live companion status across all 9 Obsidian Aporia Atelier plugins (`Zotero Desk`, `Note-Taker`, `Qualitative Studio`, `Taxonomy Triage`, `Constellation`, `Evidence Loom`, `Citation Provenance`, `Atelier Organon`, `Vault Fleet Sync`), shared BYOK / Local Ollama provider awareness, **`🔄 Sync Palette Across Suite`**, **`? Quick Start`**, and **`🧪 Try 60-Second Live Playground`**. |
| **Customizable Truncated Floating Palette (`[A][🖍][U]`) & Cursor Trigger (`Alt+P` / `Ctrl+Shift+Click`)** | Select 2+ characters, or invoke directly at your cursor with **zero text selected** via **`Alt+P`** or **`Ctrl+Shift+Click`** (toggleable in Settings), to reveal a sleek floating pill. Switch in 1 click (or `Alt+M`) between **Text Color** (`<span style="color: …">`), **Background Highlight** (`<mark class="hl-…">` or Zotero-native `<span style="background-color: #hex80">`), and **Colored Underline** (`<u style="text-decoration-color: …">`). Per-slot **Show** checkmarks let you hide unused colors (`1..9` + Soft Gray), hide individual modes (`[A]`, `[🖍]`, `[U]`), or toggle every tool button (`Aa`, `🔤`, `🧹`, `📊`, `🔊`), automatically collapsing the mode switcher when only 1 mode is enabled. |
| **1-Click `📊 Insert Taxonomy Card` (On-the-Fly SVG Image & Markdown)** | Click **`📊`** right on the floating selection palette (or editor right-click / Command Palette) to open a frosted-glass popover with a live **`🌙 Dark` / `☀️ Light`** toggle and 4 instant non-destructive insertions: **🖼️ Visual Summary Card (Compact SVG image)** grouped by your active custom taxonomy colors, **📝 Visual Summary Boxes (`[!tnt-1..9]`)**, **🎨 Compact Color Key Card (SVG image)**, or **📋 Color Key Table (Markdown)**. Works 100% offline on Desktop & Mobile (`isDesktopOnly: false`). |
| **Cross-App Copy for Zotero (Preserves Colors)** | Right-click any selection or note → **`📋 Copy Selection / Note for Zotero (Keep Colors)`** to write Zotero 7–11 ProseMirror-native `text/html` to the clipboard so pasting into Zotero preserves 100% of highlights, text colors, and colored underlines (paired with **`📋 Copy for Obsidian (Keep Colors)`** inside Zotero Note-Taker). |
| **Keyboard Shortcuts (`Alt+1..9`, `Alt+R`, `Alt+Shift+R`, `Alt+Shift+E`)** | Instant semantic text colors (`Alt+1`–`Alt+9`), explicit soft gray (`Alt+Shift+8`), large headword (`Alt+Shift+5`, no forced underline), **repeat last applied style (`Alt+R`)**, **Sticky Format Painter (`Alt+Shift+R`)** to continuously paint selections on `mouseup` until `Escape`, cycle mode (`Alt+M`), clear highlight only (`Alt+Shift+0`), clear all (`Alt+0`), and *Epoché!* Atelier theme unlock (`Alt+Shift+E`). |
| **Taxonomy Digest, Keyboard Nav, Summary Boxes & Visual Book Export (`📊` / `🎨`)** | Extract & filter color-coded passages from notes **or** PDF annotations (ZotLit, ZotFlow, or Zotero 7–11 Local API fallback) using **keyboard-only navigation** (`j`/`k` move, `1..9` toggle slot filters, `0` reset, `Enter` jump, `c` copy quote+link, `/` search). Insert **Colored Summary Callout Boxes** (`[!tnt-1]`…`[!tnt-9]`) with **true-color exact-hex circular dots** (`<span style="color: #HEX;">●</span>` + `.tnt-dot-glyph` white contrast), or click **🎨 Export as Visual Book** (hands off seamlessly to **[Taxonomy Triage `1.26.1+`](https://github.com/Asstrole/obsidian-taxonomy-triage)** for Excalidraw, PDF, 16:9 Seminar Slide Decks & Atelier themes, or generates a clean built-in Excalidraw Bento canvas standalone). |
| **ZotLit & ZotFlow Seamless Integration** | Zero hard dependencies. Adds passive right-click actions in ZotLit's Library View (`zotlit:item-menu`) and Annotation View (`zotlit:annotation-menu`), reads ZotFlow IndexedDB PDF annotations read-only, falls back to Zotero 7–11's Local HTTP API (`localhost:23119`) when ZotFlow isn't installed, and emits Zotero-native highlight markup automatically inside ZotFlow child-note tabs. |
| **Embedded `Aa` Formatting Menu & Curated / Per-Note `🔤 Note Font`** | Bold, Italic, Underline, Strikethrough, Sub/Superscript, Inline Code, Headings 1–3, Paragraph, Bulleted List, To-do List (`- [ ]`), Numbered List, Block Quote, Clear Formatting, plus a **`🔤 Note Font ▸`** flyout (also in editor right-click & Settings) for non-destructive **All Notes** or **This Note** font switching across 11 curated fonts + custom CSS stacks (with opt-in Google Fonts fallback). |
| **5-Tier Studio Audio Pronunciation (`🔊`)** | Click `🔊` in the floating palette, right-click menu, or **Reading View selection pill** (Google Dictionary Studio MP3 → Oxford MP3 → Free Dictionary API → Google Neural TTS → offline `speechSynthesis`, US/UK accent selectable). |
| **Multi-Profile Palette Presets, Editable 10-Slot Palette & Shareable Codebook (`.md`)** | Switch instantly between 4 built-in named presets (**Full 9-Slot**, **Minimal 4-Slot**, **Qualitative Coding**, **Peer Review**) or save/delete your own custom named presets, all portable inside your shareable Codebook `.md` JSON. Customize every slot's **Show** checkmark, hex color, name, and semantic meaning in Settings with live dynamic CSS and universal **true-color circular dots** (`<span style="color: #HEX;">●</span>`). Includes **📄 Save / Copy Shareable Taxonomy Codebook (`.md`)**, **Palette JSON Export**, and universal **`📂 Import Shared Taxonomy (.md / Pack / JSON)…`**. |
| **Below-Selection AI "Zing" Strip & Human-in-the-Loop Promotion Controls *(Optional, with Taxonomy Triage ≥ 1.10.0)*** | Zero hard dependency & zero API keys stored here: when **[Taxonomy Triage `1.10.0+`](https://github.com/Asstrole/obsidian-taxonomy-triage)** is also installed, selecting a sentence or paragraph (`≥ 60` chars) floats a frosted-glass **AI Zing strip** *below* your selection plus a **Live Style Sample Card** rendered in your custom palette colors. Hovering or right-clicking any `data-tnt-ai="1"` AI span exposes 1-click **`✓ Promote to Manual`** (strips AI tag while keeping the highlight), **`🎨 Re-Slot`**, or **`× Dismiss`** alongside surgical **`🧹 AI`** clearing that never touches manual highlights. |
| **Optional Soft Dark-Mode Prose** | Softer dark-mode default prose (`#B0B4BC`, opt-in) so Pure White (`Alt+9`) stands out crisply without editing your Markdown files. |

![Aporia Atelier Interactive L0–L5 Research Pipeline Guide](docs/pipeline-stage-guide.png)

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

### 3. Truncating the Floating Palette & Syncing Across Aporia Atelier
1. Prefer 3–4 highlight colors or a minimal bar? Uncheck unused slots in the **Show** column of **Settings → Semantic color palette**, and toggle any mode (`[A]`, `[🖍]`, `[U]`) or tool (`Aa`, `🔤`, `🧹`, `📊`, `🔊`) under **Floating selection palette**.
2. Click **`🔄 Sync Palette Across Suite`** in the Settings Suite Health Strip to propagate your live 9-slot palette immediately to **Taxonomy Triage** and **Taxonomy Constellation**.
3. Click **📄 Save Codebook (.md)** (or **📋 Copy Codebook (.md)** / **Copy JSON**) to export a human-readable & reloadable Markdown Codebook (`tnt-palette-v1`), and import it into **[Taxonomy Note-Taker for Zotero 7–11](https://github.com/Asstrole/zotero-taxonomy-notetaker)** via **📂 Import (.md / Pack / JSON)…**.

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

## Citing in Academic Work (APA 7th & BibTeX)

Machine-readable citation metadata is available in [`CITATION.cff`](CITATION.cff) (used by GitHub's *Cite this repository* sidebar), and offline test scope plus Public Beta limitations are documented in [`TESTING.md`](TESTING.md).

**APA 7th Edition (§10.10 Computer Software):**
> Aporia Atelier. (2026). *Taxonomy Note-Taker for Obsidian* (Version 1.16.12) [Computer software]. https://github.com/Asstrole/obsidian-taxonomy-notetaker

**BibTeX:**
```bibtex
@software{aporia_atelier_obsidian_taxonomy_notetaker_2026,
  author  = {{Aporia Atelier}},
  title   = {Taxonomy Note-Taker for Obsidian},
  version = {1.16.12},
  year    = {2026},
  url     = {https://github.com/Asstrole/obsidian-taxonomy-notetaker},
  license = {MIT}
}
```

**Sample Methods-Section Transparency Note (adapt as needed):**
> Literature organization and quote-to-source verification were conducted locally using *Taxonomy Note-Taker for Obsidian* (Aporia Atelier, 2026). Direct quotations and page locators were verified deterministically against local source documents prior to manuscript compilation. *(If optional LLM features were used, specify the model/provider and note that model outputs were checked against deterministic text-layer matching and researcher review; if offline mode was used, note that zero external LLM or cloud requests were executed.)*

## License

[MIT](LICENSE)
