# Changelog

## 1.12.0 · 2026-12-20

### Added
- **Researcher Suite Registry integration (`src/main.js`):** Registers `"taxonomy-notetaker"` (`layer: 1`) on `window.__researcherSuiteRegistry` exposing `getHealth`, `getPalette`, `applyPalette`, and `getActions`.
- **Multi-line `extractCodedPassages` (`src/main.js`):** Captures `<mark>`, colored `<span>`, and colored `<u>` highlights spanning line breaks in Digest & Visual Summary Card exports without duplicating single-line captures.
- **Obsidian 1.13+ Settings Search (`src/main.js`):** Added `getSettingDefinitions()` to `TaxonomyNotetakerSettingTab`.

### Fixed
- **AI-attributed tag unwrap (`src/main.js`):** Broadened `stripTextColorOnly`, `stripHighlightOnly`, and `stripUnderlineColorOnly` (zero regex lookbehinds) to unwrap spans/underlines carrying `data-tnt-ai="1"`, `title`, or `class` attributes without nesting duplicate tags.
- **Decorative `●` dot guard (`src/main.js`):** `scanTaxonomySpansInText()` skips decorative `<span style="color:...">●</span>` bullets and `<3`-char icons so right-click menus don't falsely offer Highlight Controls.
- **Bounded `_pronAudioCache` LRU (`src/main.js`):** Caps cached pronunciation blob URLs at 50 entries and calls `URL.revokeObjectURL()` on eviction.
- **Canonical naming:** Replaced remaining user-facing `"Taxonomy PDF Triage"` labels with **`Taxonomy Triage`** (preserving `taxonomy-pdf-triage` IDs and `tpt-*` keys) and updated fallback versions to `1.12.0`.

## 1.11.2 · 2026-12-19
- Unified 76×46 Bento SVG branding logo.

## 1.11.1 · 2026-12-18

- **🎨 Synchronized Layered Re-Slot, Native `Ctrl+Z` Undo & Manual Highlight Hover Bar (`src/main.js`, `styles.css`):**
  - **Outermost Balanced Span Resolution:** Hovering or right-clicking layered AI Zing highlights (`<mark>...<u ...>...</u></mark>`) now resolves the full outermost highlight span and updates **both** the outer highlight and inner underline together on **Re-Slot**, strips `data-tnt-ai` from all layers on **Promote**, and cleanly unwraps all nested layers on **Dismiss / Clear**.
  - **Native `Ctrl+Z` Undo:** Switched Promote, Re-Slot, Dismiss, and Clear from whole-document `editor.setValue()` to targeted CodeMirror 6 `editor.replaceRange()` edits so every hover or context-menu highlight change is immediately `Ctrl+Z` undoable without losing scroll position.
  - **Depressed `🎨 Re-Slot` Toggle & Glowing Swatch Frame:** `🎨 Re-Slot` now acts as a depressed toggle button that illuminates an outer accent border around the swatch tray (and previews on hover) to clearly signal color selection.
  - **Hover Controls on Promoted & Manual Highlights:** Hovering any existing Taxonomy highlight (even after promotion or manual `Alt+1..9` coding) now pops a compact **`🎨 Re-Slot` / `× Clear`** hover pill so you never have to re-select a sentence to recolor or clear it.

## 1.11.0 · 2026-12-18

- **Full Detached Pop-Out Window Support (Floating Palette, AI Zing Bar, Popovers & Dynamic Styles):**
  - Bound floating selection detection, `Aa` Format Menu, Font Flyout, Insert Taxonomy Card popover, AI Semantic Highlighting (`✨ Zing`) strip, Live Style Sample preview card, Reading View pronunciation pill, Human-in-the-Loop AI span hover controls, and Sticky Format Painter badge to each leaf's own `ownerDocument` & `ownerDocument.defaultView` instead of only the main Obsidian window.
  - Dynamically injects `#tnt-dynamic-styles` and curated Google Fonts into newly opened Obsidian pop-out windows (`workspace.on("window-open")`) and cleans up all listeners and style nodes cleanly on `window-close` and plugin unload.
  - Fixes the floating bar and Zing strip going missing when dragging notes (or the 60-Second Playground) into a separate Obsidian pop-out window.

## 1.10.0 · 2026-12-16

- **Unified Researcher Suite Health Strip & 1-Click Cross-Suite Palette Sync:**
  - Added a compact passive companion detector header in Settings (`Bridge · Note-Taker · PDF Triage · Constellation`) displaying live version/connection pills, shared BYOK / Local Ollama provider status, and 1-click **`🔄 Sync Palette Across Suite`** pushing your live 9-slot palette directly to `Taxonomy PDF Triage` and `Taxonomy Constellation`.
- **In-App 60-Second Zero-Download Live Playground (`🧪`) & `? Quick Start` Guide:**
  - Added **`🧪 Try 60-Second Live Playground`** in Settings, `? Quick Start`, and Command Palette (`Taxonomy: 🧪 Launch 60-Second Live Playground`) creating a self-contained CC-BY 4.0 sandbox note (`_Taxonomy_Playground/60-Second Researcher Suite Playground.md`) pre-loaded with 3 short academic paragraphs so new users can test `Alt+1..9`, `✨ Zing`, and `📊 Insert Taxonomy Card` in under 60 seconds with zero downloads.
- **Atelier Collector Themes Easter Egg (*Epoché!*):**
  - Rapid 5× click on the **`✨`** sparkle button or pressing **`Alt+Shift+E`** triggers a 1.5s prismatic shimmer and permanently unlocks the 4 collector **Atelier Visual Book & Mural Themes** (*1890s Blueprint Cyanotype*, *Illuminated Manuscript Parchment*, *Swiss Bauhaus Grid*, and *Obsidian Synthwave*) across the Researcher Suite.
- **Visual Documentation Upgrade:**
  - Added pure-vector `docs/suite-architecture-onboarding.svg` and end-to-end 60-second onboarding walkthrough to `README.md`.

## 1.9.0 — 2026-12-16

- **Universal True-Color Circular Dot Standard (Zero Flower / Mismatched Color Emojis):**
  - Replaced legacy emoji dots (including the Slot 7 Bright Magenta flower workaround) across default slots, digest outputs, legend tables, Codebooks, and vector cards with crisp **exact-hex circular dots** (`<span style="color: #HEX;">●</span>`, with `.tnt-dot-glyph` outline contrast for Pure White `#FFFFFF` on light themes, and true-color vector `<circle>` / Excalidraw `ellipse` dots in SVG/Excalidraw).
  - Kept full backwards-compatible legacy import recognition in `parseSharedTaxonomyInput` and `stripLeadingCardEmoji`, automatically upgrading older Codebooks and summaries on import, while guarding `extractCodedPassages` to ignore decorative 1-char dot spans.
- **Multi-Profile Palette Presets (Portable via Codebook `.md`):**
  - Added 4 built-in named presets (**Full 9-Slot**, **Minimal 4-Slot**, **Qualitative Coding**, **Peer Review**) plus custom user-saved named presets in Settings (`Save Current as Preset`, `Load`, `Delete`), cleanly serialized inside `tnt-palette-v1` JSON & Codebook `.md` exports.
- **Human-in-the-Loop AI Zing Span Controls (`✓ Promote`, `🎨 Re-Slot`, `× Dismiss`):**
  - Hovering or right-clicking any `data-tnt-ai="1"` AI-coded span now offers 1-click **`✓ Promote to Manual`** (strips `data-tnt-ai` & AI tooltip while keeping the highlight), **`🎨 Re-Slot`** (reassign to any active taxonomy color), or **`× Dismiss`** (cleanly unwrap while preserving exact text).
- **Keyboard-Only Digest Navigation & Sticky Format Painter (`Alt+Shift+R`):**
  - Navigate the **Taxonomy Digest Modal** completely hands-free (`j`/`k` move selection, `1..9` toggle slot filters, `0` reset, `Enter` jump to passage, `c` copy quote+link, `/` focus search).
  - Added **Sticky Format Painter (`Alt+Shift+R`)** displaying a sleek active pill badge that continuously applies your last style on `mouseup` until disarmed with `Escape` or `Alt+Shift+R`.

## 1.8.1 — 2026-12-15

- **100% Native Obsidian Dark Multi-Line Tooltips Everywhere:**
  - Replaced all remaining browser-native `title` tooltips inside **Taxonomy Digest Modal**, **Settings**, **Zing Live Style Sample Card**, **Zing Result Toast**, and the **Reading View Pronounce Pill** with Obsidian's native `aria-label` + `data-tooltip-position="top"` dark multi-line tooltip pills.

## 1.8.0 — 2026-12-15

- **Curated & Per-Note `🔤 Note Font` Switcher (Obsidian ⇄ Zotero Parity):**
  - Added a live, non-destructive **`🔤 Note Font`** typography engine supporting 11 curated scholarly & UI fonts (*Roboto Slab*, *Georgia*, *Merriweather*, *Lora*, *Source Serif 4*, *Inter*, *IBM Plex Sans*, *Noto Serif*, *Noto Sans*, *JetBrains Mono*, or *Obsidian Default*), custom CSS font stacks, optional base font size, opt-in Google Fonts fallback, and **per-note overrides** (`This Note` vs. `All Notes`).
  - Accessible directly from a new **`🔤 Note Font ▸`** flyout below `Block Quote` inside the floating bar's `Aa` formatting menu, from the editor right-click menu (**`🔤 Note Font`**), and from Settings → *Note typography*.
- **Zero-Selection Cursor Palette Trigger (`Alt+P` & `Ctrl+Shift+Click`) + Always-Visible Right-Click Card Menu:**
  - Invoke the floating palette directly at your cursor with **zero text selected** via **`Alt+P`** (customizable Obsidian command `Open floating taxonomy palette at cursor`) or **`Ctrl+Shift+Click`** (toggleable in Settings, avoiding KDE Plasma `Meta`/`Alt` drag & CodeMirror `Alt+Click` multi-cursor collisions) — making 1-click `📊 Insert Taxonomy Card` and `Aa` formatting effortless without selecting dummy text first.
  - Fixed the editor right-click menu so **`📊 Insert Taxonomy Card`**, **`🔤 Note Font`**, and **`📋 Copy Note for Zotero (Keep Colors)`** always appear even with zero text selected.
- **Fixed `.tnt-card-popover` Text Bleed & Conditional Zing `🔀 Layer` Chip:**
  - Widened the `📊 Insert Taxonomy Card` popover (`296px`) with clean word wrapping and clipping guard so subtitle text never bleeds past the card border.
  - Added opt-in **`Permit AI layering over manual highlights`** (`aiPermitLayering`, default `false`) in Settings plus a conditional **`🔀 Layer: Off/On`** toggle chip on the below-selection AI Zing bar whenever your selection contains existing manual highlights (companion `Taxonomy PDF Triage 1.8.3+`).
- **Obsidian Community Plugin Review Hygiene:**
  - Added `CONTRIBUTING.md`, reproducible `package-lock.json`, and an explicit **Network & Privacy Disclosure** table in `README.md`.

## 1.7.0 — 2026-12-15

- **1-Click `📊 Insert Taxonomy Card` Button (On-the-Fly Compact SVG Image Cards & Editable Markdown Boxes):**
  - Added a toggleable **`📊`** tool button (`showCardButton`, default `true`) to the floating selection palette (plus editor right-click **`📊 Insert Taxonomy Card`** submenu and Command Palette commands) opening a frosted-glass popover with a live **`🌙 Dark` / `☀️ Light`** card theme toggle and 4 instant insertions:
    1. **`🖼️ Visual Summary Card (Compact SVG)`** — generates a crisp, rounded vector card on the fly grouped by your active custom taxonomy colors (with header chrome dots, category count badges, left accent bars, and balanced 2-column symmetry), saves it cleanly to your vault (`isDesktopOnly: false`, Desktop & Mobile safe), and embeds `![[...svg]]` non-destructively right below your selection or cursor.
    2. **`📝 Visual Summary Boxes (Markdown)`** — inserts editable `[!tnt-1..9]` color-coded summary callouts.
    3. **`🎨 Compact Color Key Card (SVG)`** — generates a sleek vector visual legend card of your currently enabled palette slots, shortcuts, and meanings.
    4. **`📋 Color Key Table (Markdown)`** — inserts the editable Markdown shortcut & meaning legend table.
- **Cross-App Copy for Zotero (Preserves Colors):**
  - Added **`📋 Copy Selection / Note for Zotero (Keep Colors)`** to the editor right-click menu, converting `<mark class="hl-...">`, `<span style="color:...">`, `<span style="background-color:...">`, and `<u style="text-decoration-color:...">` into Zotero 7 ProseMirror-native `text/html` clipboard payloads so pasting into Zotero keeps 100% of highlights, text colors, and underlines.
- **Ctrl+A / Tall Selection Docking & Unified Obsidian Tooltips:**
  - Upgraded floating Manual Bar & AI Zing Bar positioning with viewport-aware `Ctrl+A` / tall-selection docking (Manual Bar docks top, Zing Bar docks bottom with Sample Card flipping above and a hard bounding-box collision guard).
  - Replaced native browser `title` tooltips with Obsidian `aria-label` + `data-tooltip-position="top"` across BOTH floating bars so only Obsidian's sleek dark multiline tooltip renders (zero double/overlapping tooltips).

## 1.6.1 — 2026-12-15

- **High-Contrast `✨ Zing` Button & Auto-Displayed Live Style Sample Preview Card:**
  - Upgraded `✨ Zing` button styling to high-specificity deep sapphire-cobalt gradient (`#1d4ed8` → `#0284c7`) with crisp white text (`#ffffff`) so Obsidian's default theme button styles never wash out button contrast.
  - Added an **Auto-Displayed Frosted-Glass Live Style Sample Card** directly below the Zing strip that immediately renders a real-color miniature example in your active custom taxonomy palette whenever the Zing bar opens or you cycle **Style** (`Layered` / `Highlight` / `Text` / `Underline`), **Layered Mode** (`== Same-Color` / `⇄ Cross-Code`), or **Density** (`Sparse` / `Balanced` / `Thorough`). Auto-fades gracefully after ~7s (pauses on hover over either bar or sample card), plus an on-demand **`👁`** toggle button and Settings toggle (`aiShowStylePreview`).

## 1.6.0 — 2026-12-15

- **Frosted-Glass Below-Selection AI Semantic Highlighting ("Zing!") Strip (Passive Bridge to `Taxonomy PDF Triage ≥ 1.8.0`, Zero Hard Dependency):**
  - Selecting a sentence or paragraph (`≥ 60` chars, configurable) cleanly surfaces a compact, frosted-glass **AI Zing Strip** *below* the selection — leaving your above-selection manual palette completely uncluttered!
  - **Configurable Display Mode:** Choose **Full Zing bar** (1 click to Zing, zero hover required — default), **Compact `✨ AI Zing ▾` pill** (expands on click or hover), or **Off** (right-click & Command Palette only).
  - **4 Styling Recipes + Dual Layered Modes:** Cycle live between **`✨ Layered`** (Highlight + bright matching anchor underline, or 1-click toggle to **`⇄ Cross-Code`** for contrasting secondary-category underlines), **`🖍️ Highlight`**, **`🎨 Text`**, and **`🖊️ Underline`**, plus **`Sparse` / `Balanced` / `Thorough`** density control (preventing rainbow walls of color) and invisible HTML `title="[AI] ..."` hover rationales.
  - **Tactile Feedback & Instant Undo:** Morphs into a live progress pill (`✨ Coding N words… [Cancel]`) and resolves to a sleek emerald Result Toast (`✅ N spans (1.4s)`) with 1-click **`↩ Undo`**, **`Try Sparse`**, and **`⇄ Cross-Code / == Same-Color`** refinement buttons — plus **`🧹 AI`** surgical stripping that removes ONLY `data-tnt-ai="1"` highlights while keeping all manual highlights untouched.
- **Smart Layered Digest Parsing:** `extractCodedPassages()` now deduplicates same-color layered highlight + underline anchors cleanly, preserves cross-category dual-coded entries under both categories, and surfaces embedded AI hover rationales (`title="[AI] …"`) as Digest comments.

## 1.5.0 — 2026-12-14

- **Shareable Markdown Taxonomy Codebook Export (`.md`):** Added **`📄 Save Codebook (.md)`** and **`📋 Copy Codebook (.md)`** in Settings and the Command Palette (`Taxonomy: 📄 Save Shareable Taxonomy Codebook (.md)`). Exports a clean, human-readable Markdown palette table (with live swatch colors, shortcuts, names, semantic meanings, and visibility status) paired with a collapsible machine-readable `tnt-palette-v1` JSON block for 1-click sharing with colleagues or archiving in research appendices.
- **Universal Shared Taxonomy Import (`.md` / Methodology Pack / Legend Table / JSON) with Live Preview:** Upgraded `PaletteImportModal` to **`📂 Import Shared Taxonomy (.md / Pack / JSON)…`** with a built-in **`📄 Pick Vault .md Note…`** selector and live parsed-slot preview before overwriting your active palette. Accepts Taxonomy Codebook `.md` notes, Full Research Methodology Packs / Batch Triage Reports from `Taxonomy PDF Triage 1.6.0+`, plain Markdown legend tables (even without JSON), or raw Palette JSON.

## 1.4.0 — 2026-12-13

- **Per-Color Include/Exclude Checkmarks (`Show` Column for `1..9` + Soft Gray):** Uncheck any color in Settings → *Semantic color palette* to omit it from the floating selection bar, editor right-click submenus (`🎨 Text Color`, `🖍️ Highlight`, `🖊️ Underline`), and *Insert Semantic Palette Legend Table* — ideal for focused 3–4 color workflows. Existing colored passages in notes remain fully recognized in **Taxonomy Digest**, and Palette JSON export/import preserves `enabled` flags (100% backwards-compatible with v1 JSON).
- **Per-Option Floating Palette Checkmarks (`[A]`, `[🖍]`, `[U̲]`, `Aa`, `🔤`, `🧹`, `🔊`):** Individually show or hide every floating bar mode and tool button. When only 1 mode is checked, the floating bar automatically switches to that sole active mode and hides the segmented mode switcher pill. Redundant separators (`tnt-sep`) are automatically omitted so there are never trailing or double divider lines.
- **1-Click `🎨 Export as Visual Book` in `TaxonomyDigestModal`:** Hands off filtered Digest passages directly to `Taxonomy PDF Triage` (`1.2.1+`, supporting Excalidraw + Shareable PDF + Bento/Radial/Flow + Zotero linking), or falls back to a built-in zero-dependency Excalidraw Bento `.excalidraw.md` generator using live custom slot colors when `Taxonomy PDF Triage` is not installed.

## 1.3.0 — 2026-12-13

- **ZotLit Library & Annotation View Integration (Zero Hard Dependency):** Registered passive `zotlit:item-menu` (`📊 Taxonomy Digest: Extract PDF Annotations`) and `zotlit:annotation-menu` (`📊 Taxonomy Digest: Extract Selected Annotations`) handlers. ZotLit users can build colored `[!tnt-1..9]` visual summary boxes directly from ZotLit's live annotations (with clickable `zotero://open-pdf/...` page & annotation links) even without ZotFlow installed.
- **ZotFlow Standalone Child-Note & ZotLit Literature Note Discovery:** Upgraded `Taxonomy: 📊 Extract & Filter Coded Passages` to detect `zotflow-note-editor-view` parent PDF annotations, ZotLit `item-key`/`zotero_key` frontmatter, and body `zotero://open-pdf/...` or `obsidian://zotflow` attachment links, with automatic Zotero 7 Local HTTP API (`localhost:23119`) fallback when ZotFlow's IndexedDB cache is unavailable.
- **Obsidian API Hygiene:** Replaced all deprecated `workspace.activeLeaf` calls with `workspace.getMostRecentLeaf()` (zero Obsidian review warnings, `isDesktopOnly: false`).

## 1.2.0 — 2026-12-13

- **Visual-Book-Style Colored Summary Callout Boxes (`[!tnt-1]` … `[!tnt-9]`, `[!tnt-soft]`, `[!tnt-custom]`):** Upgraded `formatDigestMarkdown()` and `TaxonomyDigestModal` with **Insert Colored Summary Boxes** (and **Copy Colored Summary Boxes**). Emits a separate, dynamically styled color-accented Markdown callout per active semantic slot using live custom slot names, semantic meanings, and hex colors (`<style id="tnt-obsidian-dynamic-style">`), with automatic fallback styling (`[!tnt-custom]`) for unmapped colors and full preservation of `zotero://` / `obsidian://zotflow` `(p. X)` back-links and annotation comment sub-bullets.
- **Direct ZotFlow PDF Annotations Digest (Zero Hard Dependency):** When invoked inside a ZotFlow PDF Reader tab (`zotflow-zotero-reader-view`) or any literature note with `zotero-key` + `library-id` frontmatter (when ZotFlow's `"zotflow-dev"` IndexedDB is present), `Taxonomy: 📊 Extract & Filter Coded Passages` reads PDF annotations directly read-only and builds filterable colored summary boxes with clickable `obsidian://zotflow?type=open-annotation&...` page links.

## 1.1.0 — 2026-12-13

- **Interactive Taxonomy Digest & Color Filter Modal (`📊`):** Scan the active note (regular Markdown or ZotFlow standalone child-note tabs) for all semantic text colors, background highlights, and colored underlines; filter by category pill or keyword, click any passage to jump straight to its line, copy grouped Markdown, or insert a collapsible `[!abstract]- Taxonomy Digest` callout.
- **True 3-Layer Mark Composability:** Text color, background highlight, and colored underline now compose independently (matching Zotero 7 ProseMirror) without wiping out each other's layers.
- **Repeat Last Style (`Alt+R`), Cycle Mode (`Alt+M`), Clear Highlight Only (`Alt+Shift+0`) & Insert Palette Legend Table:** Fast single-hand coding workflow plus 1-click semantic legend generation.
- **Reading-View `🔊` Pronounce Pill:** Selecting 2–60 characters in Reading View reveals a compact floating pronunciation pill.

## 1.0.1 — 2026-12-12

- Shortened `manifest.json` description under Obsidian's 250-character Community Plugin limit (`191` chars).
- Removed all `!important` overrides and `text-decoration-thickness` from `styles.css` (using high-specificity selectors and `border-bottom`) to pass Obsidian CSS Lint with zero warnings.

## 1.0.0 — 2026-12-12

- Initial standalone release of **Taxonomy Note-Taker for Obsidian** (desktop & mobile compatible, zero Zotero dependency, automatic ZotFlow child-note highlight compatibility).
- 3-mode floating selection palette (`[A]` Text Color · `[🖍]` Background Highlight · `[U]` Colored Underline) with optional shortcut digits (`1..9`), Soft Gray swatch, embedded `Aa` Text Formatting dropdown, `🔤` Large Headword (no forced underline), `🧹` Clear, and `🔊` 5-tier Studio Audio Pronunciation (US/UK accent).
- Keyboard shortcuts (`Alt+1..9`, `Alt+Shift+8`, `Alt+Shift+5`, `Alt+0`), Command Palette commands for all 9 highlights and 9 colored underlines, and organized right-click submenus.
- Full Settings tab with editable 10-slot palette (hex, name, semantic meaning), dynamic highlight/underline/soft-prose CSS generation, highlight format selector (`Auto` / `<mark>` / Zotero `<span>`), and 1-click Palette JSON Export / Import.
