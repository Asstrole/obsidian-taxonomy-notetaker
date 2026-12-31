/* Taxonomy Note-Taker for Obsidian
 *
 * Keyboard-first semantic text colors, background highlights, and colored underlines
 * (Alt+1..9, Alt+Shift+8 soft gray, Alt+Shift+5 large headword, Alt+0 clear),
 * 3-mode floating selection palette ([A] Text · [🖍] Highlight · [U] Colored Underline)
 * with embedded Aa Text Formatting menu and 5-tier Studio Audio Pronunciation (🔊),
 * optional soft dark-mode prose, customizable 10-slot palette, and JSON export/import.
 *
 * Works in any Obsidian vault (desktop & mobile) and automatically adapts highlight
 * markup inside ZotFlow standalone child-note editors for lossless Zotero 7 sync.
 *
 * Companion to Taxonomy Note-Taker for Zotero 7 (https://github.com/Asstrole/zotero-taxonomy-notetaker).
 * License: MIT
 */
"use strict";

const NotetakerCore =
  typeof __TNT_CORE__ !== "undefined"
    ? __TNT_CORE__
    : typeof globalThis !== "undefined" && globalThis.TaxonomyNotetakerCore
    ? globalThis.TaxonomyNotetakerCore
    : {};

const { Plugin, Notice, PluginSettingTab, Setting, Modal, FuzzySuggestModal, TFile, normalizePath, requestUrl, setIcon = null } = require("obsidian");
const {
  appendPipelineStagePill,
  appendSuiteDoctorButton,
  appendBetaBadge,
  mountGuideQuestionIcon,
  appendStudyChronicleButton,
  openModalInHostDoc,
  openStudioGuideModal,
  copyTextInHostWindow,
  renderUnifiedHeader,
  handleAporiaOrbActivation,
  dismissActiveWorkspaceMenu,
  teardownFloatingSuiteDocks,
  teardownSuiteWorkspaceHistoryIfEmpty,
  installSuiteMultiWindowMenuGuard,
  teardownSuiteMultiWindowMenuGuard,
  pipeCore,
  openObsidianFileTarget,
  openObsidianPdfTarget,
  pairButtonWithDualOpenPopout,
  createAvionicsSelect,
  replaceSettingDropdownWithAvionicsSelect,
  createAvionicsRockerSwitch,
  renderSemicircularAvionicsGaugeSvg,
  mountAvionicsSvg,
  bindObsidianShareKitToggle,
} = (typeof AporiaPipelineGuideUI !== "undefined" && AporiaPipelineGuideUI)
  ? AporiaPipelineGuideUI
  : require("./ui/pipeline-guide-ui.js");

const STYLE_ID = "tnt-obsidian-dynamic-style";
const GFONT_ID = "tnt-obsidian-gfont";
const ZF_NOTE_VIEW = "zotflow-note-editor-view";
const ZF_READER_VIEW = "zotflow-zotero-reader-view";
const TZS_PDF_VIEW = "taxonomy-zotero-sync-pdf";
const TZS_NOTE_VIEW = "taxonomy-zotero-sync-note";
const ZF_IDB_NAME = "zotflow-dev";
const HEX_RE = /^#[0-9a-f]{6}$/i;

function getTntUiTheme(el) {
  const doc = (el && el.ownerDocument) || (typeof document !== "undefined" ? document : null);
  return doc && doc.body && doc.body.classList && doc.body.classList.contains("theme-light")
    ? "light"
    : "dark";
}

function appendSafeTntLogoSvg(host, svgMarkup) {
  if (!host || !svgMarkup || typeof DOMParser !== "function") return;
  try {
    const parsed = new DOMParser().parseFromString(svgMarkup, "image/svg+xml");
    const svgRoot = parsed && parsed.documentElement;
    if (svgRoot && svgRoot.nodeName.toLowerCase() === "svg") {
      host.appendChild(host.ownerDocument.importNode(svgRoot, true));
    }
  } catch {
    // Graceful fallback if SVG parsing fails.
  }
}

function renderAporiaAtelierEmblemSVG(theme = "dark", size = 16) {
  const isLight = theme === "light";
  const ring = isLight ? "#4F46E5" : "#6366F1";
  const spark = isLight ? "#7C3AED" : "#A78BFA";
  const apex = isLight ? "#6D28D9" : "#8B5CF6";
  const bar = isLight ? "#5B21B6" : "#7C3AED";
  const nodeStroke = isLight ? "#DDD6FE" : "#C4B5FD";
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="${size}" height="${size}" role="img" aria-label="Aporia Atelier">`,
    `<path d="M 19.8 4.2 A 11.4 11.4 0 1 0 23.8 8.2" fill="none" stroke="${ring}" stroke-width="1.75" stroke-linecap="round"/>`,
    `<circle cx="22.3" cy="5.7" r="1.5" fill="${spark}"/>`,
    `<path d="M 8.6 20.4 L 14 7.0 L 19.4 20.4" fill="none" stroke="${apex}" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<line x1="10.6" y1="15.8" x2="17.4" y2="15.8" stroke="${bar}" stroke-width="1.45" stroke-linecap="round"/>`,
    `<circle cx="14" cy="15.8" r="1.75" fill="${bar}" stroke="${nodeStroke}" stroke-width="0.9"/>`,
    `</svg>`,
  ].join("");
}

const TNT_APORIA_ORB_TIP =
  "Aporia Atelier — Click for L0 → L5 Suite & Active Study menu · Shift+Click for Command Center";

function appendTntAporiaAtelierMark(parent, _label, { iconOnly = false, inModal = false } = {}) {
  if (!parent) return null;
  const theme = getTntUiTheme();
  const mark = parent.createSpan({ cls: `tnt-aa-mark is-clickable${iconOnly ? " is-icon-only" : ""}${inModal ? " is-in-modal" : ""}` });
  mark.setAttribute("role", "button");
  mark.setAttribute("tabindex", "0");
  mark.setAttribute("aria-label", TNT_APORIA_ORB_TIP);
  mark.setAttribute("data-tooltip-position", "top");
  appendSafeTntLogoSvg(mark, renderAporiaAtelierEmblemSVG(theme, iconOnly ? 18 : 15));
  if (!iconOnly) mark.createSpan({ cls: "tnt-aa-mark-txt", text: "Aporia Atelier" });
  const win = parent.ownerDocument && parent.ownerDocument.defaultView;
  const appRef = (win && win.app) || (typeof window !== "undefined" && window.app) || null;
  const activate = (ev, anchorEl) => {
    if (ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }
    if (typeof handleAporiaOrbActivation === "function" && appRef) {
      handleAporiaOrbActivation(appRef, anchorEl || mark, ev, { stageId: "l1", source: "orb" });
      return;
    }
    const cmds = appRef && appRef.commands && appRef.commands.commands;
    const targetCmd = cmds && cmds["taxonomy-pdf-triage:open-command-center"]
      ? "taxonomy-pdf-triage:open-command-center"
      : cmds && cmds["taxonomy-notetaker:taxonomy-quick-start-guide"]
        ? "taxonomy-notetaker:taxonomy-quick-start-guide"
        : "";
    if (targetCmd) {
      try { appRef.commands.executeCommandById(targetCmd); } catch (_err) {}
    }
  };
  mark.addEventListener("click", (ev) => activate(ev, mark));
  mark.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") activate(ev, mark);
  });
  if (!iconOnly) {
    const seal = parent.createEl("button", {
      type: "button",
      cls: `tnt-aa-corner-seal${inModal ? " is-in-modal" : ""}`,
    });
    seal.setAttribute("aria-label", TNT_APORIA_ORB_TIP);
    seal.setAttribute("data-tooltip-position", "top");
    appendSafeTntLogoSvg(seal, renderAporiaAtelierEmblemSVG(theme, 24));
    seal.addEventListener("click", (ev) => activate(ev, seal));
  }
  return mark;
}

/**
 * Pure-vector 76x46 "logo" bento for Taxonomy Note-Taker: an emerald highlighter
 * hub beaming into a 3x2 semantic swatch palette and highlighted note line.
 */
function renderNoteTakerLogoBentoSVG(theme = "dark") {
  const isLight = theme === "light";
  const bg = isLight ? "#f8fafc" : "#0b101b";
  const cell = isLight ? "#ffffff" : "#111827";
  const stroke = isLight ? "#cbd5e1" : "#24324a";
  const muted = isLight ? "#64748b" : "#94a3b8";
  const acc = isLight ? "#059669" : "#34d399";
  const gradId = `tnt-logo-hub-${theme}`;
  const hubTop = isLight ? "#10b981" : "#34d399";
  const hubBottom = isLight ? "#065f46" : "#047857";
  const swatches = [
    { x: 44, y: 9.5, c: "#fbbf24" },
    { x: 52.5, y: 9.5, c: "#34d399" },
    { x: 61, y: 9.5, c: "#38bdf8" },
    { x: 44, y: 17.5, c: "#fb7185" },
    { x: 52.5, y: 17.5, c: "#a78bfa" },
    { x: 61, y: 17.5, c: "#fb923c" },
  ];

  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 46" width="76" height="46" role="img" aria-label="Taxonomy Note-Taker logo">`,
    `<defs><linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">`,
    `<stop offset="0" stop-color="${hubTop}"/><stop offset="1" stop-color="${hubBottom}"/>`,
    `</linearGradient></defs>`,
    `<rect x="0.5" y="0.5" width="75" height="45" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
    `<rect x="5" y="5" width="28" height="36" rx="7" fill="url(#${gradId})"/>`,
    `<path d="M22.5 12.5 L26.5 16.5 L16.2 26.8 L11.5 27.5 L12.2 22.8 Z" fill="#ffffff" opacity="0.95"/>`,
    `<path d="M20.2 14.8 L24.2 18.8" stroke="${hubBottom}" stroke-width="1.4" stroke-linecap="round"/>`,
    `<rect x="11" y="30.5" width="16" height="2.8" rx="1.4" fill="#ffffff" opacity="0.82"/>`,
    `<path d="M33 17 C36.5 17 36.5 14.5 40 14.5 M33 29 C36.5 29 36.5 34.5 40 34.5" fill="none" stroke="${acc}" stroke-width="1.25" stroke-linecap="round" opacity="0.82"/>`,
    `<circle cx="36.2" cy="23" r="1.4" fill="${acc}"/>`,
    `<rect x="40" y="5" width="31" height="21" rx="4.5" fill="${cell}" stroke="${acc}" stroke-opacity="0.5"/>`,
  ];
  for (const s of swatches) {
    parts.push(`<rect x="${s.x}" y="${s.y}" width="6" height="5.2" rx="1.6" fill="${s.c}"/>`);
  }
  parts.push(
    `<rect x="40" y="29" width="31" height="12" rx="4" fill="${cell}" stroke="${stroke}"/>`,
    `<rect x="43.5" y="32.4" width="18" height="3.2" rx="1.6" fill="${acc}" opacity="0.3"/>`,
    `<rect x="43.5" y="36.4" width="18" height="1.8" rx="0.9" fill="${acc}"/>`,
    `<rect x="63.5" y="32.8" width="4" height="4" rx="1.2" fill="${muted}" opacity="0.65"/>`,
    `</svg>`
  );
  return parts.join("");
}

function renderTntModalHeader(contentEl, titleText, labelText, opts = {}) {
  const appRef = opts.app || (contentEl && contentEl.ownerDocument && contentEl.ownerDocument.defaultView && contentEl.ownerDocument.defaultView.app) || (typeof window !== "undefined" && window.app) || null;
  const uhead = renderUnifiedHeader(contentEl, appRef, {
    variant: "modal",
    inModal: true,
    extraClass: "tnt-aa-modal-head",
    tone: "notetaker",
    stageId: "l1",
    bentoSvg: renderNoteTakerLogoBentoSVG(getTntUiTheme(contentEl)),
    title: titleText,
    titleTag: "h3",
    subtitle: opts.subtitle,
    subtitleClass: opts.subtitleClass,
    pathChip: opts.pathChip,
  });
  const cluster = uhead.rightEl;
  if (opts.showChroniclePill && typeof appendStudyChronicleButton === "function") {
    appendStudyChronicleButton(cluster, appRef, "L1", { compact: true });
  }
  if (typeof appendBetaBadge === "function") {
    appendBetaBadge(cluster, appRef, {
      sourcePluginId: "taxonomy-notetaker",
      sourcePluginName: labelText || titleText,
    });
  }
  if (typeof appendSuiteDoctorButton === "function") {
    appendSuiteDoctorButton(cluster, appRef, {
      compact: true,
      sourcePluginId: "taxonomy-notetaker",
      sourcePluginName: labelText || titleText,
    });
  }
  if (typeof opts.onHelp === "function") {
    const helpBtn = cluster.createEl("button", {
      type: "button",
      cls: `aa-guide-icon-btn is-compact${opts.helpActive ? " is-active" : ""}`,
      attr: { "aria-label": opts.helpAriaLabel || opts.helpTip || `Toggle Guide (${labelText || titleText})` },
    });
    if (typeof mountGuideQuestionIcon === "function") mountGuideQuestionIcon(helpBtn, 13);
    else helpBtn.textContent = "?";
    setObsTip(helpBtn, opts.helpTip || `Open Taxonomy Note-Taker Visual Guide (${labelText || titleText})`, "bottom");
    helpBtn.addEventListener("click", () => opts.onHelp(helpBtn));
    uhead.rootEl.__tntHelpBtn = helpBtn;
  } else if (!opts.hideHelp && !/Guide/i.test(String(titleText || "")) && typeof openStudioGuideModal === "function") {
    const helpBtn = cluster.createEl("button", {
      type: "button",
      cls: "aa-guide-icon-btn is-compact",
      attr: { "aria-label": `Open Taxonomy Note-Taker Guide (${labelText || titleText})` },
    });
    if (typeof mountGuideQuestionIcon === "function") mountGuideQuestionIcon(helpBtn, 13);
    else helpBtn.textContent = "?";
    setObsTip(helpBtn, `Open Taxonomy Note-Taker Visual Guide (${labelText || titleText})`, "bottom");
    const defaultTab =
      opts.helpTab ||
      (/Subcode|Tag/i.test(String(titleText || ""))
        ? "subcodes-zing"
        : /Contrast|WCAG|Recolor/i.test(String(titleText || ""))
        ? "wcag-recolor"
        : /Import|Export|Palette/i.test(String(titleText || ""))
        ? "sync-shortcuts"
        : "palette-rail");
    helpBtn.addEventListener("click", () => {
      openStudioGuideModal(appRef, opts.guideId || "taxonomy-notetaker", {
        initialTab: defaultTab,
        sourceEl: helpBtn,
      });
    });
    uhead.rootEl.__tntHelpBtn = helpBtn;
  }
  appendTntAporiaAtelierMark(cluster, labelText || titleText, { iconOnly: true, inModal: true });
  return uhead.rootEl;
}

function setObsTip(el, text, pos = "top") {
  if (!el || typeof el.setAttribute !== "function") return;
  el.removeAttribute?.("title");
  const clean = String(text || "").trim();
  if (clean) {
    el.setAttribute("aria-label", clean);
    el.setAttribute("data-tooltip-position", pos);
  } else {
    el.removeAttribute?.("aria-label");
    el.removeAttribute?.("data-tooltip-position");
  }
}

const CURATED_FONTS = [
  { label: "Obsidian Default", value: "", google: null },
  { label: "Roboto Slab", value: '"Roboto Slab", Georgia, serif', google: "Roboto+Slab:wght@400;600;700" },
  { label: "Georgia", value: 'Georgia, "Liberation Serif", serif', google: null },
  { label: "Merriweather", value: '"Merriweather", Georgia, serif', google: "Merriweather:ital,wght@0,400;0,700;1,400" },
  { label: "Lora", value: '"Lora", Georgia, serif', google: "Lora:ital,wght@0,400;0,600;0,700;1,400" },
  { label: "Source Serif 4", value: '"Source Serif 4", Georgia, serif', google: "Source+Serif+4:ital,wght@0,400;0,600;0,700;1,400" },
  { label: "Inter", value: '"Inter", -apple-system, sans-serif', google: "Inter:wght@400;600;700" },
  { label: "IBM Plex Sans", value: '"IBM Plex Sans", sans-serif', google: "IBM+Plex+Sans:ital,wght@0,400;0,600;0,700;1,400" },
  { label: "Noto Serif", value: '"Noto Serif", Georgia, serif', google: "Noto+Serif:ital,wght@0,400;0,700;1,400" },
  { label: "Noto Sans", value: '"Noto Sans", sans-serif', google: null },
  { label: "JetBrains Mono", value: '"JetBrains Mono", ui-monospace, monospace', google: "JetBrains+Mono:wght@400;600" },
];

const DEFAULT_SLOTS = [
  { num: "1", id: "yellow",  emoji: "●", hex: "#FFD400", name: "Yellow",         label: "Noteworthy, Emphasis, Important, Directives",               mark: "hl-yellow",  enabled: true },
  { num: "2", id: "orange",  emoji: "●", hex: "#F19837", name: "Orange",         label: "Questions, Ethics, Conflict, Doubt, Ambiguity, Speculation", mark: "hl-orange",  enabled: true },
  { num: "3", id: "red",     emoji: "●", hex: "#FF6666", name: "Red",            label: "Reserved, Consequential Emphasis, Imperatives",             mark: "hl-red",     enabled: true },
  { num: "4", id: "green",   emoji: "●", hex: "#5FB236", name: "Green",          label: "Results, Findings, Assertions, Outcomes, Effects",          mark: "hl-green",   enabled: true },
  { num: "5", id: "blue",    emoji: "●", hex: "#2EA8E5", name: "Blue",           label: "Framework, Theories, Concepts, Variables, Terms",           mark: "hl-blue",    enabled: true },
  { num: "6", id: "violet",  emoji: "●", hex: "#9956BE", name: "Deep Violet",    label: "Purpose, Methods, Procedures, Research Questions, Hypotheses", mark: "hl-violet",  enabled: true },
  { num: "7", id: "magenta", emoji: "●", hex: "#E56EEE", name: "Bright Magenta", label: "Knowledge Gaps, Further Research",                          mark: "hl-magenta", enabled: true },
  { num: "8", id: "gray",    emoji: "●", hex: "#7E8386", name: "Slate Gray",     label: "Manavelins, Literature Abstracts, Archival Context",        mark: "hl-gray",    enabled: true },
  { num: "9", id: "white",   emoji: "●", hex: "#FFFFFF", name: "Pure White",     label: "Crisp White Standout Emphasis",                             mark: "hl-white",   enabled: true },
];

const DEFAULT_SOFT_SLOT = {
  num: "soft",
  id: "soft",
  emoji: "●",
  hex: "#B0B4BC",
  name: "Default Soft Gray",
  label: "Explicit Soft Gray",
  mark: "hl-default",
  enabled: true,
};

function normalizeSlotEmoji(rawEmoji) {
  const s = String(rawEmoji || "").trim();
  if (!s || /^[\u{1F338}\u{1F7E0}-\u{1F7EB}\u{1FA76}\u26AA\u26AB\u25CF\u25CB\u25AA\u25AB\uFE0F]+$/u.test(s)) {
    return "●";
  }
  return s;
}

function isNearWhiteHex(hex) {
  const [r, g, b] = hexToRgb(validHex(hex, "#888888"));
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.88;
}

function formatSlotDotHTML(hex, { includeClass = true } = {}) {
  const norm = validHex(hex, "#888888");
  if (includeClass && isNearWhiteHex(norm)) {
    return `<span class="tnt-dot-glyph" style="color: ${norm};">●</span>`;
  }
  return `<span style="color: ${norm};">●</span>`;
}

function cloneDefaultSlots() {
  return DEFAULT_SLOTS.map((s) => Object.assign({}, s));
}

const BUILTIN_PALETTE_PRESETS = {
  "full-9": {
    id: "full-9",
    name: "Full 9-Slot (Scholarly Default)",
    builtin: true,
    slots: {
      1: { hex: "#FFD400", name: "Yellow", label: "Noteworthy, Emphasis, Important, Directives", enabled: true },
      2: { hex: "#F19837", name: "Orange", label: "Questions, Ethics, Conflict, Doubt, Ambiguity, Speculation", enabled: true },
      3: { hex: "#FF6666", name: "Red", label: "Reserved, Consequential Emphasis, Imperatives", enabled: true },
      4: { hex: "#5FB236", name: "Green", label: "Results, Findings, Assertions, Outcomes, Effects", enabled: true },
      5: { hex: "#2EA8E5", name: "Blue", label: "Framework, Theories, Concepts, Variables, Terms", enabled: true },
      6: { hex: "#9956BE", name: "Deep Violet", label: "Purpose, Methods, Procedures, Research Questions, Hypotheses", enabled: true },
      7: { hex: "#E56EEE", name: "Bright Magenta", label: "Knowledge Gaps, Further Research", enabled: true },
      8: { hex: "#7E8386", name: "Slate Gray", label: "Manavelins, Literature Abstracts, Archival Context", enabled: true },
      9: { hex: "#FFFFFF", name: "Pure White", label: "Crisp White Standout Emphasis", enabled: true },
      soft: { hex: "#B0B4BC", name: "Default Soft Gray", label: "Explicit Soft Gray", enabled: true },
    },
  },
  "minimal-4": {
    id: "minimal-4",
    name: "Minimal 4-Slot (Fast Reading)",
    builtin: true,
    slots: {
      1: { hex: "#FFD400", name: "Key Claims", label: "Central thesis, core claims, and directives", enabled: true },
      2: { hex: "#F19837", name: "Orange", label: "Questions, Ethics, Conflict, Doubt", enabled: false },
      3: { hex: "#FF6666", name: "Red", label: "Imperatives", enabled: false },
      4: { hex: "#5FB236", name: "Findings", label: "Empirical results, evidence, and outcomes", enabled: true },
      5: { hex: "#2EA8E5", name: "Concepts", label: "Theoretical frameworks, variables, and definitions", enabled: true },
      6: { hex: "#9956BE", name: "Methods", label: "Design, sample, and analytical procedures", enabled: false },
      7: { hex: "#E56EEE", name: "Open Gaps", label: "Knowledge gaps, limitations, and further research", enabled: true },
      8: { hex: "#7E8386", name: "Slate Gray", label: "Archival Context", enabled: false },
      9: { hex: "#FFFFFF", name: "Pure White", label: "Standout Emphasis", enabled: false },
      soft: { hex: "#B0B4BC", name: "Default Soft Gray", label: "Explicit Soft Gray", enabled: false },
    },
  },
  "qualitative": {
    id: "qualitative",
    name: "Qualitative Coding",
    builtin: true,
    slots: {
      1: { hex: "#FFD400", name: "In Vivo Quote", label: "Participant voice, vivid phrasing, lived language", enabled: true },
      2: { hex: "#F19837", name: "Tension & Friction", label: "Contradictions, ambivalence, moral dilemmas", enabled: true },
      3: { hex: "#FF6666", name: "Affect & Power", label: "Strong emotion, boundary policing, institutional power", enabled: true },
      4: { hex: "#5FB236", name: "Recurring Theme", label: "Convergent patterns and emergent empirical themes", enabled: true },
      5: { hex: "#2EA8E5", name: "Conceptual Code", label: "Sensitizing constructs, theoretical links, definitions", enabled: true },
      6: { hex: "#9956BE", name: "Context & Arc", label: "Setting, chronology, procedural background, turning points", enabled: true },
      7: { hex: "#E56EEE", name: "Analytic Memo", label: "Open questions, negative cases, follow-up probes", enabled: true },
      8: { hex: "#7E8386", name: "Metadata", label: "Speaker context, archival provenance, logistics", enabled: true },
      9: { hex: "#FFFFFF", name: "Exemplar", label: "Headline quote for manuscript vignette", enabled: true },
      soft: { hex: "#B0B4BC", name: "Default Soft Gray", label: "Explicit Soft Gray", enabled: true },
    },
  },
  "peer-review": {
    id: "peer-review",
    name: "Peer Review (Referee)",
    builtin: true,
    slots: {
      1: { hex: "#FFD400", name: "Strengths", label: "Original contributions, clear writing, strong framing", enabled: true },
      2: { hex: "#F19837", name: "Minor Revisions", label: "Clarity fixes, citation additions, phrasing suggestions", enabled: true },
      3: { hex: "#FF6666", name: "Major Concern", label: "Substantive flaw, overclaim, or must-fix validity issue", enabled: true },
      4: { hex: "#5FB236", name: "Rigorous Evidence", label: "Well-supported empirical claims and transparent reporting", enabled: true },
      5: { hex: "#2EA8E5", name: "Theory & Literature", label: "Conceptual definitions, missing literature, construct alignment", enabled: true },
      6: { hex: "#9956BE", name: "Methods & Stats", label: "Design, sampling, analytic assumptions, reproducibility", enabled: true },
      7: { hex: "#E56EEE", name: "Future Scope", label: "Out-of-scope extensions or limitation acknowledgments", enabled: false },
      8: { hex: "#7E8386", name: "Formatting", label: "Tables, figures, typos, style checks", enabled: false },
      9: { hex: "#FFFFFF", name: "Summary Note", label: "Key decision point for referee letter", enabled: false },
      soft: { hex: "#B0B4BC", name: "Default Soft Gray", label: "Explicit Soft Gray", enabled: false },
    },
  },
};

const DEFAULT_SETTINGS = {
  // Soft default dark-mode prose & note typography (opt-in by default so user themes are respected)
  softProseEnabled: false,
  softProseColor: "#B0B4BC",
  softProseBoldColor: "#D0D4DC",
  noteFontFamily: "",
  noteFontSize: 0,
  googleFontsFallback: false,
  perNoteFonts: {},

  // Editable 9-slot palette + soft gray slot + named multi-profile presets
  slots: cloneDefaultSlots(),
  softSlot: Object.assign({}, DEFAULT_SOFT_SLOT),
  activePalettePreset: "full-9",
  palettePresets: {},

  // Highlight & underline output
  // "auto" = Zotero-native <span style="background-color: #hex80"> in ZotFlow note tabs, <mark class="hl-..."> in regular Markdown
  // "mark" = always <mark class="hl-...">
  // "span" = always <span style="background-color: #hex80">
  highlightFormat: "auto",
  backgroundAlpha: "80",
  underlineThickness: "2px",

  // Floating bar & controls
  showFloatingBar: true,
  floatingBarLayout: "auto", // "auto" | "two-row" | "one-row"
  paletteDockMode: "floating", // "floating" | "rail-left" | "rail-right"
  railCollapsed: false,
  floatingBarMinChars: 2,
  ctrlShiftClickPalette: true,
  floatingBarMode: "text", // "text" | "highlight" | "underline"
  showModeText: true,
  showModeHighlight: true,
  showModeUnderline: true,
  showDigits: true,
  showFormatMenu: true,
  showHeadwordButton: true,
  showSubcodeButton: true,
  subcodeOutputMode: "tag", // "tag" | "chip"
  recentSubcodes: [],
  showClearButton: true,
  showCardButton: true,
  headwordColor: "#2EA8E5",
  showPronounce: true,
  pronunciationAccent: "us", // "us" | "gb"
  showContextMenu: true,

  // Below-selection AI Semantic Highlighting ("Zing") bar (unlocked passively when Taxonomy Triage >= 1.8.0 is installed)
  aiBarMode: "full", // "full" | "pill" | "off"
  aiBarMinChars: 60,
  aiDefaultStyle: "layered", // "layered" | "highlight" | "text" | "underline"
  aiLayeredMode: "same-color", // "same-color" | "cross-code"
  aiDefaultDensity: "balanced", // "sparse" | "balanced" | "thorough"
  aiIncludeTooltips: true,
  aiShowStylePreview: true,
  aiPermitLayering: false,
  atelierUnlocked: false,
  showAtelierThemes: true,
};

function getEnabledModesFromSettings(settings) {
  const s = settings || DEFAULT_SETTINGS;
  const modes = [];
  if (s.showModeText !== false) modes.push("text");
  if (s.showModeHighlight !== false) modes.push("highlight");
  if (s.showModeUnderline !== false) modes.push("underline");
  return modes;
}

function computeFloatingBarLayout(settings, opts = {}) {
  const s = settings || DEFAULT_SETTINGS;
  const { viewportWidth = null } = opts || {};
  const enabledModes = getEnabledModesFromSettings(s);
  const rawMode = s.floatingBarMode === "highlight" || s.floatingBarMode === "underline" ? s.floatingBarMode : "text";
  const effectiveMode = enabledModes.length === 0 ? null : enabledModes.includes(rawMode) ? rawMode : enabledModes[0];
  const showModeSwitcher = enabledModes.length >= 2;
  const visibleSlots = effectiveMode ? (Array.isArray(s.slots) ? s.slots : DEFAULT_SLOTS).filter((sl) => sl && sl.enabled !== false) : [];
  const showSoftSwatch = effectiveMode === "text" && s.softSlot?.enabled !== false;
  const showSoftSep = showSoftSwatch && visibleSlots.length > 0;

  const tools = [];
  if (s.showFormatMenu !== false) tools.push("format");
  if (s.showHeadwordButton !== false) tools.push("headword");
  if (s.showSubcodeButton !== false) tools.push("subcode");
  if (s.showClearButton !== false) tools.push("clear");
  if (s.showCardButton !== false) tools.push("card");
  if (s.showPronounce !== false) tools.push("pronounce");

  const hasSwatches = visibleSlots.length > 0 || showSoftSwatch;
  const hasControls = showModeSwitcher || tools.length > 0;
  const hasLeftContent = showModeSwitcher || hasSwatches;
  const showToolsSep = tools.length > 0 && hasLeftContent;
  const showRow2Sep = showModeSwitcher && tools.length > 0;
  const layoutPref = s.floatingBarLayout === "two-row" || s.floatingBarLayout === "one-row" ? s.floatingBarLayout : "auto";
  const twoRow =
    hasSwatches &&
    hasControls &&
    (layoutPref === "two-row" || (layoutPref === "auto" && Number.isFinite(viewportWidth) && viewportWidth < 460));
  const isEmpty = !hasLeftContent && tools.length === 0;

  return {
    enabledModes,
    effectiveMode,
    showModeSwitcher,
    visibleSlots,
    showSoftSwatch,
    showSoftSep,
    tools,
    showToolsSep,
    showRow2Sep,
    twoRow,
    isEmpty,
  };
}

function convertDigestItemsToVisualBookGroups(items, slots = null, softSlot = null) {
  const groupsMap = new Map();
  for (const it of items || []) {
    if (!it || !String(it.text || "").trim()) continue;
    const key = String(it.slotId || it.slotNum || it.hex || "custom");
    if (!groupsMap.has(key)) {
      groupsMap.set(key, {
        _slotId: key,
        slot: {
          num: String(it.slotNum || "custom"),
          hex: validHex(it.hex, "#64748B"),
          name: String(it.slotName || "Highlighted"),
          label: String(it.slotLabel || ""),
          emoji: normalizeSlotEmoji(it.slotEmoji || "●"),
        },
        takeaways: [],
        quotes: [],
      });
    }
    groupsMap.get(key).quotes.push({
      text: String(it.text).trim(),
      reason: String(it.comment || "").trim(),
      pageLabel: String(it.pageLabel || "").trim(),
      linkUrl: String(it.linkUrl || "").trim(),
    });
  }
  const order = slotSortOrder(slots, softSlot);
  return [...groupsMap.values()]
    .sort((a, b) => {
      const ia = order.indexOf(a._slotId);
      const ib = order.indexOf(b._slotId);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return String(a.slot.name).localeCompare(String(b.slot.name));
    })
    .map(({ _slotId, ...rest }) => rest);
}

function buildStandaloneExcalidrawBento(title, groups, { theme = "dark", sourceNotePath = "", dateISO = "" } = {}) {
  const isLight = String(theme || "dark").toLowerCase() === "light";
  const canvasBg = isLight ? "#f7f6f1" : "#12151e";
  const heroBg = isLight ? "#ffffff" : "#1b2030";
  const heroBorder = isLight ? "#1e293b" : "#44506d";
  const heroTitle = isLight ? "#0f172a" : "#f8fafc";
  const heroSub = isLight ? "#475569" : "#9aa8c2";
  const bodyText = isLight ? "#1e293b" : "#e6ebf4";
  const mutedText = isLight ? "#475569" : "#9aa6be";

  const mix = (hexA, hexB, w) => {
    const [r1, g1, b1] = hexToRgb(hexA);
    const [r2, g2, b2] = hexToRgb(hexB);
    const toH = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
    return "#" + toH(r1 * w + r2 * (1 - w)) + toH(g1 * w + g2 * (1 - w)) + toH(b1 * w + b2 * (1 - w));
  };

  const wrap = (str, maxChars) => {
    const out = [];
    for (const para of String(str || "").replace(/\r\n?/g, "\n").split("\n")) {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (!words.length) continue;
      let cur = "";
      for (const w of words) {
        if (!cur) cur = w;
        else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
        else { out.push(cur); cur = w; }
      }
      if (cur) out.push(cur);
    }
    return out.length ? out : [""];
  };

  let seq = 0;
  const nextId = (p) => `${p}${++seq}tnt`;
  const elements = [];
  const pushRect = (x, y, w, h, stroke, bg, sw = 2, groupIds = [], link = null, round = true) => {
    const el = {
      id: nextId("r"),
      type: "rectangle",
      x: Math.round(x),
      y: Math.round(y),
      width: Math.max(4, Math.round(w)),
      height: Math.max(4, Math.round(h)),
      angle: 0,
      strokeColor: stroke,
      backgroundColor: bg,
      fillStyle: "solid",
      strokeWidth: sw,
      strokeStyle: "solid",
      roughness: 0,
      opacity: 100,
      groupIds,
      frameId: null,
      roundness: round ? { type: 3 } : null,
      seed: 1000 + seq * 17,
      version: 1,
      versionNonce: 2000 + seq * 31,
      isDeleted: false,
      boundElements: [],
      updated: 1760000000000,
      link: link || null,
      locked: false,
    };
    elements.push(el);
    return el;
  };
  const pushEllipse = (x, y, w, h, stroke, bg, sw = 1.5, groupIds = []) => {
    const el = {
      id: nextId("e"),
      type: "ellipse",
      x: Math.round(x),
      y: Math.round(y),
      width: Math.max(4, Math.round(w)),
      height: Math.max(4, Math.round(h)),
      angle: 0,
      strokeColor: stroke,
      backgroundColor: bg,
      fillStyle: "solid",
      strokeWidth: sw,
      strokeStyle: "solid",
      roughness: 0,
      opacity: 100,
      groupIds,
      frameId: null,
      roundness: { type: 2 },
      seed: 5000 + seq * 23,
      version: 1,
      versionNonce: 6000 + seq * 37,
      isDeleted: false,
      boundElements: [],
      updated: 1760000000000,
      link: null,
      locked: false,
    };
    elements.push(el);
    return el;
  };
  const pushText = (x, y, w, h, text, fs, color, groupIds = [], link = null) => {
    const clean = String(text || "").replace(/^(\s*)(#{1,6}\s)/gm, "$1＃ ");
    const el = {
      id: nextId("t"),
      type: "text",
      x: Math.round(x),
      y: Math.round(y),
      width: Math.max(12, Math.round(w)),
      height: Math.max(14, Math.round(h)),
      angle: 0,
      strokeColor: color,
      backgroundColor: "transparent",
      fillStyle: "solid",
      strokeWidth: 1,
      strokeStyle: "solid",
      roughness: 0,
      opacity: 100,
      groupIds,
      frameId: null,
      roundness: null,
      seed: 3000 + seq * 19,
      version: 1,
      versionNonce: 4000 + seq * 29,
      isDeleted: false,
      boundElements: [],
      updated: 1760000000000,
      link: link || null,
      locked: false,
      text: clean,
      rawText: clean,
      originalText: clean,
      fontSize: fs,
      fontFamily: 2,
      textAlign: "left",
      verticalAlign: "top",
      containerId: null,
      autoResize: true,
      lineHeight: 1.32,
    };
    elements.push(el);
    return el;
  };

  const W = 1800;
  const G = 28;
  const dateStr = dateISO || new Date().toISOString().slice(0, 10);
  const safeGroups = (Array.isArray(groups) ? groups : []).filter((g) => g && Array.isArray(g.quotes) && g.quotes.length);
  const totalQ = safeGroups.reduce((a, g) => a + g.quotes.length, 0);

  // Hero banner
  const heroG = ["grp_hero"];
  const titleLines = wrap(title || "Taxonomy Visual Book", 66);
  const titleH = Math.ceil(titleLines.length * 28 * 1.25);
  const heroH = 26 + titleH + 10 + 22 + 24;
  const srcLink = sourceNotePath ? `[[${sourceNotePath.replace(/\.md$/i, "")}]]` : null;
  pushRect(0, 0, W, heroH, heroBorder, heroBg, 2.5, heroG, srcLink);
  pushText(28, 24, W - 56, titleH, titleLines.join("\n"), 28, heroTitle, heroG, srcLink);
  pushText(
    28,
    24 + titleH + 10,
    W - 56,
    22,
    `🎨 Taxonomy Note-Taker Visual Book  ·  ${totalQ} passage(s) across ${safeGroups.length} category card(s)  ·  ${dateStr}`,
    14,
    heroSub,
    heroG
  );

  let curY = heroH + G;
  const colW = safeGroups.length === 1 ? W : Math.floor((W - G) / 2);
  const colX = safeGroups.length === 1 ? [0] : [0, colW + G];
  const colY = safeGroups.length === 1 ? [curY] : [curY, curY];
  const maxChars = safeGroups.length === 1 ? 120 : 66;

  for (let gi = 0; gi < safeGroups.length; gi++) {
    const g = safeGroups[gi];
    const hex = validHex(g.slot?.hex, "#64748B");
    const lum = hexLuminance(hex);
    const border = isLight && lum > 0.72 ? mix(hex, "#334155", 0.45) : !isLight && lum < 0.14 ? mix(hex, "#cbd5e1", 0.45) : hex;
    const cardBg = isLight ? mix(border, "#ffffff", 0.08) : mix(border, "#181d29", 0.12);
    const headerBg = isLight ? mix(border, "#ffffff", 0.22) : mix(border, "#1a202e", 0.24);
    const quoteBg = isLight ? "#ffffff" : mix(border, "#131722", 0.08);
    const headerTxt = isLight ? "#0f172a" : "#f8fafc";

    const cleanSlotName = stripLeadingCardEmoji(g.slot?.name || "Category") || "Category";
    const headText = `${cleanSlotName} (${g.quotes.length})`;
    const headLines = wrap(headText, Math.floor(maxChars * 0.72));
    const headH = 14 + Math.ceil(headLines.length * 18 * 1.25) + (g.slot?.label ? 22 : 0) + 12;

    const qSpecs = g.quotes.slice(0, 14).map((q) => {
      const pfx = q.pageLabel ? ` — p. ${String(q.pageLabel).replace(/^p\.?\s*/i, "")}` : "";
      const ql = wrap(`“${q.text}”${pfx}`, maxChars - 6);
      const qh = Math.ceil(ql.length * 14 * 1.32);
      const rl = q.reason ? wrap(`↳ ${q.reason}`, maxChars - 4) : [];
      const rh = rl.length ? Math.ceil(rl.length * 12.5 * 1.3) : 0;
      return { ql, qh, rl, rh, boxH: 10 + qh + (rh ? 6 + rh : 0) + 10, link: q.linkUrl || null };
    });

    const cardH = headH + 14 + qSpecs.reduce((a, q) => a + q.boxH + 10, 0) + 12;
    const col = colY.length === 1 ? 0 : colY[0] <= colY[1] ? 0 : 1;
    const cx = colX[col];
    const cy = colY[col];
    const grp = [`grp_cat_${gi}`];

    pushRect(cx, cy, colW, cardH, border, cardBg, 2, grp);
    pushRect(cx + 8, cy + 2, colW - 10, headH - 2, "transparent", headerBg, 0, grp, null, false);
    pushRect(cx + 2, cy + 2, 6, cardH - 4, "transparent", border, 0, grp, null, false);
    pushEllipse(cx + 22, cy + 18, 12, 12, border, hex, 1.4, grp);
    pushText(cx + 40, cy + 14, colW - 58, Math.ceil(headLines.length * 18 * 1.25), headLines.join("\n"), 18, headerTxt, grp);
    if (g.slot?.label) {
      pushText(cx + 22, cy + 14 + Math.ceil(headLines.length * 18 * 1.25) + 2, colW - 40, 18, String(g.slot.label), 13, mutedText, grp);
    }

    let qy = cy + headH + 14;
    for (const qs of qSpecs) {
      pushRect(cx + 22, qy, colW - 42, qs.boxH, border, quoteBg, 1, grp, qs.link);
      pushText(cx + 34, qy + 10, colW - 66, qs.qh, qs.ql.join("\n"), 14, bodyText, grp, qs.link);
      if (qs.rh) {
        pushText(cx + 34, qy + 10 + qs.qh + 6, colW - 66, qs.rh, qs.rl.join("\n"), 12.5, mutedText, grp, qs.link);
      }
      qy += qs.boxH + 10;
    }
    colY[col] += cardH + G;
  }

  const textEntries = elements.filter((e) => e.type === "text" && e.text).map((e) => `${e.text} ^${e.id}`);
  const linkEntries = elements.filter((e) => e.link).map((e) => `${e.id}: ${e.link}`);
  const drawing = {
    type: "excalidraw",
    version: 2,
    source: "https://github.com/zsviczian/obsidian-excalidraw-plugin",
    elements,
    appState: { theme: isLight ? "light" : "dark", viewBackgroundColor: canvasBg, currentItemFontFamily: 2, gridSize: null },
    files: {},
  };

  const parts = [
    "---",
    "excalidraw-plugin: parsed",
    "tags:",
    "  - excalidraw",
    "  - visual-summary",
    `generated: "${dateStr}"`,
    "---",
    "==⚠  Switch to EXCALIDRAW VIEW in the MORE OPTIONS menu of this document. ⚠==",
    "",
    "# Excalidraw Data",
    "",
    "## Text Elements",
    textEntries.join("\n\n"),
    "",
  ];
  if (linkEntries.length) parts.push("## Element Links", linkEntries.join("\n\n"), "");
  parts.push("%%", "## Drawing", "```json", JSON.stringify(drawing, null, 2), "```", "%%", "");
  return { markdown: parts.join("\n"), elements, drawing };
}

function escapeSvgXml(str) {
  return String(str || "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripLeadingCardEmoji(str) {
  return String(str || "")
    .replace(/<span[^>]*>\s*[\u25CF\u25CB\u25AA\u25AB\u2022]?\s*<\/span>/gi, "")
    .replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u25CF\u25CB\u25AA\u25AB\u2022\uFE0F\s]+/u, "")
    .trim();
}

function mixHexColor(hexA, hexB, weightA) {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, Number(weightA)));
  const toH = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return "#" + toH(r1 * w + r2 * (1 - w)) + toH(g1 * w + g2 * (1 - w)) + toH(b1 * w + b2 * (1 - w));
}

function resolveCardColors(rawHex, isLight) {
  const hex = validHex(rawHex, "#64748B");
  const isNearWhite = hexLuminance(hex) > 0.85;
  const stroke = isLight && isNearWhite ? "#64748B" : hex;
  const fill = isLight && isNearWhite ? "#64748B" : hex;
  const accentText = isLight
    ? isNearWhite
      ? "#334155"
      : mixHexColor(hex, "#0f172a", 0.56)
    : isNearWhite
    ? "#f1f5f9"
    : mixHexColor(hex, "#ffffff", 0.62);
  return { hex, stroke, fill, accentText };
}

function wrapSvgCardLines(text, maxChars, maxLines = 3) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const cap = Math.max(12, Math.floor(maxChars));
  const words = clean.split(" ");
  const lines = [];
  let cur = "";
  for (let i = 0; i < words.length; i++) {
    let w = words[i];
    if (w.length > cap) {
      if (cur) {
        lines.push(cur);
        cur = "";
      }
      while (w.length > cap) {
        lines.push(w.slice(0, cap - 1) + "-");
        w = w.slice(cap - 1);
      }
      cur = w;
    } else if (!cur) {
      cur = w;
    } else if (cur.length + 1 + w.length <= cap) {
      cur += " " + w;
    } else {
      lines.push(cur);
      cur = w;
    }
    if (lines.length >= maxLines) break;
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (lines.length === maxLines) {
    const joined = lines.join(" ");
    if (joined.length < clean.length - 1) {
      const last = lines[maxLines - 1];
      lines[maxLines - 1] = (last.length >= cap - 1 ? last.slice(0, cap - 2) : last).replace(/[\s.,;:!?-]+$/, "") + "…";
    }
  }
  return lines;
}

function groupDigestItemsForCard(items, slots = null, softSlot = null) {
  const map = new Map();
  for (const it of items || []) {
    if (!it || !String(it.text || "").trim()) continue;
    const gid = String(it.slotId || it.slotNum || it.hex || "custom");
    if (!map.has(gid)) {
      map.set(gid, {
        slotId: gid,
        slotNum: String(it.slotNum || "custom"),
        hex: validHex(it.hex, "#64748B"),
        name: String(it.slotName || "Highlighted"),
        label: String(it.slotLabel || ""),
        items: [],
      });
    }
    map.get(gid).items.push({
      text: String(it.text || "").trim(),
      comment: String(it.comment || "").trim(),
      pageLabel: String(it.pageLabel || "").trim(),
      kind: String(it.kind || "highlight"),
    });
  }
  const order = slotSortOrder(slots, softSlot);
  return [...map.values()].sort((a, b) => {
    const ia = order.indexOf(a.slotId);
    const ib = order.indexOf(b.slotId);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return String(a.name || "").localeCompare(String(b.name || ""));
  });
}

function renderVisualSummaryCardSVG({
  title = "Visual Taxonomy Summary",
  groups = [],
  theme = "dark",
  subtitle = "",
  footerText = "",
  maxItemsPerGroup = 4,
} = {}) {
  const isLight = String(theme || "dark").toLowerCase() === "light";
  const W = 760;
  const PAD_X = 28;
  const INNER_W = W - PAD_X * 2; // 704
  const COL_GAP = 16;
  const COL_W = Math.floor((INNER_W - COL_GAP) / 2); // 344
  const ROW_GAP = 14;

  const pal = isLight
    ? {
        bg: "#f8fafc",
        border: "#cbd5e1",
        chrome: "#eef2f6",
        chromeLine: "#cbd5e1",
        chromeText: "#334155",
        pillBg: "#e2e8f0",
        pillBorder: "#cbd5e1",
        pillText: "#0369a1",
        title: "#0f172a",
        sub: "#475569",
        body: "#1e293b",
        comment: "#475569",
        page: "#0284c7",
        footer: "#64748b",
      }
    : {
        bg: "#1f2128",
        border: "#363945",
        chrome: "#2a2d35",
        chromeLine: "#383c48",
        chromeText: "#c4c8d4",
        pillBg: "#333642",
        pillBorder: "#484d5c",
        pillText: "#9ae0ff",
        title: "#e6e9f0",
        sub: "#8b909c",
        body: "#d4d8e0",
        comment: "#9da3b0",
        page: "#58b8ff",
        footer: "#7E8386",
      };

  const normGroups = (Array.isArray(groups) ? groups : [])
    .map((g) => {
      const rawItems = Array.isArray(g?.items) ? g.items : Array.isArray(g?.quotes) ? g.quotes : [];
      const hex = validHex(g?.hex || g?.slot?.hex, "#64748B");
      const name = stripLeadingCardEmoji(g?.name || g?.slot?.name || "Category");
      const label = String(g?.label || g?.slot?.label || "").trim();
      return {
        hex,
        name: name || "Category",
        label,
        items: rawItems
          .filter((it) => it && String(it.text || "").trim())
          .map((it) => ({
            text: String(it.text || "").replace(/\s+/g, " ").trim(),
            comment: String(it.comment || it.reason || "").replace(/\s+/g, " ").trim(),
            pageLabel: String(it.pageLabel || it.pageDisplay || "").trim(),
          })),
      };
    })
    .filter((g) => g.items.length > 0);

  const totalItems = normGroups.reduce((a, g) => a + g.items.length, 0);
  const dotColors = [
    normGroups[0]?.hex || "#FF6666",
    normGroups[1]?.hex || "#FFD400",
    normGroups[2]?.hex || "#5FB236",
  ];

  const cleanTitle = stripLeadingCardEmoji(title) || "Taxonomy Summary";
  const titleLines = wrapSvgCardLines(cleanTitle, 64, 2);
  const badgeStr =
    normGroups.length > 0
      ? `${totalItems} passage${totalItems === 1 ? "" : "s"} · ${normGroups.length} categor${normGroups.length === 1 ? "y" : "ies"}`
      : "Taxonomy Card";
  const subStr =
    subtitle ||
    (normGroups.length > 0
      ? `${totalItems} coded passage${totalItems === 1 ? "" : "s"} across ${normGroups.length} taxonomy categor${normGroups.length === 1 ? "y" : "ies"} · Live custom palette colors`
      : "Highlight or AI Zing passages, then insert a Visual Taxonomy Summary Card");

  const measureBox = (g, boxW) => {
    const c = resolveCardColors(g.hex, isLight);
    const countStr = ` (${g.items.length})`;
    const maxHeadChars = Math.floor((boxW - 60) / 6.7);
    const availLabel = maxHeadChars - g.name.length - countStr.length - 3;
    let shortLabel = "";
    if (g.label && availLabel >= 8) {
      shortLabel =
        g.label.length > availLabel
          ? g.label.slice(0, availLabel - 1).replace(/[\s,;:.-]+$/, "") + "…"
          : g.label;
    }
    let headText = `${g.name}${shortLabel ? ` — ${shortLabel}` : ""}${countStr}`;
    if (headText.length > maxHeadChars) {
      const availName = Math.max(8, maxHeadChars - countStr.length - 1);
      headText = `${g.name.slice(0, availName).replace(/[\s,;:.-]+$/, "")}…${countStr}`;
    }
    const bannerW = Math.min(boxW - 28, Math.max(132, Math.round(headText.length * 6.9 + 42)));

    const bodyMaxChars = Math.floor((boxW - 50) / 6.65);
    const maxLinesPerItem = boxW > 500 ? 2 : 3;
    const capItems = Math.max(1, Number(maxItemsPerGroup) || 4);
    const shown = g.items.slice(0, capItems);
    const overflow = Math.max(0, g.items.length - shown.length);

    const renderedItems = [];
    let y = 50;
    for (const it of shown) {
      const pTag = it.pageLabel ? ` (${/^p\./i.test(it.pageLabel) ? it.pageLabel : `p. ${it.pageLabel}`})` : "";
      const quoteBody = it.text.length > 185 ? it.text.slice(0, 184).trim() + "…" : it.text;
      const lines = wrapSvgCardLines(`“${quoteBody}”`, bodyMaxChars, maxLinesPerItem);
      const itemStartY = y;
      y += lines.length * 16.5;
      let commentLines = [];
      let commentStartY = 0;
      if (it.comment) {
        y += 2;
        commentStartY = y;
        commentLines = wrapSvgCardLines(`Note: ${it.comment}`, Math.floor((boxW - 66) / 6.1), 2);
        y += commentLines.length * 14.5;
      }
      y += 7;
      renderedItems.push({ lines, itemStartY, pTag, commentLines, commentStartY });
    }
    if (overflow > 0) {
      y += 14;
    }
    const h = Math.max(82, Math.ceil(y + 8));
    return { g, c, boxW, h, headText, bannerW, renderedItems, overflow };
  };

  // Build rows matching docs/summary-boxes.svg aesthetic:
  // 1 group -> full width; odd >=3 -> richest group full width on top + balanced 2-col rows below; even -> 2-col rows
  const rows = [];
  if (normGroups.length === 0) {
    rows.push({ kind: "empty", h: 74 });
  } else if (normGroups.length === 1) {
    rows.push({ kind: "full", box: measureBox(normGroups[0], INNER_W) });
  } else {
    let rest = normGroups.slice();
    if (rest.length % 2 === 1) {
      let bestIdx = 0;
      for (let i = 1; i < rest.length; i++) {
        if (rest[i].items.length > rest[bestIdx].items.length) bestIdx = i;
      }
      const [hero] = rest.splice(bestIdx, 1);
      rows.push({ kind: "full", box: measureBox(hero, INNER_W) });
    }
    for (let i = 0; i < rest.length; i += 2) {
      const left = measureBox(rest[i], COL_W);
      const right = measureBox(rest[i + 1], COL_W);
      const rowH = Math.max(left.h, right.h);
      left.h = rowH;
      right.h = rowH;
      rows.push({ kind: "pair", left, right, h: rowH });
    }
  }

  const headerEndY = 66 + (titleLines.length - 1) * 21 + 22;
  let curY = headerEndY + 12;
  const placed = [];
  for (const r of rows) {
    placed.push(Object.assign({ y: curY }, r));
    curY += (r.kind === "full" ? r.box.h : r.h) + ROW_GAP;
  }
  const totalH = Math.ceil(curY + 26);

  const renderBoxSvg = (b, x, y) => {
    const parts = [];
    parts.push(`  <g transform="translate(${x}, ${y})">`);
    parts.push(
      `    <rect width="${b.boxW}" height="${b.h}" rx="8" fill="${b.c.fill}" fill-opacity="${isLight ? "0.09" : "0.11"}" stroke="${b.c.stroke}" stroke-opacity="${isLight ? "0.42" : "0.38"}" stroke-width="1"/>`
    );
    parts.push(`    <rect x="0" y="0" width="4" height="${b.h}" rx="2" fill="${b.c.stroke}"/>`);
    parts.push(
      `    <rect x="14" y="10" width="${b.bannerW}" height="24" rx="5" fill="${b.c.fill}" fill-opacity="${isLight ? "0.18" : "0.22"}"/>`
    );
    parts.push(`    <circle cx="28" cy="22" r="5" fill="${b.c.stroke}"/>`);
    parts.push(
      `    <text x="40" y="26.5" font-size="12" font-weight="700" fill="${b.c.accentText}">${escapeSvgXml(b.headText)}</text>`
    );
    for (const item of b.renderedItems) {
      parts.push(`    <circle cx="22" cy="${Math.round(item.itemStartY - 4)}" r="2.5" fill="${b.c.accentText}"/>`);
      for (let li = 0; li < item.lines.length; li++) {
        const ly = Math.round(item.itemStartY + li * 16.5);
        const isLast = li === item.lines.length - 1;
        const pSpan =
          isLast && item.pTag
            ? ` <tspan fill="${pal.page}" font-size="11" font-weight="600">${escapeSvgXml(item.pTag.trim())}</tspan>`
            : "";
        parts.push(`    <text x="32" y="${ly}" font-size="11.8" fill="${pal.body}">${escapeSvgXml(item.lines[li])}${pSpan}</text>`);
      }
      if (item.commentLines.length) {
        parts.push(`    <circle cx="38" cy="${Math.round(item.commentStartY - 3)}" r="2" fill="${pal.footer}"/>`);
        for (let ci = 0; ci < item.commentLines.length; ci++) {
          const cy = Math.round(item.commentStartY + ci * 14.5);
          parts.push(
            `    <text x="47" y="${cy}" font-size="11" font-style="italic" fill="${pal.comment}">${escapeSvgXml(item.commentLines[ci])}</text>`
          );
        }
      }
    }
    if (b.overflow > 0) {
      parts.push(
        `    <text x="32" y="${b.h - 12}" font-size="10.8" font-style="italic" fill="${pal.comment}">+${b.overflow} more coded passage${b.overflow === 1 ? "" : "s"} in note</text>`
      );
    }
    parts.push("  </g>");
    return parts.join("\n");
  };

  const pillW = Math.min(240, Math.max(128, Math.round(badgeStr.length * 6.4 + 26)));
  const pillX = W - 16 - pillW;
  const footer = footerText || "Generated on the fly by Taxonomy Note-Taker · Colored dynamically from your active palette";

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${totalH}" viewBox="0 0 ${W} ${totalH}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif">`,
    `  <rect width="${W}" height="${totalH}" rx="12" fill="${pal.bg}" stroke="${pal.border}" stroke-width="1"/>`,
    `  <path d="M 12 0 H ${W - 12} A 12 12 0 0 1 ${W} 12 V 40 H 0 V 12 A 12 12 0 0 1 12 0 Z" fill="${pal.chrome}"/>`,
    `  <line x1="0" y1="40" x2="${W}" y2="40" stroke="${pal.chromeLine}" stroke-width="1"/>`,
    `  <circle cx="22" cy="20" r="6" fill="${dotColors[0]}"/>`,
    `  <circle cx="40" cy="20" r="6" fill="${dotColors[1]}"/>`,
    `  <circle cx="58" cy="20" r="6" fill="${dotColors[2]}"/>`,
    `  <text x="78" y="25" font-size="13" font-weight="600" fill="${pal.chromeText}">Visual Taxonomy Summary</text>`,
    `  <rect x="${pillX}" y="9" width="${pillW}" height="22" rx="11" fill="${pal.pillBg}" stroke="${pal.pillBorder}" stroke-width="1"/>`,
    `  <text x="${Math.round(pillX + pillW / 2)}" y="24" text-anchor="middle" font-size="11" font-weight="600" fill="${pal.pillText}">${escapeSvgXml(badgeStr)}</text>`,
    ...titleLines.map(
      (ln, idx) =>
        `  <text x="${PAD_X}" y="${66 + idx * 21}" font-size="16.5" font-weight="700" fill="${pal.title}">${escapeSvgXml(ln)}</text>`
    ),
    `  <text x="${PAD_X}" y="${headerEndY}" font-size="11.5" fill="${pal.sub}">${escapeSvgXml(subStr)}</text>`,
  ];

  for (const r of placed) {
    if (r.kind === "empty") {
      svg.push(`  <g transform="translate(${PAD_X}, ${r.y})">`);
      svg.push(`    <rect width="${INNER_W}" height="${r.h}" rx="8" fill="${pal.chrome}" stroke="${pal.border}" stroke-dasharray="4 4"/>`);
      svg.push(`    <text x="${INNER_W / 2}" y="42" text-anchor="middle" font-size="12.5" fill="${pal.sub}">No color-coded passages yet — highlight or AI Zing text, then insert this card again.</text>`);
      svg.push("  </g>");
    } else if (r.kind === "full") {
      svg.push(renderBoxSvg(r.box, PAD_X, r.y));
    } else {
      svg.push(renderBoxSvg(r.left, PAD_X, r.y));
      svg.push(renderBoxSvg(r.right, PAD_X + COL_W + COL_GAP, r.y));
    }
  }

  svg.push(`  <text x="${PAD_X}" y="${totalH - 12}" font-size="10.5" fill="${pal.footer}">${escapeSvgXml(footer)}</text>`);
  svg.push("</svg>");
  return svg.join("\n");
}

function renderTaxonomyKeyCardSVG({
  slots = DEFAULT_SLOTS,
  softSlot = null,
  title = "Semantic Taxonomy Color Key",
  theme = "dark",
  footerText = "",
} = {}) {
  const isLight = String(theme || "dark").toLowerCase() === "light";
  const W = 760;
  const PAD_X = 28;
  const INNER_W = W - PAD_X * 2; // 704
  const COL_GAP = 14;
  const COL_W = Math.floor((INNER_W - COL_GAP) / 2); // 345
  const ROW_GAP = 12;

  const pal = isLight
    ? {
        bg: "#f8fafc",
        border: "#cbd5e1",
        chrome: "#eef2f6",
        chromeLine: "#cbd5e1",
        chromeText: "#334155",
        pillBg: "#e2e8f0",
        pillBorder: "#cbd5e1",
        pillText: "#0369a1",
        title: "#0f172a",
        sub: "#475569",
        body: "#334155",
        kbdBg: "#e2e8f0",
        kbdText: "#334155",
        footer: "#64748b",
      }
    : {
        bg: "#1f2128",
        border: "#363945",
        chrome: "#2a2d35",
        chromeLine: "#383c48",
        chromeText: "#c4c8d4",
        pillBg: "#333642",
        pillBorder: "#484d5c",
        pillText: "#9ae0ff",
        title: "#e6e9f0",
        sub: "#8b909c",
        body: "#cfd4de",
        kbdBg: "#2e323d",
        kbdText: "#b8c0d0",
        footer: "#7E8386",
      };

  const active = (Array.isArray(slots) ? slots : DEFAULT_SLOTS)
    .filter((s) => s && s.enabled !== false)
    .map((s) => ({
      num: String(s.num || ""),
      shortcut: `Alt+${s.num}`,
      hex: validHex(s.hex, "#FFD400"),
      name: stripLeadingCardEmoji(s.name) || "Color",
      label: String(s.label || "").trim(),
    }));
  if (softSlot && softSlot.enabled !== false) {
    active.push({
      num: "S",
      shortcut: "Alt+Shift+8",
      hex: validHex(softSlot.hex, "#B0B4BC"),
      name: stripLeadingCardEmoji(softSlot.name) || "Soft Gray",
      label: String(softSlot.label || "Explicit Soft Gray").trim(),
    });
  }

  const dotColors = [
    active[2]?.hex || active[0]?.hex || "#FF6666",
    active[0]?.hex || "#FFD400",
    active[3]?.hex || active[1]?.hex || "#5FB236",
  ];

  const measureSlot = (sl, boxW) => {
    const c = resolveCardColors(sl.hex, isLight);
    const labelLines = wrapSvgCardLines(sl.label || sl.hex, Math.floor((boxW - 60) / 6.3), 2);
    const h = Math.max(58, 36 + labelLines.length * 15 + 10);
    return { sl, c, boxW, h, labelLines };
  };

  const rows = [];
  for (let i = 0; i < active.length; i += 2) {
    if (i + 1 < active.length) {
      const left = measureSlot(active[i], COL_W);
      const right = measureSlot(active[i + 1], COL_W);
      const rowH = Math.max(left.h, right.h);
      left.h = rowH;
      right.h = rowH;
      rows.push({ kind: "pair", left, right, h: rowH });
    } else {
      const full = measureSlot(active[i], INNER_W);
      rows.push({ kind: "full", box: full, h: full.h });
    }
  }

  let curY = 100;
  const placed = [];
  for (const r of rows) {
    placed.push(Object.assign({ y: curY }, r));
    curY += r.h + ROW_GAP;
  }
  const totalH = Math.ceil(Math.max(180, curY + 26));

  const renderSlotSvg = (b, x, y) => {
    const numInk = hexLuminance(b.sl.hex) > 0.45 ? "#1b1b1b" : "#ffffff";
    const kbdW = Math.max(44, b.sl.shortcut.length * 6.4 + 14);
    const kbdX = b.boxW - 12 - kbdW;
    const parts = [
      `  <g transform="translate(${x}, ${y})">`,
      `    <rect width="${b.boxW}" height="${b.h}" rx="8" fill="${b.c.fill}" fill-opacity="${isLight ? "0.09" : "0.11"}" stroke="${b.c.stroke}" stroke-opacity="${isLight ? "0.42" : "0.38"}" stroke-width="1"/>`,
      `    <rect x="0" y="0" width="4" height="${b.h}" rx="2" fill="${b.c.stroke}"/>`,
      `    <circle cx="24" cy="23" r="9.5" fill="${b.sl.hex}" stroke="${b.c.stroke}" stroke-width="1"/>`,
      `    <text x="24" y="26.5" text-anchor="middle" font-size="10" font-weight="700" fill="${numInk}">${escapeSvgXml(b.sl.num)}</text>`,
      `    <text x="42" y="27" font-size="13" font-weight="700" fill="${b.c.accentText}">${escapeSvgXml(b.sl.name)}</text>`,
      `    <rect x="${kbdX}" y="13" width="${kbdW}" height="18" rx="5" fill="${pal.kbdBg}"/>`,
      `    <text x="${Math.round(kbdX + kbdW / 2)}" y="25.5" text-anchor="middle" font-size="10" font-weight="600" fill="${pal.kbdText}">${escapeSvgXml(b.sl.shortcut)}</text>`,
    ];
    for (let li = 0; li < b.labelLines.length; li++) {
      parts.push(
        `    <text x="42" y="${45 + li * 15}" font-size="11.4" fill="${pal.body}">${escapeSvgXml(b.labelLines[li])}</text>`
      );
    }
    parts.push("  </g>");
    return parts.join("\n");
  };

  const badgeStr = `${active.length} Active Categor${active.length === 1 ? "y" : "ies"}`;
  const pillW = Math.max(128, Math.round(badgeStr.length * 6.5 + 24));
  const pillX = W - 16 - pillW;
  const footer = footerText || "Taxonomy Note-Taker · Dynamic Color Key Card (Alt+1..9 text · Shift+Click highlight · U underline)";

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${totalH}" viewBox="0 0 ${W} ${totalH}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif">`,
    `  <rect width="${W}" height="${totalH}" rx="12" fill="${pal.bg}" stroke="${pal.border}" stroke-width="1"/>`,
    `  <path d="M 12 0 H ${W - 12} A 12 12 0 0 1 ${W} 12 V 40 H 0 V 12 A 12 12 0 0 1 12 0 Z" fill="${pal.chrome}"/>`,
    `  <line x1="0" y1="40" x2="${W}" y2="40" stroke="${pal.chromeLine}" stroke-width="1"/>`,
    `  <circle cx="22" cy="20" r="6" fill="${dotColors[0]}"/>`,
    `  <circle cx="40" cy="20" r="6" fill="${dotColors[1]}"/>`,
    `  <circle cx="58" cy="20" r="6" fill="${dotColors[2]}"/>`,
    `  <text x="78" y="25" font-size="13" font-weight="600" fill="${pal.chromeText}">Visual Taxonomy Key</text>`,
    `  <rect x="${pillX}" y="9" width="${pillW}" height="22" rx="11" fill="${pal.pillBg}" stroke="${pal.pillBorder}" stroke-width="1"/>`,
    `  <text x="${Math.round(pillX + pillW / 2)}" y="24" text-anchor="middle" font-size="11" font-weight="600" fill="${pal.pillText}">${escapeSvgXml(badgeStr)}</text>`,
    `  <text x="${PAD_X}" y="68" font-size="16.5" font-weight="700" fill="${pal.title}">${escapeSvgXml(stripLeadingCardEmoji(title) || "Semantic Taxonomy Color Key")}</text>`,
    `  <text x="${PAD_X}" y="86" font-size="11.5" fill="${pal.sub}">Active semantic coding palette · Live colors, keyboard shortcuts &amp; analytical meanings</text>`,
  ];

  for (const r of placed) {
    if (r.kind === "full") {
      svg.push(renderSlotSvg(r.box, PAD_X, r.y));
    } else {
      svg.push(renderSlotSvg(r.left, PAD_X, r.y));
      svg.push(renderSlotSvg(r.right, PAD_X + COL_W + COL_GAP, r.y));
    }
  }

  svg.push(`  <text x="${PAD_X}" y="${totalH - 12}" font-size="10.5" fill="${pal.footer}">${escapeSvgXml(footer)}</text>`);
  svg.push("</svg>");
  return svg.join("\n");
}

function validHex(v, fallback) {
  let s = String(v || "").trim();
  if (/^[0-9a-f]{6}$/i.test(s)) s = "#" + s;
  return HEX_RE.test(s) ? s.toUpperCase() : fallback;
}

function hexToRgb(hex) {
  const h = validHex(hex, "#888888").slice(1);
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hexLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function parseAnyColorToHex(raw) {
  const s = String(raw || "").trim();
  const h8 = /^#([0-9a-f]{6})[0-9a-f]{2}$/i.exec(s);
  if (h8) return ("#" + h8[1]).toUpperCase();
  const h6 = /^#([0-9a-f]{6})$/i.exec(s);
  if (h6) return ("#" + h6[1]).toUpperCase();
  const h3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  if (h3) return ("#" + h3[1] + h3[1] + h3[2] + h3[2] + h3[3] + h3[3]).toUpperCase();
  const rgb = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i.exec(s);
  if (rgb) {
    const toH = (n) => Math.max(0, Math.min(255, parseInt(n, 10))).toString(16).padStart(2, "0");
    return ("#" + toH(rgb[1]) + toH(rgb[2]) + toH(rgb[3])).toUpperCase();
  }
  return "";
}

function colorDistance(hexA, hexB) {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function stripTextColorOnly(s) {
  let prev = "";
  let cur = String(s || "");
  while (cur !== prev) {
    prev = cur;
    cur = cur
      .replace(/<span\b([^>]*)>([\s\S]*?)<\/span>/gi, (full, attrs, inner) => {
        const sm = /\bstyle=["']([^"']*)["']/i.exec(attrs || "");
        if (!sm) return full;
        const st = sm[1];
        if (/background-color\s*:/i.test(st)) return full;
        if (!/(?:^|;)\s*color\s*:/i.test(st)) return full;
        return inner;
      })
      .replace(/<font\s+color=["'][^"']+["']\s*>([\s\S]*?)<\/font>/gi, "$1");
  }
  return cur;
}

function stripHighlightOnly(s) {
  let prev = "";
  let cur = String(s || "");
  while (cur !== prev) {
    prev = cur;
    cur = cur
      .replace(/<span\b([^>]*)>([\s\S]*?)<\/span>/gi, (full, attrs, inner) => {
        const sm = /\bstyle=["']([^"']*)["']/i.exec(attrs || "");
        if (!sm || !/background-color\s*:/i.test(sm[1])) return full;
        return inner;
      })
      .replace(/<mark\b[^>]*>([\s\S]*?)<\/mark>/gi, "$1");
  }
  return cur;
}

function stripUnderlineColorOnly(s) {
  let prev = "";
  let cur = String(s || "");
  while (cur !== prev) {
    prev = cur;
    cur = cur.replace(/<u\b([^>]*)>([\s\S]*?)<\/u>/gi, (full, attrs, inner) => {
      const sm = /\bstyle=["']([^"']*)["']/i.exec(attrs || "");
      const hasUlStyle = sm && /(?:text-decoration-color|border-bottom)\s*:/i.test(sm[1]);
      const hasUlData = /\bdata-tzs-ul-color\s*=/i.test(attrs || "");
      if (!hasUlStyle && !hasUlData) return full;
      return inner;
    });
  }
  return cur;
}

function stripColorMarkup(s) {
  let prev = "";
  let cur = String(s || "");
  while (cur !== prev) {
    prev = cur;
    cur = stripUnderlineColorOnly(stripHighlightOnly(stripTextColorOnly(cur)));
    cur = cur.replace(/<span\s+[^>]*style=["'][^"']*(?:background-)?color:\s*[^"']+["'][^>]*>([\s\S]*?)<\/span>/gi, "$1");
  }
  return cur;
}

function stripHtmlTags(s) {
  return String(s || "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function matchColorToSlot(hex, markClass, slots, softSlot) {
  const all = [...(slots || DEFAULT_SLOTS)];
  if (softSlot) all.push(softSlot);
  if (markClass) {
    const byMark = all.find((sl) => sl.mark === markClass);
    if (byMark) return byMark;
  }
  const norm = parseAnyColorToHex(hex);
  if (!norm) return null;
  const exact = all.find((sl) => validHex(sl.hex, "") === norm);
  if (exact) return exact;
  let best = null;
  let bestDist = Infinity;
  for (const sl of all) {
    const d = colorDistance(norm, validHex(sl.hex, "#888888"));
    if (d <= 72 && d < bestDist) {
      bestDist = d;
      best = sl;
    }
  }
  return best;
}

function decodeHtmlEntities(s) {
  return String(s || "")
    .replace(/&#x26;/gi, "&")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"');
}

function extractPageLabelFromLink(labelText, url) {
  const lbl = String(labelText || "").trim();
  const mLbl = /(?:^|[\s,])(?:p\.?\s*|page\s+)([0-9ivxlcdm]+)\b/i.exec(lbl);
  if (mLbl) return mLbl[1];
  const decoded = decodeHtmlEntities(url);
  const mPage = /[?&]page=(\d+)/i.exec(decoded);
  if (mPage) return mPage[1];
  const mNav = /[?&]navigation=([^&#]+)/i.exec(decoded);
  if (mNav) {
    try {
      const nav = JSON.parse(decodeURIComponent(mNav[1]));
      if (nav && Number.isInteger(nav.pageIndex) && nav.pageIndex >= 0) {
        return String(nav.pageIndex + 1);
      }
    } catch (_) {}
  }
  return "";
}

function extractBackLinkForSpan(innerHtml, trailingSlice) {
  const linkRes = [
    /<a\s+[^>]*href=["']((?:zotero:\/\/|obsidian:\/\/zotflow)[^"']+)["'][^>]*>([\s\S]*?)<\/a>/i,
    /\[([^\]]+)\]\(((?:zotero:\/\/|obsidian:\/\/zotflow)[^)\s]+)\)/i,
    /((?:zotero:\/\/open-pdf\/|obsidian:\/\/zotflow\?)[^\s)\]<>"']+)/i,
  ];
  for (const source of [String(innerHtml || ""), String(trailingSlice || "")]) {
    for (let i = 0; i < linkRes.length; i++) {
      const m = linkRes[i].exec(source);
      if (!m) continue;
      if (i === 0) {
        const url = decodeHtmlEntities(m[1]);
        const lbl = stripHtmlTags(m[2]);
        return { linkUrl: url, pageLabel: extractPageLabelFromLink(lbl, url) };
      }
      if (i === 1) {
        const url = decodeHtmlEntities(m[2]);
        return { linkUrl: url, pageLabel: extractPageLabelFromLink(m[1], url) };
      }
      const url = decodeHtmlEntities(m[1]);
      return { linkUrl: url, pageLabel: extractPageLabelFromLink("", url) };
    }
  }
  return { linkUrl: "", pageLabel: "" };
}

function slotSortOrder(slots, softSlot) {
  const order = (slots || DEFAULT_SLOTS).map((s) => s.id);
  if (softSlot?.id) order.push(softSlot.id);
  else order.push("soft");
  return order;
}

function extractCodedPassages(markdownText, slots, softSlot) {
  const lines = String(markdownText || "").split(/\r?\n/);
  const items = [];
  const patterns = [
    { kind: "text", re: /<span\s+[^>]*style=["'](?:[^"']*;)?\s*color:\s*([^"';]+)[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi },
    { kind: "text", re: /<font\s+color=["']([^"']+)["']\s*>([\s\S]*?)<\/font>/gi },
    { kind: "highlight", re: /<span\s+[^>]*style=["'](?:[^"']*;)?\s*background-color:\s*([^"';]+)[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi },
    { kind: "highlight", re: /<mark\s+[^>]*class=["']([^"']+)["'][^>]*>([\s\S]*?)<\/mark>/gi, isMark: true },
    { kind: "underline", re: /<u\s+[^>]*style=["'](?:[^"']*;)?\s*text-decoration-color:\s*([^"';]+)[^"']*["'][^>]*>([\s\S]*?)<\/u>/gi },
  ];

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    if (!line) continue;

    // Recognize ZotFlow literature-note annotation callouts (> [!zotflow-highlight-#hex] [Title, p.X](obsidian://zotflow?...))
    const zfCallout = /^>\s*\[!zotflow-(highlight|underline|note)-(#?[0-9a-f]{6})\]\s*(.*)$/i.exec(line);
    if (zfCallout) {
      const kind = zfCallout[1].toLowerCase();
      const hex = parseAnyColorToHex(zfCallout[2]);
      const headerRest = zfCallout[3] || "";
      const linkInfo = extractBackLinkForSpan("", headerRest);
      const quoteParts = [];
      const commentParts = [];
      let j = lineIdx + 1;
      while (j < lines.length && /^>/.test(lines[j])) {
        const bodyLine = lines[j].replace(/^>\s?/, "");
        if (/^<!--\s*ZF_ANNO_/.test(bodyLine.trim())) {
          j++;
          continue;
        }
        if (/^>\s*/.test(bodyLine)) {
          const q = bodyLine.replace(/^>\s?/, "").trim();
          if (q) quoteParts.push(q);
        } else if (bodyLine.trim()) {
          commentParts.push(bodyLine.trim());
        }
        j++;
      }
      const text = stripHtmlTags(quoteParts.join(" ") || commentParts.join(" "));
      const comment = quoteParts.length ? stripHtmlTags(commentParts.join(" ")) : "";
      if (text && hex) {
        const slot = matchColorToSlot(hex, "", slots, softSlot);
        const slotId = slot ? slot.id : `other:${hex}`;
        items.push({
          line: lineIdx,
          col: 0,
          kind,
          text,
          comment,
          linkUrl: linkInfo.linkUrl,
          pageLabel: linkInfo.pageLabel,
          source: "note",
          hex: slot ? validHex(slot.hex, hex) : hex,
          slotNum: slot ? slot.num : "custom",
          slotId,
          slotEmoji: slot ? normalizeSlotEmoji(slot.emoji) : "●",
          slotName: slot ? slot.name : hex,
          slotLabel: slot ? slot.label : "Custom Color",
        });
      }
      lineIdx = j - 1;
      continue;
    }

    if (!line.includes("<span") && !line.includes("<mark") && !line.includes("<u ") && !line.includes("<font")) {
      continue;
    }
    const lineSeen = new Set();
    const lineItems = [];
    for (const pat of patterns) {
      pat.re.lastIndex = 0;
      let m;
      while ((m = pat.re.exec(line)) !== null) {
        const rawAttr = m[1] || "";
        const innerHtml = m[2] || "";
        const text = stripHtmlTags(innerHtml);
        if (!text || /^[\u25CF\u25CB\u25AA\u25AB\u2022]+$/.test(text)) continue;
        let markClass = "";
        let hex = "";
        if (pat.isMark) {
          markClass = rawAttr.split(/\s+/).find((c) => c.startsWith("hl-")) || "";
          if (!markClass) continue;
        } else {
          hex = parseAnyColorToHex(rawAttr);
          if (!hex) continue;
        }
        const afterEnd = m.index + m[0].length;
        const rest = line.slice(afterEnd);
        const nextTagRel = rest.search(/<(?:span|mark|font|u)\b/i);
        const trailingSlice = nextTagRel === -1 ? rest : rest.slice(0, nextTagRel);
        const linkInfo = extractBackLinkForSpan(innerHtml, trailingSlice);

        const slot = matchColorToSlot(hex, markClass, slots, softSlot);
        const slotId = slot ? slot.id : `other:${hex}`;
        // Deduplicate same-color layered highlight + underline on identical text while preserving cross-category dual-coding
        const dedupKey = `${slotId}|${text}|${linkInfo.linkUrl}`;
        if (lineSeen.has(dedupKey)) continue;
        lineSeen.add(dedupKey);
        const titleMatch = /\btitle=["']([^"']+)["']/i.exec(m[0]);
        const titleComment = titleMatch
          ? titleMatch[1]
              .replace(/&quot;/g, '"')
              .replace(/&amp;/g, "&")
              .replace(/&lt;/g, "<")
              .replace(/&gt;/g, ">")
              .trim()
          : "";
        lineItems.push({
          line: lineIdx,
          col: m.index,
          kind: pat.kind,
          text,
          comment: titleComment,
          linkUrl: linkInfo.linkUrl,
          pageLabel: linkInfo.pageLabel,
          source: "note",
          hex: slot ? validHex(slot.hex, hex || "#888888") : hex,
          slotNum: slot ? slot.num : "custom",
          slotId,
          slotEmoji: slot ? normalizeSlotEmoji(slot.emoji) : "●",
          slotName: slot ? slot.name : hex,
          slotLabel: slot ? slot.label : "Custom Color",
        });
      }
    }
    lineItems.sort((a, b) => a.col - b.col);
    for (const it of lineItems) items.push(it);
  }

  // Multi-line highlight pass: capture <mark>, colored <span>, or colored <u> spanning line breaks
  const fullSrc = String(markdownText || "");
  if (fullSrc.includes("\n") && (fullSrc.includes("<span") || fullSrc.includes("<mark") || fullSrc.includes("<u "))) {
    const seenKeys = new Set(items.map((it) => `${it.slotId}|${it.text}`));
    const lineOfOffset = (off) => {
      let ln = 0;
      for (let i = 0; i < off && i < fullSrc.length; i++) if (fullSrc.charCodeAt(i) === 10) ln++;
      return ln;
    };
    for (const pat of patterns) {
      pat.re.lastIndex = 0;
      let m;
      while ((m = pat.re.exec(fullSrc)) !== null) {
        const innerHtml = m[2] || "";
        if (!innerHtml.includes("\n")) continue;
        const text = stripHtmlTags(innerHtml).replace(/\s+/g, " ").trim();
        if (!text || /^[\u25CF\u25CB\u25AA\u25AB\u2022]+$/.test(text)) continue;
        let markClass = "";
        let hex = "";
        if (pat.isMark) {
          markClass = (m[1] || "").split(/\s+/).find((c) => c.startsWith("hl-")) || "";
          if (!markClass) continue;
        } else {
          hex = parseAnyColorToHex(m[1] || "");
          if (!hex) continue;
        }
        const slot = matchColorToSlot(hex, markClass, slots, softSlot);
        const slotId = slot ? slot.id : `other:${hex}`;
        const key = `${slotId}|${text}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        const afterEnd = m.index + m[0].length;
        const rest = fullSrc.slice(afterEnd, afterEnd + 240).split(/\r?\n/)[0];
        const linkInfo = extractBackLinkForSpan(innerHtml, rest);
        items.push({
          line: lineOfOffset(m.index),
          col: 0,
          kind: pat.kind,
          text,
          comment: "",
          linkUrl: linkInfo.linkUrl,
          pageLabel: linkInfo.pageLabel,
          source: "note",
          hex: slot ? validHex(slot.hex, hex || "#888888") : hex,
          slotNum: slot ? slot.num : "custom",
          slotId,
          slotEmoji: slot ? normalizeSlotEmoji(slot.emoji) : "●",
          slotName: slot ? slot.name : hex,
          slotLabel: slot ? slot.label : "Custom Color",
        });
      }
    }
    items.sort((a, b) => a.line - b.line || a.col - b.col);
  }
  return items;
}

function formatLinkSuffix(it) {
  if (!it || !it.linkUrl) return "";
  const rawLbl = String(it.pageLabel || "").trim();
  const lbl = rawLbl ? (/^p\./i.test(rawLbl) ? rawLbl : `p. ${rawLbl}`) : "PDF";
  return ` ([${lbl}](${it.linkUrl}))`;
}

function formatDigestMarkdown(items, mode = "markdown", slots = null, softSlot = null) {
  const fmt = mode === true ? "callout" : mode === false ? "markdown" : mode || "markdown";
  const groupsMap = new Map();
  for (const it of items || []) {
    if (!groupsMap.has(it.slotId)) {
      groupsMap.set(it.slotId, {
        slotId: it.slotId,
        slotNum: it.slotNum || "custom",
        emoji: it.slotEmoji,
        name: it.slotName,
        label: it.slotLabel,
        hex: it.hex,
        items: [],
      });
    }
    groupsMap.get(it.slotId).items.push(it);
  }

  const order = slotSortOrder(slots, softSlot);
  const groups = [...groupsMap.values()].sort((a, b) => {
    const ia = order.indexOf(a.slotId);
    const ib = order.indexOf(b.slotId);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return String(a.name || "").localeCompare(String(b.name || ""));
  });

  const out = [];
  if (fmt === "boxes") {
    for (const g of groups) {
      const calloutType = `tnt-${g.slotNum || "custom"}`;
      const dot = formatSlotDotHTML(g.hex);
      const head = `${dot} ${g.name}${g.label ? ` — ${g.label}` : ""} (${g.items.length})`;
      out.push(`> [!${calloutType}] ${head}`);
      for (const it of g.items) {
        const tag =
          it.kind === "highlight"
            ? " *(highlight)*"
            : it.kind === "underline"
            ? " *(underline)*"
            : it.kind === "note"
            ? " *(note)*"
            : it.kind === "image"
            ? " *(image)*"
            : "";
        const linkPart = formatLinkSuffix(it);
        out.push(`> - ${it.text}${tag}${linkPart}`);
        if (it.comment) out.push(`>   - *Note:* ${it.comment}`);
      }
      out.push("");
    }
    return out.join("\n").trimEnd();
  }

  if (fmt === "callout") {
    out.push(`> [!abstract]- Taxonomy Digest (${items.length} coded passage${items.length === 1 ? "" : "s"})`);
  }
  for (const g of groups) {
    const dot = formatSlotDotHTML(g.hex);
    const head = `${dot} **${g.name}**${g.label ? ` — ${g.label}` : ""} (${g.items.length})`;
    if (fmt === "callout") {
      out.push(`> ${head}`);
      for (const it of g.items) {
        const tag =
          it.kind === "highlight"
            ? " *(highlight)*"
            : it.kind === "underline"
            ? " *(underline)*"
            : it.kind === "note"
            ? " *(note)*"
            : "";
        const linkPart = formatLinkSuffix(it);
        out.push(`> - ${it.text}${tag}${linkPart}`);
        if (it.comment) out.push(`>   - *Note:* ${it.comment}`);
      }
      out.push(">");
    } else {
      out.push(`### ${head}`);
      for (const it of g.items) {
        const tag =
          it.kind === "highlight"
            ? " *(highlight)*"
            : it.kind === "underline"
            ? " *(underline)*"
            : it.kind === "note"
            ? " *(note)*"
            : "";
        const linkPart = formatLinkSuffix(it);
        const loc = linkPart ? "" : typeof it.line === "number" && it.line >= 0 ? ` *(L${it.line + 1})*` : "";
        out.push(`- ${it.text}${tag}${linkPart}${loc}`);
        if (it.comment) out.push(`  - *Note:* ${it.comment}`);
      }
      out.push("");
    }
  }
  return out.join("\n").trimEnd();
}

function extractZotFlowAnnotationsToItems(rawAnnotations, slots, softSlot, fallbackLibraryID) {
  const list = (rawAnnotations || [])
    .filter((rec) => rec && !rec.trashed && (rec.itemType === "annotation" || rec.raw?.data?.itemType === "annotation"))
    .slice()
    .sort((a, b) => {
      const sa = String(a.raw?.data?.annotationSortIndex || a.annotationSortIndex || "");
      const sb = String(b.raw?.data?.annotationSortIndex || b.annotationSortIndex || "");
      return sa.localeCompare(sb);
    });

  const items = [];
  for (let i = 0; i < list.length; i++) {
    const rec = list[i];
    const d = rec.raw?.data || rec;
    const type = String(d.annotationType || "highlight").toLowerCase();
    const rawText = String(d.annotationText || "").replace(/\s+/g, " ").trim();
    const rawComment = String(d.annotationComment || "").replace(/\s+/g, " ").trim();
    let text = "";
    let comment = "";
    let kind = type;
    if (rawText) {
      text = rawText;
      comment = rawComment;
    } else if (rawComment) {
      text = type === "image" ? `[Image] ${rawComment}` : rawComment;
      comment = "";
      kind = type || "note";
    } else {
      continue;
    }

    let pageIndex = null;
    try {
      const pos = typeof d.annotationPosition === "string" ? JSON.parse(d.annotationPosition) : d.annotationPosition;
      if (pos && Number.isInteger(pos.pageIndex) && pos.pageIndex >= 0) pageIndex = pos.pageIndex;
    } catch (_) {}
    const rawPageLabel = String(d.annotationPageLabel || "").trim();
    const pageLabel = rawPageLabel || (pageIndex !== null ? String(pageIndex + 1) : "");

    const normHex = parseAnyColorToHex(d.annotationColor || "");
    const slot = normHex ? matchColorToSlot(normHex, "", slots, softSlot) : null;
    const libID = rec.libraryID != null ? rec.libraryID : fallbackLibraryID;
    const annKey = rec.key || d.key || "";
    const linkUrl =
      libID != null && annKey
        ? `obsidian://zotflow?type=open-annotation&libraryID=${encodeURIComponent(String(libID))}&key=${encodeURIComponent(String(annKey))}`
        : "";

    items.push({
      line: -1,
      col: i,
      kind,
      text,
      comment,
      linkUrl,
      pageLabel,
      source: "pdf",
      hex: slot ? validHex(slot.hex, normHex || "#888888") : normHex || "#888888",
      slotNum: slot ? slot.num : "custom",
      slotId: slot ? slot.id : normHex ? `other:${normHex}` : "other:uncolored",
      slotEmoji: slot ? slot.emoji : "🎨",
      slotName: slot ? slot.name : normHex || "Uncategorized",
      slotLabel: slot ? slot.label : normHex ? "Custom Color" : "Uncolored Annotation",
    });
  }
  return items;
}

function parseZotLitIndexedKey(raw) {
  const s = String(raw || "").trim();
  const m = /^([A-Z0-9]{8})(?:g(\d+))?$/i.exec(s);
  if (!m) return null;
  return { key: m[1].toUpperCase(), groupID: m[2] ? m[2] : null };
}

function extractZotLitAnnotationsToItems(rawAnnotations, slots, softSlot, fallbackGroupID = null) {
  const list = (rawAnnotations || [])
    .filter((rec) => rec && !rec.trashed)
    .slice()
    .sort((a, b) => {
      const da = a.data || a;
      const db = b.data || b;
      const sa = String(da.annotationSortIndex || da.sortIndex || "");
      const sb = String(db.annotationSortIndex || db.sortIndex || "");
      return sa.localeCompare(sb);
    });

  const items = [];
  for (let i = 0; i < list.length; i++) {
    const rec = list[i];
    const d = rec.data || rec;
    const type = String(d.annotationType || d.type || "highlight").toLowerCase();
    const rawText = String(d.annotationText ?? d.text ?? "").replace(/\s+/g, " ").trim();
    const rawComment = String(d.annotationComment ?? d.comment ?? "").replace(/\s+/g, " ").trim();
    let text = "";
    let comment = "";
    let kind = type;
    if (rawText) {
      text = rawText;
      comment = rawComment;
    } else if (rawComment) {
      text = type === "image" ? `[Image] ${rawComment}` : rawComment;
      comment = "";
      kind = type || "note";
    } else {
      continue;
    }

    let pageIndex = null;
    try {
      const rawPos = d.annotationPosition !== undefined ? d.annotationPosition : d.position;
      const pos = typeof rawPos === "string" ? JSON.parse(rawPos) : rawPos;
      if (pos && Number.isInteger(pos.pageIndex) && pos.pageIndex >= 0) pageIndex = pos.pageIndex;
    } catch (_) {}
    const rawPageLabel = String(d.annotationPageLabel ?? d.pageLabel ?? "").trim();
    const pageLabel = rawPageLabel || (pageIndex !== null ? String(pageIndex + 1) : "");

    const normHex = parseAnyColorToHex(d.annotationColor ?? d.color ?? "");
    const slot = normHex ? matchColorToSlot(normHex, "", slots, softSlot) : null;
    const annKey = rec.key || d.key || "";
    const parentKey = d.parentItem || d.parentKey || rec.parentKey || "";
    const grp =
      rec.groupID ??
      d.groupID ??
      (rec.library && rec.library.type === "group" ? rec.library.id : null) ??
      fallbackGroupID;
    const libPath = grp ? `groups/${encodeURIComponent(String(grp))}` : "library";
    const pageParam = pageIndex !== null ? `page=${pageIndex + 1}` : pageLabel ? `page=${encodeURIComponent(pageLabel)}` : "";
    const annParam = annKey ? `annotation=${encodeURIComponent(String(annKey))}` : "";
    const qs = [pageParam, annParam].filter(Boolean).join("&");
    const linkUrl = parentKey
      ? `zotero://open-pdf/${libPath}/items/${encodeURIComponent(String(parentKey))}${qs ? `?${qs}` : ""}`
      : "";

    items.push({
      line: -1,
      col: i,
      kind,
      text,
      comment,
      linkUrl,
      pageLabel,
      source: "pdf",
      hex: slot ? validHex(slot.hex, normHex || "#888888") : normHex || "#888888",
      slotNum: slot ? slot.num : "custom",
      slotId: slot ? slot.id : normHex ? `other:${normHex}` : "other:uncolored",
      slotEmoji: slot ? slot.emoji : "🎨",
      slotName: slot ? slot.name : normHex || "Uncategorized",
      slotLabel: slot ? slot.label : normHex ? "Custom Color" : "Uncolored Annotation",
    });
  }
  return items;
}

function buildDynamicCalloutCSS(settings) {
  const rules = [];
  const slots = Array.isArray(settings?.slots) && settings.slots.length ? settings.slots : DEFAULT_SLOTS;
  const softSlot = settings?.softSlot || DEFAULT_SOFT_SLOT;
  for (const s of slots) {
    const hex = validHex(s.hex, "#FFD400");
    const [r, g, b] = hexToRgb(hex);
    rules.push(
      `.callout[data-callout="tnt-${s.num}"] { --callout-color: ${r}, ${g}, ${b}; --callout-icon: lucide-bookmark; border-left: 3px solid ${hex}; }`
    );
    if (hex === "#FFFFFF") {
      rules.push(
        `.theme-light .callout[data-callout="tnt-${s.num}"] { --callout-color: 100, 108, 120; border-left-color: #646c78; }`
      );
    }
  }
  const softHex = validHex(softSlot.hex, "#B0B4BC");
  const [sr, sg, sb] = hexToRgb(softHex);
  rules.push(
    `.callout[data-callout="tnt-soft"] { --callout-color: ${sr}, ${sg}, ${sb}; --callout-icon: lucide-file-text; border-left: 3px solid ${softHex}; }`
  );
  rules.push(
    `.callout[data-callout="tnt-custom"] { --callout-color: 148, 163, 184; --callout-icon: lucide-palette; border-left: 3px solid #94a3b8; }`
  );
  return rules;
}

function cleanPronounceText(raw) {
  return String(raw || "")
    .replace(/<[^>]+>/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

class TaxonomyDigestModal extends Modal {
  constructor(app, plugin, noteTitle, noteItems, editor, opts = {}) {
    super(app);
    this.plugin = plugin;
    this.noteTitle = noteTitle || "Current Note";
    this.noteItems = noteItems || [];
    this.pdfItems = opts.pdfItems || [];
    this.editor = editor || null;
    this.sourceFile = opts.sourceFile || null;
    this.zCtx = opts.zCtx || null;
    this.citekey = opts.citekey || "";
    this.sourceMode = opts.initialSource || (this.noteItems.length ? "note" : this.pdfItems.length ? "pdf" : "note");
    this.activeSlotId = "all";
    this.query = "";
  }

  get allItems() {
    return this.sourceMode === "pdf" ? this.pdfItems : this.noteItems;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    this.modalEl?.addClass?.("tnt-digest-modal-shell");
    contentEl.addClass("tnt-digest-modal");
    contentEl.addClass("tnt-aa-modal");
    renderTntModalHeader(contentEl, "Taxonomy Digest", "Taxonomy Digest", {
      subtitle: this.noteTitle,
    });

    if (!this.noteItems.length && !this.pdfItems.length) {
      contentEl.createEl("p", {
        cls: "tnt-modal-desc",
        text: "No semantic color, highlight, colored underline passages, or PDF annotations were found.",
      });
      const row = contentEl.createDiv({ cls: "tnt-modal-actions" });
      row.createEl("button", { text: "Close" }).addEventListener("click", () => this.close());
      return;
    }

    this.focusedIdx = -1;
    this._currentFiltered = [];

    const sourceWrap =
      this.noteItems.length && this.pdfItems.length ? contentEl.createDiv({ cls: "tnt-digest-sources" }) : null;

    const searchInp = contentEl.createEl("input", {
      type: "search",
      cls: "tnt-digest-search",
      placeholder: "Filter coded passages… (j/k move · 1–9 slot · 0 all · Enter jump · c copy)",
    });

    const pillWrap = contentEl.createDiv({ cls: "tnt-digest-pills" });
    const listWrap = contentEl.createDiv({ cls: "tnt-digest-list" });
    const footer = contentEl.createDiv({ cls: "tnt-modal-actions" });

    const buildCounts = () => {
      const counts = new Map();
      for (const it of this.allItems) {
        if (!counts.has(it.slotId)) {
          counts.set(it.slotId, {
            slotId: it.slotId,
            emoji: it.slotEmoji,
            name: it.slotName,
            label: it.slotLabel,
            hex: it.hex,
            count: 0,
          });
        }
        counts.get(it.slotId).count++;
      }
      return counts;
    };

    const getFiltered = () => {
      const q = this.query.trim().toLowerCase();
      return this.allItems.filter((it) => {
        if (this.activeSlotId !== "all" && it.slotId !== this.activeSlotId) return false;
        if (
          q &&
          !it.text.toLowerCase().includes(q) &&
          !(it.comment || "").toLowerCase().includes(q) &&
          !it.slotName.toLowerCase().includes(q) &&
          !it.slotLabel.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
    };

    const renderSources = () => {
      if (!sourceWrap) return;
      sourceWrap.empty();
      const mkSrc = (mode, label) => {
        const isActive = this.sourceMode === mode;
        const b = sourceWrap.createEl("button", {
          type: "button",
          cls: "tnt-digest-pill" + (isActive ? " is-active" : ""),
          text: label,
          attr: { "aria-pressed": isActive ? "true" : "false" },
        });
        b.addEventListener("click", () => {
          this.sourceMode = mode;
          this.activeSlotId = "all";
          renderSources();
          renderPills();
          renderList();
        });
      };
      mkSrc("note", `📝 Note Passages (${this.noteItems.length})`);
      mkSrc("pdf", `📄 PDF Annotations (${this.pdfItems.length})`);
    };

    const renderPills = () => {
      pillWrap.empty();
      const counts = buildCounts();
      const mkPill = (id, label, title, hex) => {
        const isActive = this.activeSlotId === id;
        const b = pillWrap.createEl("button", {
          type: "button",
          cls: "tnt-digest-pill" + (isActive ? " is-active" : ""),
          attr: { "aria-pressed": isActive ? "true" : "false" },
        });
        if (hex) {
          const dot = b.createSpan({ cls: "tnt-pill-dot" });
          dot.style.backgroundColor = hex;
          b.style.borderLeftColor = hex;
        }
        b.createSpan({ text: label });
        if (title) setObsTip(b, title);
        b.addEventListener("click", () => {
          this.activeSlotId = id;
          renderPills();
          renderList();
        });
      };
      mkPill("all", `All (${this.allItems.length})`, "Show all coded passages", "");
      for (const b of counts.values()) {
        mkPill(b.slotId, `${b.name} (${b.count})`, b.label || b.name, b.hex);
      }
    };

    const focusRowAt = (idx) => {
      if (!this._currentFiltered.length) {
        this.focusedIdx = -1;
        return;
      }
      this.focusedIdx = Math.max(0, Math.min(this._currentFiltered.length - 1, idx));
      const nodes = listWrap.querySelectorAll(".tnt-digest-item");
      nodes.forEach((n, i) => {
        n.classList.toggle("is-focused", i === this.focusedIdx);
        if (i === this.focusedIdx) {
          try {
            n.scrollIntoView({ block: "nearest" });
          } catch (_) {}
        }
      });
    };

    const jumpToPassage = async (it, newWindow = false) => {
      if (!it) return;
      if (newWindow) {
        if (it.source !== "pdf" && this.sourceFile && typeof openObsidianFileTarget === "function") {
          await openObsidianFileTarget(this.app, this.sourceFile, {
            newWindow: true,
            line: typeof it.line === "number" && it.line >= 0 ? it.line + 1 : undefined,
          });
          this.close();
          return;
        }
        if (it.linkUrl && typeof openObsidianPdfTarget === "function") {
          await openObsidianPdfTarget(this.app, it.linkUrl, { newWindow: true, page: it.pageLabel || undefined });
          this.close();
          return;
        }
      }
      if (it.source !== "pdf" && this.editor && typeof this.editor.setCursor === "function" && it.line >= 0) {
        try {
          this.editor.setCursor({ line: it.line, ch: 0 });
          if (typeof this.editor.scrollIntoView === "function") {
            this.editor.scrollIntoView({ from: { line: it.line, ch: 0 }, to: { line: it.line, ch: 0 } }, true);
          }
          if (typeof this.editor.focus === "function") this.editor.focus();
        } catch (_) {}
      } else if (it.linkUrl) {
        if (typeof openObsidianPdfTarget === "function" && /^zotero:\/\/open-pdf\//i.test(String(it.linkUrl || "").trim())) {
          await openObsidianPdfTarget(this.app, it.linkUrl, { newWindow: false, page: it.pageLabel || undefined });
          this.close();
          return;
        }
        const safeHref = String(it.linkUrl || "").trim();
        if (/^(?:https?:\/\/|zotero:\/\/|obsidian:\/\/)/i.test(safeHref)) {
          try {
            const w = this.contentEl?.ownerDocument?.defaultView || (typeof window !== "undefined" ? window : null);
            if (w && typeof w.open === "function") w.open(safeHref, "_blank", "noopener,noreferrer");
          } catch (_) {}
        }
      }
      this.close();
    };

    const renderList = () => {
      listWrap.empty();
      const filtered = getFiltered();
      this._currentFiltered = filtered;
      if (!filtered.length) {
        this.focusedIdx = -1;
        listWrap.createDiv({ cls: "tnt-modal-desc", text: "No passages match this filter." });
        return;
      }
      filtered.forEach((it, idx) => {
        const row = listWrap.createDiv({ cls: "tnt-digest-item" + (idx === this.focusedIdx ? " is-focused" : "") });
        row.style.borderLeftColor = it.hex;
        const meta = row.createDiv({ cls: "tnt-digest-meta" });
        const catSpan = meta.createSpan({ cls: "tnt-digest-cat" });
        const catDot = catSpan.createSpan({ cls: "tnt-pill-dot" });
        catDot.style.backgroundColor = it.hex;
        catSpan.createSpan({ text: it.slotName });
        const modeLbl =
          it.kind === "highlight"
            ? "Highlight"
            : it.kind === "underline"
            ? "Underline"
            : it.kind === "note"
            ? "Note"
            : it.kind === "image"
            ? "Image"
            : "Text";
        const locLbl = it.pageLabel
          ? /^p\./i.test(it.pageLabel)
            ? it.pageLabel
            : `p. ${it.pageLabel}`
          : typeof it.line === "number" && it.line >= 0
          ? `L${it.line + 1}`
          : "PDF";
        meta.createSpan({ cls: "tnt-digest-badge aa-lcd-readout", text: `${modeLbl} · ${locLbl}` });
        if ((it.source !== "pdf" && (this.sourceFile || this.editor)) || it.linkUrl) {
          const openBtn = meta.createEl("button", {
            type: "button",
            cls: "tnt-digest-open-btn",
            text: it.source === "pdf" ? "Open PDF" : "Open Note",
          });
          openBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            void jumpToPassage(it, false);
          });
          if (typeof pairButtonWithDualOpenPopout === "function" && (this.sourceFile || it.linkUrl)) {
            const cluster = pairButtonWithDualOpenPopout(openBtn, () => void jumpToPassage(it, true), {
              title: it.source === "pdf"
                ? "Open PDF in a floating pop-out Reader window"
                : "Open source note in a floating pop-out window",
            });
            if (cluster) cluster.addEventListener("click", (ev) => ev.stopPropagation());
          }
        }
        row.createDiv({ cls: "tnt-digest-text", text: it.text });
        if (it.comment) {
          row.createDiv({ cls: "tnt-digest-comment", text: `Note: ${it.comment}` });
        }
        row.addEventListener("click", () => {
          this.focusedIdx = idx;
          jumpToPassage(it);
        });
      });
    };

    searchInp.addEventListener("input", () => {
      this.query = searchInp.value;
      renderList();
    });

    const canInsert = !!(this.editor && typeof this.editor.replaceSelection === "function");
    const slots = this.plugin?.settings?.slots;
    const softSlot = this.plugin?.settings?.softSlot;

    if (canInsert) {
      const insertBoxesBtn = footer.createEl("button", { text: "Insert Colored Summary Boxes", cls: "mod-cta" });
      insertBoxesBtn.addEventListener("click", () => {
        const filtered = getFiltered();
        if (!filtered.length) return;
        const md = formatDigestMarkdown(filtered, "boxes", slots, softSlot) + "\n\n";
        this.editor.replaceSelection(md);
        new Notice(`Inserted ${filtered.length} passage(s) as Colored Summary Boxes.`);
        this.close();
      });

      const insertBtn = footer.createEl("button", { text: "Insert Callout at Cursor" });
      insertBtn.addEventListener("click", () => {
        const filtered = getFiltered();
        if (!filtered.length) return;
        const md = formatDigestMarkdown(filtered, "callout", slots, softSlot) + "\n\n";
        this.editor.replaceSelection(md);
        new Notice(`Inserted Taxonomy Digest callout (${filtered.length} passages).`);
        this.close();
      });
    }

    const copyBoxesBtn = footer.createEl("button", {
      text: "Copy Colored Summary Boxes",
      cls: canInsert ? "" : "mod-cta",
    });
    copyBoxesBtn.addEventListener("click", async () => {
      const filtered = getFiltered();
      if (!filtered.length) return;
      const md = formatDigestMarkdown(filtered, "boxes", slots, softSlot);
      const copied = await copyTextInHostWindow(copyBoxesBtn, md);
      new Notice(copied ? `Copied ${filtered.length} passage(s) as Colored Summary Boxes.` : "Clipboard unavailable.");
    });

    const copyBtn = footer.createEl("button", { text: "Copy Grouped Markdown" });
    copyBtn.addEventListener("click", async () => {
      const filtered = getFiltered();
      if (!filtered.length) return;
      const md = formatDigestMarkdown(filtered, "markdown", slots, softSlot);
      const copied = await copyTextInHostWindow(copyBtn, md);
      new Notice(copied ? `Copied ${filtered.length} coded passage(s) as grouped Markdown.` : "Clipboard unavailable.");
    });

    const vbBtn = footer.createEl("button", { type: "button", cls: "tnt-digest-act-btn", text: "🎨 Export as Visual Book" });
    vbBtn.addEventListener("click", async () => {
      const filtered = getFiltered();
      if (!filtered.length) return;
      this.close();
      await this.plugin.exportDigestAsVisualBook({
        title: this.noteTitle,
        items: filtered,
        sourceFile: this.sourceFile,
        zCtx: this.zCtx,
        citekey: this.citekey,
      });
    });

    if (typeof bindObsidianShareKitToggle === "function") {
      const safeSlug = String(this.noteTitle || "Note")
        .replace(/[^a-zA-Z0-9._-]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 64) || "Note";
      const shareFileName = `Taxonomy_Digest_${safeSlug}.md`;
      const shareItemKey = `virtual:tnt_digest_${safeSlug}`;
      const shareBtn = footer.createEl("button", {
        type: "button",
        cls: "tnt-digest-act-btn",
        text: "🎁 + Share Kit",
      });
      bindObsidianShareKitToggle(shareBtn, this.app, {
        itemKey: shareItemKey,
        fileName: shareFileName,
        sourcePluginId: "taxonomy-notetaker",
        sourcePluginName: "Taxonomy Note-Taker",
        stageId: "l1",
        buildAssets: () => {
          const filtered = getFiltered();
          const activeList = filtered.length ? filtered : this.allItems;
          if (!activeList.length) return [];
          const headerMd = `# Taxonomy Digest — ${this.noteTitle}\n\n`;
          const bodyMd = formatDigestMarkdown(activeList, "markdown", slots, softSlot);
          return [
            {
              id: shareItemKey,
              fileName: shareFileName,
              title: `Taxonomy Digest — ${this.noteTitle}`,
              content: headerMd + bodyMd + "\n",
              stageId: "l1",
              sourceLabel: "Taxonomy Note-Taker",
            },
          ];
        },
      });
    }

    footer.createEl("button", { type: "button", cls: "tnt-digest-act-btn", text: "Close" }).addEventListener("click", () => this.close());

    // Keyboard-only digest navigation: j/k navigate, 1..9 toggle slot, 0 reset all, Enter jump, c copy quote+link
    this._onDigestKeyDown = (ev) => {
      const activeEl = (this.modalEl?.ownerDocument || document).activeElement;
      const inInput =
        activeEl &&
        (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA");
      if (inInput) {
        if (ev.key === "ArrowDown" || (ev.key === "Enter" && this._currentFiltered.length)) {
          ev.preventDefault();
          searchInp.blur();
          focusRowAt(this.focusedIdx < 0 ? 0 : this.focusedIdx);
        }
        return;
      }
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.key === "j" || ev.key === "ArrowDown") {
        ev.preventDefault();
        focusRowAt(this.focusedIdx < 0 ? 0 : this.focusedIdx + 1);
      } else if (ev.key === "k" || ev.key === "ArrowUp") {
        ev.preventDefault();
        focusRowAt(this.focusedIdx <= 0 ? 0 : this.focusedIdx - 1);
      } else if (ev.key === "Enter" && this.focusedIdx >= 0 && this._currentFiltered[this.focusedIdx]) {
        ev.preventDefault();
        jumpToPassage(this._currentFiltered[this.focusedIdx]);
      } else if (ev.key === "c" && this.focusedIdx >= 0 && this._currentFiltered[this.focusedIdx]) {
        ev.preventDefault();
        const it = this._currentFiltered[this.focusedIdx];
        const quote = `"${it.text}"${formatLinkSuffix(it)}`;
        void copyTextInHostWindow(this.modalEl || this.contentEl, quote).then((ok) => {
          if (ok) new Notice("Copied quote + link.");
        });
      } else if (ev.key === "/") {
        ev.preventDefault();
        searchInp.focus();
      } else if (ev.key === "0") {
        ev.preventDefault();
        this.activeSlotId = "all";
        this.focusedIdx = -1;
        renderPills();
        renderList();
      } else if (/^[1-9]$/.test(ev.key)) {
        const targetItem = this.allItems.find((it) => String(it.slotNum) === ev.key);
        if (targetItem) {
          ev.preventDefault();
          this.activeSlotId = this.activeSlotId === targetItem.slotId ? "all" : targetItem.slotId;
          this.focusedIdx = -1;
          renderPills();
          renderList();
        }
      }
    };
    this.modalEl?.addEventListener?.("keydown", this._onDigestKeyDown);

    renderSources();
    renderPills();
    renderList();
  }

  onClose() {
    if (this._onDigestKeyDown) {
      this.modalEl?.removeEventListener?.("keydown", this._onDigestKeyDown);
      this._onDigestKeyDown = null;
    }
    this.contentEl.empty();
  }
}

function formatTaxonomyCodebookMD(payload, slots, softSlot, { title = "Semantic Highlighting Taxonomy Codebook" } = {}) {
  const dateISO = new Date().toISOString().slice(0, 10);
  const slotList = Array.isArray(slots) ? slots : DEFAULT_SLOTS;
  const soft = softSlot || DEFAULT_SOFT_SLOT;
  const escCell = (s) => String(s || "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
  const lines = [
    "---",
    "tpt_schema: tnt-palette-v1",
    `exported: ${dateISO}`,
    "---",
    `# 🎨 ${title}`,
    "",
    "> Share this codebook with colleagues or import it directly into **Taxonomy Note-Taker** or **Taxonomy Triage** (Obsidian & Zotero).",
    "",
    "| Slot | Shortcut | Swatch | Color | Name | Semantic Meaning | Shown |",
    "|---|---|---|---|---|---|---|",
  ];
  for (const s of slotList) {
    const hex = validHex(s.hex, "#FFD400");
    lines.push(
      `| ${s.num} | \`Alt+${s.num}\` | ${formatSlotDotHTML(hex)} <span style="color: ${hex}">**${escCell(s.name)}**</span> | \`${hex}\` | ${escCell(s.name)} | ${escCell(s.label)} | ${s.enabled !== false ? "Yes" : "Hidden"} |`
    );
  }
  const softHex = validHex(soft.hex, "#B0B4BC");
  lines.push(
    `| soft | \`Alt+Shift+8\` | ${formatSlotDotHTML(softHex)} <span style="color: ${softHex}">**${escCell(soft.name)}**</span> | \`${softHex}\` | ${escCell(soft.name)} | ${escCell(soft.label)} | ${soft.enabled !== false ? "Yes" : "Hidden"} |`
  );
  lines.push(
    "",
    "<details>",
    "<summary>📦 Machine-Readable Taxonomy Palette (tnt-palette-v1 — click to inspect)</summary>",
    "",
    "```json tnt-palette-v1",
    JSON.stringify(payload, null, 2),
    "```",
    "",
    "</details>",
    ""
  );
  return lines.join("\n");
}

function decodeBasicHtmlEntities(s) {
  return String(s || "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function parseSharedTaxonomyInput(rawText) {
  const raw = String(rawText || "").trim();
  if (!raw) throw new Error("Input is empty.");

  const tryParseJson = (txt) => {
    try {
      return JSON.parse(String(txt || "").trim());
    } catch (_) {
      return null;
    }
  };

  const finalize = (obj, sourceKind) => {
    if (!obj || typeof obj !== "object") return null;
    const palObj = obj.palette && typeof obj.palette === "object" && obj.palette.slots ? obj.palette : obj;
    if (!palObj || typeof palObj.slots !== "object") return null;
    const previewLines = [];
    let slotCount = 0;
    for (const k of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "soft"]) {
      const s = palObj.slots[k];
      if (s && typeof s === "object") {
        slotCount++;
        const hex = validHex(s.hex, "#FFD400");
        const shown = s.enabled === false ? " [hidden]" : "";
        previewLines.push(`Slot ${k}: ${hex} · ${s.name || "(unnamed)"} — ${s.label || "(no meaning)"}${shown}`);
      }
    }
    if (!slotCount) return null;
    return { sourceKind, payload: palObj, slotCount, previewLines };
  };

  // 1. Direct JSON
  if (raw.startsWith("{")) {
    const direct = finalize(tryParseJson(raw), "json");
    if (direct) return direct;
  }

  // 2. Tagged fenced JSON blocks (tnt-palette-v1 or tpt-methodology-pack-v1)
  const fenceRe = /```(?:json)?\s*([a-z0-9_-]*)\s*\r?\n([\s\S]*?)```/gi;
  let fm;
  while ((fm = fenceRe.exec(raw)) !== null) {
    const tag = String(fm[1] || "").toLowerCase();
    const parsed = tryParseJson(fm[2]);
    if (!parsed) continue;
    const res = finalize(parsed, tag === "tpt-methodology-pack-v1" ? "methodology-pack" : "codebook-md");
    if (res) return res;
  }

  // 3. HTML <pre><code> blocks (from Zotero Notes / Batch Reports)
  const htmlCodeRe = /<code[^>]*>([\s\S]*?)<\/code>/gi;
  let hm;
  while ((hm = htmlCodeRe.exec(raw)) !== null) {
    const inner = decodeBasicHtmlEntities(hm[1].replace(/<[^>]+>/g, ""));
    if (!inner.includes("{")) continue;
    const parsed = tryParseJson(inner);
    if (!parsed) continue;
    const res = finalize(parsed, parsed.palette ? "methodology-pack-html" : "codebook-html");
    if (res) return res;
  }

  // 4. Plain Markdown Legend Table fallback (supports both Codebook tables and Insert Semantic Palette Legend tables)
  const slots = {};
  const lines = raw.split(/\r?\n/);
  let autoIdx = 1;
  for (const line of lines) {
    if (!/^\s*\|/.test(line) || /^\s*\|\s*[-:]+/.test(line)) continue;
    const cells = line
      .replace(/^\s*\|/, "")
      .replace(/\|\s*$/, "")
      .split("|")
      .map((c) => c.trim());
    if (cells.length < 3) continue;
    const hexMatch = line.match(/#[0-9a-f]{6}/i);
    if (!hexMatch) continue;
    const hex = hexMatch[0].toUpperCase();
    const joinedFirst = cells.slice(0, 2).join(" ");
    let slotKey = "";
    if (/alt\+shift\+8|\bsoft\b/i.test(joinedFirst)) slotKey = "soft";
    else {
      const mNum = /(?:^|\bAlt\+)([1-9])\b/i.exec(cells[0]) || /(?:^|\bAlt\+)([1-9])\b/i.exec(cells[1]);
      if (mNum) slotKey = mNum[1];
    }
    if (!slotKey) {
      if (autoIdx <= 9) slotKey = String(autoIdx++);
      else continue;
    }

    const cleanCell = (c) =>
      String(c || "")
        .replace(/<[^>]+>/g, "")
        .replace(/[*`]/g, "")
        .replace(/^[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u25CF\u25CB\u25AA\u25AB\u2022\uFE0F\s]+/u, "")
        .trim();

    let name = "";
    let label = "";
    let enabled = true;
    if (cells.length >= 6) {
      name = cleanCell(cells[4]) || cleanCell(cells[2]);
      label = cleanCell(cells[5]);
      if (cells[6] && /hidden|no|false/i.test(cells[6])) enabled = false;
    } else if (cells.length >= 4) {
      name = cleanCell(cells[1]);
      label = cleanCell(cells[3]);
    } else {
      name = cleanCell(cells[1]);
      label = cleanCell(cells[2]);
    }
    slots[slotKey] = {
      hex,
      name: name || (slotKey === "soft" ? "Default Soft Gray" : `Slot ${slotKey}`),
      label,
      enabled,
    };
  }
  const tableRes = finalize({ version: 1, slots }, "markdown-table");
  if (tableRes) return tableRes;

  throw new Error("Could not find a valid Taxonomy Palette JSON, Codebook Markdown, Methodology Pack, or Legend Table.");
}

const BaseSuggestModal = FuzzySuggestModal || Modal;
class CodebookNotePickerModal extends BaseSuggestModal {
  constructor(app, files, onChoose) {
    super(app);
    this.files = files;
    this.onChoose = onChoose;
    if (typeof this.setPlaceholder === "function") {
      this.setPlaceholder("Pick a Taxonomy Codebook, Methodology Pack, or Legend Markdown note…");
    }
  }
  getItems() {
    return this.files;
  }
  getItemText(file) {
    return file.path;
  }
  onChooseItem(file) {
    this.onChoose(file);
  }
}

class PaletteImportModal extends Modal {
  constructor(app, plugin, onImported) {
    super(app);
    this.plugin = plugin;
    this.onImported = onImported;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("tnt-aa-modal");
    renderTntModalHeader(contentEl, "Import Shared Taxonomy (.md / Pack / JSON)", "Import Shared Taxonomy");
    contentEl.createEl("p", {
      cls: "tnt-modal-desc",
      text: "Import a Taxonomy Codebook (.md), Full Research Methodology Pack (.md), Batch Triage Report, plain Markdown Legend Table, or Palette JSON. Preview updates live before applying.",
    });

    const pickRow = contentEl.createDiv({ cls: "tnt-modal-actions" });
    const pickBtn = pickRow.createEl("button", { text: "📄 Pick Vault .md Note…" });
    const ta = contentEl.createEl("textarea", { cls: "tnt-import-textarea" });
    ta.placeholder = "Paste Taxonomy Codebook Markdown, Methodology Pack, Legend Table, or Palette JSON — or pick a vault .md note above…";

    const previewEl = contentEl.createDiv({ cls: "tnt-import-preview" });
    const row = contentEl.createDiv({ cls: "tnt-modal-actions" });
    const cancelBtn = row.createEl("button", { text: "Cancel" });
    cancelBtn.addEventListener("click", () => this.close());
    const importBtn = row.createEl("button", { text: "Apply Imported Taxonomy", cls: "mod-cta" });
    importBtn.disabled = true;

    let lastParsed = null;
    const updatePreview = () => {
      previewEl.empty();
      const raw = ta.value.trim();
      if (!raw) {
        lastParsed = null;
        importBtn.disabled = true;
        previewEl.createSpan({ cls: "tnt-modal-desc", text: "Waiting for input…" });
        return;
      }
      try {
        lastParsed = parseSharedTaxonomyInput(raw);
        importBtn.disabled = false;
        previewEl.createDiv({
          cls: "tnt-import-preview-head",
          text: `✅ Parsed ${lastParsed.slotCount} color slot(s) from ${lastParsed.sourceKind}:`,
        });
        const ul = previewEl.createEl("ul", { cls: "tnt-import-preview-list" });
        for (const line of lastParsed.previewLines) {
          ul.createEl("li", { text: line });
        }
      } catch (e) {
        lastParsed = null;
        importBtn.disabled = true;
        previewEl.createSpan({ cls: "tnt-modal-desc", text: `⚠️ ${e.message || e}` });
      }
    };

    pickBtn.addEventListener("click", () => {
      const files = (this.app.vault.getMarkdownFiles ? this.app.vault.getMarkdownFiles() : [])
        .filter((f) => !f.path.endsWith(".excalidraw.md"))
        .sort((a, b) => {
          const sa = /codebook|taxonomy|methodology|palette|triage report/i.test(a.basename) ? 0 : 1;
          const sb = /codebook|taxonomy|methodology|palette|triage report/i.test(b.basename) ? 0 : 1;
          return sa - sb || a.path.localeCompare(b.path);
        });
      openModalInHostDoc(
        new CodebookNotePickerModal(this.app, files, async (file) => {
          ta.value = await this.app.vault.cachedRead(file);
          updatePreview();
        }),
        pickBtn
      );
    });

    ta.addEventListener("input", updatePreview);
    updatePreview();

    importBtn.addEventListener("click", async () => {
      try {
        const res = lastParsed || parseSharedTaxonomyInput(ta.value);
        await this.plugin.applyImportedPalette(res.payload);
        new Notice(`Imported ${res.slotCount} taxonomy color slot(s) (${res.sourceKind}).`);
        if (this.onImported) this.onImported();
        this.close();
      } catch (e) {
        new Notice(`Import failed: ${e.message || e}`);
      }
    });
  }

  onClose() {
    this.contentEl.empty();
  }
}

function renderNoteTakerQuickGuideDiagramSVG(theme = "dark", slots = []) {
  const isLight = theme === "light";
  const bg = isLight ? "#f8fafc" : "#0b101b";
  const card = isLight ? "#ffffff" : "#111827";
  const stroke = isLight ? "#cbd5e1" : "#24324a";
  const titleFill = isLight ? "#0f172a" : "#f8fafc";
  const subFill = isLight ? "#475569" : "#94a3b8";
  const arrowFill = isLight ? "#64748b" : "#64748b";
  const chipBg = isLight ? "#ede9fe" : "#241944";
  const chipBorder = isLight ? "#8b5cf6" : "#a78bfa";
  const chipText = isLight ? "#5b21b6" : "#ddd6fe";
  const syncBg = isLight ? "#ecfdf5" : "#0d2720";
  const syncBorder = isLight ? "#059669" : "#34d399";
  const syncText = isLight ? "#065f46" : "#6ee7b7";
  const fallbackHexes = ["#FFD400", "#F19837", "#FF6666", "#5FB236", "#2EA8E5", "#A28AE5", "#E56EEE", "#AAAAAA", "#FFFFFF"];
  const dots = [];
  for (let i = 0; i < 9; i++) {
    const sl = slots[i];
    const hex = validHex(sl && sl.hex, fallbackHexes[i]);
    const cx = 32 + i * 18;
    const strokeCol = isNearWhiteHex(hex) ? (isLight ? "#64748b" : "#94a3b8") : hex;
    dots.push(`<circle cx="${cx}" cy="92" r="5.5" fill="${hex}" stroke="${strokeCol}" stroke-width="1"/>`);
  }
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 132" width="100%" height="132" role="img" aria-label="Taxonomy Note-Taker 9-Slot, Subcode, and Sync Zone Architecture">`,
    `<rect x="2" y="2" width="676" height="128" rx="10" fill="${bg}" stroke="${stroke}"/>`,
    // Card 1: 9-Slot Semantic Palette
    `<rect x="16" y="16" width="190" height="100" rx="8" fill="${card}" stroke="#f59e0b"/>`,
    `<text x="28" y="37" fill="#d97706" font-size="10" font-weight="700" font-family="ui-monospace, monospace">1 · 9-SLOT PALETTE (L1)</text>`,
    `<text x="28" y="59" fill="${titleFill}" font-size="12.5" font-weight="700" font-family="Inter, system-ui, sans-serif">Floating Bar &amp; Edge Rail</text>`,
    `<text x="28" y="75" fill="${subFill}" font-size="10" font-family="Inter, system-ui, sans-serif">Alt+1..9 · Text / Mark / Underline</text>`,
    ...dots,
    // Arrow 1 -> 2
    `<path d="M 210 66 L 222 66 M 218 62 L 223 66 L 218 70" fill="none" stroke="${arrowFill}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    // Card 2: Inductive #subcodes (widened to 228px with 204px centered chip so 29-char subcode never clips)
    `<rect x="226" y="16" width="228" height="100" rx="8" fill="${card}" stroke="#8b5cf6"/>`,
    `<text x="238" y="37" fill="#8b5cf6" font-size="10" font-weight="700" font-family="ui-monospace, monospace">2 · INDUCTIVE #SUBCODES</text>`,
    `<text x="238" y="59" fill="${titleFill}" font-size="12.5" font-weight="700" font-family="Inter, system-ui, sans-serif">6-Level Hierarchy &amp; Zing</text>`,
    `<text x="238" y="75" fill="${subFill}" font-size="10" font-family="Inter, system-ui, sans-serif">Feeds Qualitative Studio &amp; Graph</text>`,
    `<rect x="238" y="84" width="204" height="20" rx="10" fill="${chipBg}" stroke="${chipBorder}" stroke-width="0.9"/>`,
    `<text x="340" y="97.5" text-anchor="middle" fill="${chipText}" font-size="9.2" font-weight="600" font-family="ui-monospace, monospace">#theory/authenticity/adjuvant</text>`,
    // Arrow 2 -> 3
    `<path d="M 458 66 L 470 66 M 466 62 L 471 66 L 466 70" fill="none" stroke="${arrowFill}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    // Card 3: Surgical Sync Zones & Chronicle L1
    `<rect x="474" y="16" width="190" height="100" rx="8" fill="${card}" stroke="#10b981"/>`,
    `<text x="486" y="37" fill="#059669" font-size="10" font-weight="700" font-family="ui-monospace, monospace">3 · SYNC ZONES &amp; CHRONICLE</text>`,
    `<text x="486" y="59" fill="${titleFill}" font-size="12.5" font-weight="700" font-family="Inter, system-ui, sans-serif">Surgical Anti-Overwrite</text>`,
    `<text x="486" y="75" fill="${subFill}" font-size="10" font-family="Inter, system-ui, sans-serif">Prose &amp; ^block-ids stay untouched</text>`,
    `<rect x="486" y="84" width="166" height="20" rx="5" fill="${syncBg}" stroke="${syncBorder}" stroke-width="0.9"/>`,
    `<text x="569" y="97.5" text-anchor="middle" fill="${syncText}" font-size="8.8" font-weight="600" font-family="ui-monospace, monospace">&lt;!-- TNT_SYNC_START/END --&gt;</text>`,
    `</svg>`,
  ].join("");
}

class TaxonomyQuickStartModal extends Modal {
  constructor(app, plugin, sourceEl = null, initialTab = "bench") {
    super(app);
    this.plugin = plugin;
    this.sourceEl = sourceEl || null;
    this.activeTab = initialTab || "bench";
  }

  open() {
    if (typeof AporiaPipelineGuideUI !== "undefined" && typeof AporiaPipelineGuideUI.openStudioGuideModal === "function") {
      const dockModeLabel = () => {
        const cur = NotetakerCore.normalizeDockMode ? NotetakerCore.normalizeDockMode(this.plugin?.settings?.paletteDockMode) : "floating";
        if (cur === "rail-left") return "⫥ Edge Rail: Left (Cycle)";
        if (cur === "rail-right") return "⊡ Edge Rail: Right (Cycle)";
        return "Floating 9-Slot Bar (Cycle)";
      };
      return AporiaPipelineGuideUI.openStudioGuideModal(this.app, "taxonomy-notetaker", {
        initialTab: this.activeTab,
        sourceEl: this.sourceEl,
        modalClass: "tnt-qs-modal-shell",
        renderTopStrip: (host, ctx) => {
          const track = host.createDiv({ cls: "aa-edge-track is-violet" });
          const dockBtn = track.createEl("button", { type: "button", cls: "aa-pipe-mini-btn", text: dockModeLabel() });
          dockBtn.addEventListener("click", async () => {
            if (this.plugin && typeof this.plugin.cyclePaletteDockMode === "function") {
              await this.plugin.cyclePaletteDockMode();
              dockBtn.textContent = dockModeLabel();
            }
          });
          const subBtn = track.createEl("button", { type: "button", cls: "aa-pipe-mini-btn", text: "#subcode Picker" });
          subBtn.addEventListener("click", () => {
            ctx.close();
            this.plugin?.openSubcodePickerModal?.(null, this.sourceEl || subBtn);
          });
          const wcagBtn = track.createEl("button", { type: "button", cls: "aa-pipe-mini-btn", text: "WCAG Contrast Audit" });
          wcagBtn.addEventListener("click", () => {
            ctx.close();
            this.plugin?.openContrastAuditModal?.(null, this.sourceEl || wcagBtn);
          });
          const recBtn = track.createEl("button", { type: "button", cls: "aa-pipe-mini-btn", text: "Batch Recolor" });
          recBtn.addEventListener("click", () => {
            ctx.close();
            this.plugin?.openBatchRecolorModal?.(this.sourceEl || recBtn);
          });
          track.createSpan({ cls: "aa-edge-track-kicker", text: "1-CLICK BENCH TOOLS" });
        },
        actions: [
          {
            label: "🧪 60s Live Playground",
            accent: true,
            closeOnClick: true,
            onClick: () => { void this.plugin?.launchLivePlayground?.(); },
          },
        ],
      });
    }
    return super.open();
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("tnt-aa-modal", "tnt-qs-modal");
    this.modalEl?.addClass?.("tnt-qs-modal-shell");
    renderTntModalHeader(contentEl, "Taxonomy Note-Taker — 60-Second Interactive Guide", "Quick Start Guide", {
      app: this.app,
      showChroniclePill: true,
    });

    // Instant 1-Click Quick Tools Launcher Bar (always accessible from Left-Ribbon or Suite Dock)
    const quickBar = contentEl.createDiv({ cls: "tnt-qs-launcher-strip" });
    const dockModeLabel = () => {
      const cur = NotetakerCore.normalizeDockMode ? NotetakerCore.normalizeDockMode(this.plugin?.settings?.paletteDockMode) : "floating";
      if (cur === "rail-left") return "⫥ Edge Rail: Left (Cycle)";
      if (cur === "rail-right") return "⊡ Edge Rail: Right (Cycle)";
      return "🎨 Floating 9-Slot Bar (Dock)";
    };
    const dockToggleBtn = quickBar.createEl("button", { type: "button", cls: "tnt-qs-tool-btn", text: dockModeLabel() });
    setObsTip(dockToggleBtn, "Cycle 9-slot palette between Floating Bar, Left Edge Rail, and Right Edge Rail");
    dockToggleBtn.addEventListener("click", async () => {
      if (this.plugin && typeof this.plugin.cyclePaletteDockMode === "function") {
        await this.plugin.cyclePaletteDockMode();
        dockToggleBtn.textContent = dockModeLabel();
      }
    });

    const subPickerBtn = quickBar.createEl("button", { type: "button", cls: "tnt-qs-tool-btn", text: "# #subcode Picker" });
    setObsTip(subPickerBtn, "Open Hierarchical #subcode Chip Picker for inductive coding");
    subPickerBtn.addEventListener("click", () => {
      const anchor = this.sourceEl || subPickerBtn;
      this.close();
      this.plugin?.openSubcodePickerModal?.(null, anchor);
    });

    const wcagBtn = quickBar.createEl("button", { type: "button", cls: "tnt-qs-tool-btn", text: "◐ WCAG Contrast Audit" });
    setObsTip(wcagBtn, "Audit Dark & Light WCAG 2.1 AA/AAA ratios with 1-click hue-preserving fixes");
    wcagBtn.addEventListener("click", () => {
      const anchor = this.sourceEl || wcagBtn;
      this.close();
      this.plugin?.openContrastAuditModal?.(null, anchor);
    });

    const recolorBtn = quickBar.createEl("button", { type: "button", cls: "tnt-qs-tool-btn", text: "🔄 Batch Recolor" });
    setObsTip(recolorBtn, "Migrate or strip highlight colors across a note, folder, or vault with dry-run preview");
    recolorBtn.addEventListener("click", () => {
      const anchor = this.sourceEl || recolorBtn;
      this.close();
      this.plugin?.openBatchRecolorModal?.(anchor);
    });

    const playQuickBtn = quickBar.createEl("button", { type: "button", cls: "tnt-qs-tool-btn", text: "🧪 60s Playground" });
    setObsTip(playQuickBtn, "Open the interactive CC-BY 4.0 sandbox note");
    playQuickBtn.addEventListener("click", async () => {
      this.close();
      await this.plugin?.launchLivePlayground?.();
    });

    const tabs = [
      { id: "anatomy", label: "1. Visual Anatomy" },
      { id: "recipes", label: "2. Run-Now Recipes" },
      { id: "shortcuts", label: "3. Shortcuts & Sync Zones" },
    ];
    const tabBar = contentEl.createDiv({ cls: "tnt-qs-tabs" });
    const stage = contentEl.createDiv({ cls: "tnt-qs-stage" });

    const renderBody = () => {
      stage.empty();
      const theme = getTntUiTheme(contentEl);
      if (this.activeTab === "anatomy") {
        const svgBox = stage.createDiv({ cls: "tnt-qs-svg-host" });
        const slots = typeof this.plugin?.getVisibleSlots === "function" ? this.plugin.getVisibleSlots() : DEFAULT_SLOTS;
        appendSafeTntLogoSvg(svgBox, renderNoteTakerQuickGuideDiagramSVG(theme, slots));
        stage.createEl("p", {
          cls: "tnt-modal-desc",
          text: "Layer 1 (Close Reading & Semantic Coding) turns every Markdown note and Zotero Literature Note into a keyboard-first coding bench. Macro 9-slot highlights (Alt+1..9) pair with 6-level #subcode chips inside surgical sync zones and flow downstream into Qualitative Studio (L1.5), Taxonomy Triage (L2), Constellation (L3), and Study Chronicle.",
        });
      } else if (this.activeTab === "recipes") {
        const grid = stage.createDiv({ cls: "tnt-qs-grid" });
        const cards = [
          {
            step: "1 · Floating Palette & Vertical Edge Rail",
            title: "Alt+1..9 · Text / Highlight / Underline · Marathon Rail",
            desc: "Select any phrase to reveal the floating 3-mode palette, press Alt+1..9 directly, or dock a collapsible Left/Right Vertical Edge Rail during long reading sessions.",
            btnLabel: "Toggle Floating / Edge Bar",
            run: async (btn) => {
              await this.plugin?.cyclePaletteDockMode?.();
              dockToggleBtn.textContent = dockModeLabel();
              btn.textContent = dockModeLabel();
            },
          },
          {
            step: "2 · Inductive Hierarchical #subcode Chips",
            title: "6-Level Code Hierarchy (#theory/authenticity/adjuvant)",
            desc: "Click # on the palette/rail to pair macro color slots with nested #subcode chips that auto-index inside Qualitative Studio (L1.5) and Constellation (L3).",
            btnLabel: "Open #subcode Picker",
            run: (btn) => {
              const anchor = this.sourceEl || btn;
              this.close();
              this.plugin?.openSubcodePickerModal?.(null, anchor);
            },
          },
          {
            step: "3 · Live WCAG 2.1 AA/AAA Contrast Auditor",
            title: "Dark & Light Theme Ratios · 1-Click Auto-Fix + Undo",
            desc: "Inspect live contrast ratios across Text, Highlight, and Underline modes on both Dark and Light canvases with hue-preserving 1-click AA/AAA adjustments.",
            btnLabel: "Run WCAG Contrast Audit",
            run: (btn) => {
              const anchor = this.sourceEl || btn;
              this.close();
              this.plugin?.openContrastAuditModal?.(null, anchor);
            },
          },
          {
            step: "4 · Safe Batch Recolor & 60-Second Sandbox",
            title: "Mandatory Dry-Run Preview · Zero-Config CC-BY Playground",
            desc: "Migrate or strip legacy highlight colors across a note, folder, or vault (skipping YAML and code fences), or practice every tool in the CC-BY 4.0 Playground.",
            btnLabel: "Open Batch Recolor",
            run: (btn) => {
              const anchor = this.sourceEl || btn;
              this.close();
              this.plugin?.openBatchRecolorModal?.(anchor);
            },
          },
        ];
        for (const c of cards) {
          const card = grid.createDiv({ cls: "tnt-qs-step tnt-qs-recipe-card" });
          card.createDiv({ cls: "tnt-qs-kicker", text: c.step });
          card.createEl("strong", { cls: "tnt-qs-card-title", text: c.title });
          card.createDiv({ cls: "setting-item-description", text: c.desc });
          const act = card.createDiv({ cls: "tnt-qs-card-act" });
          const b = act.createEl("button", { type: "button", cls: "tnt-qs-tool-btn", text: c.btnLabel });
          b.addEventListener("click", () => c.run(b));
        }
      } else {
        const grid = stage.createDiv({ cls: "tnt-qs-grid" });
        const refs = [
          [
            "Keyboard Coding Shortcuts (Alt+1..9 & Alt+0)",
            "Alt+1..9 apply slot 1–9 · Alt+M cycle Text / Highlight / Underline · Alt+P summon palette at cursor · Alt+R repeat last style · Alt+Shift+R sticky format painter · Alt+0 clear inline color, highlight, and underline.",
          ],
          [
            "Surgical Anti-Overwrite Sync Zones",
            "Zotero Desk (L0) updates annotations strictly inside <!-- TNT_SYNC_START --> ... <!-- TNT_SYNC_END -->. Your analytical prose, ^block-ids, and Summary Cards outside those markers are never overwritten on re-sync.",
          ],
          [
            "📜 Study Chronicle (L1) Live Telemetry",
            "Study Chronicle L1 records real coded-highlight and coded-note counts (excluding _Study_Chronicles/, _Aporia_Atelier/, _Templates/, and .excalidraw.md) plus your active color slots without volatile vault-wide note counts.",
          ],
          [
            "Visual Cards, ✨ Zing & Atelier Collector Themes",
            "Click 📊 on the palette for zero-AI SVG Summary Cards or [!tnt-1..9] Markdown callouts; select 60+ chars for ✨ Zing when Taxonomy Triage is active; press Alt+Shift+E (or 5× ✨) to unlock the 4 Atelier themes.",
          ],
        ];
        for (const [k, body] of refs) {
          const card = grid.createDiv({ cls: "tnt-qs-step" });
          card.createDiv({ cls: "tnt-qs-kicker", text: k });
          card.createDiv({ cls: "setting-item-description", text: body });
        }
      }
    };

    const drawTabs = () => {
      tabBar.empty();
      for (const t of tabs) {
        const b = tabBar.createEl("button", {
          type: "button",
          cls: `tnt-qs-tab-btn${this.activeTab === t.id ? " is-active" : ""}`,
          text: t.label,
        });
        b.addEventListener("click", () => {
          this.activeTab = t.id;
          drawTabs();
          renderBody();
        });
      }
    };
    drawTabs();
    renderBody();

    const actions = contentEl.createDiv({ cls: "tnt-modal-actions" });
    const clearBtn = actions.createEl("button", { type: "button", text: "Clear Playground" });
    clearBtn.addEventListener("click", async () => {
      await this.plugin?.clearLivePlayground?.();
    });
    const tryBtn = actions.createEl("button", { type: "button", text: "🧪 Try 60-Second Live Playground" });
    tryBtn.addEventListener("click", async () => {
      this.close();
      await this.plugin?.launchLivePlayground?.();
    });
    const okBtn = actions.createEl("button", { type: "button", text: "Got it", cls: "mod-cta" });
    okBtn.addEventListener("click", () => this.close());
  }

  onClose() {
    this.contentEl.empty();
  }
}

class TaxonomyNotetakerSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("tnt-settings-root");
    const tagSetting = (setting, id) => {
      if (setting && setting.settingEl && id) setting.settingEl.dataset.settingId = id;
      return setting;
    };

    const uhead = renderUnifiedHeader(containerEl, this.app, {
      variant: "modal",
      extraClass: "tnt-settings-brand",
      tone: "notetaker",
      stageId: "l1",
      bentoSvg: renderNoteTakerLogoBentoSVG(getTntUiTheme(containerEl)),
      title: "Taxonomy Note-Taker",
      subtitle: "Keyboard-first 9-slot semantic color taxonomy, #subcode chips & WCAG 2.1 contrast auditor.",
    });
    const mastCluster = uhead.rightEl;
    if (typeof appendBetaBadge === "function") {
      appendBetaBadge(mastCluster, this.app, {
        sourcePluginId: "taxonomy-notetaker",
        sourcePluginName: "Taxonomy Note-Taker Settings",
      });
    }
    if (typeof appendSuiteDoctorButton === "function") {
      appendSuiteDoctorButton(mastCluster, this.app, {
        compact: true,
        sourcePluginId: "taxonomy-notetaker",
        sourcePluginName: "Taxonomy Note-Taker Settings",
      });
    }
    const mastGuideBtn = mastCluster.createEl("button", { type: "button", cls: "aa-guide-icon-btn is-compact" });
    mastGuideBtn.setAttribute("aria-label", "Open 60-Second Taxonomy Note-Taker Interactive Guide");
    mountGuideQuestionIcon(mastGuideBtn, 13);
    setObsTip(mastGuideBtn, "Open 60-Second Taxonomy Note-Taker Interactive Guide");
    mastGuideBtn.addEventListener("click", () => {
      this.plugin.openQuickStartModal(mastGuideBtn);
    });
    appendTntAporiaAtelierMark(mastCluster, "Taxonomy Note-Taker", { iconOnly: true });

    // ── 0. Unified Aporia Atelier Control Strip & 60-Second Playground ──────
    const suite = this.plugin.getSuiteHealthStatus();
    const strip = containerEl.createDiv({ cls: "tnt-suite-strip" });
    const topRow = strip.createDiv({ cls: "tnt-suite-strip-top" });
    const titleWrap = topRow.createDiv({ cls: "tnt-suite-title" });
    const sparkle = titleWrap.createSpan({ cls: "tnt-sparkle-glyph", text: "✨" });
    setObsTip(sparkle, "Aporia Atelier Suite Health (Tip: rapid-click 5× or run the Epoché command for a scholarly surprise)");
    sparkle.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.plugin.recordSparkleClick(strip, () => this.display());
    });
    titleWrap.createSpan({ text: "Aporia Atelier Suite Health & Onboarding" });

    const badges = topRow.createDiv({ cls: "tnt-suite-badges" });
    for (const item of suite.companions) {
      const pill = badges.createSpan({
        cls: "tnt-suite-badge" + (item.active ? " is-on" : ""),
        text: `${item.active ? "🟢" : "⚪"} ${item.label}${item.version ? ` v${item.version}` : ""}`,
      });
      setObsTip(pill, item.tooltip);
    }

    const byokRow = strip.createDiv({ cls: "tnt-suite-byok" });
    byokRow.createSpan({ text: `🔑 Shared AI Provider: ${suite.providerSummary}` });
    if (this.plugin.isAtelierUnlocked()) {
      byokRow.createSpan({ text: "· 🎨 4 Atelier Collector Themes Unlocked" });
    }

    const actRow = strip.createDiv({ cls: "tnt-suite-actions" });
    const playBtn = actRow.createEl("button", { text: "🧪 Try 60-Second Live Playground", cls: "mod-cta" });
    setObsTip(playBtn, "Create and open an interactive CC-BY 4.0 sample note with 3 short paragraphs to test semantic coding, ✨ Zing, Summary Cards, and Visual Books immediately");
    playBtn.addEventListener("click", async () => {
      await this.plugin.launchLivePlayground();
    });

    const clearPlayBtn = actRow.createEl("button", { text: "Clear Playground" });
    setObsTip(clearPlayBtn, "Trash the generated _Taxonomy_Playground/60-Second Aporia Atelier Playground.md sandbox note");
    clearPlayBtn.addEventListener("click", async () => {
      await this.plugin.clearLivePlayground();
    });

    appendSuiteDoctorButton(actRow, this.app, {
      sourcePluginId: "taxonomy-notetaker",
      sourcePluginName: "Taxonomy Note-Taker",
    });

    const qsBtn = actRow.createEl("button", { type: "button", cls: "aa-guide-icon-btn" });
    qsBtn.setAttribute("aria-label", "Open Quick Start Guide");
    mountGuideQuestionIcon(qsBtn, 14);
    setObsTip(qsBtn, "Open Quick Start Guide");
    qsBtn.addEventListener("click", () => {
      this.plugin.openQuickStartModal(qsBtn);
    });

    const syncSuiteBtn = actRow.createEl("button", { text: "🔄 Sync Palette Across Suite" });
    setObsTip(syncSuiteBtn, "Push your live 9-slot Note-Taker palette immediately to Taxonomy Triage and Taxonomy Constellation");
    syncSuiteBtn.addEventListener("click", async () => {
      const count = await this.plugin.syncPaletteAcrossSuite();
      new Notice(
        count > 0
          ? `Synced live 9-slot palette across ${count} companion plugin${count === 1 ? "" : "s"}.`
          : "Palette saved. Enable Taxonomy Triage or Taxonomy Constellation to sync across companions."
      );
      this.display();
    });

    if (this.plugin.isAtelierUnlocked()) {
      const pillWrap = strip.createDiv({ cls: "tnt-atelier-pills" });
      for (const lbl of [
        "📐 1890s Blueprint Cyanotype",
        "📜 Illuminated Manuscript Parchment",
        "🟥 Swiss Bauhaus Grid",
        "🌃 Obsidian Synthwave",
      ]) {
        pillWrap.createSpan({ cls: "tnt-atelier-pill", text: lbl });
      }
      tagSetting(
        new Setting(containerEl)
          .setName("Show unlocked Atelier Collector Themes across suite")
          .setDesc("Displays the 4 museum-grade Atelier themes inside Visual Book & Panoramic Mural theme pickers (unlocked via 5× ✨ or Epoché command).")
          .addToggle((tg) =>
            tg.setValue(this.plugin.settings.showAtelierThemes !== false).onChange(async (val) => {
              this.plugin.settings.showAtelierThemes = val;
              await this.plugin.saveSettings();
              this.plugin.propagateAtelierStateToSuite(this.plugin.isAtelierUnlocked(), val);
            })
          ),
        "showAtelierThemes"
      );
    } else {
      strip.dataset.settingId = "showAtelierThemes";
    }

    // ── 1. Default note prose & typography ─────────────────────────────────
    new Setting(containerEl).setName("Default note prose & typography").setHeading();

    tagSetting(
      replaceSettingDropdownWithAvionicsSelect(
        new Setting(containerEl)
          .setName("Default note font")
          .setDesc("Applies live across notes without modifying Markdown files. Also available per-note from right-click → 🔤 Note Font or Aa → 🔤 Note Font."),
        (dd) => {
          for (const cf of CURATED_FONTS) dd.addOption(cf.value, cf.label);
          dd.setValue(this.plugin.settings.noteFontFamily || "").onChange(async (val) => {
            this.plugin.settings.noteFontFamily = val;
            await this.plugin.saveSettings();
            this.plugin.injectDynamicStyles();
            this.plugin.syncAllLeafNoteFonts();
          });
        },
        { app: this.app }
      ),
      "noteFontFamily"
    );

    new Setting(containerEl)
      .setName("Note font size override (px, 0 = theme default)")
      .setDesc("Optional live reading/editor font size in pixels (0 keeps your Obsidian theme size).")
      .addText((tx) =>
        tx
          .setPlaceholder("0")
          .setValue(String(this.plugin.settings.noteFontSize || 0))
          .onChange(async (val) => {
            const n = Math.max(0, Math.min(36, parseInt(val, 10) || 0));
            this.plugin.settings.noteFontSize = n;
            await this.plugin.saveSettings();
            this.plugin.injectDynamicStyles();
          })
      );

    new Setting(containerEl)
      .setName("Auto-load Google Fonts fallback for curated fonts")
      .setDesc("Opt-in: loads curated fonts like Roboto Slab, Lora, or Source Serif 4 cleanly when not installed locally. Off by default for 100% offline font rendering.")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.googleFontsFallback === true).onChange(async (val) => {
          this.plugin.settings.googleFontsFallback = val;
          await this.plugin.saveSettings();
          this.plugin.injectDynamicStyles();
        })
      );

    const perNoteCount = Object.keys(this.plugin.settings.perNoteFonts || {}).length;
    if (perNoteCount > 0) {
      new Setting(containerEl)
        .setName(`Per-note font overrides (${perNoteCount} note${perNoteCount === 1 ? "" : "s"})`)
        .setDesc("Reset all individual note font overrides back to your default note font.")
        .addButton((btn) =>
          btn.setButtonText("Clear per-note fonts").onClick(async () => {
            this.plugin.settings.perNoteFonts = {};
            await this.plugin.saveSettings();
            this.plugin.syncAllLeafNoteFonts();
            new Notice("Cleared all per-note font overrides.");
            this.display();
          })
        );
    }

    new Setting(containerEl)
      .setName("Softer default prose color in dark mode")
      .setDesc("Renders uncolored dark-mode prose in a softer gray so Pure White (Alt+9) works as a crisp emphasis color. Does not modify Markdown files.")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.softProseEnabled).onChange(async (val) => {
          this.plugin.settings.softProseEnabled = val;
          await this.plugin.saveSettings();
          this.plugin.injectDynamicStyles();
        })
      );

    new Setting(containerEl)
      .setName("Prose & bold colors")
      .setDesc("Default dark-mode prose hex (default #B0B4BC) and bold hex (default #D0D4DC; empty = inherit).")
      .addColorPicker((cp) =>
        cp.setValue(validHex(this.plugin.settings.softProseColor, "#B0B4BC")).onChange(async (val) => {
          this.plugin.settings.softProseColor = val.toUpperCase();
          await this.plugin.saveSettings();
          this.plugin.injectDynamicStyles();
        })
      )
      .addText((tx) =>
        tx
          .setPlaceholder("#D0D4DC")
          .setValue(this.plugin.settings.softProseBoldColor || "")
          .onChange(async (val) => {
            this.plugin.settings.softProseBoldColor = val.trim();
            await this.plugin.saveSettings();
            this.plugin.injectDynamicStyles();
          })
      );

    // ── 2. Editable 10-slot palette ─────────────────────────────────────────
    tagSetting(
      new Setting(containerEl).setName("Semantic color palette (Alt+1..9 & Alt+Shift+8)").setHeading(),
      "slots"
    );

    // Multi-Profile Palette Presets (Built-in + User-Saved, portable via Codebook .md)
    const presetSetting = new Setting(containerEl)
      .setName("Palette preset profile")
      .setDesc("Switch between built-in profiles (Full 9-Slot, Minimal 4-Slot, Qualitative Coding, Peer Review) or save your current palette as a reusable preset.");
    const allPresets = this.plugin.getAllPalettePresets();
    let selectedPresetId = this.plugin.settings.activePalettePreset || "full-9";
    if (!allPresets[selectedPresetId]) selectedPresetId = "full-9";
    let presetDd = null;
    replaceSettingDropdownWithAvionicsSelect(
      presetSetting,
      (dd) => {
        presetDd = dd;
        for (const p of Object.values(allPresets)) {
          dd.addOption(p.id, p.builtin ? p.name : `★ ${p.name}`);
        }
        dd.setValue(selectedPresetId);
        dd.onChange((v) => {
          selectedPresetId = v;
        });
      },
      { app: this.app }
    );
    presetSetting.addButton((b) =>
      b
        .setButtonText("Load Preset")
        .setCta()
        .onClick(async () => {
          const ok = await this.plugin.loadPalettePreset(selectedPresetId);
          if (ok) {
            new Notice(`Loaded palette preset: ${allPresets[selectedPresetId]?.name || selectedPresetId}`);
            this.display();
          }
        })
    );
    presetSetting.addButton((b) =>
      b
        .setButtonText("Delete")
        .setTooltip("Delete selected custom preset (built-in presets cannot be deleted)")
        .onClick(async () => {
          const ok = await this.plugin.deletePalettePreset(selectedPresetId);
          if (ok) {
            new Notice("Deleted custom palette preset.");
            this.display();
          } else {
            new Notice("Built-in presets cannot be deleted.");
          }
        })
    );

    let newPresetName = "";
    new Setting(containerEl)
      .setName("Save current palette as named preset")
      .setDesc("Captures all 10 slots (hex, names, meanings, and Show checkboxes). Custom presets are also included when exporting a Codebook (.md).")
      .addText((tx) =>
        tx
          .setPlaceholder("e.g. Ethnography Fieldwork")
          .onChange((v) => {
            newPresetName = v;
          })
      )
      .addButton((b) =>
        b.setButtonText("+ Save Preset").onClick(async () => {
          const clean = String(newPresetName || "").trim();
          if (!clean) {
            new Notice("Enter a name for your palette preset first.");
            return;
          }
          const saved = await this.plugin.saveCurrentAsPalettePreset(clean);
          new Notice(`Saved palette preset "${saved.name}".`);
          this.display();
        })
      );

    containerEl.createEl("p", {
      cls: "tnt-modal-desc",
      text: "Uncheck Show on any color to hide it from the floating palette, right-click submenus, and legend table for a sleek truncated palette. Existing passages in notes remain recognized in Taxonomy Digest.",
    });

    const table = containerEl.createEl("table", { cls: "tnt-palette-table" });
    const thead = table.createEl("thead");
    const hrow = thead.createEl("tr");
    for (const h of ["Show", "Key", "Color", "Name", "Semantic meaning", "WCAG (Dark · Light)"]) {
      hrow.createEl("th", { text: h });
    }
    const tbody = table.createEl("tbody");

    const wcagSummaryTextEl = { el: null };
    const overlapHintEl = { el: null };
    const wcagGradeCls = (grade) => {
      if (grade === "AAA" || grade === "AA+") return "is-aaa";
      if (grade === "AA") return "is-aa";
      if (grade === "AA-Large") return "is-large";
      return "is-fail";
    };
    const renderWcagCell = (cell, slotObj) => {
      cell.empty();
      if (!NotetakerCore || typeof NotetakerCore.auditSlotContrast !== "function") return;
      const res = NotetakerCore.auditSlotContrast(slotObj, {
        backgroundAlpha: this.plugin.settings.backgroundAlpha || "80",
      });
      const stack = cell.createDiv({ cls: "tnt-wcag-stack" });
      const dBadge = stack.createSpan({
        cls: `tnt-wcag-badge ${wcagGradeCls(res.darkText.grade)}`,
        text: `🌙 ${res.darkText.ratio.toFixed(1)} ${res.darkText.grade}`,
      });
      setObsTip(dBadge, `Dark text ${res.darkText.ratio.toFixed(2)}:1 (${res.darkText.grade}) · Highlight ${res.darkHighlight.ratio.toFixed(2)}:1 (${res.darkHighlight.grade}) · Underline ${res.darkUnderline.ratio.toFixed(2)}:1`);
      const lBadge = stack.createSpan({
        cls: `tnt-wcag-badge ${wcagGradeCls(res.lightText.grade)}`,
        text: `☀ ${res.lightText.ratio.toFixed(1)} ${res.lightText.grade}`,
      });
      setObsTip(lBadge, `Light text ${res.lightText.ratio.toFixed(2)}:1 (${res.lightText.grade}) · Highlight ${res.lightHighlight.ratio.toFixed(2)}:1 (${res.lightHighlight.grade}) · Underline ${res.lightUnderline.ratio.toFixed(2)}:1`);
    };
    const updateWcagSummary = () => {
      if (!wcagSummaryTextEl.el || !NotetakerCore || typeof NotetakerCore.auditPaletteContrast !== "function") return;
      const audit = NotetakerCore.auditPaletteContrast(this.plugin.settings.slots, {
        backgroundAlpha: this.plugin.settings.backgroundAlpha || "80",
      });
      const s = audit.summary;
      wcagSummaryTextEl.el.textContent = `WCAG 2.1 AA Summary (${s.enabledCount} active): Dark text ${s.darkTextPassAA}/${s.enabledCount} · Light text ${s.lightTextPassAA}/${s.enabledCount} · Dark highlight ${s.darkHighlightPassAA}/${s.enabledCount} · Light highlight ${s.lightHighlightPassAA}/${s.enabledCount}`;
      if (overlapHintEl.el && typeof NotetakerCore.detectSemanticSlotOverlap === "function") {
        const ov = NotetakerCore.detectSemanticSlotOverlap(this.plugin.settings.slots);
        if (ov.hasWarnings) {
          overlapHintEl.el.textContent = `💡 ${ov.summaryText}`;
          overlapHintEl.el.removeClass("is-hidden");
        } else {
          overlapHintEl.el.textContent = "";
          overlapHintEl.el.addClass("is-hidden");
        }
      }
    };

    const addSlotRow = (slotObj, keyLabel) => {
      const tr = tbody.createEl("tr");
      const showTd = tr.createEl("td", { cls: "tnt-show-cell" });
      const showCb = showTd.createEl("input", { type: "checkbox", cls: "tnt-show-check" });
      showCb.checked = slotObj.enabled !== false;
      setObsTip(showCb, `Show ${slotObj.name || keyLabel} in palette & menus`);
      showCb.addEventListener("change", async () => {
        slotObj.enabled = showCb.checked;
        await this.plugin.saveSettings();
        this.plugin.refreshEdgeRail?.();
        updateWcagSummary();
      });

      tr.createEl("td").createEl("code", { text: keyLabel });

      const colorTd = tr.createEl("td");
      const picker = colorTd.createEl("input", { type: "color", cls: "tnt-color-input" });
      picker.value = validHex(slotObj.hex, "#FFD400");

      const nameTd = tr.createEl("td");
      const nameInp = nameTd.createEl("input", { type: "text", cls: "tnt-name-input" });
      nameInp.value = slotObj.name || "";
      nameInp.addEventListener("change", async () => {
        slotObj.name = nameInp.value.trim() || slotObj.name;
        await this.plugin.saveSettings();
        this.plugin.refreshEdgeRail?.();
      });

      const labelTd = tr.createEl("td");
      const labelInp = labelTd.createEl("input", { type: "text", cls: "tnt-label-input" });
      labelInp.value = slotObj.label || "";
      labelInp.addEventListener("change", async () => {
        slotObj.label = labelInp.value.trim();
        await this.plugin.saveSettings();
        updateWcagSummary();
      });

      const wcagTd = tr.createEl("td", { cls: "tnt-wcag-cell" });
      renderWcagCell(wcagTd, slotObj);

      let colorSaveTimer = null;
      let colorStyleRaf = 0;
      const commitColorChange = async () => {
        if (colorSaveTimer) { clearTimeout(colorSaveTimer); colorSaveTimer = null; }
        renderWcagCell(wcagTd, slotObj);
        updateWcagSummary();
        await this.plugin.saveSettings();
        this.plugin.injectDynamicStyles();
        this.plugin.refreshEdgeRail?.();
      };
      picker.addEventListener("input", () => {
        slotObj.hex = picker.value.toUpperCase();
        if (!colorStyleRaf) {
          const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (fn) => setTimeout(fn, 16);
          colorStyleRaf = raf(() => {
            colorStyleRaf = 0;
            this.plugin.injectDynamicStyles();
          });
        }
        if (colorSaveTimer) clearTimeout(colorSaveTimer);
        colorSaveTimer = setTimeout(() => { commitColorChange(); }, 180);
      });
      picker.addEventListener("change", () => {
        slotObj.hex = picker.value.toUpperCase();
        commitColorChange();
      });
    };

    for (const slot of this.plugin.settings.slots) {
      addSlotRow(slot, `Alt+${slot.num}`);
    }
    addSlotRow(this.plugin.settings.softSlot, "Alt+Shift+8");

    const wcagStrip = containerEl.createDiv({ cls: "tnt-wcag-strip" });
    const wcagTextCol = wcagStrip.createDiv({ cls: "tnt-wcag-summary-col" });
    wcagSummaryTextEl.el = wcagTextCol.createDiv({ cls: "setting-item-description" });
    overlapHintEl.el = wcagTextCol.createDiv({ cls: "tnt-semantic-overlap-hint is-hidden" });
    updateWcagSummary();
    const stripActs = wcagStrip.createDiv({ cls: "tnt-wcag-strip-actions" });
    const auditBtn = stripActs.createEl("button", { text: "◐ Open Full WCAG Contrast Auditor…" });
    auditBtn.dataset.settingId = "wcagContrastAuditor";
    setObsTip(auditBtn, "Inspect Dark and Light ratios for Text, Highlights, and Underlines with 1-click hue-preserving AA fixes");
    auditBtn.addEventListener("click", () => {
      this.plugin.openContrastAuditModal(() => this.display(), auditBtn);
    });
    const recolorBtn = stripActs.createEl("button", { text: "🎨 Batch Recolor Notes (Preview First)…" });
    recolorBtn.dataset.settingId = "batchRecolor";
    setObsTip(recolorBtn, "Preview and recolor or strip highlights, text colors, underlines, and #subcode chips across a note, folder, or vault");
    recolorBtn.addEventListener("click", () => {
      this.plugin.openBatchRecolorModal(recolorBtn);
    });

    tagSetting(
      replaceSettingDropdownWithAvionicsSelect(
        new Setting(containerEl)
          .setName("Highlight markup style")
          .setDesc("Auto emits Zotero-compatible <span style=\"background-color: #hex80\"> inside ZotFlow child-note tabs and styled <mark> in regular Markdown notes."),
        (dd) =>
          dd
            .addOption("auto", "Auto (ZotFlow-aware: <span> in ZotFlow, <mark> in Markdown)")
            .addOption("mark", "Always <mark class=\"hl-...\"> (Obsidian styled)")
            .addOption("span", "Always <span style=\"background-color: #hex80\"> (Zotero 7 native)")
            .setValue(this.plugin.settings.highlightFormat || "auto")
            .onChange(async (val) => {
              this.plugin.settings.highlightFormat = val;
              await this.plugin.saveSettings();
            }),
        { app: this.app }
      ),
      "highlightFormat"
    );

    new Setting(containerEl)
      .setName("Background opacity suffix & colored underline thickness")
      .setDesc("Hex alpha appended to <span> background highlights (default 80 = 50%, matching Zotero 7) and CSS thickness for colored underlines (default 2px).")
      .addText((tx) =>
        tx
          .setPlaceholder("80")
          .setValue(this.plugin.settings.backgroundAlpha || "80")
          .onChange(async (val) => {
            const clean = val.trim().replace(/[^0-9a-f]/gi, "").slice(0, 2);
            if (clean.length === 2) {
              this.plugin.settings.backgroundAlpha = clean.toLowerCase();
              await this.plugin.saveSettings();
            }
          })
      )
      .addText((tx) =>
        tx
          .setPlaceholder("2px")
          .setValue(this.plugin.settings.underlineThickness || "2px")
          .onChange(async (val) => {
            this.plugin.settings.underlineThickness = val.trim() || "2px";
            await this.plugin.saveSettings();
            this.plugin.injectDynamicStyles();
          })
      );

    // ── 3. Floating bar, formatting & pronunciation ─────────────────────────
    new Setting(containerEl).setName("Floating palette, formatting & audio pronunciation").setHeading();

    tagSetting(
      new Setting(containerEl)
        .setName("Floating quick-swatch bar above selected text")
        .setDesc("Shows the 3-mode (A Text · 🖍 Highlight · U Colored Underline) palette when selecting text in any note.")
        .addToggle((tg) =>
          tg.setValue(this.plugin.settings.showFloatingBar).onChange(async (val) => {
            this.plugin.settings.showFloatingBar = val;
            await this.plugin.saveSettings();
            if (!val) this.plugin.hideFloatingBar();
          })
        ),
      "showFloatingBar"
    );

    tagSetting(
      replaceSettingDropdownWithAvionicsSelect(
        new Setting(containerEl)
          .setName("Floating palette layout")
          .setDesc("Auto switches to a compact 2-row card in narrow panes (<460px, e.g. sidebars & mobile) and stays 1-row in wide notes."),
        (dd) =>
          dd
            .addOption("auto", "Auto (2-row in narrow panes, 1-row in wide notes)")
            .addOption("two-row", "Always 2-row compact")
            .addOption("one-row", "Always 1-row classic")
            .setValue(this.plugin.settings.floatingBarLayout || "auto")
            .onChange(async (val) => {
              this.plugin.settings.floatingBarLayout = val;
              await this.plugin.saveSettings();
            }),
        { app: this.app }
      ),
      "floatingBarLayout"
    );

    tagSetting(
      replaceSettingDropdownWithAvionicsSelect(
        new Setting(containerEl)
          .setName("Palette Dock Mode")
          .setDesc("Keep the palette floating above selected text, or dock it as a collapsible vertical edge rail inside the active note pane."),
        (dd) =>
          dd
            .addOption("floating", "Floating above selection")
            .addOption("rail-left", "Left Vertical Edge Rail")
            .addOption("rail-right", "Right Vertical Edge Rail")
            .setValue(this.plugin.settings.paletteDockMode || "floating")
            .onChange(async (val) => {
              this.plugin.settings.paletteDockMode = val;
              await this.plugin.saveSettings();
              if (val !== "floating") this.plugin.hideFloatingBar();
              this.plugin.refreshEdgeRail?.();
            }),
        { app: this.app }
      ),
      "paletteDockMode"
    );

    tagSetting(
      new Setting(containerEl)
        .setName("Show #subcode Chip Button")
        .setDesc("Adds a # hierarchical subcode chip picker button to the floating bar and vertical edge rail.")
        .addToggle((tg) =>
          tg.setValue(this.plugin.settings.showSubcodeButton !== false).onChange(async (val) => {
            this.plugin.settings.showSubcodeButton = val;
            await this.plugin.saveSettings();
            this.plugin.refreshEdgeRail?.();
          })
        ),
      "showSubcodeButton"
    );

    tagSetting(
      replaceSettingDropdownWithAvionicsSelect(
        new Setting(containerEl)
          .setName("#subcode Insert Format")
          .setDesc("Native #parent/child tags integrate with Obsidian search and Tag panes; styled HTML chips keep inline slot color badges."),
        (dd) =>
          dd
            .addOption("tag", "Native #parent/child tag (+ colored mark when text selected)")
            .addOption("chip", "Styled inline HTML chip pill")
            .setValue(this.plugin.settings.subcodeOutputMode || "tag")
            .onChange(async (val) => {
              this.plugin.settings.subcodeOutputMode = val;
              await this.plugin.saveSettings();
            }),
        { app: this.app }
      ),
      "subcodeOutputMode"
    );

    new Setting(containerEl)
      .setName("Minimum selection length")
      .setDesc("Characters required before showing the floating bar (default 2).")
      .addText((tx) =>
        tx
          .setPlaceholder("2")
          .setValue(String(this.plugin.settings.floatingBarMinChars || 2))
          .onChange(async (val) => {
            const n = Math.max(1, Math.min(50, parseInt(val, 10) || 2));
            this.plugin.settings.floatingBarMinChars = n;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Show shortcut digits (1–9) inside swatch dots")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.showDigits).onChange(async (val) => {
          this.plugin.settings.showDigits = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Include \"[A]\" Text Color mode")
      .setDesc("If only 1 mode is enabled across A / 🖍 / U̲, the floating bar auto-switches to that mode and hides the mode-toggle pill.")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.showModeText !== false).onChange(async (val) => {
          this.plugin.settings.showModeText = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Include \"[🖍]\" Background Highlight mode")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.showModeHighlight !== false).onChange(async (val) => {
          this.plugin.settings.showModeHighlight = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Include \"[U̲]\" Colored Underline mode")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.showModeUnderline !== false).onChange(async (val) => {
          this.plugin.settings.showModeUnderline = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Include \"Aa\" Text Formatting menu inside floating bar")
      .setDesc("Quick access to Bold, Italic, Underline, Strikethrough, Sub/Superscript, Code, Headings 1–3, Lists, To-do, Block Quote, and Clear Formatting.")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.showFormatMenu).onChange(async (val) => {
          this.plugin.settings.showFormatMenu = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Include \"🔤\" Large Headword button (Alt+Shift+5)")
      .setDesc("Formats selected words as a large colored headword without forced underline tags.")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.showHeadwordButton).onChange(async (val) => {
          this.plugin.settings.showHeadwordButton = val;
          await this.plugin.saveSettings();
        })
      )
      .addColorPicker((cp) =>
        cp.setValue(validHex(this.plugin.settings.headwordColor, "#2EA8E5")).onChange(async (val) => {
          this.plugin.settings.headwordColor = val.toUpperCase();
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Include \"🧹\" Clear Color/Highlight/Underline button")
      .setDesc("Quick button to clear all taxonomy colors, highlights, and underlines on the selection (Alt+0 shortcut always works).")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.showClearButton !== false).onChange(async (val) => {
          this.plugin.settings.showClearButton = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Include \"📊\" Insert Taxonomy Card button inside floating bar")
      .setDesc("1-click popover to insert a compact Visual Taxonomy Summary Card (SVG image), Markdown summary boxes, or Color Key Card right into your note.")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.showCardButton !== false).onChange(async (val) => {
          this.plugin.settings.showCardButton = val;
          await this.plugin.saveSettings();
        })
      );

    const pronSetting = new Setting(containerEl)
      .setName("Include \"🔊\" Studio Audio Pronunciation")
      .setDesc("5-tier pronunciation (Google Dictionary MP3 → Oxford MP3 → Free Dictionary API → Google TTS → offline speechSynthesis) in the floating bar and right-click menu.")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.showPronounce).onChange(async (val) => {
          this.plugin.settings.showPronounce = val;
          await this.plugin.saveSettings();
        })
      );
    replaceSettingDropdownWithAvionicsSelect(
      pronSetting,
      (dd) =>
        dd
          .addOption("us", "US English (en-US)")
          .addOption("gb", "UK English (en-GB)")
          .setValue(this.plugin.settings.pronunciationAccent || "us")
          .onChange(async (val) => {
            this.plugin.settings.pronunciationAccent = val;
            await this.plugin.saveSettings();
          }),
      { app: this.app, heading: "Pronunciation Accent" }
    );
    tagSetting(pronSetting, "showPronounce");

    new Setting(containerEl)
      .setName("Show taxonomy submenus in the editor right-click menu")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.showContextMenu).onChange(async (val) => {
          this.plugin.settings.showContextMenu = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Open floating palette at cursor on Ctrl+Shift+Click")
      .setDesc("Lets you invoke the floating palette (including 📊 Insert Taxonomy Card and Aa Formatting) anywhere at your cursor without selecting text. Keyboard shortcut Alt+P also works (customizable in Obsidian Hotkeys).")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.ctrlShiftClickPalette !== false).onChange(async (val) => {
          this.plugin.settings.ctrlShiftClickPalette = val;
          await this.plugin.saveSettings();
        })
      );

    // ── 3b. AI Semantic Highlighting ("Zing") Below-Selection Bar ───────────
    new Setting(containerEl).setName('AI Semantic Highlighting ("Zing" Bar)').setHeading();
    const bridge = this.plugin.getTriageBridge();
    const bridgeStatus = bridge?.getMarkdownCodingStatus?.();
    containerEl.createEl("p", {
      cls: "setting-item-description",
      text: bridgeStatus
        ? `✅ Connected to Taxonomy Triage (${bridgeStatus.provider} · ${bridgeStatus.model}). Selecting a paragraph surfaces a sleek AI Zing strip below the text without crowding your manual palette.`
        : "Optional companion feature: install and enable Taxonomy Triage (≥ 1.8.0) to unlock 1-click below-selection AI semantic highlighting using your configured Gemini, Claude, OpenAI, or local Ollama model.",
    });

    tagSetting(
      replaceSettingDropdownWithAvionicsSelect(
        new Setting(containerEl)
          .setName("Below-selection AI Zing bar display")
          .setDesc("Choose whether the full AI Zing strip appears immediately below long selections (1-click Zing, zero hover required), starts as a tiny ✨ AI pill, or stays off (right-click & Command Palette only)."),
        (dd) =>
          dd
            .addOption("full", "Full Zing bar below selection (Recommended — 1 click)")
            .addOption("pill", "Compact ✨ AI pill (expands on click or hover)")
            .addOption("off", "Off (right-click & Command Palette only)")
            .setValue(this.plugin.settings.aiBarMode || "full")
            .onChange(async (val) => {
              this.plugin.settings.aiBarMode = val;
              await this.plugin.saveSettings();
            }),
        { app: this.app }
      ),
      "aiBarMode"
    );

    new Setting(containerEl)
      .setName("Minimum characters to show AI Zing bar")
      .setDesc("Short word selections show only your manual Note-Taker bar above; longer sentence/paragraph selections also reveal the AI Zing strip below (default 60).")
      .addText((t) =>
        t
          .setPlaceholder("60")
          .setValue(String(this.plugin.settings.aiBarMinChars || 60))
          .onChange(async (val) => {
            const n = Math.max(15, Math.min(500, parseInt(val, 10) || 60));
            this.plugin.settings.aiBarMinChars = n;
            await this.plugin.saveSettings();
          })
      );

    replaceSettingDropdownWithAvionicsSelect(
      new Setting(containerEl)
        .setName("Default AI Zing style")
        .setDesc("Layered Study Style pairs soft highlights with bright colored underlines on key anchor phrases (matching the Note-Taker visual hierarchy)."),
      (dd) =>
        dd
          .addOption("layered", "✨ Layered (Highlight + Anchor Underline)")
          .addOption("highlight", "🖍️ Highlights Only")
          .addOption("text", "🎨 Semantic Text Color")
          .addOption("underline", "🖊️ Subtle Underlines")
          .setValue(this.plugin.settings.aiDefaultStyle || "layered")
          .onChange(async (val) => {
            this.plugin.settings.aiDefaultStyle = val;
            await this.plugin.saveSettings();
          }),
      { app: this.app }
    );

    replaceSettingDropdownWithAvionicsSelect(
      new Setting(containerEl)
        .setName("Default Layered underline mode")
        .setDesc("Same-Color underlines anchor phrases in the matching highlight color. Cross-Category Dual-Coding underlines overlapping secondary categories in a contrasting color."),
      (dd) =>
        dd
          .addOption("same-color", "Same-Color Emphasis (Default)")
          .addOption("cross-code", "Cross-Category Dual-Coding")
          .setValue(this.plugin.settings.aiLayeredMode || "same-color")
          .onChange(async (val) => {
            this.plugin.settings.aiLayeredMode = val;
            await this.plugin.saveSettings();
          }),
      { app: this.app }
    );

    replaceSettingDropdownWithAvionicsSelect(
      new Setting(containerEl)
        .setName("Default AI coding density")
        .setDesc("Controls how much prose gets highlighted so paragraphs stay scannable rather than turning into walls of color."),
      (dd) =>
        dd
          .addOption("sparse", "Sparse (~15–25% · high-signal snippets)")
          .addOption("balanced", "Balanced (~30–45% · recommended)")
          .addOption("thorough", "Thorough (~50–65% · dense coding)")
          .setValue(this.plugin.settings.aiDefaultDensity || "balanced")
          .onChange(async (val) => {
            this.plugin.settings.aiDefaultDensity = val;
            await this.plugin.saveSettings();
          }),
      { app: this.app }
    );

    new Setting(containerEl)
      .setName("Embed hover rationales (HTML title attribute)")
      .setDesc("Hovering any AI-highlighted phrase displays the AI category & brief reason with zero visible prose clutter.")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.aiIncludeTooltips !== false).onChange(async (val) => {
          this.plugin.settings.aiIncludeTooltips = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Auto-show live style sample card below Zing bar")
      .setDesc("Displays a miniature frosted-glass preview in your real palette colors whenever the Zing bar opens or you cycle Style / Layered / Density, auto-fading after 7s (pauses on hover).")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.aiShowStylePreview !== false).onChange(async (val) => {
          this.plugin.settings.aiShowStylePreview = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Permit layering AI Zing over existing manual highlights")
      .setDesc("When enabled, AI Zing inspects text inside your manual highlights and layers orthogonally (e.g., colored underline over manual highlight, or highlight inside manual text color) without modifying your manual tags. Clear [AI] removes only AI layers.")
      .addToggle((tg) =>
        tg.setValue(!!this.plugin.settings.aiPermitLayering).onChange(async (val) => {
          this.plugin.settings.aiPermitLayering = val;
          await this.plugin.saveSettings();
        })
      );

    // ── 4. Palette codebook, sync & reset ───────────────────────────────────
    new Setting(containerEl).setName("Shareable codebook, sync & reset").setHeading();

    new Setting(containerEl)
      .setName("Export / Import Taxonomy Codebook (.md) or Palette JSON")
      .setDesc("Save a shareable, reloadable Markdown Taxonomy Codebook (human-readable table + tnt-palette-v1 block), copy Markdown/JSON, or import from any shared Codebook .md, Methodology Pack, Triage Report, Legend Table, or JSON.")
      .addButton((btn) =>
        btn.setButtonText("📄 Save Codebook (.md)").onClick(async () => {
          await this.plugin.saveTaxonomyCodebookToVault();
        })
      )
      .addButton((btn) =>
        btn.setButtonText("📋 Copy Codebook (.md)").onClick(async () => {
          await this.plugin.copyTaxonomyCodebookMarkdown(btn.buttonEl || containerEl);
        })
      )
      .addButton((btn) =>
        btn.setButtonText("Copy JSON").onClick(async () => {
          const payload = this.plugin.exportPaletteJSON();
          const copied = await copyTextInHostWindow(btn.buttonEl || containerEl, JSON.stringify(payload, null, 2));
          new Notice(copied ? "Copied Taxonomy Palette JSON to clipboard." : "Clipboard unavailable.");
        })
      )
      .addButton((btn) =>
        btn.setButtonText("📂 Import (.md / Pack / JSON)…").onClick(() => {
          openModalInHostDoc(new PaletteImportModal(this.app, this.plugin, () => this.display()), btn.buttonEl || containerEl);
        })
      )
      .addButton((btn) =>
        btn
          .setButtonText("Reset Defaults")
          .setWarning()
          .onClick(async () => {
            this.plugin.settings.slots = cloneDefaultSlots();
            this.plugin.settings.softSlot = Object.assign({}, DEFAULT_SOFT_SLOT);
            this.plugin.settings.backgroundAlpha = "80";
            this.plugin.settings.underlineThickness = "2px";
            this.plugin.settings.headwordColor = "#2EA8E5";
            await this.plugin.saveSettings();
            this.plugin.injectDynamicStyles();
            new Notice("Taxonomy palette reset to defaults.");
            this.display();
          })
      );
  }

  renderTab() {
    this.display();
  }

  getElementForDefinition(def) {
    if (!def || !this.containerEl) return null;
    if (def.id) {
      const safeId = String(def.id).replace(/"/g, '\\"');
      const byId = this.containerEl.querySelector(`[data-setting-id="${safeId}"]`);
      if (byId) return byId;
    }
    const want = String(def.name || "").trim().toLowerCase();
    if (!want) return null;
    const items = Array.from(this.containerEl.querySelectorAll(".setting-item"));
    let partial = null;
    for (const item of items) {
      const nameEl = item.querySelector(".setting-item-name");
      const txt = String((nameEl && nameEl.textContent) || "").trim().toLowerCase();
      if (!txt) continue;
      if (txt === want) return item;
      if (!partial && (txt.includes(want) || want.includes(txt))) partial = item;
    }
    return partial;
  }

  getSettingDefinitions() {
    return [
      { id: "slots", name: "Semantic color palette (Alt+1..9 & Alt+Shift+8)", desc: "Customize colors, labels, visibility, and slot shortcuts.", type: "custom" },
      { id: "highlightFormat", name: "Highlight markup style", desc: "Auto (mark in Markdown, span in ZotFlow notes), mark, or span.", type: "dropdown" },
      { id: "showFloatingBar", name: "Floating quick-swatch bar above selected text", desc: "Surface compact palette on text selection.", type: "toggle" },
      { id: "floatingBarLayout", name: "Floating palette layout", desc: "Auto (narrow panes 2-row), Always 2-row compact, or Always 1-row classic.", type: "dropdown" },
      { id: "paletteDockMode", name: "Palette Dock Mode", desc: "Floating above selection, Left Vertical Edge Rail, or Right Vertical Edge Rail.", type: "dropdown" },
      { id: "showSubcodeButton", name: "Show #subcode Chip Button", desc: "Adds hierarchical #subcode chip picker to floating bar and edge rail.", type: "toggle" },
      { id: "subcodeOutputMode", name: "#subcode Insert Format", desc: "Native #parent/child tag or styled HTML chip pill.", type: "dropdown" },
      { id: "wcagContrastAuditor", name: "WCAG 2.1 Contrast Auditor", desc: "Live Dark & Light AA/AAA contrast ratios with 1-click fixes.", type: "custom" },
      { id: "batchRecolor", name: "Batch Recolor Notes", desc: "Preview-first note, folder, or vault-wide slot recolor and strip.", type: "custom" },
      { id: "noteFontFamily", name: "Default note font", desc: "Curated reading/editing typography with opt-in Google Fonts fallback.", type: "dropdown" },
      { id: "showPronounce", name: "Include \"🔊\" Studio Audio Pronunciation", desc: "5-tier word/phrase pronunciation player.", type: "toggle" },
      { id: "aiBarMode", name: "Below-selection AI Zing bar display", desc: "Below-selection AI coding strip when Taxonomy Triage is active.", type: "dropdown" },
      { id: "showAtelierThemes", name: "Show unlocked Atelier Collector Themes across suite", desc: "Show unlocked museum-grade Visual Book themes.", type: "toggle" },
    ];
  }
}

class TaxonomySubcodePickerModal extends Modal {
  constructor(app, plugin, editor = null) {
    super(app);
    this.plugin = plugin;
    this.editor = editor;
    this.selectedSlotNum = "1";
    this.subcodeValue = "";
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("tnt-aa-modal");
    this.modalEl?.addClass?.("tnt-subcode-modal");

    renderTntModalHeader(contentEl, "Insert Hierarchical #subcode Chip", "Taxonomy Note-Taker");

    const ed = this.editor || this.plugin.getActiveEditorAnyView();
    const selection = ed ? String(ed.getSelection?.() || "") : "";
    if (selection.trim()) {
      contentEl.createEl("p", {
        cls: "setting-item-description",
        text: `Selected text (${selection.trim().length} chars) will be wrapped with the active slot highlight and linked to this #subcode.`,
      });
    } else {
      contentEl.createEl("p", {
        cls: "setting-item-description",
        text: "Type a nested code such as theory/authenticity/adjuvant (depth 1–6). Click a parent node below to prefill or a leaf node to insert.",
      });
    }

    const row = contentEl.createDiv({ cls: "tnt-subcode-input-row" });
    const inp = row.createEl("input", { type: "text", attr: { placeholder: "parent/child/leaf (e.g. theory/authenticity)" } });
    const previewEl = contentEl.createDiv({ cls: "tnt-subcode-preview" });

    const updatePreview = () => {
      const norm = NotetakerCore.normalizeSubcodePath ? NotetakerCore.normalizeSubcodePath(inp.value) : "";
      const slot = this.plugin.settings.slots.find((s) => String(s.num) === String(this.selectedSlotNum)) || this.plugin.settings.slots[0];
      previewEl.empty();
      if (!norm) {
        previewEl.createSpan({ cls: "setting-item-description", text: "Normalized preview: (enter a valid #subcode path)" });
        return;
      }
      previewEl.createSpan({ text: "Preview: " });
      const chip = previewEl.createSpan({ cls: "tnt-subcode-chip", text: `#${norm}` });
      if (slot && slot.hex) {
        const isLight = getTntUiTheme() === "light";
        const chipBg = isLight ? "#E8E0F7" : "#2D263E";
        const readableFg = NotetakerCore.suggestAccessibleHex
          ? NotetakerCore.suggestAccessibleHex(slot.hex, chipBg, 5.0)
          : (isLight ? "#4C1D95" : slot.hex);
        chip.style.borderColor = isLight ? readableFg : slot.hex;
        chip.style.color = readableFg;
      }
      previewEl.createSpan({
        cls: "setting-item-description",
        text: ` · Mode: ${this.plugin.settings.subcodeOutputMode === "chip" ? "Styled HTML chip" : "Native #parent/child tag"}`,
      });
    };

    const slotsWrap = contentEl.createDiv({ cls: "tnt-subcode-slots" });
    const slotPills = [];
    for (const sl of this.plugin.getVisibleSlots()) {
      const pill = slotsWrap.createEl("button", {
        type: "button",
        cls: "tnt-subcode-slot-pill" + (String(sl.num) === String(this.selectedSlotNum) ? " is-active" : ""),
      });
      const dot = pill.createSpan({ cls: "tnt-subcode-dot" });
      dot.style.backgroundColor = validHex(sl.hex, "#2EA8E5");
      pill.createSpan({ text: `${sl.num} ${sl.name}` });
      pill.addEventListener("click", () => {
        this.selectedSlotNum = String(sl.num);
        for (const p of slotPills) p.el.classList.toggle("is-active", p.num === this.selectedSlotNum);
        updatePreview();
      });
      slotPills.push({ num: String(sl.num), el: pill });
    }

    const doInsert = async (rawPath) => {
      const norm = NotetakerCore.normalizeSubcodePath ? NotetakerCore.normalizeSubcodePath(rawPath) : "";
      if (!norm) {
        new Notice("Enter a valid #subcode path first (e.g. methods/coding).");
        return;
      }
      const slot = this.plugin.settings.slots.find((s) => String(s.num) === String(this.selectedSlotNum)) || null;
      await this.plugin.insertSubcodeChip(ed, norm, slot);
      this.close();
    };

    inp.addEventListener("input", () => {
      this.subcodeValue = inp.value;
      updatePreview();
    });
    inp.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        doInsert(inp.value);
      }
    });

    // Starter roots from active slots
    const starters = NotetakerCore.suggestSubcodeRootsFromSlots ? NotetakerCore.suggestSubcodeRootsFromSlots(this.plugin.settings.slots) : [];
    if (starters.length) {
      contentEl.createEl("div", { cls: "setting-item-name", text: "Quick Slot Prefixes" });
      const stWrap = contentEl.createDiv({ cls: "tnt-subcode-slots" });
      for (const st of starters) {
        const b = stWrap.createEl("button", { type: "button", cls: "tnt-subcode-slot-pill", text: `#${st.rootSlug}/` });
        setObsTip(b, `Prefill #${st.rootSlug}/ (${st.name})`);
        b.addEventListener("click", () => {
          this.selectedSlotNum = String(st.slotNum);
          for (const p of slotPills) p.el.classList.toggle("is-active", p.num === this.selectedSlotNum);
          inp.value = `${st.rootSlug}/`;
          inp.focus();
          updatePreview();
        });
      }
    }

    // Hierarchy tree from active note + recent subcodes
    const noteEntries = this.plugin.getActiveNoteSubcodeEntries(ed);
    const recentEntries = (Array.isArray(this.plugin.settings.recentSubcodes) ? this.plugin.settings.recentSubcodes : []).map((p) => ({
      path: p,
      count: 1,
    }));
    const tree = NotetakerCore.buildSubcodeHierarchyTree
      ? NotetakerCore.buildSubcodeHierarchyTree([...noteEntries, ...recentEntries])
      : { totalChips: 0, uniquePaths: 0, roots: [] };

    contentEl.createEl("div", {
      cls: "setting-item-name",
      text: `Existing #subcode Hierarchy (${tree.uniquePaths} unique)`,
    });
    const treeBox = contentEl.createDiv({ cls: "tnt-subcode-tree" });
    if (!tree.roots.length) {
      treeBox.createSpan({ cls: "setting-item-description", text: "No #parent/child subcodes found in this note yet. Insert one above to start building your tree." });
    } else {
      const renderNodes = (nodes, depth) => {
        for (const n of nodes) {
          const rowEl = treeBox.createDiv({ cls: "tnt-subcode-node" });
          rowEl.style.paddingLeft = `${6 + depth * 14}px`;
          const isLeaf = !n.children || n.children.length === 0;
          rowEl.createSpan({ text: `${isLeaf ? "🏷 " : "▸ "}#${n.path}` });
          rowEl.createSpan({ cls: "tnt-subcode-node-count", text: String(n.totalCount) });
          setObsTip(rowEl, isLeaf ? `Click to insert #${n.path}` : `Click to prefill #${n.path}/`);
          rowEl.addEventListener("click", () => {
            if (isLeaf) {
              doInsert(n.path);
            } else {
              inp.value = `${n.path}/`;
              inp.focus();
              updatePreview();
            }
          });
          if (n.children && n.children.length) renderNodes(n.children, depth + 1);
        }
      };
      renderNodes(tree.roots, 0);
    }

    const footer = contentEl.createDiv({ cls: "tnt-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "Cancel" });
    cancelBtn.addEventListener("click", () => this.close());
    const insertBtn = footer.createEl("button", { text: "Insert #subcode", cls: "mod-cta" });
    insertBtn.addEventListener("click", () => doInsert(inp.value));

    updatePreview();
    setTimeout(() => inp.focus(), 20);
  }

  onClose() {
    this.contentEl.empty();
  }
}

class TaxonomyBatchRecolorModal extends Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
    this.lastPlan = null;
    this.lastOpts = null;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("tnt-aa-modal");
    this.modalEl?.addClass?.("tnt-recolor-modal");

    let helpHost = null;
    renderTntModalHeader(contentEl, "Batch Recolor Taxonomy Markup (Preview First)", "Taxonomy Note-Taker", {
      helpTip: "Show or hide 3-step Batch Recolor & Safety Preview Guide",
      helpAriaLabel: "Toggle Batch Recolor Taxonomy Markup Guide",
      onHelp: (helpBtn) => {
        if (!helpHost) return;
        const hidden = helpHost.classList.toggle("is-hidden");
        helpBtn.classList.toggle("is-active", !hidden);
      },
    });

    helpHost = contentEl.createDiv({ cls: "tnt-modal-help-grid is-hidden" });
    for (const [k, t, b] of [
      ["1 · TARGET", "Pick Scope & Color Mapping", "Choose Current Note, Current Folder, or Entire Vault, then choose whether to recolor an old taxonomy slot/hex or strip markup cleanly."],
      ["2 · DRY-RUN FIRST", "Mandatory Safety Preview", "Click Preview first to inspect exact file & match counts. YAML frontmatter, fenced code blocks, and inline code spans are always skipped."],
      ["3 · APPLY", "Consistent Palette Migration", "Apply unlocks only after a non-empty preview so you can safely migrate legacy highlight colors across your whole research corpus."],
    ]) {
      const c = helpHost.createDiv({ cls: "tnt-modal-help-card" });
      c.createDiv({ cls: "tnt-modal-help-kicker", text: k });
      c.createEl("strong", { text: t });
      c.createDiv({ cls: "setting-item-description", text: b });
    }

    contentEl.createEl("p", {
      cls: "setting-item-description",
      text: "Dry-run preview is mandatory before Apply is enabled. Frontmatter, fenced code blocks, and inline code spans are always skipped.",
    });

    const row1 = contentEl.createDiv({ cls: "tnt-recolor-row" });
    row1.createSpan({ text: "Scope:" });
    const scopeSel = createAvionicsSelect(row1, {
      app: this.app,
      heading: "Batch Recolor Scope",
      ariaLabel: "Batch Recolor Scope",
      value: "note",
      options: [
        ["note", "Current Note"],
        ["folder", "Current Folder"],
        ["vault", "Entire Vault (.md)"],
      ],
    });

    row1.createSpan({ text: "Action:" });
    const actionSel = createAvionicsSelect(row1, {
      app: this.app,
      heading: "Batch Recolor Action",
      ariaLabel: "Batch Recolor Action",
      value: "recolor",
      options: [
        ["recolor", "Recolor → Target Slot / Hex"],
        ["strip", "Strip Matching Markup"],
      ],
    });

    const buildSlotAvioOpts = () => {
      const list = this.plugin.settings.slots.map((sl) => ({
        value: String(sl.num),
        label: `Slot ${sl.num}: ${sl.name}`,
        badge: sl.hex,
        swatchHex: validHex(sl.hex, "#FFD400"),
      }));
      const soft = this.plugin.settings.softSlot;
      if (soft) {
        list.push({
          value: "soft",
          label: `Soft: ${soft.name}`,
          badge: soft.hex,
          swatchHex: validHex(soft.hex, "#B0B4BC"),
        });
      }
      list.push({
        value: "custom",
        label: "Custom Hex…",
      });
      return list;
    };
    const slotAvioOpts = buildSlotAvioOpts();

    const row2 = contentEl.createDiv({ cls: "tnt-recolor-row" });
    const fromPair = row2.createDiv({ cls: "tnt-recolor-pair" });
    fromPair.createSpan({ text: "From:" });
    const fromSel = createAvionicsSelect(fromPair, {
      app: this.app,
      heading: "From Slot / Color",
      ariaLabel: "From Slot / Color",
      options: slotAvioOpts,
      value: slotAvioOpts[0] ? slotAvioOpts[0].value : "1",
    });
    const fromHexInp = fromPair.createEl("input", { type: "color" });
    fromHexInp.value = validHex(this.plugin.settings.slots[0]?.hex, "#FFD400");
    fromHexInp.style.display = "none";

    const toPair = row2.createDiv({ cls: "tnt-recolor-pair" });
    const toLabel = toPair.createSpan({ text: "To:" });
    const toSel = createAvionicsSelect(toPair, {
      app: this.app,
      heading: "To Slot / Color",
      ariaLabel: "To Slot / Color",
      options: slotAvioOpts,
      value: slotAvioOpts[1] ? slotAvioOpts[1].value : (slotAvioOpts[0] ? slotAvioOpts[0].value : "2"),
    });
    const toHexInp = toPair.createEl("input", { type: "color" });
    toHexInp.value = validHex(this.plugin.settings.slots[1]?.hex, "#F19837");
    toHexInp.style.display = "none";

    const checksRow = contentEl.createDiv({ cls: "tnt-recolor-checks" });
    const makeRocker = (label, checked = true) =>
      createAvionicsRockerSwitch(checksRow, {
        label,
        value: checked,
        compact: true,
      });
    const cbText = makeRocker("Text Color", true);
    const cbHighlight = makeRocker("Highlights", true);
    const cbUnderline = makeRocker("Underlines", true);
    const cbSubcode = makeRocker("#subcode Chips", true);
    const cbAi = makeRocker("AI Zing", true);

    const previewBox = contentEl.createDiv({ cls: "tnt-recolor-preview" });
    previewBox.createSpan({ cls: "setting-item-description", text: 'Click "Preview Matches (Dry Run)" to inspect exact counts before applying.' });

    const footer = contentEl.createDiv({ cls: "tnt-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "Close" });
    cancelBtn.addEventListener("click", () => this.close());
    const previewBtn = footer.createEl("button", { text: "🔍 Preview Matches (Dry Run)", cls: "mod-cta" });
    const applyBtn = footer.createEl("button", { text: "✅ Apply Changes" });
    applyBtn.disabled = true;

    const invalidate = () => {
      this.lastPlan = null;
      this.lastOpts = null;
      applyBtn.disabled = true;
      fromHexInp.style.display = fromSel.value === "custom" ? "inline-block" : "none";
      const isStrip = actionSel.value === "strip";
      toPair.style.display = isStrip ? "none" : "inline-flex";
      toLabel.style.display = isStrip ? "none" : "inline";
      toSel.style.display = isStrip ? "none" : "inline-flex";
      toHexInp.style.display = !isStrip && toSel.value === "custom" ? "inline-block" : "none";
    };

    for (const el of [scopeSel, actionSel, fromSel, fromHexInp, toSel, toHexInp, cbText, cbHighlight, cbUnderline, cbSubcode, cbAi]) {
      el.addEventListener("change", invalidate);
    }

    const resolveSlotParam = (selVal, customHex) => {
      if (selVal === "custom") return { num: "", hex: customHex.toUpperCase(), name: customHex.toUpperCase(), mark: "" };
      if (selVal === "soft") return Object.assign({ num: "soft", mark: "hl-slot-soft" }, this.plugin.settings.softSlot);
      const found = this.plugin.settings.slots.find((s) => String(s.num) === String(selVal));
      return found ? Object.assign({}, found) : null;
    };

    const getTargetFiles = () => {
      const scope = scopeSel.value;
      const activeFile = this.app.workspace.getActiveFile?.();
      if (scope === "note") return activeFile && activeFile.extension === "md" ? [activeFile] : [];
      if (scope === "folder") {
        const parentPath = activeFile && activeFile.parent ? activeFile.parent.path : "";
        return (this.app.vault.getMarkdownFiles?.() || []).filter((f) => (f.parent?.path || "") === parentPath);
      }
      return this.app.vault.getMarkdownFiles?.() || [];
    };

    const buildOpts = () => {
      const fromSlot = resolveSlotParam(fromSel.value, fromHexInp.value);
      const toSlot = actionSel.value === "strip" ? null : resolveSlotParam(toSel.value, toHexInp.value);
      return {
        mode: actionSel.value,
        fromHex: fromSlot ? fromSlot.hex : "",
        fromSlotNum: fromSlot && fromSlot.num ? String(fromSlot.num) : "",
        toSlot,
        targets: {
          text: cbText.checked,
          highlight: cbHighlight.checked,
          underline: cbUnderline.checked,
          subcode: cbSubcode.checked,
        },
        includeAi: cbAi.checked,
        backgroundAlpha: this.plugin.settings.backgroundAlpha || "80",
      };
    };

    previewBtn.addEventListener("click", async () => {
      const files = getTargetFiles();
      const opts = buildOpts();
      previewBox.empty();
      if (!files.length) {
        previewBox.createSpan({ cls: "setting-item-description", text: "No Markdown files found in the selected scope." });
        applyBtn.disabled = true;
        return;
      }
      previewBox.createSpan({ cls: "setting-item-description", text: `Scanning ${files.length} Markdown file(s)…` });
      const docs = [];
      for (const f of files) {
        const text = await this.app.vault.cachedRead(f);
        docs.push({ id: f.path, title: f.basename, path: f.path, text });
      }
      const plan = NotetakerCore.planBatchRecolor(docs, opts);
      this.lastPlan = plan;
      this.lastOpts = opts;
      previewBox.empty();
      previewBox.createDiv({
        cls: "setting-item-name",
        text: `Scanned ${plan.scannedDocs} note(s) · Matched ${plan.matchedDocs} note(s) · ${plan.totalChanges} span(s) (text: ${plan.byTarget.text}, highlight: ${plan.byTarget.highlight}, underline: ${plan.byTarget.underline}, subcode: ${plan.byTarget.subcode})`,
      });
      if (!plan.items.length) {
        previewBox.createEl("p", { cls: "setting-item-description", text: "Zero matching spans found. Nothing will be modified." });
        applyBtn.disabled = true;
        return;
      }
      const tbl = previewBox.createEl("table", { cls: "tnt-recolor-table" });
      const thr = tbl.createEl("thead").createEl("tr");
      for (const h of ["Note", "Matches", "Sample"]) thr.createEl("th", { text: h });
      const tb = tbl.createEl("tbody");
      for (const it of plan.items.slice(0, 60)) {
        const tr = tb.createEl("tr");
        tr.createEl("td", { text: it.path });
        tr.createEl("td", { text: String(it.changes) });
        const samp = it.samples && it.samples[0] ? `${it.samples[0].before} → ${it.samples[0].after}` : "";
        tr.createEl("td").createEl("code", { text: samp.slice(0, 140) });
      }
      if (plan.items.length > 60) {
        previewBox.createEl("p", { cls: "setting-item-description", text: `…and ${plan.items.length - 60} more matching note(s).` });
      }
      applyBtn.disabled = false;
    });

    applyBtn.addEventListener("click", async () => {
      if (!this.lastPlan || !this.lastOpts || !this.lastPlan.items.length) return;
      const opts = this.lastOpts;
      const paths = new Set(this.lastPlan.items.map((it) => it.path));
      const files = getTargetFiles().filter((f) => paths.has(f.path));
      let modifiedFiles = 0;
      let totalEdits = 0;
      for (const f of files) {
        let docChanges = 0;
        await this.app.vault.process(f, (content) => {
          const res = NotetakerCore.applyBatchRecolorToText(content, opts);
          docChanges = res.changes;
          return res.changed ? res.text : content;
        });
        if (docChanges > 0) {
          modifiedFiles++;
          totalEdits += docChanges;
        }
      }
      new Notice(`Batch recolor complete: updated ${modifiedFiles} note(s), ${totalEdits} span(s).`);
      this.close();
    });

    invalidate();
  }

  onClose() {
    this.contentEl.empty();
  }
}

class TaxonomyContrastAuditModal extends Modal {
  constructor(app, plugin, onUpdated = null) {
    super(app);
    this.plugin = plugin;
    this.onUpdated = onUpdated;
    this._helpOpen = false;
    this._helpTab = "matrix";
    this._channelFilter = "all";
    this._undoStack = [];
  }

  renderBody() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("tnt-aa-modal");
    this.modalEl?.addClass?.("tnt-contrast-modal");

    let helpDrawer = null;
    let guideInlineBtn = null;
    let renderHelpDrawer = () => {};
    const head = renderTntModalHeader(contentEl, "Live WCAG 2.1 AA/AAA Palette Contrast Auditor", "Taxonomy Note-Taker", {
      helpActive: this._helpOpen,
      helpTip: "Open rigorous 4-tab WCAG 2.1 Contrast & Auto-Fix Guide",
      helpAriaLabel: "Toggle WCAG 2.1 Contrast Auditor Guide",
      onHelp: (btn) => {
        this._helpOpen = !this._helpOpen;
        if (helpDrawer) helpDrawer.classList.toggle("is-hidden", !this._helpOpen);
        btn.classList.toggle("is-active", this._helpOpen);
        if (guideInlineBtn) guideInlineBtn.textContent = this._helpOpen ? "Hide WCAG Guide" : "📖 How to read & fix";
        if (this._helpOpen) renderHelpDrawer();
      },
    });
    const helpBtn = head && head.__tntHelpBtn;

    const alpha = String(this.plugin.settings.backgroundAlpha || "80").toUpperCase();
    const alphaPct = Math.round((parseInt(alpha, 16) || 128) / 255 * 100);
    const audit = NotetakerCore.auditPaletteContrast(this.plugin.settings.slots, { backgroundAlpha: alpha });
    const s = audit.summary;

    helpDrawer = contentEl.createDiv({
      cls: `tnt-wcag-help-drawer${this._helpOpen ? "" : " is-hidden"}`,
    });

    renderHelpDrawer = () => {
      helpDrawer.empty();
      const topBar = helpDrawer.createDiv({ cls: "tnt-wcag-help-top" });
      const tabsWrap = topBar.createDiv({ cls: "tnt-wcag-help-tabs" });
      const tabDefs = [
        ["matrix", "1. Reading the Matrix"],
        ["autofix", "2. Auto-Fix & Dual Themes"],
        ["alpha", "3. Opacity & Pure White"],
        ["sync", "4. Suite & Zotero Sync"],
      ];
      for (const [id, label] of tabDefs) {
        const tbBtn = tabsWrap.createEl("button", {
          type: "button",
          cls: `tnt-wcag-help-tab${this._helpTab === id ? " is-active" : ""}`,
          text: label,
        });
        tbBtn.addEventListener("click", () => {
          this._helpTab = id;
          renderHelpDrawer();
        });
      }
      const closeHelpBtn = topBar.createEl("button", {
        type: "button",
        cls: "tnt-wcag-help-close",
        text: "Hide Guide",
      });
      closeHelpBtn.addEventListener("click", () => {
        this._helpOpen = false;
        helpDrawer.addClass("is-hidden");
        if (helpBtn) helpBtn.classList.remove("is-active");
        if (guideInlineBtn) guideInlineBtn.textContent = "📖 How to read & fix";
      });

      const body = helpDrawer.createDiv({ cls: "tnt-wcag-help-body" });
      if (this._helpTab === "matrix") {
        const grid = body.createDiv({ cls: "tnt-wcag-help-cards" });
        for (const [kicker, title, desc] of [
          [
            "TEXT MODE COLUMNS",
            "Dark Text (#1E1E1E) vs. Light Text (#FFFFFF)",
            "Measures legibility when a slot color is used directly as font color (<span style=\"color: hex\">) against Obsidian Dark (#1E1E1E) or Obsidian Light (#FFFFFF).",
          ],
          [
            "HIGHLIGHT MODE COLUMNS",
            `Dark Highlight vs. Light Highlight (Alpha #${alpha} · ${alphaPct}%)`,
            "Composites your slot hex at your configured Background Alpha over Dark (#1E1E1E) or Light (#FFFFFF), then measures contrast against Obsidian's body text (#DCDEE4 dark / #1E1E1E light).",
          ],
          [
            "W3C WCAG 2.1 THRESHOLDS",
            "AAA · AA · AA-Large · FAIL",
            "AAA ≥ 7.0:1 (enhanced small print) · AA ≥ 4.5:1 (standard body text target) · AA-Large 3.0–4.49:1 (safe for bold headings ≥14pt, ≥18pt text, borders, and indicator dots) · FAIL < 3.0:1 (low visibility).",
          ],
        ]) {
          const card = grid.createDiv({ cls: "tnt-modal-help-card" });
          card.createDiv({ cls: "tnt-modal-help-kicker", text: kicker });
          card.createEl("strong", { text: title });
          card.createDiv({ cls: "setting-item-description", text: desc });
        }
        const legend = body.createDiv({ cls: "tnt-wcag-help-legend" });
        for (const [cls, txt, note] of [
          ["is-aaa", "≥ 7.0:1 AAA", "Enhanced contrast — ideal for long reading sessions"],
          ["is-aa", "4.5–6.99:1 AA", "W3C standard pass for normal body prose"],
          ["is-large", "3.0–4.49:1 AA-Large", "Pass for large/bold text, callout headers, and dots"],
          ["is-fail", "< 3.0:1 FAIL", "Hard to read in this theme — use Highlight mode or Auto-Fix"],
        ]) {
          const item = legend.createDiv({ cls: "tnt-wcag-legend-item" });
          item.createSpan({ cls: `tnt-wcag-badge ${cls}`, text: txt });
          item.createSpan({ cls: "setting-item-description", text: note });
        }
      } else if (this._helpTab === "autofix") {
        const grid = body.createDiv({ cls: "tnt-wcag-help-cards" });
        for (const [kicker, title, desc] of [
          [
            "HUE-PRESERVING SOLVER",
            "How Fix Dark & Fix Light Compute New Hexes",
            "Each Auto-Fix button locks your slot's perceptual hue and runs a binary lightness search until the slot reaches ≥ 4.5:1 (WCAG AA) against its target canvas (#1E1E1E or #FFFFFF). Hover any Fix button to preview its exact target hex and ratio before clicking.",
          ],
          [
            "THE DUAL-THEME PHYSICS TRADE-OFF",
            "Why Bright Colors Fail Light Text (and Vice Versa)",
            "Pure bright hues like Yellow (#FFD400) achieve 11.65:1 AAA on Dark but 1.43:1 FAIL as Light Text. Clicking Fix Light darkens yellow toward olive-gold so Light Text passes, which reduces Dark Text brightness. Very few high-saturation hues pass both Dark Text and Light Text simultaneously.",
          ],
          [
            "RECOMMENDED STRATEGY",
            "Match Your Working Theme — Or Use Highlight Mode",
            "Dark-theme researchers: keep Dark Text & Dark Highlight at AA/AAA (ignore Light Text FAIL). Mixed-theme or light-theme collaborators: switch Note-Taker to Highlight mode (Light Highlight passes 9/9 slots at AAA) or tune mid-tone slots. Use Undo Last Fix below to experiment freely.",
          ],
        ]) {
          const card = grid.createDiv({ cls: "tnt-modal-help-card" });
          card.createDiv({ cls: "tnt-modal-help-kicker", text: kicker });
          card.createEl("strong", { text: title });
          card.createDiv({ cls: "setting-item-description", text: desc });
        }
      } else if (this._helpTab === "alpha") {
        const grid = body.createDiv({ cls: "tnt-wcag-help-cards" });
        for (const [kicker, title, desc] of [
          [
            `LIVE HIGHLIGHT OPACITY (#${alpha} · ${alphaPct}%)`,
            "How Background Alpha Governs Highlight Contrast",
            `Your current Highlight Background Alpha is #${alpha} (${alphaPct}% opacity). Lowering alpha in Note-Taker Settings makes Dark Highlight closer to #1E1E1E (raising Dark Highlight contrast for bright yellows/oranges) while keeping semantic tints subtle during long sessions.`,
          ],
          [
            "SLOT 9 · PURE WHITE (#FFFFFF)",
            "Why Pure White Shows Expected FAIL on Light Text",
            "Pure White (#FFFFFF) produces 16.67:1 AAA on Dark Text and 16.67:1 AAA on Light Highlight, but mathematically yields 1.00:1 FAIL on Light Text (white-on-white) and 2.40:1 FAIL on Dark Highlight (light text over 50%-white fill). Note-Taker automatically wraps near-white dot glyphs in dark strokes for visibility.",
          ],
          [
            "WHEN TO ADJUST SLOT 9",
            "Keep Pure White for Dark-First, or Use Cool Silver for Light",
            "If you never edit in Light Mode and use Slot 9 for crisp white callout emphasis in Dark Mode, its Light Text FAIL is harmless. If you regularly read in Light Mode, either use Highlight mode or run Fix Light on Slot 9 to shift it to an accessible neutral slate.",
          ],
        ]) {
          const card = grid.createDiv({ cls: "tnt-modal-help-card" });
          card.createDiv({ cls: "tnt-modal-help-kicker", text: kicker });
          card.createEl("strong", { text: title });
          card.createDiv({ cls: "setting-item-description", text: desc });
        }
      } else {
        const grid = body.createDiv({ cls: "tnt-wcag-help-cards" });
        for (const [kicker, title, desc] of [
          [
            "LIVE OBSIDIAN PROPAGATION",
            "Instant Update Across CSS, Edge Rail & Suite Plugins",
            "Clicking Fix Dark or Fix Light saves your updated slot hex immediately, regenerates dynamic CSS classes (.hl-yellow … .hl-white), refreshes the Vertical Edge Rail, and publishes the updated palette to Taxonomy Triage, Constellation, Evidence Loom, and Organon.",
          ],
          [
            "ZOTERO CIE76 MATCHING",
            "PDF Highlights Stay Semantically Aligned",
            "Because Auto-Fix preserves hue, Zotero Desk and Zotero Taxonomy Triage map your adjusted slot colors back to the same semantic slot via perceptual CIE76 nearest-color matching without breaking existing Zotero annotations.",
          ],
          [
            "EXISTING NOTES WITH INLINE HEX",
            "Migrate Legacy Spans Safely with Preview-First Batch Recolor",
            "CSS-class highlights (<mark class=\"hl-violet\">) update instantly everywhere. Notes that contain legacy inline hexes (<span style=\"color: #9956BE\">) can be updated across a note, folder, or entire vault in one dry-run-checked pass.",
          ],
        ]) {
          const card = grid.createDiv({ cls: "tnt-modal-help-card" });
          card.createDiv({ cls: "tnt-modal-help-kicker", text: kicker });
          card.createEl("strong", { text: title });
          card.createDiv({ cls: "setting-item-description", text: desc });
        }
        const syncAct = body.createDiv({ cls: "tnt-wcag-help-actions" });
        const recolorBtn = syncAct.createEl("button", {
          type: "button",
          text: "🎨 Open Batch Recolor (Preview First)…",
        });
        recolorBtn.addEventListener("click", () => {
          this.close();
          if (typeof this.plugin.openBatchRecolorModal === "function") {
            this.plugin.openBatchRecolorModal(this.contentEl);
          }
        });
      }
    };

    if (this._helpOpen) renderHelpDrawer();

    const channelDefs = [
      { id: "darkText", label: "DARK TEXT", pass: s.darkTextPassAA, colIdx: 1 },
      { id: "lightText", label: "LIGHT TEXT", pass: s.lightTextPassAA, colIdx: 2 },
      { id: "darkHighlight", label: "DARK HIGHLIGHT", pass: s.darkHighlightPassAA, colIdx: 3 },
      { id: "lightHighlight", label: "LIGHT HIGHLIGHT", pass: s.lightHighlightPassAA, colIdx: 4 },
    ];
    const activeChan = channelDefs.find((c) => c.id === this._channelFilter) || null;
    const gaugePass = activeChan
      ? activeChan.pass
      : s.darkTextPassAA + s.lightTextPassAA + s.darkHighlightPassAA + s.lightHighlightPassAA;
    const gaugeMax = activeChan ? Math.max(1, s.enabledCount) : Math.max(1, s.enabledCount * 4);
    const gaugePct = Math.round((gaugePass / gaugeMax) * 100);

    const avioDeck = contentEl.createDiv({ cls: "tnt-wcag-avionics-deck" });
    const gaugeHost = avioDeck.createDiv({ cls: "tnt-wcag-gauge-host" });
    if (typeof renderSemicircularAvionicsGaugeSvg === "function" && typeof mountAvionicsSvg === "function") {
      const svgMarkup = renderSemicircularAvionicsGaugeSvg({
        value: gaugePass,
        max: gaugeMax,
        displayValue: `${gaugePct}%`,
        subLabel: activeChan ? activeChan.label : "WCAG AA PASS",
        theme: getTntUiTheme(contentEl),
      });
      mountAvionicsSvg(gaugeHost, svgMarkup);
    }

    const lampsCol = avioDeck.createDiv({ cls: "tnt-wcag-lamps-col" });
    const lampsHead = lampsCol.createDiv({ cls: "tnt-wcag-lamps-head" });
    lampsHead.createSpan({
      cls: "aa-engraved-section-head",
      text: "WCAG 2.1 AA CHANNEL TELEMETRY",
    });
    lampsHead.createSpan({
      cls: "aa-lcd-readout tnt-wcag-alpha-lcd",
      text: `${s.enabledCount} SLOTS · ALPHA #${alpha} (${alphaPct}%)`,
    });

    const lampsGrid = lampsCol.createDiv({ cls: "tnt-wcag-lamps-grid" });
    for (const ch of channelDefs) {
      const isPressed = this._channelFilter === ch.id;
      const allPass = ch.pass >= s.enabledCount;
      const lampBtn = lampsGrid.createEl("button", {
        type: "button",
        cls: `tnt-wcag-lamp-btn${isPressed ? " is-active" : ""}${allPass ? " is-pass" : " is-warn"}`,
        attr: { "aria-pressed": isPressed ? "true" : "false" },
      });
      lampBtn.createSpan({ cls: "tnt-wcag-lamp-led" });
      lampBtn.createSpan({ cls: "tnt-wcag-lamp-lbl", text: ch.label });
      lampBtn.createSpan({ cls: "tnt-wcag-lamp-val", text: `${ch.pass}/${s.enabledCount}` });
      setObsTip(
        lampBtn,
        isPressed
          ? `Click to clear ${ch.label} filter and show all channels`
          : `Filter / focus ${ch.label} (${ch.pass}/${s.enabledCount} slots pass WCAG 2.1 AA)`
      );
      lampBtn.addEventListener("click", () => {
        this._channelFilter = isPressed ? "all" : ch.id;
        this.renderBody();
      });
    }

    const deckActions = avioDeck.createDiv({ cls: "tnt-wcag-deck-actions" });
    guideInlineBtn = deckActions.createEl("button", {
      type: "button",
      cls: "tnt-wcag-inline-guide-btn",
      text: this._helpOpen ? "Hide WCAG Guide" : "📖 How to read & fix",
    });
    guideInlineBtn.addEventListener("click", () => {
      this._helpOpen = !this._helpOpen;
      helpDrawer.classList.toggle("is-hidden", !this._helpOpen);
      if (helpBtn) helpBtn.classList.toggle("is-active", this._helpOpen);
      guideInlineBtn.textContent = this._helpOpen ? "Hide WCAG Guide" : "📖 How to read & fix";
      if (this._helpOpen) renderHelpDrawer();
    });

    const tblWrap = contentEl.createDiv({ cls: "tnt-contrast-table-wrap" });
    const tbl = tblWrap.createEl("table", { cls: "tnt-contrast-table" });
    const thr = tbl.createEl("thead").createEl("tr");
    const colTips = [
      ["Slot", "Active taxonomy slot number, name, and hex code"],
      ["Dark Text", "Slot hex rendered as foreground text on Obsidian Dark (#1E1E1E). Target ≥ 4.5:1 AA."],
      ["Light Text", "Slot hex rendered as foreground text on Obsidian Light (#FFFFFF). Target ≥ 4.5:1 AA."],
      ["Dark Highlight", `Light text (#DCDEE4) over slot highlight at #${alpha} (${alphaPct}%) opacity on Obsidian Dark (#1E1E1E).`],
      ["Light Highlight", `Dark text (#1E1E1E) over slot highlight at #${alpha} (${alphaPct}%) opacity on Obsidian Light (#FFFFFF).`],
      ["Auto-Fix (AA)", "Hue-preserving 1-click lightness adjustment to reach ≥ 4.5:1 WCAG AA. Hover to preview target hex."],
    ];
    for (let cIdx = 0; cIdx < colTips.length; cIdx++) {
      const [h, tip] = colTips[cIdx];
      const th = thr.createEl("th", {
        text: h,
        cls: activeChan && activeChan.colIdx === cIdx ? "is-col-focus" : "",
      });
      setObsTip(th, tip);
    }
    const tb = tbl.createEl("tbody");

    const badgeCls = (grade) => {
      if (grade === "AAA" || grade === "AA+") return "is-aaa";
      if (grade === "AA") return "is-aa";
      if (grade === "AA-Large") return "is-large";
      return "is-fail";
    };
    const gradeTip = (colLabel, cell) => {
      const g = cell.grade;
      const r = cell.ratio.toFixed(2);
      if (g === "AAA" || g === "AA+") return `${colLabel}: ${r}:1 (${g}) — Exceeds W3C WCAG 2.1 AAA (≥ 7.0:1) enhanced readability.`;
      if (g === "AA") return `${colLabel}: ${r}:1 (AA) — Passes W3C WCAG 2.1 AA (≥ 4.5:1) for normal body text.`;
      if (g === "AA-Large") return `${colLabel}: ${r}:1 (AA-Large) — Passes for bold/large text (≥ 3.0:1), headings, and badges; below 4.5:1 body text AA.`;
      return `${colLabel}: ${r}:1 (FAIL) — Below 3.0:1 minimum contrast in this mode. Switch to Highlight mode or click Auto-Fix.`;
    };

    const applyFix = async (slotObj, targetBg, modeLabel) => {
      const prevHex = slotObj.hex;
      const next = NotetakerCore.suggestAccessibleHex(slotObj.hex, targetBg, 4.5);
      this._undoStack.push({ num: slotObj.num, name: slotObj.name, prevHex, nextHex: next, modeLabel });
      slotObj.hex = next;
      await this.plugin.saveSettings();
      this.plugin.injectDynamicStyles();
      this.plugin.refreshEdgeRail?.();
      if (typeof this.onUpdated === "function") this.onUpdated();
      new Notice(`Updated Slot ${slotObj.num} (${slotObj.name}): ${prevHex} → ${next} for ${modeLabel} AA contrast.`);
      this.renderBody();
    };

    const enabledRows = audit.slots.filter((r) => r.enabled);
    const filteredRows =
      activeChan && activeChan.pass < s.enabledCount
        ? enabledRows.filter((r) => r[activeChan.id] && !r[activeChan.id].passAA)
        : enabledRows;

    for (const row of filteredRows) {
      const slotObj = this.plugin.settings.slots.find((sl) => String(sl.num) === String(row.num));
      const tr = tb.createEl("tr");

      const nameTd = tr.createEl("td");
      nameTd.createEl("strong", { text: `${row.num}. ${row.name}` });
      nameTd.createEl("div").createEl("code", { text: row.hex });

      const dtTd = tr.createEl("td", { cls: activeChan && activeChan.id === "darkText" ? "is-col-focus" : "" });
      const dtSw = dtTd.createSpan({ cls: "tnt-contrast-swatch is-dark-sample", text: "Aa" });
      dtSw.style.color = row.hex;
      const dtBadge = dtTd.createEl("div").createSpan({ cls: `tnt-wcag-badge ${badgeCls(row.darkText.grade)}`, text: `${row.darkText.ratio.toFixed(2)}:1 ${row.darkText.grade}` });
      setObsTip(dtBadge, gradeTip("Dark Text", row.darkText));

      const ltTd = tr.createEl("td", { cls: activeChan && activeChan.id === "lightText" ? "is-col-focus" : "" });
      const ltSw = ltTd.createSpan({ cls: "tnt-contrast-swatch is-light-sample", text: "Aa" });
      ltSw.style.color = row.hex;
      const ltBadge = ltTd.createEl("div").createSpan({ cls: `tnt-wcag-badge ${badgeCls(row.lightText.grade)}`, text: `${row.lightText.ratio.toFixed(2)}:1 ${row.lightText.grade}` });
      setObsTip(ltBadge, gradeTip("Light Text", row.lightText));

      const dhTd = tr.createEl("td", { cls: activeChan && activeChan.id === "darkHighlight" ? "is-col-focus" : "" });
      const dhSw = dhTd.createSpan({ cls: "tnt-contrast-swatch is-dark-hl-sample", text: "Aa" });
      dhSw.style.backgroundColor = row.darkHighlight.blendedBg;
      const dhBadge = dhTd.createEl("div").createSpan({ cls: `tnt-wcag-badge ${badgeCls(row.darkHighlight.grade)}`, text: `${row.darkHighlight.ratio.toFixed(2)}:1 ${row.darkHighlight.grade}` });
      setObsTip(dhBadge, gradeTip("Dark Highlight", row.darkHighlight));

      const lhTd = tr.createEl("td", { cls: activeChan && activeChan.id === "lightHighlight" ? "is-col-focus" : "" });
      const lhSw = lhTd.createSpan({ cls: "tnt-contrast-swatch is-light-hl-sample", text: "Aa" });
      lhSw.style.backgroundColor = row.lightHighlight.blendedBg;
      const lhBadge = lhTd.createEl("div").createSpan({ cls: `tnt-wcag-badge ${badgeCls(row.lightHighlight.grade)}`, text: `${row.lightHighlight.ratio.toFixed(2)}:1 ${row.lightHighlight.grade}` });
      setObsTip(lhBadge, gradeTip("Light Highlight", row.lightHighlight));

      const fixTd = tr.createEl("td");
      const fixActs = fixTd.createDiv({ cls: "tnt-contrast-fix-stack" });
      if (!row.darkText.passAA && slotObj) {
        const previewHex = NotetakerCore.suggestAccessibleHex(slotObj.hex, "#1E1E1E", 4.5);
        const previewRatio = NotetakerCore.contrastRatio ? NotetakerCore.contrastRatio(previewHex, "#1E1E1E").toFixed(2) : "≥4.5";
        const b = fixActs.createEl("button", { type: "button", text: "Fix Dark" });
        setObsTip(b, `Hue-preserving fix for Dark Text (#1E1E1E): ${slotObj.hex} → ${previewHex} (${previewRatio}:1 AA)`);
        b.addEventListener("click", () => applyFix(slotObj, "#1E1E1E", "Dark"));
      }
      if (!row.lightText.passAA && slotObj) {
        const previewHex = NotetakerCore.suggestAccessibleHex(slotObj.hex, "#FFFFFF", 4.5);
        const previewRatio = NotetakerCore.contrastRatio ? NotetakerCore.contrastRatio(previewHex, "#FFFFFF").toFixed(2) : "≥4.5";
        const b = fixActs.createEl("button", { type: "button", text: "Fix Light" });
        setObsTip(b, `Hue-preserving fix for Light Text (#FFFFFF): ${slotObj.hex} → ${previewHex} (${previewRatio}:1 AA). Note: darkening bright hues reduces Dark Text contrast.`);
        b.addEventListener("click", () => applyFix(slotObj, "#FFFFFF", "Light"));
      }
      if (row.darkText.passAA && row.lightText.passAA) {
        const ok = fixActs.createSpan({ cls: "tnt-wcag-badge is-aa", text: "✓ Pass" });
        setObsTip(ok, "Passes WCAG 2.1 AA (≥ 4.5:1) on both Obsidian Dark and Obsidian Light text canvases.");
      }
    }

    const footer = contentEl.createDiv({ cls: "tnt-modal-footer" });
    const preferLightFix =
      this._channelFilter === "lightText" ||
      this._channelFilter === "lightHighlight" ||
      (this._channelFilter === "all" && getTntUiTheme(contentEl) === "light");
    const darkFailRows = enabledRows.filter((r) => !r.darkText.passAA);
    const lightFailRows = enabledRows.filter((r) => !r.lightText.passAA);
    const autoFixTargetLight = preferLightFix
      ? (lightFailRows.length > 0 || darkFailRows.length === 0)
      : (darkFailRows.length === 0 && lightFailRows.length > 0);
    const failingForBatch = autoFixTargetLight ? lightFailRows : darkFailRows;
    const batchBg = autoFixTargetLight ? "#FFFFFF" : "#1E1E1E";
    const batchModeLbl = autoFixTargetLight ? "Light" : "Dark";

    const autoFixAllBtn = footer.createEl("button", {
      type: "button",
      cls: "tnt-wcag-autofix-all-btn",
      text: failingForBatch.length
        ? `⚡ Auto-Fix All Failing (${failingForBatch.length} ${batchModeLbl})`
        : "✓ Auto-Fix All Failing (0)",
    });
    autoFixAllBtn.disabled = failingForBatch.length === 0;
    setObsTip(
      autoFixAllBtn,
      failingForBatch.length
        ? `Apply hue-preserving ≥ 4.5:1 WCAG AA lightness fix to ${failingForBatch.length} failing ${batchModeLbl} Text slot(s) (1-click Undo available)`
        : "All active slots pass WCAG 2.1 AA on the target canvas."
    );
    autoFixAllBtn.addEventListener("click", async () => {
      if (!failingForBatch.length) return;
      const batchChanges = [];
      for (const r of failingForBatch) {
        const slotObj = this.plugin.settings.slots.find((sl) => String(sl.num) === String(r.num));
        if (!slotObj) continue;
        const prevHex = slotObj.hex;
        const nextHex = NotetakerCore.suggestAccessibleHex(slotObj.hex, batchBg, 4.5);
        if (nextHex && nextHex !== prevHex) {
          slotObj.hex = nextHex;
          batchChanges.push({ num: slotObj.num, name: slotObj.name, prevHex, nextHex });
        }
      }
      if (!batchChanges.length) return;
      this._undoStack.push({ batch: batchChanges, modeLabel: batchModeLbl });
      await this.plugin.saveSettings();
      this.plugin.injectDynamicStyles();
      this.plugin.refreshEdgeRail?.();
      if (typeof this.onUpdated === "function") this.onUpdated();
      new Notice(`Auto-fixed ${batchChanges.length} slot(s) for ${batchModeLbl} WCAG 2.1 AA contrast.`);
      this.renderBody();
    });

    if (this._undoStack.length) {
      const last = this._undoStack[this._undoStack.length - 1];
      const undoText = Array.isArray(last.batch)
        ? `↩ Undo Batch (${last.batch.length} slots)`
        : `↩ Undo Slot ${last.num} (${last.prevHex})`;
      const undoBtn = footer.createEl("button", {
        type: "button",
        text: undoText,
      });
      setObsTip(
        undoBtn,
        Array.isArray(last.batch)
          ? `Revert ${last.batch.length} auto-fixed slot(s) to their previous hexes`
          : `Revert Slot ${last.num} (${last.name}) back from ${last.nextHex} to ${last.prevHex}`
      );
      undoBtn.addEventListener("click", async () => {
        const item = this._undoStack.pop();
        if (item && Array.isArray(item.batch)) {
          for (const chg of item.batch) {
            const target = this.plugin.settings.slots.find((sl) => String(sl.num) === String(chg.num));
            if (target) target.hex = chg.prevHex;
          }
          await this.plugin.saveSettings();
          this.plugin.injectDynamicStyles();
          this.plugin.refreshEdgeRail?.();
          if (typeof this.onUpdated === "function") this.onUpdated();
          new Notice(`Reverted ${item.batch.length} slot(s) to previous hexes.`);
        } else if (item) {
          const target = this.plugin.settings.slots.find((sl) => String(sl.num) === String(item.num));
          if (target) {
            target.hex = item.prevHex;
            await this.plugin.saveSettings();
            this.plugin.injectDynamicStyles();
            this.plugin.refreshEdgeRail?.();
            if (typeof this.onUpdated === "function") this.onUpdated();
            new Notice(`Reverted Slot ${item.num} (${item.name}) to ${item.prevHex}.`);
          }
        }
        this.renderBody();
      });
    }

    if (typeof bindObsidianShareKitToggle === "function") {
      const shareKey = "virtual:Taxonomy_WCAG_Contrast_Audit.md";
      const shareBtn = footer.createEl("button", {
        type: "button",
        text: "🎁 + Share Kit",
      });
      bindObsidianShareKitToggle(shareBtn, this.app, {
        itemKey: shareKey,
        fileName: "Taxonomy_WCAG_Contrast_Audit.md",
        sourcePluginId: "taxonomy-notetaker",
        sourcePluginName: "Taxonomy Note-Taker",
        stageId: "l1",
        buildAssets: () => {
          const freshAudit = NotetakerCore.auditPaletteContrast(this.plugin.settings.slots, { backgroundAlpha: alpha });
          const fs = freshAudit.summary;
          const lines = [
            "# Taxonomy Palette — WCAG 2.1 AA/AAA Contrast Audit",
            "",
            `- **Active Slots:** ${fs.enabledCount}`,
            `- **Background Alpha:** \`#${alpha}\` (${alphaPct}%)`,
            `- **Dark Text AA:** ${fs.darkTextPassAA}/${fs.enabledCount}`,
            `- **Light Text AA:** ${fs.lightTextPassAA}/${fs.enabledCount}`,
            `- **Dark Highlight AA:** ${fs.darkHighlightPassAA}/${fs.enabledCount}`,
            `- **Light Highlight AA:** ${fs.lightHighlightPassAA}/${fs.enabledCount}`,
            "",
            "| Slot | Hex | Dark Text | Light Text | Dark Highlight | Light Highlight |",
            "|---|---|---|---|---|---|",
          ];
          for (const r of freshAudit.slots) {
            if (!r.enabled) continue;
            lines.push(
              `| ${r.num}. ${r.name} | \`${r.hex}\` | ${r.darkText.ratio.toFixed(2)}:1 (${r.darkText.grade}) | ${r.lightText.ratio.toFixed(2)}:1 (${r.lightText.grade}) | ${r.darkHighlight.ratio.toFixed(2)}:1 (${r.darkHighlight.grade}) | ${r.lightHighlight.ratio.toFixed(2)}:1 (${r.lightHighlight.grade}) |`
            );
          }
          return [
            {
              id: shareKey,
              fileName: "Taxonomy_WCAG_Contrast_Audit.md",
              title: "Taxonomy WCAG 2.1 Contrast Audit",
              content: lines.join("\n") + "\n",
              stageId: "l1",
              sourceLabel: "Taxonomy Note-Taker",
            },
          ];
        },
      });
    }

    const closeBtn = footer.createEl("button", { type: "button", text: "Close", cls: "mod-cta" });
    closeBtn.addEventListener("click", () => this.close());
  }

  onOpen() {
    this.renderBody();
  }

  onClose() {
    this.contentEl.empty();
  }
}

module.exports = class TaxonomyNotetakerPlugin extends Plugin {
  async onload() {
    await this.loadSettings();
    this._barEl = null;
    this._fmtEl = null;
    this._barTimer = null;
    this._edgeRailEl = null;
    this._edgeRailLeaf = null;
    this._pronAudioCache = new Map();
    this._activePronAudio = null;
    this._sparkleTapTimes = [];
    this._boundDocs = new Map();
    this._codingFileStats = new Map();
    this._codingTelemetryWarm = false;
    if (this.settings.atelierUnlocked) {
      globalThis.__ASSTROLE_ATELIER_UNLOCKED__ = true;
    }

    this.api = {
      version: this.manifest?.version || "1.16.6",
      NotetakerCore,
      getSlots: () => this.getVisibleSlots(),
      exportPaletteJSON: () => this.exportPaletteJSON(),
      importPaletteJSON: (p) => this.applyImportedPalette(p),
      auditPaletteContrast: (opts) => NotetakerCore.auditPaletteContrast(this.settings.slots, opts),
      suggestAccessibleHex: (hex, bg, ratio) => NotetakerCore.suggestAccessibleHex(hex, bg, ratio),
      cyclePaletteDockMode: () => this.cyclePaletteDockMode(),
      openQuickStartModal: (sourceEl, initialTab) => this.openQuickStartModal(sourceEl, initialTab),
      openSubcodePickerModal: (ed, sourceEl) => this.openSubcodePickerModal(ed, sourceEl),
      openBatchRecolorModal: (sourceEl) => this.openBatchRecolorModal(sourceEl),
      openContrastAuditModal: (cb, sourceEl) => this.openContrastAuditModal(cb, sourceEl),
      getCodingTelemetry: () => this.getCodingTelemetry(),
      getChronicleLevelReport: (opts) => this.getChronicleLevelReport(opts),
      isAtelierUnlocked: () => this.isAtelierUnlocked(),
      isAtelierShown: () => this.settings.showAtelierThemes !== false,
      unlockAtelierThemes: (opts) => this.unlockAtelierThemes(opts),
      launchLivePlayground: () => this.launchLivePlayground(),
    };

    if (typeof this.addRibbonIcon === "function") {
      this.addRibbonIcon(
        "highlighter",
        "L1 · Taxonomy Note-Taker — 9-Slot Coding Palette & Quick Tools",
        (evt) => this.openQuickStartModal((evt && evt.currentTarget) || null)
      );
    }

    if (typeof installSuiteMultiWindowMenuGuard === "function") {
      installSuiteMultiWindowMenuGuard(this.app, (this.manifest && this.manifest.id) || "taxonomy-notetaker");
    }
    this.injectDynamicStyles();
    this.registerCommands();
    this.registerEditorContextMenu();
    this.registerZotLitMenus();
    this.registerFloatingBarEvents();
    this.registerSubcodePostProcessor();
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.refreshEdgeRail()));
    this.registerEvent(this.app.workspace.on("layout-change", () => this.refreshEdgeRail()));
    if (this.app.vault && typeof this.app.vault.on === "function") {
      this.registerEvent(this.app.vault.on("modify", (f) => { void this.refreshCodingTelemetryForFile(f); }));
      this.registerEvent(this.app.vault.on("create", (f) => { void this.refreshCodingTelemetryForFile(f); }));
      this.registerEvent(this.app.vault.on("delete", (f) => {
        if (f && f.path) this._codingFileStats.delete(String(f.path));
      }));
      this.registerEvent(this.app.vault.on("rename", (f, oldPath) => {
        if (oldPath) this._codingFileStats.delete(String(oldPath));
        void this.refreshCodingTelemetryForFile(f);
      }));
    }
    if (this.app.workspace && typeof this.app.workspace.onLayoutReady === "function") {
      this.app.workspace.onLayoutReady(() => { void this.refreshCodingTelemetryIndex(); });
    } else {
      void this.refreshCodingTelemetryIndex();
    }
    this.mountEdgeRail();
    this.addSettingTab(new TaxonomyNotetakerSettingTab(this.app, this));
    this.registerWithSuiteRegistry();
  }

  getSuiteRegistry() {
    const g = typeof window !== "undefined" ? window : globalThis;
    if (!g) return null;
    if (!g.__researcherSuiteRegistry) {
      const plugins = new Map();
      g.__researcherSuiteRegistry = {
        plugins,
        registerPlugin(spec) {
          if (!spec || !spec.id) return null;
          plugins.set(spec.id, spec);
          return spec;
        },
        unregisterPlugin(id) {
          plugins.delete(id);
        },
        getPlugin(id) {
          return plugins.get(id) || null;
        },
        listPlugins() {
          return [...plugins.values()];
        },
      };
    }
    return g.__researcherSuiteRegistry;
  }

  registerWithSuiteRegistry() {
    const reg = this.getSuiteRegistry();
    if (!reg || typeof reg.registerPlugin !== "function") return;
    try {
      reg.registerPlugin({
        id: "taxonomy-notetaker",
        name: "Taxonomy Note-Taker",
        layer: 1,
        version: this.manifest?.version || "1.16.6",
        getHealth: () => this.getSuiteHealthStatus(),
        getPalette: () => ({ source: "taxonomy-notetaker", slots: this.settings.slots }),
        applyPalette: async (payload) => {
          await this.applyImportedPalette(payload);
        },
        openQuickStartModal: (sourceEl, initialTab) => this.openQuickStartModal(sourceEl, initialTab),
        getCodingTelemetry: () => this.getCodingTelemetry(),
        getChronicleLevelReport: (opts) => this.getChronicleLevelReport(opts),
        getActions: () => [
          {
            label: "📊 Interactive Digest",
            tooltip: "Open Taxonomy Note-Taker Digest",
            run: () => this.openDigestModal?.(),
          },
          {
            label: "🔄 Sync Palette",
            tooltip: "Broadcast 9-slot palette across suite",
            run: () => this.syncPaletteAcrossSuite(),
          },
        ],
      });
    } catch (_) {}
  }

  unregisterFromSuiteRegistry() {
    const reg = this.getSuiteRegistry();
    if (!reg || typeof reg.unregisterPlugin !== "function") return;
    try {
      reg.unregisterPlugin("taxonomy-notetaker");
    } catch (_) {}
  }

  onunload() {
    this._unloaded = true;
    if (this._barTimer) { clearTimeout(this._barTimer); this._barTimer = null; }
    if (this._checkTimer) { clearTimeout(this._checkTimer); this._checkTimer = null; }
    if (this._aiHoverHideTimer) { clearTimeout(this._aiHoverHideTimer); this._aiHoverHideTimer = null; }
    if (this._aiFadeTimer) { clearTimeout(this._aiFadeTimer); this._aiFadeTimer = null; }
    if (typeof dismissActiveWorkspaceMenu === "function") {
      try { dismissActiveWorkspaceMenu(null, this.app); } catch (_) {}
    }
    if (typeof teardownFloatingSuiteDocks === "function") {
      try { teardownFloatingSuiteDocks(this.app); } catch (_) {}
    }
    if (typeof teardownSuiteWorkspaceHistoryIfEmpty === "function") {
      try { teardownSuiteWorkspaceHistoryIfEmpty(this.app); } catch (_) {}
    }
    if (typeof teardownSuiteMultiWindowMenuGuard === "function") {
      try { teardownSuiteMultiWindowMenuGuard(this.app, (this.manifest && this.manifest.id) || "taxonomy-notetaker"); } catch (_) {}
    }
    this.unregisterFromSuiteRegistry();
    this.hideFloatingBar({ forceAi: true });
    this.unmountEdgeRail();
    this.hideAiSpanHoverBar?.();
    this.disarmStickyFormatPainter?.();
    if (this._boundDocs) {
      for (const [doc, cleanups] of Array.from(this._boundDocs.entries())) {
        try { doc?.defaultView?.speechSynthesis?.cancel?.(); } catch (_) {}
        for (const fn of cleanups) {
          try { fn(); } catch (_) {}
        }
        try { doc.getElementById?.(STYLE_ID)?.remove(); } catch (_) {}
        try { doc.getElementById?.(GFONT_ID)?.remove(); } catch (_) {}
      }
      this._boundDocs.clear();
    }
    try {
      if (typeof window !== "undefined" && window.speechSynthesis && typeof window.speechSynthesis.cancel === "function") {
        window.speechSynthesis.cancel();
      }
    } catch (_) {}
    for (const d of this.getAllWorkspaceDocuments()) {
      try { d.getElementById?.(STYLE_ID)?.remove(); } catch (_) {}
      try { d.getElementById?.(GFONT_ID)?.remove(); } catch (_) {}
    }
    try {
      this.app.workspace.iterateAllLeaves?.((leaf) => {
        leaf?.containerEl?.removeAttribute?.("data-tnt-font");
        leaf?.containerEl?.style?.removeProperty?.("--tnt-note-font");
      });
    } catch (_) {}
    if (this._activePronAudio) {
      try {
        this._activePronAudio.pause();
      } catch (_) {}
      this._activePronAudio = null;
    }
    if (this._pronAudioCache) {
      for (const u of this._pronAudioCache.values()) {
        try {
          URL.revokeObjectURL(u);
        } catch (_) {}
      }
      this._pronAudioCache.clear();
    }
  }

  async loadSettings() {
    const saved = (await this.loadData()) || {};
    this.settings = Object.assign({}, DEFAULT_SETTINGS, saved);
    // Ensure all 9 slots and softSlot exist cleanly even across upgrades
    if (!Array.isArray(this.settings.slots) || this.settings.slots.length !== 9) {
      this.settings.slots = cloneDefaultSlots();
    } else {
      this.settings.slots = DEFAULT_SLOTS.map((def, i) => {
        const merged = Object.assign({}, def, this.settings.slots[i] || {});
        merged.emoji = normalizeSlotEmoji(merged.emoji);
        merged.enabled = merged.enabled !== false;
        return merged;
      });
    }
    this.settings.softSlot = Object.assign({}, DEFAULT_SOFT_SLOT, this.settings.softSlot || {});
    this.settings.softSlot.emoji = normalizeSlotEmoji(this.settings.softSlot.emoji);
    this.settings.softSlot.enabled = this.settings.softSlot.enabled !== false;
    if (!this.settings.palettePresets || typeof this.settings.palettePresets !== "object") {
      this.settings.palettePresets = {};
    }
    this.settings.paletteDockMode = NotetakerCore.normalizeDockMode
      ? NotetakerCore.normalizeDockMode(this.settings.paletteDockMode)
      : "floating";
    if (!Array.isArray(this.settings.recentSubcodes)) {
      this.settings.recentSubcodes = [];
    }
  }

  getAllPalettePresets() {
    const out = {};
    for (const [k, v] of Object.entries(BUILTIN_PALETTE_PRESETS)) {
      out[k] = v;
    }
    const custom = this.settings.palettePresets || {};
    for (const [k, v] of Object.entries(custom)) {
      if (v && typeof v === "object" && v.slots) {
        out[k] = Object.assign({ id: k, builtin: false }, v);
      }
    }
    return out;
  }

  async loadPalettePreset(presetId) {
    const all = this.getAllPalettePresets();
    const preset = all[presetId];
    if (!preset || !preset.slots) return false;
    await this.applyImportedPalette({ version: 1, slots: preset.slots });
    this.settings.activePalettePreset = presetId;
    await this.saveSettings();
    return true;
  }

  async saveCurrentAsPalettePreset(name) {
    const clean = String(name || "").trim();
    if (!clean) throw new Error("Preset name is required");
    const slug = "custom_" + clean.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 32) || `custom_${Date.now().toString(36)}`;
    const exported = this.exportPaletteJSON();
    if (!this.settings.palettePresets || typeof this.settings.palettePresets !== "object") {
      this.settings.palettePresets = {};
    }
    this.settings.palettePresets[slug] = {
      id: slug,
      name: clean,
      builtin: false,
      slots: exported.slots,
    };
    this.settings.activePalettePreset = slug;
    await this.saveSettings();
    return this.settings.palettePresets[slug];
  }

  async deletePalettePreset(presetId) {
    if (!presetId || BUILTIN_PALETTE_PRESETS[presetId]) return false;
    if (!this.settings.palettePresets || !this.settings.palettePresets[presetId]) return false;
    delete this.settings.palettePresets[presetId];
    if (this.settings.activePalettePreset === presetId) {
      this.settings.activePalettePreset = "full-9";
    }
    await this.saveSettings();
    return true;
  }

  getVisibleSlots() {
    return (Array.isArray(this.settings.slots) ? this.settings.slots : DEFAULT_SLOTS).filter((s) => s && s.enabled !== false);
  }

  isSoftSlotVisible() {
    return this.settings.softSlot?.enabled !== false;
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  exportPaletteJSON() {
    const slots = {};
    for (const s of this.settings.slots) {
      slots[s.num] = {
        hex: validHex(s.hex, "#FFD400"),
        name: s.name,
        label: s.label,
        enabled: s.enabled !== false,
      };
    }
    slots.soft = {
      hex: validHex(this.settings.softSlot.hex, "#B0B4BC"),
      name: this.settings.softSlot.name,
      label: this.settings.softSlot.label,
      enabled: this.settings.softSlot.enabled !== false,
    };
    const out = {
      version: 1,
      prose: {
        enabled: !!this.settings.softProseEnabled,
        color: validHex(this.settings.softProseColor, "#B0B4BC"),
        boldColor: this.settings.softProseBoldColor || "",
      },
      backgroundAlpha: this.settings.backgroundAlpha || "80",
      underlineThickness: this.settings.underlineThickness || "2px",
      slots,
    };
    if (this.settings.activePalettePreset) {
      out.activePreset = this.settings.activePalettePreset;
    }
    if (this.settings.palettePresets && Object.keys(this.settings.palettePresets).length) {
      out.presets = this.settings.palettePresets;
    }
    return out;
  }

  exportTaxonomyCodebookMarkdown(title = "Semantic Highlighting Taxonomy Codebook") {
    return formatTaxonomyCodebookMD(
      this.exportPaletteJSON(),
      this.settings.slots,
      this.settings.softSlot,
      { title }
    );
  }

  async copyTaxonomyCodebookMarkdown(anchorEl = null) {
    const md = this.exportTaxonomyCodebookMarkdown();
    const copied = await copyTextInHostWindow(anchorEl, md);
    new Notice(copied ? "Copied Taxonomy Codebook Markdown to clipboard." : "Clipboard unavailable.");
    return md;
  }

  async saveTaxonomyCodebookToVault(filename = "Taxonomy Codebook.md") {
    const md = this.exportTaxonomyCodebookMarkdown();
    const norm = typeof normalizePath === "function" ? normalizePath(filename) : filename;
    const existing = this.app.vault.getAbstractFileByPath(norm);
    let file;
    if (existing && (typeof TFile === "undefined" || existing instanceof TFile)) {
      await this.app.vault.modify(existing, md);
      file = existing;
    } else {
      file = await this.app.vault.create(norm, md);
    }
    if (file && this.app.workspace?.openLinkText) {
      await this.app.workspace.openLinkText(file.path, "", true);
    }
    new Notice(`Saved shareable Taxonomy Codebook: ${file?.path || norm}`);
    return file;
  }

  async importSharedTaxonomyText(rawText) {
    const parsed = parseSharedTaxonomyInput(rawText);
    await this.applyImportedPalette(parsed.payload);
    return parsed;
  }

  async applyImportedPalette(obj) {
    if (!obj || typeof obj !== "object") throw new Error("Expected JSON object");
    if (obj.prose && typeof obj.prose === "object") {
      if (typeof obj.prose.enabled === "boolean") this.settings.softProseEnabled = obj.prose.enabled;
      if (obj.prose.color) this.settings.softProseColor = validHex(obj.prose.color, this.settings.softProseColor);
      if (typeof obj.prose.boldColor === "string") this.settings.softProseBoldColor = obj.prose.boldColor.trim();
    }
    if (typeof obj.backgroundAlpha === "string" && /^[0-9a-f]{2}$/i.test(obj.backgroundAlpha)) {
      this.settings.backgroundAlpha = obj.backgroundAlpha.toLowerCase();
    }
    if (typeof obj.underlineThickness === "string" && obj.underlineThickness.trim()) {
      this.settings.underlineThickness = obj.underlineThickness.trim();
    }
    if (obj.slots && typeof obj.slots === "object") {
      for (const s of this.settings.slots) {
        const inc = obj.slots[s.num];
        if (inc && typeof inc === "object") {
          if (inc.hex) s.hex = validHex(inc.hex, s.hex);
          if (typeof inc.name === "string" && inc.name.trim()) s.name = inc.name.trim();
          if (typeof inc.label === "string") s.label = inc.label.trim();
          if (typeof inc.enabled === "boolean") s.enabled = inc.enabled;
        }
      }
      if (obj.slots.soft && typeof obj.slots.soft === "object") {
        const inc = obj.slots.soft;
        if (inc.hex) this.settings.softSlot.hex = validHex(inc.hex, this.settings.softSlot.hex);
        if (typeof inc.name === "string" && inc.name.trim()) this.settings.softSlot.name = inc.name.trim();
        if (typeof inc.label === "string") this.settings.softSlot.label = inc.label.trim();
        if (typeof inc.enabled === "boolean") this.settings.softSlot.enabled = inc.enabled;
      }
    }
    if (obj.presets && typeof obj.presets === "object") {
      if (!this.settings.palettePresets || typeof this.settings.palettePresets !== "object") {
        this.settings.palettePresets = {};
      }
      for (const [k, v] of Object.entries(obj.presets)) {
        if (v && typeof v === "object" && v.slots && !BUILTIN_PALETTE_PRESETS[k]) {
          this.settings.palettePresets[k] = Object.assign({ id: k, name: v.name || k, builtin: false }, v);
        }
      }
    }
    if (typeof obj.activePreset === "string" && obj.activePreset.trim()) {
      this.settings.activePalettePreset = obj.activePreset.trim();
    }
    await this.saveSettings();
    this.injectDynamicStyles();
  }

  getTargetDocWin(ref = null) {
    let doc = null;
    if (ref) {
      if (ref.nodeType === 9) doc = ref;
      else if (ref.ownerDocument) doc = ref.ownerDocument;
      else if (ref.document && ref.document.nodeType === 9) doc = ref.document;
      else if (ref.view?.containerEl?.ownerDocument) doc = ref.view.containerEl.ownerDocument;
      else if (ref.containerEl?.ownerDocument) doc = ref.containerEl.ownerDocument;
      else if (ref.dom?.ownerDocument) doc = ref.dom.ownerDocument;
    }
    if (!doc) {
      doc = (typeof activeDocument !== "undefined" && activeDocument) || (typeof document !== "undefined" ? document : null);
    }
    const win = doc?.defaultView || (typeof activeWindow !== "undefined" && activeWindow) || (typeof window !== "undefined" ? window : null);
    return { doc, win };
  }

  getAllWorkspaceDocuments() {
    const docs = new Set();
    if (typeof document !== "undefined" && document) docs.add(document);
    if (typeof activeDocument !== "undefined" && activeDocument) docs.add(activeDocument);
    if (this._boundDocs) {
      for (const d of this._boundDocs.keys()) {
        if (d && d.head && !d.defaultView?.closed) docs.add(d);
      }
    }
    try {
      this.app.workspace.iterateAllLeaves?.((leaf) => {
        const d = leaf?.containerEl?.ownerDocument || leaf?.view?.containerEl?.ownerDocument;
        if (d && d.head && !d.defaultView?.closed) docs.add(d);
      });
    } catch (_) {}
    return Array.from(docs);
  }

  injectDynamicStyles(targetDoc = null) {
    const rules = [];
    const uThick = String(this.settings.underlineThickness || "2px").replace(/[^0-9.a-z%]/gi, "") || "2px";
    rules.push(
      `u[style*="text-decoration-color"] { text-decoration-thickness: ${uThick}; text-underline-offset: 2px; }`
    );

    // Dynamic <mark class="hl-..."> rules reflecting current slot hex colors
    for (const s of this.settings.slots) {
      const hex = validHex(s.hex, "#FFD400");
      const [r, g, b] = hexToRgb(hex);
      const isWhite = hex === "#FFFFFF";
      const bgAlpha = isWhite ? 0.16 : 0.28;
      const textCol = isWhite ? "#FFFFFF" : `color-mix(in srgb, ${hex} 35%, #ffffff)`;
      rules.push(
        `mark.${s.mark} { background-color: rgba(${r}, ${g}, ${b}, ${bgAlpha}); color: ${textCol}; padding: 1px 4px; border-radius: 3px; border-bottom: 2px solid ${hex}; }`
      );
    }
    rules.push(
      `mark.hl-default { background-color: transparent; color: ${validHex(this.settings.softSlot.hex, "#B0B4BC")}; padding: 0; }`
    );

    // Dynamic slot-indexed callout styles (> [!tnt-1] .. [!tnt-9], [!tnt-soft], [!tnt-custom])
    for (const rule of buildDynamicCalloutCSS(this.settings)) {
      rules.push(rule);
    }

    if (this.settings.softProseEnabled) {
      const prose = validHex(this.settings.softProseColor, "#B0B4BC");
      const bold = validHex(this.settings.softProseBoldColor, "");
      rules.push(`.theme-dark { --text-normal: ${prose}; }`);
      if (bold) {
        rules.push(`.theme-dark .markdown-rendered strong, .theme-dark .cm-s-obsidian .cm-strong { color: ${bold}; }`);
        rules.push(
          `.theme-dark span[style*="color"] strong, .theme-dark font[color] strong, .theme-dark .cm-s-obsidian span[style*="color"] .cm-strong { color: inherit; }`
        );
      }
    }

    const globalFont = this.sanitizeFontStack(this.settings.noteFontFamily);
    if (globalFont) {
      rules.push(`.markdown-source-view.mod-cm6 .cm-scroller, .markdown-preview-view { font-family: ${globalFont}; }`);
    }
    const fSize = Math.max(0, Math.min(36, parseInt(this.settings.noteFontSize, 10) || 0));
    if (fSize >= 10) {
      rules.push(`.markdown-source-view.mod-cm6 .cm-scroller, .markdown-preview-view { font-size: ${fSize}px; }`);
    }
    rules.push(
      `.workspace-leaf[data-tnt-font="1"] .markdown-source-view.mod-cm6 .cm-scroller, .workspace-leaf[data-tnt-font="1"] .markdown-preview-view { font-family: var(--tnt-note-font); }`
    );

    const cssText = rules.join("\n");
    const docs = targetDoc ? [targetDoc] : this.getAllWorkspaceDocuments();
    for (const doc of docs) {
      if (!doc || !doc.head) continue;
      let el = doc.getElementById(STYLE_ID);
      if (!el) {
        el = doc.createElement("style");
        el.id = STYLE_ID;
        doc.head.appendChild(el);
      }
      el.textContent = cssText;
    }
    this.syncGoogleFontLinks(targetDoc);
  }

  sanitizeFontStack(raw) {
    return String(raw || "").replace(/[;{}<>]/g, "").trim().slice(0, 140);
  }

  getNoteFontForFile(filePath) {
    const map = this.settings.perNoteFonts && typeof this.settings.perNoteFonts === "object" ? this.settings.perNoteFonts : {};
    const override = filePath && map[filePath] ? this.sanitizeFontStack(map[filePath]) : "";
    if (override) return { family: override, isPerNote: true };
    return { family: this.sanitizeFontStack(this.settings.noteFontFamily), isPerNote: false };
  }

  async setPerNoteFont(filePath, fontValue) {
    if (!filePath) return;
    if (!this.settings.perNoteFonts || typeof this.settings.perNoteFonts !== "object") {
      this.settings.perNoteFonts = {};
    }
    const clean = this.sanitizeFontStack(fontValue);
    if (clean) this.settings.perNoteFonts[filePath] = clean;
    else delete this.settings.perNoteFonts[filePath];
    await this.saveSettings();
    this.syncGoogleFontLinks();
    this.syncAllLeafNoteFonts();
  }

  syncGoogleFontLinks(targetDoc = null) {
    const docs = targetDoc ? [targetDoc] : this.getAllWorkspaceDocuments();
    if (!docs.length) return;
    if (this.settings.googleFontsFallback !== true) {
      for (const doc of docs) doc?.getElementById?.(GFONT_ID)?.remove();
      return;
    }
    const usedStacks = new Set();
    if (this.settings.noteFontFamily) usedStacks.add(String(this.settings.noteFontFamily));
    for (const v of Object.values(this.settings.perNoteFonts || {})) {
      if (v) usedStacks.add(String(v));
    }
    const specs = [];
    for (const cf of CURATED_FONTS) {
      if (!cf.google) continue;
      const base = cf.label.toLowerCase();
      for (const st of usedStacks) {
        if (st.toLowerCase().includes(base)) {
          specs.push(`family=${cf.google}`);
          break;
        }
      }
    }
    if (!specs.length) {
      for (const doc of docs) doc?.getElementById?.(GFONT_ID)?.remove();
      return;
    }
    const href = `https://fonts.googleapis.com/css2?${specs.join("&")}&display=swap`;
    for (const doc of docs) {
      if (!doc || !doc.head) continue;
      let link = doc.getElementById(GFONT_ID);
      if (!link) {
        link = doc.createElement("link");
        link.id = GFONT_ID;
        link.rel = "stylesheet";
        doc.head.appendChild(link);
      }
      if (link.href !== href) link.href = href;
    }
  }

  syncAllLeafNoteFonts() {
    try {
      this.app.workspace.iterateAllLeaves?.((leaf) => {
        const container = leaf?.containerEl;
        if (!container) return;
        const filePath = leaf?.view?.file?.path || "";
        const map = this.settings.perNoteFonts || {};
        const override = filePath && map[filePath] ? this.sanitizeFontStack(map[filePath]) : "";
        if (override) {
          container.setAttribute("data-tnt-font", "1");
          container.style.setProperty("--tnt-note-font", override);
        } else {
          container.removeAttribute("data-tnt-font");
          container.style.removeProperty("--tnt-note-font");
        }
      });
    } catch (_) {}
  }

  // ── Editor resolution (standard Markdown + optional ZotFlow standalone note view) ──
  getActiveEditorAnyView() {
    const activeEl = (typeof activeDocument !== "undefined" ? activeDocument : document)?.activeElement;
    const tzsEl = activeEl?.closest?.(".tzs-note-editor");
    if (tzsEl) {
      const tzsLeaf = this.findNoteLeafForElement(tzsEl);
      const tzsEd = tzsLeaf ? this.getEditorApiForLeaf(tzsLeaf) : null;
      if (tzsEd) return tzsEd;
    }
    const mdEd = this.app.workspace.activeEditor?.editor;
    if (mdEd) return mdEd;
    const leafView = this.app.workspace.getMostRecentLeaf?.()?.view;
    if (leafView?.editor && typeof leafView.editor.getSelection === "function") return leafView.editor;
    if (leafView?.editor?.editor && typeof leafView.editor.editor.getSelection === "function") {
      return leafView.editor.editor;
    }
    return null;
  }

  findNoteLeafForElement(el) {
    const leafEl = el?.closest?.(".workspace-leaf");
    if (!leafEl) return null;
    let found = null;
    this.app.workspace.iterateAllLeaves((l) => {
      if (!found && (l.containerEl === leafEl || l.view?.containerEl?.contains?.(el))) {
        found = l;
      }
    });
    const vt = found?.view?.getViewType?.();
    return vt === "markdown" || vt === ZF_NOTE_VIEW || Boolean(found?.view?.editor?.isZoteroHtmlNote) ? found : null;
  }

  getEditorApiForLeaf(leaf) {
    const v = leaf?.view;
    if (!v) return null;
    if (v.getViewType?.() === "markdown") return v.editor || null;
    if (v.getViewType?.() === ZF_NOTE_VIEW) {
      const ed = v.editor?.editor || v.editor;
      return ed && typeof ed.replaceSelection === "function" ? ed : null;
    }
    if (v.editor?.isZoteroHtmlNote && typeof v.editor.replaceSelection === "function") {
      return v.editor;
    }
    return null;
  }

  isZotFlowLeaf(leaf) {
    const target = leaf || this.app.workspace.getMostRecentLeaf?.();
    return target?.view?.getViewType?.() === ZF_NOTE_VIEW || Boolean(target?.view?.editor?.isZoteroHtmlNote);
  }

  // ── Markup operations (3-layer composable: Text Color · Highlight · Underline) ──
  applyTextColor(editor, hex) {
    const ed = editor || this.getActiveEditorAnyView();
    const sel = ed?.getSelection?.() || "";
    if (!ed || !sel) {
      new Notice("Select text first to apply taxonomy text color.");
      return;
    }
    const norm = validHex(hex, "#FFD400");
    this._lastAction = { mode: "text", hex: norm };
    const clean = stripTextColorOnly(sel);
    ed.replaceSelection(`<span style="color: ${norm}">${clean}</span>`);
  }

  applyHighlight(editor, slot, leaf) {
    const ed = editor || this.getActiveEditorAnyView();
    const sel = ed?.getSelection?.() || "";
    if (!ed || !sel) {
      new Notice("Select text first to apply taxonomy highlight.");
      return;
    }
    this._lastAction = { mode: "highlight", slot: Object.assign({}, slot) };
    const clean = stripHighlightOnly(sel);
    const fmt = this.settings.highlightFormat || "auto";
    const useSpan = fmt === "span" || (fmt === "auto" && this.isZotFlowLeaf(leaf));
    if (useSpan) {
      const alpha = /^[0-9a-f]{2}$/i.test(this.settings.backgroundAlpha || "")
        ? this.settings.backgroundAlpha.toLowerCase()
        : "80";
      const hex = validHex(slot.hex, "#FFD400").toLowerCase();
      ed.replaceSelection(`<span style="background-color: ${hex}${alpha}">${clean}</span>`);
    } else {
      ed.replaceSelection(`<mark class="${slot.mark}">${clean}</mark>`);
    }
  }

  applyColoredUnderline(editor, hex) {
    const ed = editor || this.getActiveEditorAnyView();
    const sel = ed?.getSelection?.() || "";
    if (!ed || !sel) {
      new Notice("Select text first to apply colored underline.");
      return;
    }
    const norm = validHex(hex, "#FF6666");
    this._lastAction = { mode: "underline", hex: norm };
    const clean = stripUnderlineColorOnly(sel);
    ed.replaceSelection(`<u style="text-decoration-color: ${norm}">${clean}</u>`);
  }

  repeatLastStyle(editor, leaf) {
    const last = this._lastAction;
    if (!last) {
      new Notice("Apply any taxonomy color, highlight, or underline first, then press Alt+R to repeat it.");
      return;
    }
    if (last.mode === "highlight" && last.slot) {
      this.applyHighlight(editor, last.slot, leaf);
    } else if (last.mode === "underline") {
      this.applyColoredUnderline(editor, last.hex);
    } else {
      this.applyTextColor(editor, last.hex);
    }
  }

  toggleStickyFormatPainter() {
    if (this._stickyPainter) {
      this.disarmStickyFormatPainter();
      new Notice("Format Painter stopped.");
      return false;
    }
    if (!this._lastAction) {
      new Notice("Apply any taxonomy color, highlight, or underline first, then press Alt+Shift+R to lock Format Painter.");
      return false;
    }
    this._stickyPainter = Object.assign({}, this._lastAction);
    this.renderStickyPainterBadge();
    return true;
  }

  disarmStickyFormatPainter() {
    this._stickyPainter = null;
    if (this._painterBadgeEl) {
      this._painterBadgeEl.remove();
      this._painterBadgeEl = null;
    }
  }

  renderStickyPainterBadge(ref = null) {
    if (this._painterBadgeEl) {
      this._painterBadgeEl.remove();
      this._painterBadgeEl = null;
    }
    const { doc } = this.getTargetDocWin(ref || this.app.workspace.getMostRecentLeaf?.());
    if (!this._stickyPainter || !doc || !doc.body) return;
    const act = this._stickyPainter;
    const hex = act.slot?.hex || act.hex || "#FFD400";
    const slotMatch = act.slot || matchColorToSlot(hex, "", this.settings.slots, this.settings.softSlot);
    const modeLbl = act.mode === "highlight" ? "Highlight" : act.mode === "underline" ? "Underline" : "Text";
    const badge = doc.createElement("div");
    badge.className = "tnt-painter-badge";
    const dot = doc.createElement("span");
    dot.className = "tnt-pill-dot";
    dot.style.backgroundColor = hex;
    badge.appendChild(dot);
    const txt = doc.createElement("span");
    txt.textContent = `🖌️ Painter: ${slotMatch?.name || hex} (${modeLbl}) · Esc / Alt+Shift+R to stop`;
    badge.appendChild(txt);
    const stopBtn = doc.createElement("button");
    stopBtn.type = "button";
    stopBtn.className = "tnt-painter-stop";
    stopBtn.textContent = "×";
    stopBtn.addEventListener("click", () => this.disarmStickyFormatPainter());
    badge.appendChild(stopBtn);
    doc.body.appendChild(badge);
    this._painterBadgeEl = badge;
  }

  clearHighlightOnly(editor) {
    const ed = editor || this.getActiveEditorAnyView();
    const sel = ed?.getSelection?.() || "";
    if (ed && sel) ed.replaceSelection(stripHighlightOnly(sel));
  }

  cycleFloatingBarMode() {
    const enabled = getEnabledModesFromSettings(this.settings);
    const order = enabled.length ? enabled : ["text", "highlight", "underline"];
    const cur = order.indexOf(this.settings.floatingBarMode);
    const next = order[(cur + 1) % order.length];
    this.settings.floatingBarMode = next;
    this.saveSettings().catch(() => {});
    const label = next === "highlight" ? "🖍 Highlight" : next === "underline" ? "U Colored Underline" : "A Text Color";
    new Notice(`Taxonomy palette mode: ${label}`, 1500);
  }

  getDefaultZoteroLibraryId() {
    const zf = this.app.plugins?.plugins?.zotflow;
    const cfg = zf?.settings?.librariesConfig;
    if (cfg && typeof cfg === "object") {
      const ids = Object.keys(cfg).filter((k) => /^\d+$/.test(k));
      if (ids.length) return Number(ids[0]);
    }
    return NaN;
  }

  async readZoteroLocalAnnotations({ parentKey, attachmentKey, groupID } = {}) {
    const attKey = String(attachmentKey || "").trim();
    const parKey = String(parentKey || "").trim();
    if (!attKey && !parKey) return [];
    const prefix = groupID && String(groupID) !== "1" && String(groupID) !== "0"
      ? `groups/${encodeURIComponent(String(groupID))}`
      : "users/0";
    const zPort = Number(this.app?.plugins?.plugins?.["taxonomy-zotero-sync"]?.settings?.localPort) || 23119;
    const base = `http://localhost:${zPort}/api/${prefix}`;
    const headers = { "Zotero-Allowed-Request": "1" };

    const getJson = async (url) => {
      try {
        const res = await requestUrl({ url, method: "GET", headers, throw: false });
        if (res.status >= 200 && res.status < 300) {
          return res.json ?? (res.text ? JSON.parse(res.text) : null);
        }
      } catch (_) {}
      return null;
    };

    try {
      if (attKey) {
        const anns = await getJson(`${base}/items/${encodeURIComponent(attKey)}/children?itemType=annotation&limit=100`);
        return Array.isArray(anns) ? anns : [];
      }
      const children = await getJson(`${base}/items/${encodeURIComponent(parKey)}/children?itemType=attachment&limit=50`);
      const atts = Array.isArray(children)
        ? children.filter((a) => {
            const ct = String(a?.data?.contentType || "").toLowerCase();
            const fn = String(a?.data?.filename || a?.data?.title || "");
            return ct === "application/pdf" || /\.pdf$/i.test(fn);
          })
        : [];
      if (!atts.length) {
        // Key might already be an attachment key
        const direct = await getJson(`${base}/items/${encodeURIComponent(parKey)}/children?itemType=annotation&limit=100`);
        return Array.isArray(direct) ? direct : [];
      }
      const out = [];
      for (const att of atts) {
        if (!att?.key) continue;
        const anns = await getJson(`${base}/items/${encodeURIComponent(att.key)}/children?itemType=annotation&limit=100`);
        if (Array.isArray(anns)) out.push(...anns);
      }
      return out;
    } catch (_) {
      return [];
    }
  }

  async readZotFlowPdfAnnotations({ libraryID, attachmentKey, parentKey } = {}) {
    const attKey = String(attachmentKey || "").trim();
    const parKey = String(parentKey || "").trim();
    if ((!attKey && !parKey) || typeof indexedDB === "undefined") {
      return [];
    }
    try {
      if (typeof indexedDB.databases === "function") {
        const dbs = await indexedDB.databases();
        if (!Array.isArray(dbs) || !dbs.some((d) => d && d.name === ZF_IDB_NAME)) {
          return [];
        }
      }
    } catch (_) {}

    return await new Promise((resolve) => {
      let req;
      try {
        req = indexedDB.open(ZF_IDB_NAME);
      } catch (_) {
        resolve([]);
        return;
      }
      req.onupgradeneeded = (ev) => {
        try {
          ev.target.transaction.abort();
        } catch (_) {}
      };
      req.onerror = () => resolve([]);
      req.onsuccess = () => {
        const db = req.result;
        const done = (val) => {
          try {
            db.close();
          } catch (_) {}
          resolve(val);
        };
        try {
          if (!db.objectStoreNames.contains("items")) {
            done([]);
            return;
          }
          const storeNames = ["items"];
          if (db.objectStoreNames.contains("libraries")) storeNames.push("libraries");
          const tx = db.transaction(storeNames, "readonly");
          const store = tx.objectStore("items");
          const libsStore = storeNames.includes("libraries") ? tx.objectStore("libraries") : null;
          const reqToPromise = (r) =>
            new Promise((res) => {
              r.onsuccess = () => res(r.result || []);
              r.onerror = () => res([]);
            });

          (async () => {
            const candidateLibs = [];
            const addCand = (v) => {
              const n = Number(v);
              if (Number.isFinite(n) && n > 1 && !candidateLibs.includes(n)) candidateLibs.push(n);
            };
            addCand(libraryID);
            addCand(this.getDefaultZoteroLibraryId());
            if (libsStore) {
              const allLibs = await reqToPromise(libsStore.getAll());
              for (const l of allLibs) addCand(l && (l.id ?? l.libraryID));
            }
            if (!candidateLibs.length) {
              done([]);
              return;
            }

            const getChildrenByType = async (libNum, pKey, itemType) => {
              try {
                if (store.indexNames.contains("[libraryID+parentItem+itemType+trashed]")) {
                  return await reqToPromise(
                    store.index("[libraryID+parentItem+itemType+trashed]").getAll([libNum, pKey, itemType, 0])
                  );
                }
              } catch (_) {}
              const all = await reqToPromise(store.getAll());
              return all.filter(
                (x) =>
                  x &&
                  Number(x.libraryID) === libNum &&
                  x.parentItem === pKey &&
                  x.itemType === itemType &&
                  !x.trashed
              );
            };

            for (const libNum of candidateLibs) {
              let rawAnns = [];
              if (attKey) {
                rawAnns = await getChildrenByType(libNum, attKey, "annotation");
              } else {
                let atts = await getChildrenByType(libNum, parKey, "attachment");
                if (!atts.length) {
                  const selfRec = await new Promise((res) => {
                    const g = store.get([libNum, parKey]);
                    g.onsuccess = () => res(g.result || null);
                    g.onerror = () => res(null);
                  });
                  if (selfRec && selfRec.itemType === "attachment" && !selfRec.trashed) atts = [selfRec];
                }
                const pdfAtts = atts.filter((a) => {
                  const ct = String(a.raw?.data?.contentType || "").toLowerCase();
                  const fn = String(a.raw?.data?.filename || a.raw?.data?.title || "");
                  return ct === "application/pdf" || /\.pdf$/i.test(fn);
                });
                for (const att of pdfAtts) {
                  const childAnns = await getChildrenByType(libNum, att.key, "annotation");
                  rawAnns.push(...childAnns);
                }
              }
              if (rawAnns.length) {
                done(rawAnns);
                return;
              }
            }
            done([]);
          })().catch(() => done([]));
        } catch (_) {
          done([]);
        }
      };
    });
  }

  getZoteroDeskApi() {
    const g = typeof window !== "undefined" ? window : globalThis;
    try {
      const regApi = g?.__researcherSuiteRegistry?.getPlugin?.("taxonomy-zotero-sync");
      if (regApi && Number(regApi.apiVersion) >= 1) return regApi;
    } catch (_) {}
    const directApi = this.app?.plugins?.plugins?.["taxonomy-zotero-sync"]?.api;
    if (directApi && Number(directApi.apiVersion) >= 1) return directApi;
    return null;
  }

  readZoteroDeskAnnotations({ attachmentKey, parentKey, libraryScope, groupID } = {}) {
    const zdApi = this.getZoteroDeskApi();
    if (!zdApi) return [];
    const attUp = String(attachmentKey || "").trim().toUpperCase();
    const parUp = String(parentKey || "").trim().toUpperCase();
    if (!attUp && !parUp) return [];
    try {
      let raw = [];
      if (attUp && typeof zdApi.getAllAnnotations === "function") {
        const all = zdApi.getAllAnnotations() || [];
        raw = all.filter((r) => r && String(r.attachmentKey || "").toUpperCase() === attUp);
      } else if (parUp && typeof zdApi.getAnnotationsForItem === "function") {
        const scope = libraryScope || (groupID && String(groupID) !== "0" ? `groups/${groupID}` : undefined);
        raw = zdApi.getAnnotationsForItem(parUp, scope) || [];
      }
      return raw.map((r) => {
        const pageStr = String(r.pageLabel || "").trim();
        const grp = r.groupId || (String(r.libraryScope || "").startsWith("groups/") ? String(r.libraryScope).slice(7) : null);
        return {
          key: r.annotationKey || r.key || "",
          groupID: grp || null,
          data: {
            key: r.annotationKey || r.key || "",
            parentItem: r.attachmentKey || "",
            annotationType: r.annotationType || "highlight",
            annotationText: r.text || "",
            annotationComment: r.comment || "",
            annotationColor: r.color || r.sourceColor || "",
            annotationPageLabel: pageStr,
            annotationPosition: r.position || null,
            annotationSortIndex: `${(pageStr || "0").padStart(6, "0")}|${r.annotationKey || ""}`,
          },
        };
      });
    } catch (_) {
      return [];
    }
  }

  async resolvePdfAnnotationsForItem({ libraryID, attachmentKey, parentKey, groupID, libraryScope } = {}) {
    const zdAnns = this.readZoteroDeskAnnotations({ attachmentKey, parentKey, libraryScope, groupID });
    if (zdAnns.length) {
      const grp = groupID || (libraryScope && String(libraryScope).startsWith("groups/") ? String(libraryScope).slice(7) : null);
      return extractZotLitAnnotationsToItems(zdAnns, this.settings.slots, this.settings.softSlot, grp || null);
    }
    const zfAnns = await this.readZotFlowPdfAnnotations({ libraryID, attachmentKey, parentKey });
    if (zfAnns.length) {
      const libNum = Number(zfAnns[0]?.libraryID || libraryID || this.getDefaultZoteroLibraryId());
      return extractZotFlowAnnotationsToItems(zfAnns, this.settings.slots, this.settings.softSlot, Number.isFinite(libNum) ? libNum : null);
    }
    const localAnns = await this.readZoteroLocalAnnotations({ attachmentKey, parentKey, groupID });
    if (localAnns.length) {
      return extractZotLitAnnotationsToItems(localAnns, this.settings.slots, this.settings.softSlot, groupID || null);
    }
    return [];
  }

  registerZotLitMenus() {
    // Passive workspace listeners for ZotLit (zero hard dependency on ZotLit)
    this.registerEvent(
      this.app.workspace.on("zotlit:item-menu", (menu, info) => {
        const parsed = parseZotLitIndexedKey(info?.indexedKey);
        if (!parsed) return;
        menu.addItem((item) => {
          item
            .setTitle("📊 Taxonomy Digest: Extract PDF Annotations")
            .setIcon("palette")
            .onClick(async () => {
              const pdfItems = await this.resolvePdfAnnotationsForItem({
                libraryID: parsed.groupID ? Number(parsed.groupID) : this.getDefaultZoteroLibraryId(),
                parentKey: parsed.key,
                groupID: parsed.groupID,
              });
              if (!pdfItems.length) {
                new Notice("No PDF annotations found in ZotFlow cache or local Zotero for this item.");
                return;
              }
              openModalInHostDoc(
                new TaxonomyDigestModal(this.app, this, parsed.key, [], null, {
                  pdfItems,
                  initialSource: "pdf",
                  zCtx: {
                    mode: "zotero",
                    libraryID: parsed.groupID ? String(parsed.groupID) : String(this.getDefaultZoteroLibraryId() || ""),
                    key: parsed.key,
                    attachmentOnly: false,
                    title: parsed.key,
                  },
                }),
                null
              );
            });
        });
      })
    );

    this.registerEvent(
      this.app.workspace.on("zotlit:annotation-menu", (menu, info) => {
        const rawAnns = Array.isArray(info?.annotations) ? info.annotations : [];
        if (!rawAnns.length) return;
        menu.addItem((item) => {
          item
            .setTitle("📊 Taxonomy Digest: Extract Selected Annotations")
            .setIcon("palette")
            .onClick(() => {
              const pdfItems = extractZotLitAnnotationsToItems(
                rawAnns,
                this.settings.slots,
                this.settings.softSlot,
                null
              );
              if (!pdfItems.length) {
                new Notice("No text or comments found in the selected ZotLit annotation(s).");
                return;
              }
              openModalInHostDoc(
                new TaxonomyDigestModal(this.app, this, "ZotLit Annotations", [], null, {
                  pdfItems,
                  initialSource: "pdf",
                }),
                null
              );
            });
        });
      })
    );
  }

  async openTaxonomyDigest(editor) {
    const ed = editor || this.getActiveEditorAnyView();
    const leafView = this.app.workspace.getMostRecentLeaf?.()?.view;
    const viewType = leafView?.getViewType?.();

    if (viewType === TZS_PDF_VIEW) {
      const st = (typeof leafView.getState === "function" ? leafView.getState() : null) || leafView.state || {};
      const attachmentKey = String(st.attachmentKey || "").trim().toUpperCase();
      const parentKey = String(st.parentKey || "").trim().toUpperCase();
      const libraryScope = String(st.libraryScope || "users/0").trim() || "users/0";
      const groupID = /^groups\/(\d+)$/i.exec(libraryScope)?.[1] || "";
      const title =
        String(st.title || st.filename || (typeof leafView.getDisplayText === "function" ? leafView.getDisplayText() : "") || "PDF Annotations");
      const pdfItems = await this.resolvePdfAnnotationsForItem({ attachmentKey, parentKey, libraryScope, groupID });
      openModalInHostDoc(
        new TaxonomyDigestModal(this.app, this, title, [], null, {
          pdfItems,
          initialSource: "pdf",
          zCtx: (attachmentKey || parentKey)
            ? {
                mode: "zotero",
                libraryID: groupID || "",
                libraryScope,
                key: attachmentKey || parentKey,
                parentKey,
                attachmentOnly: Boolean(attachmentKey),
                title,
              }
            : null,
        }),
        leafView?.contentEl || leafView?.containerEl || null
      );
      return;
    }

    if (viewType === ZF_READER_VIEW) {
      const st = typeof leafView.getState === "function" ? leafView.getState() : leafView.readerState;
      const libraryID = Number(st?.libraryID || leafView.attachmentItem?.libraryID);
      const attachmentKey = String(st?.itemKey || leafView.attachmentItem?.key || "").trim();
      const title =
        (typeof leafView.getDisplayText === "function" && leafView.getDisplayText()) || "PDF Annotations";
      const pdfItems = await this.resolvePdfAnnotationsForItem({ libraryID, attachmentKey });
      openModalInHostDoc(
        new TaxonomyDigestModal(this.app, this, title, [], null, {
          pdfItems,
          initialSource: "pdf",
          zCtx: attachmentKey ? { mode: "zotero", libraryID: String(libraryID || ""), key: attachmentKey, attachmentOnly: true, title } : null,
        }),
        leafView?.contentEl || leafView?.containerEl || null
      );
      return;
    }

    let content = "";
    let title = "Current Note";
    if (ed && typeof ed.getValue === "function") {
      content = ed.getValue();
    } else if (leafView?.data && typeof leafView.data === "string") {
      content = leafView.data;
    } else if (leafView?.file && this.app.vault?.cachedRead) {
      try {
        content = await this.app.vault.cachedRead(leafView.file);
      } catch (_) {}
    }
    if (leafView?.file?.basename) title = leafView.file.basename;
    else if (leafView?.getDisplayText) title = leafView.getDisplayText();

    const noteItems = extractCodedPassages(content, this.settings.slots, this.settings.softSlot);

    let pdfItems = [];
    let resolvedZCtx = null;
    let citekey = "";
    if (viewType === TZS_NOTE_VIEW) {
      const ns = leafView.noteState || (typeof leafView.getState === "function" ? leafView.getState() : null) || leafView.state || {};
      let libraryScope = String(ns.libraryScope || "").trim();
      let parentKey = String(ns.parentKey || "").trim().toUpperCase();
      if (!parentKey && ns.parentItemId) {
        const mPid = /^((?:users|groups)\/\d+):([A-Z0-9]{8})$/i.exec(String(ns.parentItemId).trim());
        if (mPid) {
          if (!libraryScope) libraryScope = mPid[1];
          parentKey = mPid[2].toUpperCase();
        }
      }
      if (!parentKey) {
        const zdApi = this.getZoteroDeskApi();
        if (zdApi && typeof zdApi.getAllNotes === "function") {
          const allNotes = zdApi.getAllNotes() || [];
          const hit = allNotes.find((n) => (ns.noteId && n.id === ns.noteId) || (ns.key && String(n.key || "").toUpperCase() === String(ns.key).toUpperCase()));
          if (hit) {
            if (!libraryScope) libraryScope = String(hit.libraryScope || "users/0");
            if (hit.parentKey) parentKey = String(hit.parentKey).toUpperCase();
          }
        }
      }
      if (!libraryScope) libraryScope = "users/0";
      const groupID = /^groups\/(\d+)$/i.exec(libraryScope)?.[1] || "";
      if (parentKey) {
        resolvedZCtx = { mode: "zotero", libraryID: groupID || "", libraryScope, key: parentKey, attachmentOnly: false, title };
        pdfItems = await this.resolvePdfAnnotationsForItem({ parentKey, libraryScope, groupID });
      }
    } else if (viewType === ZF_NOTE_VIEW && leafView?.noteItem?.parentItem) {
      const ni = leafView.noteItem;
      const libVal = Number(ni.libraryID || this.getDefaultZoteroLibraryId());
      const pKey = String(ni.parentItem).trim();
      resolvedZCtx = { mode: "zotero", libraryID: Number.isFinite(libVal) ? String(libVal) : "", key: pKey, attachmentOnly: false, title };
      pdfItems = await this.resolvePdfAnnotationsForItem({
        libraryID: libVal,
        parentKey: pKey,
      });
    } else if (leafView?.file) {
      const cache = this.app.metadataCache?.getFileCache?.(leafView.file);
      const fm = cache?.frontmatter;
      if (fm) {
        citekey = String(fm.citekey || fm["citation-key"] || fm["zotero-citekey"] || "").replace(/^@/, "").trim();
      }
      if (!citekey && /^@[A-Za-z0-9_:-]+$/.test(leafView.file.basename || "")) {
        citekey = leafView.file.basename.slice(1);
      }
      const zKey = fm && String(fm["zotero-key"] || fm["item-key"] || fm["zotero_key"] || "").trim();
      const zLib = fm && fm["zotero-library"] ? String(fm["zotero-library"]).trim() : "";
      const zGrp = fm && fm["zotero-group-id"] !== undefined ? String(fm["zotero-group-id"]).trim() : "";
      const libraryScope = zLib || (zGrp ? `groups/${zGrp}` : "");
      const groupID = zGrp || (zLib.startsWith("groups/") ? zLib.slice(7) : "");
      const libId = fm && fm["library-id"] != null ? Number(fm["library-id"]) : this.getDefaultZoteroLibraryId();
      if (zKey && /^[A-Z0-9]{8}$/i.test(zKey)) {
        resolvedZCtx = {
          mode: "zotero",
          libraryID: groupID || (Number.isFinite(libId) ? String(libId) : ""),
          libraryScope: libraryScope || "",
          key: zKey.toUpperCase(),
          attachmentOnly: false,
          title,
        };
        pdfItems = await this.resolvePdfAnnotationsForItem({
          libraryID: libId,
          parentKey: zKey,
          groupID: groupID || null,
          libraryScope: libraryScope || undefined,
        });
      } else {
        // Fallback: inspect ZotLit / ZotFlow PDF links in note body
        const allLinks = [...(cache?.links || []), ...(cache?.embeds || [])];
        for (const ref of allLinks) {
          const raw = String(ref.original || ref.link || "");
          const mZf = /obsidian:\/\/zotflow\?[^)\s]*type=open-attachment[^)\s]*key=([A-Z0-9]{8})/i.exec(raw);
          if (mZf) {
            const mLib = /libraryID=(\d+)/i.exec(raw);
            const lNum = mLib ? Number(mLib[1]) : this.getDefaultZoteroLibraryId();
            resolvedZCtx = { mode: "zotero", libraryID: Number.isFinite(lNum) ? String(lNum) : "", key: mZf[1].toUpperCase(), attachmentOnly: true, title };
            pdfItems = await this.resolvePdfAnnotationsForItem({
              libraryID: lNum,
              attachmentKey: mZf[1],
            });
            break;
          }
          const mZot = /zotero:\/\/open-pdf\/(?:library|groups\/(\d+))\/items\/([A-Z0-9]{8})/i.exec(raw);
          if (mZot) {
            const lNum = mZot[1] ? Number(mZot[1]) : this.getDefaultZoteroLibraryId();
            resolvedZCtx = { mode: "zotero", libraryID: Number.isFinite(lNum) ? String(lNum) : "", key: mZot[2].toUpperCase(), attachmentOnly: true, title };
            pdfItems = await this.resolvePdfAnnotationsForItem({
              libraryID: lNum,
              attachmentKey: mZot[2],
              groupID: mZot[1] || null,
            });
            break;
          }
        }
      }
    }

    const initialSource = !noteItems.length && pdfItems.length ? "pdf" : "note";
    openModalInHostDoc(
      new TaxonomyDigestModal(this.app, this, title, noteItems, ed, {
        pdfItems,
        initialSource,
        sourceFile: leafView?.file || null,
        zCtx: resolvedZCtx,
        citekey,
      }),
      leafView?.contentEl || leafView?.containerEl || null
    );
  }

  async exportDigestAsVisualBook({ title = "Taxonomy Digest", items = [], sourceFile = null, zCtx = null, citekey = "" } = {}) {
    const groups = convertDigestItemsToVisualBookGroups(items, this.settings.slots, this.settings.softSlot);
    if (!groups.length) {
      new Notice("No coded passages available to export as a Visual Book.");
      return null;
    }

    // 1. Layer 1 -> Layer 2 handoff when Taxonomy Triage (>= 1.2.1) is installed
    const triage = this.app.plugins?.plugins?.["taxonomy-pdf-triage"];
    if (triage && typeof triage.generateVisualBookFromDigest === "function") {
      return await triage.generateVisualBookFromDigest({
        title,
        groups,
        sourceNote: sourceFile,
        zCtx,
        citekey,
      });
    }

    // 2. Built-in zero-dependency Excalidraw Bento fallback (works without Taxonomy Triage)
    const hostDoc =
      (typeof activeDocument !== "undefined" && activeDocument) ||
      (typeof document !== "undefined" ? document : null);
    const isLight = Boolean(hostDoc && hostDoc.body?.classList?.contains?.("theme-light"));
    const rendered = buildStandaloneExcalidrawBento(title, groups, {
      theme: isLight ? "light" : "dark",
      sourceNotePath: sourceFile?.path || "",
      dateISO: new Date().toISOString().slice(0, 10),
    });

    const safeTitle = String(title || "Taxonomy Digest")
      .replace(/[\\/:*?"<>|#^[\]]+/g, "-")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 96) || "Taxonomy Digest";
    const folder = "Visual Summaries";
    if (!this.app.vault.getAbstractFileByPath(folder)) {
      try {
        await this.app.vault.createFolder(folder);
      } catch (_) {}
    }
    const targetPath = `${folder}/VS — ${safeTitle}.excalidraw.md`;
    const existing = this.app.vault.getAbstractFileByPath(targetPath);
    let outFile;
    if (existing && typeof this.app.vault.modify === "function") {
      await this.app.vault.modify(existing, rendered.markdown);
      outFile = existing;
    } else {
      outFile = await this.app.vault.create(targetPath, rendered.markdown);
    }

    try {
      const leaf = this.app.workspace.getLeaf?.("split") || this.app.workspace.getLeaf?.("tab");
      if (leaf && typeof leaf.openFile === "function") {
        await leaf.openFile(outFile);
      } else if (typeof this.app.workspace.openLinkText === "function") {
        await this.app.workspace.openLinkText(outFile.path, "", true);
      }
    } catch (_) {}

    new Notice(`Saved Excalidraw Visual Book: ${outFile.path}`, 4500);
    return outFile;
  }

  insertPaletteLegend(editor, { nonDestructive = false } = {}) {
    const ed = editor || this.getActiveEditorAnyView();
    if (!ed) {
      new Notice("Open a note in edit mode first to insert the taxonomy legend.");
      return;
    }
    const visibleSlots = this.getVisibleSlots();
    const showSoft = this.isSoftSlotVisible();
    if (!visibleSlots.length && !showSoft) {
      new Notice("No taxonomy palette colors are currently enabled.");
      return;
    }
    const rows = [
      "| Shortcut | Swatch | Category | Semantic Meaning |",
      "|---|---|---|---|",
    ];
    for (const s of visibleSlots) {
      const hex = validHex(s.hex, "#FFD400");
      rows.push(`| \`Alt+${s.num}\` | ${formatSlotDotHTML(hex)} <span style="color: ${hex}">**${s.name}**</span> | \`${hex}\` | ${s.label || ""} |`);
    }
    if (showSoft) {
      const soft = this.settings.softSlot;
      const softHex = validHex(soft.hex, "#B0B4BC");
      rows.push(`| \`Alt+Shift+8\` | ${formatSlotDotHTML(softHex)} <span style="color: ${softHex}">**${soft.name}**</span> | \`${softHex}\` | ${soft.label || ""} |`);
    }
    const tableMd = rows.join("\n") + "\n";
    if (nonDestructive) this.insertBlockAfterSelectionOrCursor(ed, tableMd);
    else ed.replaceSelection(tableMd);
    new Notice("Inserted Taxonomy Palette legend table.");
  }

  getActiveThemeForCard(sourceEl = null) {
    const hostDoc =
      (sourceEl && sourceEl.ownerDocument) ||
      (typeof activeDocument !== "undefined" && activeDocument) ||
      (typeof document !== "undefined" ? document : null);
    return hostDoc?.body?.classList?.contains("theme-light") ? "light" : "dark";
  }

  insertBlockAfterSelectionOrCursor(ed, blockText) {
    if (!ed) return;
    const sel = ed.getSelection?.() || "";
    if (sel.length > 0 && typeof ed.getCursor === "function" && typeof ed.replaceRange === "function") {
      const endPos = ed.getCursor("to");
      ed.replaceRange(`\n\n${blockText.trimEnd()}\n`, endPos);
    } else if (typeof ed.replaceSelection === "function") {
      ed.replaceSelection(`${blockText.trimEnd()}\n`);
    }
  }

  async saveSvgCardToVault(svgText, baseName, activeFile) {
    const safeBase =
      String(baseName || "Taxonomy Card")
        .replace(/[\\/:*?"<>|#^\[\]]+/g, "-")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 76) || "Taxonomy Card";
    const fileName = `${safeBase}.svg`;
    let targetFolder = activeFile?.parent?.path || "";
    try {
      const attCfg = String(this.app.vault.getConfig?.("attachmentFolderPath") || "").trim();
      if (attCfg && attCfg !== "/" && attCfg !== ".") {
        if (attCfg.startsWith("./")) {
          const sub = attCfg.slice(2).replace(/^\/+|\/+$/g, "");
          targetFolder = targetFolder ? `${targetFolder}/${sub}` : sub;
        } else {
          targetFolder = attCfg.replace(/^\/+|\/+$/g, "");
        }
      }
    } catch (_) {}

    const fullPath = normalizePath(targetFolder ? `${targetFolder}/${fileName}` : fileName);
    if (targetFolder) {
      const normFolder = normalizePath(targetFolder);
      if (!this.app.vault.getAbstractFileByPath(normFolder)) {
        try {
          await this.app.vault.createFolder(normFolder);
        } catch (_) {}
      }
    }
    const existing = this.app.vault.getAbstractFileByPath(fullPath);
    if (existing instanceof TFile) {
      await this.app.vault.modify(existing, svgText);
      return existing;
    }
    return await this.app.vault.create(fullPath, svgText);
  }

  async insertTaxonomyCard(editor, kind = "summary-svg", { theme = null } = {}) {
    const ed = editor || this.getActiveEditorAnyView();
    if (!ed) {
      new Notice("Open a note in edit mode first to insert a Taxonomy Card.");
      return null;
    }
    const activeFile = this.app.workspace.getActiveFile?.() || null;
    const noteTitle = activeFile?.basename || "Taxonomy Note";
    const cardTheme = theme === "light" || theme === "dark" ? theme : this.getActiveThemeForCard();

    if (kind === "key-table") {
      this.insertPaletteLegend(ed, { nonDestructive: true });
      return true;
    }

    if (kind === "key-svg") {
      const svg = renderTaxonomyKeyCardSVG({
        slots: this.settings.slots,
        softSlot: this.settings.softSlot,
        title: "Semantic Taxonomy Color Key",
        theme: cardTheme,
      });
      const outFile = await this.saveSvgCardToVault(svg, "Taxonomy Color Key Card", activeFile);
      this.insertBlockAfterSelectionOrCursor(ed, `![[${outFile.name}]]`);
      new Notice(`🎨 Inserted Compact Color Key Card (${outFile.path})`);
      return outFile;
    }

    // Summary Card (SVG or Markdown Boxes): prefer coded passages in selection if any, else entire note
    const sel = ed.getSelection?.() || "";
    const selItems = sel.trim() ? extractCodedPassages(sel, this.settings.slots, this.settings.softSlot) : [];
    const fullText = ed.getValue?.() || "";
    const items = selItems.length ? selItems : extractCodedPassages(fullText, this.settings.slots, this.settings.softSlot);
    const scopeLabel = selItems.length ? "Selected passages" : "Active note";

    if (!items.length) {
      new Notice("No color-coded passages found yet — highlight or AI Zing text first, or insert a Color Key Card instead.", 4200);
      return null;
    }

    if (kind === "summary-boxes") {
      const mdBoxes = formatDigestMarkdown(items, "boxes", this.settings.slots, this.settings.softSlot);
      this.insertBlockAfterSelectionOrCursor(ed, mdBoxes);
      new Notice(`📝 Inserted Visual Summary Boxes (${items.length} coded passage${items.length === 1 ? "" : "s"}).`);
      return mdBoxes;
    }

    // Default: "summary-svg"
    const groups = groupDigestItemsForCard(items, this.settings.slots, this.settings.softSlot);
    const svg = renderVisualSummaryCardSVG({
      title: noteTitle,
      groups,
      theme: cardTheme,
      subtitle: `${items.length} coded passage${items.length === 1 ? "" : "s"} across ${groups.length} categor${groups.length === 1 ? "y" : "ies"} · ${scopeLabel}`,
    });
    const outFile = await this.saveSvgCardToVault(svg, `${noteTitle} — Taxonomy Summary Card`, activeFile);
    this.insertBlockAfterSelectionOrCursor(ed, `![[${outFile.name}]]`);
    new Notice(`🖼️ Inserted Visual Taxonomy Summary Card (${outFile.path})`);
    return outFile;
  }

  applyHeadword(editor) {
    const ed = editor || this.getActiveEditorAnyView();
    const sel = ed?.getSelection?.() || "";
    if (!ed || !sel) {
      new Notice("Select a word first to format as a large headword.");
      return;
    }
    const clean = stripColorMarkup(sel).trim();
    const hex = validHex(this.settings.headwordColor, "#2EA8E5");
    ed.replaceSelection(`<span class="tnt-headword-lg onenote-headword-lg" style="color: ${hex}">${clean}</span> `);
  }

  clearFormattingColors(editor) {
    const ed = editor || this.getActiveEditorAnyView();
    const sel = ed?.getSelection?.() || "";
    if (ed && sel) ed.replaceSelection(stripColorMarkup(sel));
  }

  toggleWrap(ed, openTok, closeTok = openTok) {
    const sel = ed?.getSelection?.() || "";
    if (!sel) return;
    if (sel.startsWith(openTok) && sel.endsWith(closeTok) && sel.length >= openTok.length + closeTok.length) {
      ed.replaceSelection(sel.slice(openTok.length, sel.length - closeTok.length));
    } else {
      ed.replaceSelection(`${openTok}${sel}${closeTok}`);
    }
  }

  setLinePrefix(ed, prefix) {
    if (!ed) return;
    const from = ed.getCursor("from");
    const to = ed.getCursor("to");
    const startLine = Math.min(from.line, to.line);
    const endLine = Math.max(from.line, to.line);
    for (let ln = startLine; ln <= endLine; ln++) {
      const raw = ed.getLine(ln) || "";
      const stripped = raw.replace(/^(?:#{1,6}\s+|[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+\.\s+|>\s+)/, "");
      const next = prefix && raw.startsWith(prefix) ? stripped : `${prefix}${stripped}`;
      ed.setLine(ln, next);
    }
  }

  clearAllInlineAndBlockFormatting(ed) {
    if (!ed) return;
    const sel = ed.getSelection();
    if (sel) {
      let clean = stripColorMarkup(sel);
      clean = clean
        .replace(/<\/?(?:u|sub|sup|strong|b|em|i|s|del|code)>/gi, "")
        .replace(/\*\*([\s\S]*?)\*\*/g, "$1")
        .replace(/~~([\s\S]*?)~~/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/(^|[^\w*])\*([^*]+)\*(?!\*)/g, "$1$2");
      ed.replaceSelection(clean);
    }
  }

  // ── Commands & Hotkeys ─────────────────────────────────────────────────────
  registerCommands() {
    for (let i = 0; i < 9; i++) {
      const num = String(i + 1);
      const def = DEFAULT_SLOTS[i];
      this.addCommand({
        id: `taxonomy-text-${def.id}`,
        name: `Taxonomy Text Color (${num}): ${def.emoji} ${def.name}`,
        callback: () => this.applyTextColor(null, this.settings.slots[i].hex),
      });
      this.addCommand({
        id: `taxonomy-highlight-${def.id}`,
        name: `Taxonomy Highlight (${num}): ${def.emoji} ${def.name}`,
        callback: () => this.applyHighlight(null, this.settings.slots[i]),
      });
      this.addCommand({
        id: `taxonomy-underline-${def.id}`,
        name: `Taxonomy Colored Underline (${num}): ${def.emoji} ${def.name}`,
        callback: () => this.applyColoredUnderline(null, this.settings.slots[i].hex),
      });
    }

    this.addCommand({
      id: "taxonomy-text-soft-gray",
      name: "Apply text color: ● default soft gray",
      callback: () => this.applyTextColor(null, this.settings.softSlot.hex),
    });

    this.addCommand({
      id: "taxonomy-headword-large",
      name: "Format selected word as large headword (no underline)",
      callback: () => this.applyHeadword(null),
    });

    this.addCommand({
      id: "taxonomy-clear-all",
      name: "Clear inline color, highlight, and colored underline",
      callback: () => this.clearFormattingColors(null),
    });

    this.addCommand({
      id: "taxonomy-clear-highlight",
      name: "Clear background highlight only (preserve text color)",
      callback: () => this.clearHighlightOnly(null),
    });

    this.addCommand({
      id: "taxonomy-repeat-last",
      name: "Repeat last applied color, highlight, or underline",
      callback: () => this.repeatLastStyle(null),
    });

    this.addCommand({
      id: "taxonomy-sticky-format-painter",
      name: "Toggle sticky format painter",
      callback: () => this.toggleStickyFormatPainter(),
    });

    this.addCommand({
      id: "taxonomy-cycle-mode",
      name: "Cycle floating palette mode (text, highlight, underline)",
      callback: () => this.cycleFloatingBarMode(),
    });

    this.addCommand({
      id: "taxonomy-open-floating-palette",
      name: "Open floating palette at cursor",
      callback: () => this.openFloatingBarAtCursor(),
    });

    this.addCommand({
      id: "taxonomy-extract-digest",
      name: "Extract and filter coded passages (note or PDF)",
      callback: () => this.openTaxonomyDigest(null),
    });

    this.addCommand({
      id: "taxonomy-insert-legend",
      name: "Insert semantic palette legend table",
      callback: () => this.insertPaletteLegend(null),
    });

    this.addCommand({
      id: "taxonomy-insert-summary-card-svg",
      name: "Insert visual summary card (compact SVG)",
      callback: () => this.insertTaxonomyCard(null, "summary-svg"),
    });

    this.addCommand({
      id: "taxonomy-insert-summary-boxes-md",
      name: "Insert visual summary boxes (Markdown)",
      callback: () => this.insertTaxonomyCard(null, "summary-boxes"),
    });

    this.addCommand({
      id: "taxonomy-insert-key-card-svg",
      name: "Insert compact color key card (SVG)",
      callback: () => this.insertTaxonomyCard(null, "key-svg"),
    });

    this.addCommand({
      id: "taxonomy-export-codebook-md",
      name: "Save shareable taxonomy codebook (.md)",
      callback: () => this.saveTaxonomyCodebookToVault(),
    });

    this.addCommand({
      id: "taxonomy-copy-codebook-md",
      name: "Copy taxonomy codebook Markdown",
      callback: () => this.copyTaxonomyCodebookMarkdown(),
    });

    this.addCommand({
      id: "taxonomy-import-shared",
      name: "Import shared taxonomy (.md, pack, or JSON)",
      callback: () => openModalInHostDoc(new PaletteImportModal(this.app, this, null), null),
    });

    this.addCommand({
      id: "taxonomy-pronounce-selection",
      name: "Pronounce selected word or phrase",
      callback: () => {
        const ed = this.getActiveEditorAnyView();
        const sel = cleanPronounceText(stripColorMarkup(ed?.getSelection?.() || ""));
        if (sel) this.playWordPronunciation(sel);
        else new Notice("Select a word or phrase first to pronounce it.");
      },
    });

    this.addCommand({
      id: "taxonomy-ai-zing-selection",
      name: "AI Zing selected paragraph (semantic highlight)",
      callback: () => {
        const ed = this.getActiveEditorAnyView();
        if (!ed || !(ed.getSelection?.() || "").trim()) {
          new Notice("Select a sentence or paragraph first to AI Zing.");
          return;
        }
        const leaf = this.app.workspace.getMostRecentLeaf?.() || null;
        const cmView = ed?.cm || leaf?.view?.editor?.cm;
        const rect = this.getSelectionRect(cmView);
        this.runAiZingOnSelection(ed, leaf, rect);
      },
    });

    this.addCommand({
      id: "taxonomy-open-live-playground",
      name: "Try 60-second live playground (sandbox note)",
      callback: () => this.launchLivePlayground(),
    });

    this.addCommand({
      id: "taxonomy-quick-start-guide",
      name: "Open 60-second quick guide",
      callback: () => this.openQuickStartModal(this._barEl || this._edgeRailEl || null),
    });

    this.addCommand({
      id: "taxonomy-unlock-atelier-epoche",
      name: "Epoché: toggle or unlock Atelier collector themes",
      callback: () => {
        const hostDoc =
          (typeof activeDocument !== "undefined" && activeDocument) ||
          (typeof document !== "undefined" ? document : null);
        const target = this._barEl || this._aiBarEl || (hostDoc ? hostDoc.querySelector(".tnt-suite-strip") : null);
        this.unlockAtelierThemes({ targetEl: target });
      },
    });

    this.addCommand({
      id: "taxonomy-ai-clear-selection",
      name: "Clear [AI] semantic highlights in selection",
      callback: () => {
        const ed = this.getActiveEditorAnyView();
        if (!ed) return;
        this.clearAiHighlightsInSelection(ed);
      },
    });

    this.addCommand({
      id: "insert-subcode-chip",
      name: "Insert hierarchical #subcode chip",
      callback: () => this.openSubcodePickerModal(this.getActiveEditorAnyView()),
    });

    this.addCommand({
      id: "cycle-palette-dock-mode",
      name: "Cycle palette dock mode (floating, left rail, right rail)",
      callback: () => this.cyclePaletteDockMode(),
    });

    this.addCommand({
      id: "batch-recolor-taxonomy",
      name: "Batch recolor taxonomy highlights (preview first)",
      callback: () => this.openBatchRecolorModal(),
    });

    this.addCommand({
      id: "audit-palette-contrast",
      name: "Audit palette contrast (WCAG 2.1 AA/AAA)",
      callback: () => this.openContrastAuditModal(),
    });
  }

  getTriageBridge() {
    const p = this.app?.plugins?.plugins?.["taxonomy-pdf-triage"];
    if (p && typeof p.autoHighlightMarkdownSelection === "function") return p;
    return null;
  }

  hasAiMarkup(text) {
    return /data-tnt-ai=["']1["']/i.test(String(text || ""));
  }

  stripAiMarkup(text) {
    const bridge = this.getTriageBridge();
    if (bridge && typeof bridge.stripAIMarkdownHighlights === "function") {
      return bridge.stripAIMarkdownHighlights(text);
    }
    let out = String(text || "");
    const re = /<(mark|span|u)\b(?=[^>]*\bdata-tnt-ai=["']1["'])[^>]*>([\s\S]*?)<\/\1>/gi;
    for (let pass = 0; pass < 6; pass++) {
      const next = out.replace(re, "$2");
      if (next === out) break;
      out = next;
    }
    return out;
  }

  clearAiHighlightsInSelection(ed) {
    if (!ed) return false;
    const sel = ed.getSelection?.() || "";
    if (!sel) {
      new Notice("Select text containing [AI] highlights first.");
      return false;
    }
    if (!this.hasAiMarkup(sel)) {
      new Notice("No [AI] highlights found in this selection (manual highlights are untouched).");
      return false;
    }
    const cleaned = this.stripAiMarkup(sel);
    ed.replaceSelection(cleaned);
    new Notice("Cleared [AI] highlights in selection (manual highlights preserved).");
    return true;
  }

  hasManualStyleMarkup(text) {
    const withoutAi = this.stripAiMarkup(String(text || ""));
    return (
      /<mark\b[^>]*>/i.test(withoutAi) ||
      /<span\b[^>]*style=["'][^"']*(?:background-color|color)\s*:[^"']*["'][^>]*>/i.test(withoutAi) ||
      /<u\b[^>]*style=["'][^"']*text-decoration-color\s*:[^"']*["'][^>]*>/i.test(withoutAi)
    );
  }

  // ── Right-click Editor Context Menu ────────────────────────────────────────
  addNoteFontSubmenu(menu, activeFile) {
    const filePath = activeFile?.path || "";
    const eff = this.getNoteFontForFile(filePath);
    menu.addItem((item) => {
      item.setTitle("🔤 Note Font");
      if (typeof item.setSubmenu !== "function") return;
      const sub = item.setSubmenu();
      sub.addItem((si) =>
        si
          .setTitle(`${!eff.isPerNote ? "✓ " : ""}Use Default Note Font for This Note`)
          .onClick(() => this.setPerNoteFont(filePath, ""))
      );
      sub.addSeparator();
      for (const cf of CURATED_FONTS) {
        const active = eff.family === cf.value;
        sub.addItem((si) =>
          si
            .setTitle(`${active ? "✓ " : ""}${cf.label}`)
            .onClick(async () => {
              if (filePath) {
                await this.setPerNoteFont(filePath, cf.value);
                new Notice(`🔤 Note font set to ${cf.label} (this note).`);
              } else {
                this.settings.noteFontFamily = cf.value;
                await this.saveSettings();
                this.injectDynamicStyles();
                new Notice(`🔤 Default note font set to ${cf.label}.`);
              }
            })
        );
      }
    });
  }

  addTaxonomyCardSubmenu(menu, editor) {
    menu.addItem((item) => {
      item.setTitle("📊 Insert Taxonomy Card");
      if (typeof item.setSubmenu !== "function") return;
      const sub = item.setSubmenu();
      sub.addItem((si) =>
        si
          .setTitle("🖼️ Visual Summary Card (Compact SVG Image)")
          .onClick(() => this.insertTaxonomyCard(editor, "summary-svg"))
      );
      sub.addItem((si) =>
        si
          .setTitle("📝 Visual Summary Boxes (Editable Markdown)")
          .onClick(() => this.insertTaxonomyCard(editor, "summary-boxes"))
      );
      sub.addSeparator();
      sub.addItem((si) =>
        si
          .setTitle("🎨 Compact Color Key Card (SVG Image)")
          .onClick(() => this.insertTaxonomyCard(editor, "key-svg"))
      );
      sub.addItem((si) =>
        si
          .setTitle("📋 Color Key Table (Markdown)")
          .onClick(() => this.insertTaxonomyCard(editor, "key-table"))
      );
    });
  }

  registerEditorContextMenu() {
    this.registerEvent(
      this.app.workspace.on("editor-menu", (menu, editor) => {
        if (!this.settings.showContextMenu) return;
        const sel = editor?.getSelection?.() || "";
        const activeFile = this.app.workspace.getActiveFile?.() || null;
        const visibleSlots = this.getVisibleSlots();
        if (!sel) {
          menu.addSeparator();
          this.addTaxonomyCardSubmenu(menu, editor);
          this.addNoteFontSubmenu(menu, activeFile);
          menu.addItem((item) =>
            item
              .setTitle("📊 Taxonomy Digest: Extract / Filter Coded Passages")
              .onClick(() => this.openTaxonomyDigest(editor))
          );
          menu.addItem((item) =>
            item
              .setTitle("📋 Copy Note for Zotero (Keep Colors)")
              .onClick(() => this.copyMarkdownForZotero(editor))
          );
          // Human-in-the-Loop AI Zing Span Controls (Promote / Re-Slot / Dismiss) when cursor touches a data-tnt-ai="1" span
        // Human-in-the-Loop AI & Manual Highlight Span Controls (Promote / Re-Slot / Dismiss / Clear) — native Ctrl+Z undoable
        if (editor && typeof editor.getValue === "function" && typeof editor.posToOffset === "function") {
          try {
            const fullText = editor.getValue();
            const curOffset = editor.posToOffset(editor.getCursor());
            const hlSpan = findAiSpanAtOffset(fullText, curOffset) || findHighlightSpanAtOffset(fullText, curOffset);
            if (hlSpan) {
              menu.addSeparator();
              menu.addItem((item) => {
                item.setTitle(hlSpan.isAi ? "✨ AI Zing Span Controls" : "🎨 Taxonomy Highlight Controls");
                if (typeof item.setSubmenu === "function") {
                  const sub = item.setSubmenu();
                  if (hlSpan.isAi) {
                    sub.addItem((si) =>
                      si.setTitle("✓ Promote to Manual (Keep Color, Remove [AI] Tag)").onClick(() => {
                        if (this.applySpanEditUndoable(editor, hlSpan, "promote")) {
                          new Notice("✓ Promoted AI Zing span to manual highlight (Ctrl+Z to undo).");
                        }
                      })
                    );
                    sub.addSeparator();
                  }
                  for (const s of visibleSlots) {
                    sub.addItem((si) =>
                      si.setTitle(`🎨 Re-Slot → ● ${s.name}`).onClick(() => {
                        if (this.applySpanEditUndoable(editor, hlSpan, "reslot", s)) {
                          new Notice(`🎨 Re-slotted highlight to ${s.name} (Ctrl+Z to undo).`);
                        }
                      })
                    );
                  }
                  sub.addSeparator();
                  sub.addItem((si) =>
                    si.setTitle(hlSpan.isAi ? "× Dismiss AI Span (Keep Plain Text)" : "× Clear Highlight (Keep Plain Text)").onClick(() => {
                      if (this.applySpanEditUndoable(editor, hlSpan, "dismiss")) {
                        new Notice(hlSpan.isAi ? "Dismissed AI Zing span (Ctrl+Z to undo)." : "Cleared highlight (Ctrl+Z to undo).");
                      }
                    })
                  );
                }
              });
            }
          } catch (_) {}
        }

        const bridge = this.getTriageBridge();
          if (bridge && activeFile instanceof TFile && activeFile.extension === "md") {
            menu.addItem((item) =>
              item
                .setTitle("✨ AI Highlight & Triage Whole Note…")
                .onClick(() =>
                  bridge.openBatchTriageModal([activeFile], `📝 Triage Note: ${activeFile.basename}`, {
                    modeHint: "inline-only",
                  })
                )
            );
          }
          return;
        }

        menu.addSeparator();

        const showSoft = this.isSoftSlotVisible();

        // 1. Text Color submenu
        if (visibleSlots.length || showSoft) {
          menu.addItem((item) => {
            const firstHex = visibleSlots[0] ? visibleSlots[0].hex : this.settings.softSlot.hex;
            item
              .setTitle("🎨 Taxonomy Text Color")
              .onClick(() => this.applyTextColor(editor, firstHex));
            if (typeof item.setSubmenu === "function") {
              const sub = item.setSubmenu();
              for (const s of visibleSlots) {
                sub.addItem((si) =>
                  si
                    .setTitle(`${s.emoji} ${s.name}${s.label ? ` — ${s.label}` : ""} (Alt+${s.num})`)
                    .onClick(() => this.applyTextColor(editor, s.hex))
                );
              }
              if (showSoft) {
                if (visibleSlots.length) sub.addSeparator();
                sub.addItem((si) =>
                  si
                    .setTitle(`● ${this.settings.softSlot.name} (Alt+Shift+8)`)
                    .onClick(() => this.applyTextColor(editor, this.settings.softSlot.hex))
                );
              }
            }
          });
        }

        // 2. Background Highlight submenu
        if (visibleSlots.length) {
          menu.addItem((item) => {
            item
              .setTitle("🖍️ Taxonomy Highlight")
              .onClick(() => this.applyHighlight(editor, visibleSlots[0]));
            if (typeof item.setSubmenu === "function") {
              const sub = item.setSubmenu();
              for (const s of visibleSlots) {
                sub.addItem((si) =>
                  si
                    .setTitle(`${s.emoji} ${s.name}${s.label ? ` — ${s.label}` : ""}`)
                    .onClick(() => this.applyHighlight(editor, s))
                );
              }
            }
          });

          // 3. Colored Underline submenu
          menu.addItem((item) => {
            item
              .setTitle("🖊️ Taxonomy Colored Underline")
              .onClick(() => this.applyColoredUnderline(editor, (visibleSlots[2] || visibleSlots[0]).hex));
            if (typeof item.setSubmenu === "function") {
              const sub = item.setSubmenu();
              for (const s of visibleSlots) {
                sub.addItem((si) =>
                  si
                    .setTitle(`${s.emoji} ${s.name}${s.label ? ` — ${s.label}` : ""}`)
                    .onClick(() => this.applyColoredUnderline(editor, s.hex))
                );
              }
            }
          });
        }

        if (this.settings.showHeadwordButton) {
          menu.addItem((item) =>
            item
              .setTitle("🔤 Large Headword (Alt+Shift+5)")
              .onClick(() => this.applyHeadword(editor))
          );
        }

        menu.addItem((item) =>
          item
            .setTitle("🏷️ Insert #subcode Chip…")
            .onClick(() => this.openSubcodePickerModal(editor))
        );

        menu.addItem((item) =>
          item
            .setTitle("🧹 Clear Color, Highlight & Underline (Alt+0)")
            .onClick(() => this.clearFormattingColors(editor))
        );

        if (this.settings.showPronounce) {
          const pron = cleanPronounceText(stripColorMarkup(sel));
          if (pron && pron.length <= 60) {
            const preview = pron.length > 28 ? pron.slice(0, 28) + "…" : pron;
            menu.addItem((item) =>
              item
                .setTitle(`🔊 Pronounce "${preview}"`)
                .onClick(() => this.playWordPronunciation(pron))
            );
          }
        }

        // Human-in-the-Loop AI Zing Span Controls (Promote / Re-Slot / Dismiss) when cursor touches a data-tnt-ai="1" span
        // Human-in-the-Loop AI & Manual Highlight Span Controls (Promote / Re-Slot / Dismiss / Clear) — native Ctrl+Z undoable
        if (editor && typeof editor.getValue === "function" && typeof editor.posToOffset === "function") {
          try {
            const fullText = editor.getValue();
            const curOffset = editor.posToOffset(editor.getCursor());
            const hlSpan = findAiSpanAtOffset(fullText, curOffset) || findHighlightSpanAtOffset(fullText, curOffset);
            if (hlSpan) {
              menu.addSeparator();
              menu.addItem((item) => {
                item.setTitle(hlSpan.isAi ? "✨ AI Zing Span Controls" : "🎨 Taxonomy Highlight Controls");
                if (typeof item.setSubmenu === "function") {
                  const sub = item.setSubmenu();
                  if (hlSpan.isAi) {
                    sub.addItem((si) =>
                      si.setTitle("✓ Promote to Manual (Keep Color, Remove [AI] Tag)").onClick(() => {
                        if (this.applySpanEditUndoable(editor, hlSpan, "promote")) {
                          new Notice("✓ Promoted AI Zing span to manual highlight (Ctrl+Z to undo).");
                        }
                      })
                    );
                    sub.addSeparator();
                  }
                  for (const s of visibleSlots) {
                    sub.addItem((si) =>
                      si.setTitle(`🎨 Re-Slot → ● ${s.name}`).onClick(() => {
                        if (this.applySpanEditUndoable(editor, hlSpan, "reslot", s)) {
                          new Notice(`🎨 Re-slotted highlight to ${s.name} (Ctrl+Z to undo).`);
                        }
                      })
                    );
                  }
                  sub.addSeparator();
                  sub.addItem((si) =>
                    si.setTitle(hlSpan.isAi ? "× Dismiss AI Span (Keep Plain Text)" : "× Clear Highlight (Keep Plain Text)").onClick(() => {
                      if (this.applySpanEditUndoable(editor, hlSpan, "dismiss")) {
                        new Notice(hlSpan.isAi ? "Dismissed AI Zing span (Ctrl+Z to undo)." : "Cleared highlight (Ctrl+Z to undo).");
                      }
                    })
                  );
                }
              });
            }
          } catch (_) {}
        }

        const bridge = this.getTriageBridge();
        if (bridge && sel.trim().length >= 10) {
          menu.addSeparator();
          const styleLabel =
            this.settings.aiDefaultStyle === "highlight"
              ? "Highlights"
              : this.settings.aiDefaultStyle === "text"
              ? "Text Color"
              : this.settings.aiDefaultStyle === "underline"
              ? "Underlines"
              : "Layered";
          menu.addItem((item) =>
            item
              .setTitle(`✨ AI Zing Selection (${styleLabel})`)
              .onClick(() => {
                const leaf = this.app.workspace.getMostRecentLeaf?.() || null;
                const cmView = editor?.cm || leaf?.view?.editor?.cm;
                this.runAiZingOnSelection(editor, leaf, this.getSelectionRect(cmView));
              })
          );
          if (this.hasAiMarkup(sel)) {
            menu.addItem((item) =>
              item
                .setTitle("🧹 Clear [AI] Highlights in Selection")
                .onClick(() => this.clearAiHighlightsInSelection(editor))
            );
          }
        }

        menu.addSeparator();
        this.addTaxonomyCardSubmenu(menu, editor);
        this.addNoteFontSubmenu(menu, activeFile);
        menu.addItem((item) =>
          item
            .setTitle(sel.trim() ? "📋 Copy Selection for Zotero (Keep Colors)" : "📋 Copy Note for Zotero (Keep Colors)")
            .onClick(() => this.copyMarkdownForZotero(editor))
        );
      })
    );
  }

  /**
   * Converts Obsidian Markdown (including <mark class="hl-...">, <span style="color:...">,
   * <span style="background-color:...">, and <u style="text-decoration-color:...">) into
   * Zotero 7 ProseMirror-native HTML and writes both text/html and text/plain to the clipboard
   * so pasting into Zotero preserves 100% of semantic highlights, text colors, and underlines.
   */
  markdownToZoteroHtml(mdText) {
    const src = String(mdText || "").replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
    const alpha = /^[0-9a-f]{2}$/i.test(this.settings.backgroundAlpha || "")
      ? this.settings.backgroundAlpha.toLowerCase()
      : "80";
    const markToHex = new Map();
    for (const sl of [...(this.settings.slots || []), this.settings.softSlot]) {
      if (sl && sl.mark) markToHex.set(sl.mark.toLowerCase(), validHex(sl.hex, "#FFD400"));
    }

    const convertInline = (line) => {
      // Preserve existing taxonomy tags by temporarily tokenizing them
      const tokens = [];
      const hold = (html) => {
        const key = `\uE000TNT${tokens.length}\uE001`;
        tokens.push(html);
        return key;
      };
      let s = String(line || "");
      // Convert <mark class="hl-...">...</mark> to Zotero native <span style="background-color: #hex80">
      s = s.replace(/<mark\b([^>]*)>/gi, (m, attrs) => {
        const clsM = /class=["']([^"']+)["']/i.exec(attrs || "");
        const classes = clsM ? clsM[1].toLowerCase().split(/\s+/) : [];
        let hex = "#FFD400";
        for (const c of classes) {
          if (markToHex.has(c)) {
            hex = markToHex.get(c);
            break;
          }
        }
        return hold(`<span style="background-color: ${hex.toLowerCase()}${alpha}">`);
      });
      s = s.replace(/<\/mark>/gi, () => hold("</span>"));
      // Keep <span style="..."> and <u style="..."> tags intact
      s = s.replace(/<(span|u)\b([^>]*)>/gi, (m) => hold(m));
      s = s.replace(/<\/(span|u)>/gi, (m) => hold(m));
      // Escape remaining raw HTML chars
      s = s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      // Inline Markdown formatting
      s = s.replace(/`([^`]+)`/g, (_, c) => `<code>${c}</code>`);
      s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");
      s = s.replace(/~~([^~]+)~~/g, "<s>$1</s>");
      s = s.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2");
      s = s.replace(/\[\[([^\]]+)\]\]/g, "$1");
      s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2">$1</a>');
      // Restore held taxonomy HTML tags
      s = s.replace(/\uE000TNT(\d+)\uE001/g, (_, idx) => tokens[Number(idx)] || "");
      return s;
    };

    const blocks = src.split(/\r?\n\r?\n+/);
    const out = [];
    for (const blk of blocks) {
      const trimmed = blk.trim();
      if (!trimmed) continue;
      const hm = /^(#{1,6})\s+(.+)$/.exec(trimmed);
      if (hm) {
        const lvl = hm[1].length;
        out.push(`<h${lvl}>${convertInline(hm[2])}</h${lvl}>`);
        continue;
      }
      const lines = trimmed.split(/\r?\n/);
      if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
        out.push(
          "<ul>" +
            lines.map((l) => `<li>${convertInline(l.replace(/^\s*[-*]\s+/, ""))}</li>`).join("") +
            "</ul>"
        );
      } else if (lines.every((l) => /^\s*\d+\.\s+/.test(l))) {
        out.push(
          "<ol>" +
            lines.map((l) => `<li>${convertInline(l.replace(/^\s*\d+\.\s+/, ""))}</li>`).join("") +
            "</ol>"
        );
      } else if (lines.every((l) => /^\s*>\s?/.test(l))) {
        out.push(
          `<blockquote><p>${lines.map((l) => convertInline(l.replace(/^\s*>\s?/, ""))).join("<br>")}</p></blockquote>`
        );
      } else {
        out.push(`<p>${lines.map(convertInline).join("<br>")}</p>`);
      }
    }
    return out.join("\n");
  }

  async copyMarkdownForZotero(editor) {
    const ed = editor || this.getActiveEditorAnyView();
    if (!ed) return;
    const sel = ed.getSelection?.() || "";
    const text = sel.trim() ? sel : ed.getValue?.() || "";
    if (!text.trim()) {
      new Notice("Nothing to copy.");
      return;
    }
    const html = this.markdownToZoteroHtml(text);
    const plain = stripColorMarkup(text);
    const hostDoc =
      ed?.cm?.dom?.ownerDocument ||
      (typeof activeDocument !== "undefined" && activeDocument) ||
      (typeof document !== "undefined" ? document : null);
    const hostWin = hostDoc?.defaultView || (typeof window !== "undefined" ? window : null);
    const CItem = hostWin?.ClipboardItem || (typeof ClipboardItem === "function" ? ClipboardItem : null);
    const BlobCtor = hostWin?.Blob || (typeof Blob === "function" ? Blob : null);
    try {
      let wroteRich = false;
      if (CItem && BlobCtor && hostWin?.navigator?.clipboard?.write) {
        try {
          await hostWin.navigator.clipboard.write([
            new CItem({
              "text/html": new BlobCtor([html], { type: "text/html" }),
              "text/plain": new BlobCtor([plain], { type: "text/plain" }),
            }),
          ]);
          wroteRich = true;
        } catch (_) {}
      }
      if (!wroteRich) {
        const ok = await copyTextInHostWindow(hostDoc, html);
        if (!ok) throw new Error("Clipboard unavailable");
      }
      new Notice(`📋 Copied ${sel.trim() ? "selection" : "note"} for Zotero (all highlights, colors & underlines preserved!).`);
    } catch (e) {
      new Notice(`Copy for Zotero failed: ${e?.message || e}`);
    }
  }

  // ── 3-Mode Floating Selection Palette + Aa Formatting Popover ──────────────
  hideAiPreview() {
    if (this._aiPreviewFadeTimer) {
      window.clearTimeout(this._aiPreviewFadeTimer);
      this._aiPreviewFadeTimer = null;
    }
    if (this._aiPreviewRemoveTimer) {
      window.clearTimeout(this._aiPreviewRemoveTimer);
      this._aiPreviewRemoveTimer = null;
    }
    if (this._aiPreviewEl) {
      this._aiPreviewEl.remove();
      this._aiPreviewEl = null;
    }
    this._aiBarEl?.querySelector?.(".tnt-ai-eye")?.classList?.remove("is-open");
  }

  hideAiBar({ force = false } = {}) {
    if (this._aiBusy && !force) return;
    if (this._aiToastTimer) {
      window.clearTimeout(this._aiToastTimer);
      this._aiToastTimer = null;
    }
    this.hideAiPreview();
    if (this._aiBarEl) {
      this._aiBarEl.remove();
      this._aiBarEl = null;
    }
  }

  hideFloatingBar({ forceAi = false } = {}) {
    if (this._barTimer) {
      window.clearTimeout(this._barTimer);
      this._barTimer = null;
    }
    if (this._fmtEl) {
      this._fmtEl.remove();
      this._fmtEl = null;
    }
    if (this._fontFlyoutEl) {
      this._fontFlyoutEl.remove();
      this._fontFlyoutEl = null;
    }
    if (this._cardPopEl) {
      this._cardPopEl.remove();
      this._cardPopEl = null;
    }
    if (this._barEl) {
      this._barEl.remove();
      this._barEl = null;
    }
    if (this._aaOrbEl) {
      this._aaOrbEl.remove();
      this._aaOrbEl = null;
    }
    this.hideAiBar({ force: forceAi });
  }

  getSelectionRect(cmView) {
    try {
      const { win } = this.getTargetDocWin(cmView?.dom);
      const sel = win?.getSelection?.();
      if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
        const r = sel.getRangeAt(0).getBoundingClientRect();
        if (r && (r.width > 0 || r.height > 0)) return r;
      }
    } catch (_) {}
    try {
      if (cmView && typeof cmView.coordsAtPos === "function" && cmView.state?.selection?.main) {
        const { from, to } = cmView.state.selection.main;
        const a = cmView.coordsAtPos(from);
        const b = cmView.coordsAtPos(to);
        if (a && b) {
          const left = Math.min(a.left, b.left);
          const right = Math.max(a.right, b.right);
          const top = Math.min(a.top, b.top);
          const bottom = Math.max(a.bottom, b.bottom);
          return { left, right, top, bottom, width: Math.max(1, right - left), height: Math.max(1, bottom - top) };
        }
      }
    } catch (_) {}
    return null;
  }

  getCaretOrSelectionRect(cmView, fallbackPt = null) {
    const selRect = this.getSelectionRect(cmView);
    if (selRect) return selRect;
    try {
      if (cmView && typeof cmView.coordsAtPos === "function" && cmView.state?.selection?.main) {
        const head = cmView.state.selection.main.head;
        const c = cmView.coordsAtPos(head);
        if (c) {
          return {
            left: c.left,
            right: c.right || c.left + 2,
            top: c.top,
            bottom: c.bottom || c.top + 18,
            width: Math.max(2, (c.right || c.left + 2) - c.left),
            height: Math.max(16, (c.bottom || c.top + 18) - c.top),
          };
        }
      }
    } catch (_) {}
    if (fallbackPt && Number.isFinite(fallbackPt.x) && Number.isFinite(fallbackPt.y)) {
      return { left: fallbackPt.x, right: fallbackPt.x + 2, top: fallbackPt.y - 8, bottom: fallbackPt.y + 10, width: 2, height: 18 };
    }
    return null;
  }

  openFloatingBarAtCursor(fallbackPt = null, explicitLeaf = null) {
    const leaf = explicitLeaf || this.app.workspace.getMostRecentLeaf?.() || null;
    const ed = (leaf ? this.getEditorApiForLeaf(leaf) : null) || this.getActiveEditorAnyView();
    if (!ed) {
      new Notice("Focus an editable note first to open the floating palette.");
      return false;
    }
    const cmView = ed?.cm || leaf?.view?.editor?.cm || leaf?.view?.editor?.editor?.cm;
    const rect = this.getCaretOrSelectionRect(cmView, fallbackPt);
    if (!rect) return false;
    this.showFloatingBar(ed, cmView, leaf, { forceRect: rect });
    return true;
  }

  showFloatingBar(ed, cmView, noteLeaf, { forceRect = null } = {}) {
    this.hideFloatingBar();
    this.hideAiSpanHoverBar();
    const { doc, win } = this.getTargetDocWin(cmView?.dom || noteLeaf);
    if (!doc || !doc.body || !win) return;
    const rect = forceRect || this.getSelectionRect(cmView);
    if (!rect) return;

    const bar = doc.createElement("div");
    bar.className = "tnt-floating-bar";
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Taxonomy Note-Taker palette");
    bar.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    const closeFontFlyout = () => {
      if (this._fontFlyoutEl) {
        this._fontFlyoutEl.remove();
        this._fontFlyoutEl = null;
      }
      this._fmtEl?.querySelector?.(".tnt-font-trigger")?.classList?.remove("is-active");
    };

    const closeFmt = () => {
      closeFontFlyout();
      if (this._fmtEl) {
        this._fmtEl.remove();
        this._fmtEl = null;
      }
      bar.querySelector(".tnt-aa-btn")?.classList.remove("is-active");
    };

    const closeCardPop = () => {
      if (this._cardPopEl) {
        this._cardPopEl.remove();
        this._cardPopEl = null;
      }
      bar.querySelector(".tnt-card-btn")?.classList.remove("is-active");
    };

    const openCardPop = (anchorBtn) => {
      if (this._cardPopEl) {
        closeCardPop();
        return;
      }
      closeFmt();
      let cardTheme = this.getActiveThemeForCard();
      const pop = doc.createElement("div");
      pop.className = "tnt-card-popover";
      pop.addEventListener("mousedown", (e) => {
        e.preventDefault();
        e.stopPropagation();
      });

      const head = doc.createElement("div");
      head.className = "tnt-card-pop-head";
      const hTitle = doc.createElement("span");
      hTitle.className = "tnt-card-pop-title";
      hTitle.textContent = "📊 Insert Taxonomy Card";
      head.appendChild(hTitle);

      const themeBtn = doc.createElement("button");
      themeBtn.type = "button";
      themeBtn.className = "tnt-card-theme-pill";
      const syncThemeLabel = () => {
        themeBtn.textContent = cardTheme === "light" ? "☀️ Light" : "🌙 Dark";
      };
      syncThemeLabel();
      setObsTip(themeBtn, "Toggle SVG card theme (Dark / Light)", "top");
      themeBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        cardTheme = cardTheme === "light" ? "dark" : "light";
        syncThemeLabel();
      });
      head.appendChild(themeBtn);
      pop.appendChild(head);

      const cardActions = [
        {
          kind: "summary-svg",
          icon: "🖼️",
          title: "Visual Summary Card (SVG)",
          sub: "Compact rounded card image grouped by color",
        },
        {
          kind: "summary-boxes",
          icon: "📝",
          title: "Visual Summary Boxes (MD)",
          sub: "Editable [!tnt-1..9] color-coded callouts",
        },
        { sep: true },
        {
          kind: "key-svg",
          icon: "🎨",
          title: "Compact Color Key Card (SVG)",
          sub: "Visual palette legend with active colors",
        },
        {
          kind: "key-table",
          icon: "📋",
          title: "Color Key Table (Markdown)",
          sub: "Editable shortcut & meaning legend table",
        },
      ];

      for (const act of cardActions) {
        if (act.sep) {
          const sp = doc.createElement("div");
          sp.className = "tnt-fmt-sep";
          pop.appendChild(sp);
          continue;
        }
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = "tnt-card-item";
        const ic = doc.createElement("span");
        ic.className = "tnt-card-ic";
        ic.textContent = act.icon;
        btn.appendChild(ic);
        const col = doc.createElement("span");
        col.className = "tnt-card-copy";
        const t1 = doc.createElement("span");
        t1.className = "tnt-card-name";
        t1.textContent = act.title;
        col.appendChild(t1);
        const t2 = doc.createElement("span");
        t2.className = "tnt-card-sub";
        t2.textContent = act.sub;
        col.appendChild(t2);
        btn.appendChild(col);
        btn.addEventListener("click", async (e) => {
          e.preventDefault();
          e.stopPropagation();
          const pickedTheme = cardTheme;
          this.hideFloatingBar();
          await this.insertTaxonomyCard(ed, act.kind, { theme: pickedTheme });
        });
        pop.appendChild(btn);
      }

      doc.body.appendChild(pop);
      anchorBtn.classList.add("is-active");
      const br = anchorBtn.getBoundingClientRect();
      const pw = pop.offsetWidth || 256;
      const ph = pop.offsetHeight || 226;
      const left = Math.max(8, Math.min(win.innerWidth - pw - 8, br.left + br.width / 2 - pw / 2));
      let top = br.bottom + 6;
      if (top + ph > win.innerHeight - 8) top = Math.max(8, br.top - ph - 6);
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;
      this._cardPopEl = pop;
    };

    const openFmt = (anchorBtn) => {
      if (this._fmtEl) {
        closeFmt();
        return;
      }
      closeCardPop();
      const pop = doc.createElement("div");
      pop.className = "tnt-fmt-popover";
      pop.addEventListener("mousedown", (e) => {
        e.preventDefault();
        e.stopPropagation();
      });

      const addRow = (items) => {
        const row = doc.createElement("div");
        row.className = "tnt-fmt-row";
        for (const it of items) {
          const b = doc.createElement("button");
          b.type = "button";
          b.className = "tnt-fmt-btn";
          b.textContent = it.text;
          setObsTip(b, it.title, "top");
          if (it.style) b.style.cssText = it.style;
          b.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            it.run();
            this.hideFloatingBar();
          });
          row.appendChild(b);
        }
        pop.appendChild(row);
      };

      addRow([
        { text: "B", title: "Bold", style: "font-weight:800", run: () => this.toggleWrap(ed, "**") },
        { text: "I", title: "Italic", style: "font-style:italic;font-family:Georgia,serif", run: () => this.toggleWrap(ed, "*") },
        { text: "U", title: "Underline", style: "text-decoration:underline", run: () => this.toggleWrap(ed, "<u>", "</u>") },
        { text: "S", title: "Strikethrough", style: "text-decoration:line-through", run: () => this.toggleWrap(ed, "~~") },
      ]);
      addRow([
        { text: "X₂", title: "Subscript", run: () => this.toggleWrap(ed, "<sub>", "</sub>") },
        { text: "X²", title: "Superscript", run: () => this.toggleWrap(ed, "<sup>", "</sup>") },
        { text: "</>", title: "Inline Code", style: "font-family:monospace;font-size:11px", run: () => this.toggleWrap(ed, "`") },
      ]);

      const sep = doc.createElement("div");
      sep.className = "tnt-fmt-sep";
      pop.appendChild(sep);

      const blocks = [
        { label: "Heading 1", style: "font-size:14.5px;font-weight:700", run: () => this.setLinePrefix(ed, "# ") },
        { label: "Heading 2", style: "font-size:13px;font-weight:700", run: () => this.setLinePrefix(ed, "## ") },
        { label: "Heading 3", style: "font-size:12px;font-weight:700", run: () => this.setLinePrefix(ed, "### ") },
        { label: "Paragraph", run: () => this.setLinePrefix(ed, "") },
        { label: "• Bulleted List", run: () => this.setLinePrefix(ed, "- ") },
        { label: "☑ To-do List", run: () => this.setLinePrefix(ed, "- [ ] ") },
        { label: "1. Numbered List", run: () => this.setLinePrefix(ed, "1. ") },
        { label: "│ Block Quote", run: () => this.setLinePrefix(ed, "> ") },
      ];
      for (const blk of blocks) {
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = "tnt-fmt-item";
        btn.textContent = blk.label;
        if (blk.style) btn.style.cssText = blk.style;
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          blk.run();
          this.hideFloatingBar();
        });
        pop.appendChild(btn);
      }

      const sepFont = doc.createElement("div");
      sepFont.className = "tnt-fmt-sep";
      pop.appendChild(sepFont);

      const fontTrigger = doc.createElement("button");
      fontTrigger.type = "button";
      fontTrigger.className = "tnt-fmt-item tnt-font-trigger";
      const fLeft = doc.createElement("span");
      fLeft.textContent = "🔤 Note Font";
      const fRight = doc.createElement("span");
      fRight.className = "tnt-fmt-arrow";
      fRight.textContent = "▸";
      fontTrigger.append(fLeft, fRight);

      const openFontFlyout = () => {
        if (this._fontFlyoutEl) {
          closeFontFlyout();
          return;
        }
        const fly = doc.createElement("div");
        fly.className = "tnt-font-flyout";
        fly.addEventListener("mousedown", (e) => {
          e.preventDefault();
          e.stopPropagation();
        });
        const activeFile = noteLeaf?.view?.file || this.app.workspace.getActiveFile?.() || null;
        const filePath = activeFile?.path || "";
        let scope = filePath ? "note" : "all";

        const renderFly = () => {
          fly.textContent = "";
          const head = doc.createElement("div");
          head.className = "tnt-font-fly-head";
          const seg = doc.createElement("span");
          seg.className = "tnt-font-seg";
          for (const [id, lbl] of [
            ["note", "This Note"],
            ["all", "All Notes"],
          ]) {
            const sb = doc.createElement("button");
            sb.type = "button";
            sb.className = "tnt-font-seg-btn" + (scope === id ? " is-active" : "");
            sb.textContent = lbl;
            sb.disabled = id === "note" && !filePath;
            sb.addEventListener("click", (e) => {
              e.preventDefault();
              e.stopPropagation();
              scope = id;
              renderFly();
            });
            seg.appendChild(sb);
          }
          head.appendChild(seg);
          fly.appendChild(head);

          const eff = scope === "note" ? this.getNoteFontForFile(filePath).family : this.sanitizeFontStack(this.settings.noteFontFamily);
          for (const cf of CURATED_FONTS) {
            const opt = doc.createElement("button");
            opt.type = "button";
            opt.className = "tnt-font-opt" + (eff === cf.value ? " is-active" : "");
            if (cf.value) opt.style.fontFamily = cf.value;
            opt.textContent = `${eff === cf.value ? "✓ " : ""}${cf.label}`;
            opt.addEventListener("click", async (e) => {
              e.preventDefault();
              e.stopPropagation();
              if (scope === "all" || !filePath) {
                this.settings.noteFontFamily = cf.value;
                if (filePath && this.settings.perNoteFonts?.[filePath]) {
                  delete this.settings.perNoteFonts[filePath];
                }
                await this.saveSettings();
                this.injectDynamicStyles();
                this.syncAllLeafNoteFonts();
                new Notice(`🔤 Default note font: ${cf.label}`);
              } else {
                await this.setPerNoteFont(filePath, cf.value);
                new Notice(`🔤 Note font (${activeFile?.basename || "this note"}): ${cf.label}`);
              }
              this.hideFloatingBar();
            });
            fly.appendChild(opt);
          }
        };
        renderFly();
        doc.body.appendChild(fly);
        fontTrigger.classList.add("is-active");
        const fr = fontTrigger.getBoundingClientRect();
        const pr = pop.getBoundingClientRect();
        const fw = fly.offsetWidth || 206;
        const fh = fly.offsetHeight || 290;
        let fLeftPos = pr.right + 6;
        if (fLeftPos + fw > win.innerWidth - 8) fLeftPos = Math.max(8, pr.left - fw - 6);
        let fTopPos = fr.top - 12;
        if (fTopPos + fh > win.innerHeight - 8) fTopPos = Math.max(8, win.innerHeight - fh - 8);
        fly.style.left = `${Math.round(fLeftPos)}px`;
        fly.style.top = `${Math.round(fTopPos)}px`;
        this._fontFlyoutEl = fly;
      };
      fontTrigger.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        openFontFlyout();
      });
      pop.appendChild(fontTrigger);

      const sep2 = doc.createElement("div");
      sep2.className = "tnt-fmt-sep";
      pop.appendChild(sep2);

      const clrFmt = doc.createElement("button");
      clrFmt.type = "button";
      clrFmt.className = "tnt-fmt-item";
      clrFmt.textContent = "Clear Formatting";
      clrFmt.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.clearAllInlineAndBlockFormatting(ed);
        this.hideFloatingBar();
      });
      pop.appendChild(clrFmt);

      doc.body.appendChild(pop);
      anchorBtn.classList.add("is-active");
      const br = anchorBtn.getBoundingClientRect();
      const pw = pop.offsetWidth || 186;
      const ph = pop.offsetHeight || 280;
      const left = Math.max(8, Math.min(win.innerWidth - pw - 8, br.left));
      let top = br.bottom + 6;
      if (top + ph > win.innerHeight - 8) top = Math.max(8, br.top - ph - 6);
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;
      this._fmtEl = pop;
    };

    const rawSelForBar = ed?.getSelection?.() || "";
    const minAiCharsForBar = Math.max(15, parseInt(this.settings.aiBarMinChars, 10) || 60);
    const willShowAiBar =
      this.settings.aiBarMode !== "off" &&
      Boolean(this.getTriageBridge()) &&
      rawSelForBar.trim().length >= minAiCharsForBar;

    const getEditorViewport = () => {
      const edDom = cmView?.dom || noteLeaf?.view?.containerEl;
      if (edDom && typeof edDom.getBoundingClientRect === "function") {
        const er = edDom.getBoundingClientRect();
        if (er && er.width > 100 && er.height > 100) {
          return {
            left: Math.max(8, er.left + 8),
            right: Math.min(win.innerWidth - 8, er.right - 8),
            minTop: Math.max(8, er.top + 6),
            maxBottom: Math.min(win.innerHeight - 10, er.bottom - 10),
          };
        }
      }
      return { left: 8, right: win.innerWidth - 8, minTop: 48, maxBottom: win.innerHeight - 10 };
    };

    const vp = getEditorViewport();

    const setObsTip = (el, text, pos = "top") => {
      el.removeAttribute("title");
      el.setAttribute("aria-label", text);
      el.setAttribute("data-tooltip-position", pos);
    };

    const aaOrb = doc.createElement("button");
    aaOrb.type = "button";
    aaOrb.className = "tnt-aa-float-orb";
    appendSafeTntLogoSvg(aaOrb, renderAporiaAtelierEmblemSVG(getTntUiTheme(), 20));
    setObsTip(aaOrb, TNT_APORIA_ORB_TIP, "top");
    if (typeof win?.MutationObserver === "function") {
      let wasOrbOpen = false;
      let orbMenuActionClicked = false;
      const onOrbMenuClick = (ev) => {
        const hit = ev?.target?.closest?.(".aa-suite-orb-menu .menu-item");
        if (hit && !hit.classList.contains("has-submenu") && !hit.classList.contains("is-disabled") && !hit.classList.contains("is-label")) {
          orbMenuActionClicked = true;
        }
      };
      const orbObs = new win.MutationObserver(() => {
        const nowOpen = aaOrb.classList.contains("is-open");
        if (nowOpen && !wasOrbOpen) {
          orbMenuActionClicked = false;
          doc.addEventListener("click", onOrbMenuClick, true);
        } else if (wasOrbOpen && !nowOpen) {
          doc.removeEventListener("click", onOrbMenuClick, true);
          const shouldHideForAction = orbMenuActionClicked;
          orbMenuActionClicked = false;
          const raf = typeof win.requestAnimationFrame === "function" ? win.requestAnimationFrame.bind(win) : (fn) => setTimeout(fn, 16);
          raf(() => {
            if (!aaOrb.isConnected) {
              orbObs.disconnect();
              return;
            }
            if (
              shouldHideForAction ||
              doc.querySelector(".modal-container, .aa-cart-drawer-backdrop, .aa-cart-lightbox-backdrop, .ao-doc-lightbox-backdrop")
            ) {
              this.hideFloatingBar({ forceAi: true });
            }
          });
        }
        wasOrbOpen = nowOpen;
      });
      orbObs.observe(aaOrb, { attributes: true, attributeFilter: ["class"] });
    }
    aaOrb.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    aaOrb.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (typeof handleAporiaOrbActivation === "function") {
        handleAporiaOrbActivation(this.app, aaOrb, e, { stageId: "l1", source: "orb" });
        if (e.shiftKey) {
          this.hideFloatingBar({ forceAi: true });
        }
        return;
      }
      this.hideFloatingBar({ forceAi: true });
      const liveCmds = this.app?.commands?.commands || {};
      if (liveCmds["taxonomy-pdf-triage:open-command-center"]) {
        this.app.commands.executeCommandById("taxonomy-pdf-triage:open-command-center");
      } else if (liveCmds["taxonomy-notetaker:taxonomy-quick-start-guide"]) {
        this.app.commands.executeCommandById("taxonomy-notetaker:taxonomy-quick-start-guide");
      }
    });

    const reposition = () => {
      const bw = bar.offsetWidth || 360;
      const bh = bar.offsetHeight || 32;
      const orbW = aaOrb.offsetWidth || 32;
      const orbH = aaOrb.offsetHeight || 32;
      const orbGap = 7;
      const vpW = Math.max(120, vp.right - vp.left);
      const isTallOrAll =
        rect.top < vp.minTop + 34 &&
        (rect.bottom > vp.maxBottom - 44 || rect.height > (vp.maxBottom - vp.minTop) * 0.65);
      const centerX = isTallOrAll ? vp.left + vpW / 2 - bw / 2 : rect.left + rect.width / 2 - bw / 2;
      const rawLeft = Math.max(vp.left, Math.min(vp.right - bw, centerX));
      const winW = win.innerWidth || window.innerWidth || 1200;
      let left = Math.max(8, Math.min(winW - bw - 8, rawLeft));
      let orbLeft = left + bw + orbGap;
      if (orbLeft + orbW > winW - 8) {
        const shiftedLeft = Math.max(8, winW - 8 - orbW - orbGap - bw);
        if (shiftedLeft + bw + orbGap + orbW <= winW - 8) {
          left = shiftedLeft;
          orbLeft = left + bw + orbGap;
        } else {
          orbLeft = Math.max(8, left - orbGap - orbW);
        }
      }
      let top = rect.top - bh - 8;
      if (top < vp.minTop) {
        // When AI Zing bar is also active (or Ctrl+A fills viewport), dock Manual Bar cleanly at top
        // so it never drops below the selection to collide with the Zing strip!
        top = willShowAiBar || isTallOrAll ? vp.minTop + 4 : Math.min(vp.maxBottom - bh, rect.bottom + 8);
      }
      bar.style.left = `${Math.round(left)}px`;
      bar.style.top = `${Math.round(top)}px`;
      aaOrb.style.left = `${Math.round(orbLeft)}px`;
      aaOrb.style.top = `${Math.round(top + (bh - orbH) / 2)}px`;
    };

    const renderContents = () => {
      closeFmt();
      closeCardPop();
      bar.textContent = "";
      const layout = computeFloatingBarLayout(this.settings, { viewportWidth: vp.right - vp.left });
      if (layout.isEmpty) {
        return false;
      }
      const mode = layout.effectiveMode;
      if (mode && this.settings.floatingBarMode !== mode) {
        this.settings.floatingBarMode = mode;
      }
      const showDigits = !!this.settings.showDigits;
      bar.classList.toggle("is-two-row", Boolean(layout.twoRow));

      const swatchHost = layout.twoRow ? doc.createElement("div") : bar;
      const ctrlHost = layout.twoRow ? doc.createElement("div") : bar;
      if (layout.twoRow) {
        swatchHost.className = "tnt-bar-row tnt-bar-row-swatches";
        ctrlHost.className = "tnt-bar-row tnt-bar-row-controls";
      }

      // Segmented mode switcher (hidden automatically when only 1 or 0 modes are enabled)
      if (layout.showModeSwitcher) {
        const modes = doc.createElement("span");
        modes.className = "tnt-modes";
        const allModeSpecs = [
          { id: "text", label: "A", title: "Mode: Text Color" },
          { id: "highlight", label: "🖍", title: "Mode: Background Highlight" },
          { id: "underline", label: "U", title: "Mode: Colored Underline", u: true },
        ];
        for (const ms of allModeSpecs) {
          if (!layout.enabledModes.includes(ms.id)) continue;
          const mb = doc.createElement("button");
          mb.type = "button";
          mb.className = "tnt-mode-btn" + (mode === ms.id ? " is-active" : "");
          mb.textContent = ms.label;
          if (ms.u) mb.style.textDecoration = "underline";
          setObsTip(mb, ms.title, "top");
          mb.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.settings.floatingBarMode = ms.id;
            this.saveSettings().catch(() => {});
            renderContents();
            reposition();
          });
          modes.appendChild(mb);
        }
        ctrlHost.appendChild(modes);
      }

      // Visible semantic color swatches (truncated to user-checked colors only!)
      for (const slot of layout.visibleSlots) {
        const hex = validHex(slot.hex, "#FFD400");
        const dot = doc.createElement("button");
        dot.type = "button";
        dot.className =
          "tnt-dot" + (mode === "highlight" ? " is-bgmode" : mode === "underline" ? " is-umode" : "");
        if (mode === "highlight") {
          dot.style.backgroundColor = `${hex}80`;
          dot.style.borderColor = hex;
        } else if (mode === "underline") {
          dot.style.textDecorationColor = hex;
          dot.style.borderBottom = `2.5px solid ${hex}`;
          dot.textContent = showDigits ? slot.num : "A";
        } else {
          dot.style.backgroundColor = hex;
        }
        if (mode !== "underline" && showDigits) {
          dot.textContent = slot.num;
          dot.style.color = hexLuminance(hex) > 0.45 ? "#1b1b1b" : "#ffffff";
        }
        const modeHint =
          mode === "highlight"
            ? " [Highlight]"
            : mode === "underline"
            ? " [Underline]"
            : ` (Alt+${slot.num} · Shift+Click: highlight)`;
        setObsTip(dot, `${slot.name}${slot.label ? ` — ${slot.label}` : ""}${modeHint}`, "top");
        dot.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (mode === "highlight" || (mode === "text" && e.shiftKey)) {
            this.applyHighlight(ed, slot, noteLeaf);
          } else if (mode === "underline") {
            this.applyColoredUnderline(ed, hex);
          } else {
            this.applyTextColor(ed, hex);
          }
          this.hideFloatingBar();
        });
        swatchHost.appendChild(dot);
      }

      // Soft gray dot in Text mode (only if enabled; separator only if numeric swatches preceded it)
      if (layout.showSoftSwatch) {
        if (layout.showSoftSep) {
          const sepSoft = doc.createElement("span");
          sepSoft.className = "tnt-sep";
          swatchHost.appendChild(sepSoft);
        }
        const soft = this.settings.softSlot;
        const softHex = validHex(soft.hex, "#B0B4BC");
        const softDot = doc.createElement("button");
        softDot.type = "button";
        softDot.className = "tnt-dot";
        softDot.style.backgroundColor = softHex;
        setObsTip(softDot, `${soft.name} (${softHex} · Alt+Shift+8)`, "top");
        softDot.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.applyTextColor(ed, softHex);
          this.hideFloatingBar();
        });
        swatchHost.appendChild(softDot);
      }

      // Optional tools separator (ONLY when at least 1 tool is enabled AND preceded by modes/swatches!)
      if (layout.twoRow ? layout.showRow2Sep : layout.showToolsSep) {
        const sep = doc.createElement("span");
        sep.className = "tnt-sep";
        ctrlHost.appendChild(sep);
      }

      if (layout.tools.includes("format")) {
        const aaBtn = doc.createElement("button");
        aaBtn.type = "button";
        aaBtn.className = "tnt-action tnt-aa-btn";
        aaBtn.textContent = "Aa";
        setObsTip(aaBtn, "Format Text (Bold, Italic, Underline, Headings, Lists…)", "top");
        aaBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          openFmt(aaBtn);
        });
        ctrlHost.appendChild(aaBtn);
      }

      if (layout.tools.includes("headword")) {
        const hwBtn = doc.createElement("button");
        hwBtn.type = "button";
        hwBtn.className = "tnt-action";
        hwBtn.textContent = "🔤";
        setObsTip(hwBtn, "Large Colored Headword (Alt+Shift+5, no forced underline)", "top");
        hwBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.applyHeadword(ed);
          this.hideFloatingBar();
        });
        ctrlHost.appendChild(hwBtn);
      }

      if (layout.tools.includes("subcode")) {
        const subBtn = doc.createElement("button");
        subBtn.type = "button";
        subBtn.className = "tnt-action tnt-subcode-btn";
        subBtn.textContent = "#";
        setObsTip(subBtn, "Insert Hierarchical #subcode Chip", "top");
        subBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.hideFloatingBar();
          this.openSubcodePickerModal(ed, subBtn);
        });
        ctrlHost.appendChild(subBtn);
      }

      if (layout.tools.includes("clear")) {
        const clrBtn = doc.createElement("button");
        clrBtn.type = "button";
        clrBtn.className = "tnt-action";
        clrBtn.textContent = "🧹";
        setObsTip(clrBtn, "Clear Inline Color, Highlight & Colored Underline (Alt+0)", "top");
        clrBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.clearFormattingColors(ed);
          this.hideFloatingBar();
        });
        ctrlHost.appendChild(clrBtn);
      }

      if (layout.tools.includes("card")) {
        const cardBtn = doc.createElement("button");
        cardBtn.type = "button";
        cardBtn.className = "tnt-action tnt-card-btn";
        cardBtn.textContent = "📊";
        setObsTip(cardBtn, "Insert Taxonomy Card (Compact SVG Summary / Color Key or Markdown Boxes)", "top");
        cardBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          openCardPop(cardBtn);
        });
        ctrlHost.appendChild(cardBtn);
      }

      if (layout.tools.includes("pronounce")) {
        const pronBtn = doc.createElement("button");
        pronBtn.type = "button";
        pronBtn.className = "tnt-action";
        pronBtn.textContent = "🔊";
        setObsTip(pronBtn, "Pronounce Selected Word / Phrase (Studio Audio)", "top");
        pronBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const sel = cleanPronounceText(stripColorMarkup(ed.getSelection() || ""));
          if (sel) this.playWordPronunciation(sel, pronBtn);
        });
        ctrlHost.appendChild(pronBtn);
      }

      const dockBtn = doc.createElement("button");
      dockBtn.type = "button";
      dockBtn.className = "tnt-action tnt-dock-btn";
      dockBtn.textContent = "⫤";
      setObsTip(dockBtn, "Dock Palette as Vertical Edge Rail (Left / Right / Floating)", "top");
      dockBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.hideFloatingBar();
        this.cyclePaletteDockMode();
      });
      ctrlHost.appendChild(dockBtn);

      if (layout.twoRow) {
        bar.appendChild(swatchHost);
        bar.appendChild(ctrlHost);
      }
      return true;
    };

    if (!renderContents()) return;
    doc.body.appendChild(bar);
    doc.body.appendChild(aaOrb);
    reposition();
    this._barEl = bar;
    this._aaOrbEl = aaOrb;

    // Below-selection AI Semantic Highlighting ("Zing") Strip — passively unlocked when Taxonomy Triage >= 1.8.0 is installed
    if (willShowAiBar) {
      this.showAiBelowBar(ed, cmView, noteLeaf, rect, rawSelForBar, { viewport: vp });
    }
  }

  positionAiBar(bar, rect, vp = null) {
    const { win } = this.getTargetDocWin(bar);
    const bw = bar.offsetWidth || 320;
    const bh = bar.offsetHeight || 34;
    const minTop = vp?.minTop ?? 48;
    const maxBottom = vp?.maxBottom ?? (win?.innerHeight || window.innerHeight) - 10;
    const vpLeft = vp?.left ?? 8;
    const vpRight = vp?.right ?? (win?.innerWidth || window.innerWidth) - 8;
    const isTallOrAll =
      rect &&
      rect.top < minTop + 34 &&
      (rect.bottom > maxBottom - 44 || rect.height > (maxBottom - minTop) * 0.65);

    const cx =
      !rect || isTallOrAll
        ? vpLeft + Math.max(120, vpRight - vpLeft) / 2 - bw / 2
        : rect.left + rect.width / 2 - bw / 2;
    const left = Math.max(vpLeft, Math.min(vpRight - bw, cx));
    let top = !rect || isTallOrAll ? maxBottom - bh - 4 : rect.bottom + 8;
    if (top + bh > maxBottom) {
      top = maxBottom - bh - 4;
    }
    if (top < minTop) top = minTop + 4;

    // Hard zero-overlap guard against the manual floating palette bar
    if (this._barEl && this._barEl.isConnected && this._barEl.ownerDocument === bar.ownerDocument) {
      const mr = this._barEl.getBoundingClientRect();
      if (top < mr.bottom + 6 && top + bh > mr.top - 6) {
        if (mr.bottom + 8 + bh <= maxBottom) top = mr.bottom + 8;
        else top = Math.max(minTop, mr.top - bh - 8);
      }
    }
    bar.style.left = `${Math.round(left)}px`;
    bar.style.top = `${Math.round(top)}px`;
  }

  positionAiPreviewCard(card, bar) {
    if (!card || !bar) return;
    const { win } = this.getTargetDocWin(bar);
    const vw = win?.innerWidth || window.innerWidth;
    const vh = win?.innerHeight || window.innerHeight;
    const br = bar.getBoundingClientRect();
    const cw = card.offsetWidth || 372;
    const ch = card.offsetHeight || 96;
    const cx = br.left + br.width / 2 - cw / 2;
    const left = Math.max(8, Math.min(vw - cw - 8, cx));
    let top = br.bottom + 7;
    if (top + ch > vh - 8) {
      top = Math.max(8, br.top - ch - 7);
    }
    card.style.left = `${Math.round(left)}px`;
    card.style.top = `${Math.round(top)}px`;
  }

  showAiStylePreviewCard(bar, { autoFadeMs = 7000 } = {}) {
    if (!bar) return;
    const { doc } = this.getTargetDocWin(bar);
    if (!doc || !doc.body) return;
    this.hideAiPreview();

    const style = this.settings.aiDefaultStyle || "layered";
    const layeredMode = this.settings.aiLayeredMode || "same-color";
    const density = this.settings.aiDefaultDensity || "balanced";
    const visible = this.getVisibleSlots();
    const slotA = visible[0] || DEFAULT_SLOTS[0];
    const slotB = visible[3] || visible[1] || DEFAULT_SLOTS[4];
    const slotC = visible[2] || visible[1] || DEFAULT_SLOTS[2];

    const hexRgba = (hex, a) => {
      const c = String(hex || "#FFD400").replace("#", "");
      if (c.length !== 6) return `rgba(255, 212, 0, ${a})`;
      return `rgba(${parseInt(c.slice(0, 2), 16)}, ${parseInt(c.slice(2, 4), 16)}, ${parseInt(c.slice(4, 6), 16)}, ${a})`;
    };

    const card = doc.createElement("div");
    card.className = "tnt-ai-preview-card";
    card.setAttribute("role", "status");
    card.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    const head = doc.createElement("div");
    head.className = "tnt-ai-preview-head";
    const kicker = doc.createElement("span");
    kicker.className = "tnt-ai-preview-kicker";
    const modeDesc =
      style === "layered"
        ? layeredMode === "cross-code"
          ? `✨ Layered · ⇄ Cross-Code · ${density}`
          : `✨ Layered · == Same-Color · ${density}`
        : `${style === "highlight" ? "🖍️ Highlight" : style === "text" ? "🎨 Text Color" : "🖊️ Underline"} · ${density}`;
    kicker.textContent = `Style Sample — ${modeDesc}`;
    head.appendChild(kicker);

    const closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "tnt-ai-dismiss";
    closeBtn.textContent = "×";
    setObsTip(closeBtn, "Hide sample preview");
    closeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.hideAiPreview();
    });
    head.appendChild(closeBtn);
    card.appendChild(head);

    const body = doc.createElement("div");
    body.className = "tnt-ai-preview-body";
    const makeSpan = (parent, text, slot, role) => {
      const sp = doc.createElement("span");
      sp.className = "tnt-ai-prev-span";
      sp.textContent = text;
      const hx = validHex(slot?.hex, "#FFD400");
      if (role === "hl" || role === "layered-base") {
        sp.classList.add("is-hl");
        sp.style.backgroundColor = hexRgba(hx, 0.28);
      } else if (role === "text") {
        sp.classList.add("is-text");
        sp.style.color = hx;
      } else if (role === "ul") {
        sp.classList.add("is-ul");
        sp.style.borderBottom = `2px solid ${hx}`;
      }
      setObsTip(sp, `${slot?.name || "Slot"} — ${slot?.label || ""}`);
      parent.appendChild(sp);
      return sp;
    };

    body.appendChild(doc.createTextNode("In this study, "));
    if (style === "layered") {
      const outer = makeSpan(body, "", slotA, "layered-base");
      outer.appendChild(doc.createTextNode("provenance cues "));
      makeSpan(
        outer,
        layeredMode === "cross-code" ? "shape empirical trust" : "shape authenticity judgments",
        layeredMode === "cross-code" ? slotB : slotA,
        "ul"
      );
      outer.appendChild(doc.createTextNode(" across observers"));
    } else {
      makeSpan(
        body,
        "provenance cues shape authenticity judgments",
        slotA,
        style === "highlight" ? "hl" : style === "text" ? "text" : "ul"
      );
    }

    if (density === "sparse") {
      body.appendChild(doc.createTextNode(", while qualitative field studies remain under-explored."));
    } else if (density === "balanced") {
      body.appendChild(doc.createTextNode(", while "));
      makeSpan(
        body,
        "qualitative field studies remain scarce",
        slotC,
        style === "highlight" || style === "layered" ? "hl" : style === "text" ? "text" : "ul"
      );
      body.appendChild(doc.createTextNode(" across domains."));
    } else {
      body.appendChild(doc.createTextNode(" ("));
      makeSpan(
        body,
        "N = 240, p < .01",
        slotB,
        style === "text" ? "text" : style === "underline" ? "ul" : "hl"
      );
      body.appendChild(doc.createTextNode("), yet "));
      makeSpan(
        body,
        "longitudinal replication remains absent",
        slotC,
        style === "highlight" || style === "layered" ? "hl" : style === "text" ? "text" : "ul"
      );
      body.appendChild(doc.createTextNode("."));
    }
    card.appendChild(body);

    const foot = doc.createElement("div");
    foot.className = "tnt-ai-preview-foot";
    const shownKeys =
      density === "sparse" && !(style === "layered" && layeredMode === "cross-code")
        ? [slotA]
        : style === "layered" && layeredMode === "cross-code"
        ? density === "sparse"
          ? [slotA, slotB]
          : [slotA, slotB, slotC]
        : density === "thorough"
        ? [slotA, slotB, slotC]
        : [slotA, slotC];
    const seenSlots = new Set();
    for (const s of shownKeys) {
      if (!s || seenSlots.has(s.num)) continue;
      seenSlots.add(s.num);
      const item = doc.createElement("span");
      item.className = "tnt-ai-prev-key";
      const dot = doc.createElement("span");
      dot.className = "tnt-ai-prev-dot";
      dot.style.backgroundColor = validHex(s.hex, "#FFD400");
      item.appendChild(dot);
      item.appendChild(doc.createTextNode(s.name || `Slot ${s.num}`));
      foot.appendChild(item);
    }
    card.appendChild(foot);

    const scheduleFade = (ms) => {
      if (this._aiPreviewFadeTimer) window.clearTimeout(this._aiPreviewFadeTimer);
      if (this._aiPreviewRemoveTimer) window.clearTimeout(this._aiPreviewRemoveTimer);
      if (!ms || ms <= 0) return;
      this._aiPreviewFadeTimer = window.setTimeout(() => {
        if (this._aiPreviewEl !== card) return;
        card.classList.add("is-fading");
        this._aiPreviewRemoveTimer = window.setTimeout(() => {
          if (this._aiPreviewEl === card) this.hideAiPreview();
        }, 360);
      }, ms);
    };
    const pauseFade = () => {
      if (this._aiPreviewFadeTimer) {
        window.clearTimeout(this._aiPreviewFadeTimer);
        this._aiPreviewFadeTimer = null;
      }
      if (this._aiPreviewRemoveTimer) {
        window.clearTimeout(this._aiPreviewRemoveTimer);
        this._aiPreviewRemoveTimer = null;
      }
      card.classList.remove("is-fading");
    };

    card.addEventListener("mouseenter", pauseFade);
    card.addEventListener("mouseleave", () => scheduleFade(3500));

    doc.body.appendChild(card);
    this._aiPreviewEl = card;
    this.positionAiPreviewCard(card, bar);
    bar.querySelector(".tnt-ai-eye")?.classList?.add("is-open");
    scheduleFade(autoFadeMs);
  }

  showAiBelowBar(ed, cmView, noteLeaf, rect, rawSel, { expanded = null, viewport = null } = {}) {
    this.hideAiBar({ force: true });
    const bridge = this.getTriageBridge();
    if (!bridge) return;
    const { doc } = this.getTargetDocWin(cmView?.dom || noteLeaf);
    if (!doc || !doc.body) return;
    this._lastAiViewport = viewport || null;

    const setZingTip = (el, text) => {
      el.removeAttribute("title");
      el.setAttribute("aria-label", text);
      el.setAttribute("data-tooltip-position", "top");
    };

    const bar = doc.createElement("div");
    bar.className = "tnt-ai-bar";
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "AI Semantic Highlighting (Zing)");
    bar.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    bar.addEventListener("mouseenter", () => {
      if (this._aiPreviewFadeTimer) {
        window.clearTimeout(this._aiPreviewFadeTimer);
        this._aiPreviewFadeTimer = null;
      }
      this._aiPreviewEl?.classList?.remove("is-fading");
    });
    bar.addEventListener("mouseleave", () => {
      if (this._aiPreviewEl && !this._aiPreviewFadeTimer) {
        this._aiPreviewFadeTimer = window.setTimeout(() => {
          if (!this._aiPreviewEl) return;
          this._aiPreviewEl.classList.add("is-fading");
          this._aiPreviewRemoveTimer = window.setTimeout(() => this.hideAiPreview(), 360);
        }, 4000);
      }
    });

    let isExpanded = expanded !== null ? Boolean(expanded) : (this.settings.aiBarMode || "full") !== "pill";

    const STYLE_CYCLE = [
      { id: "layered", label: "✨ Layered", title: "Layered Study Style: soft highlight + bright colored underline on anchor phrases" },
      { id: "highlight", label: "🖍️ Highlight", title: "Background highlight marks only" },
      { id: "text", label: "🎨 Text", title: "Semantic colored text only" },
      { id: "underline", label: "🖊️ Underline", title: "Subtle colored underlines only" },
    ];
    const DENSITY_CYCLE = [
      { id: "sparse", label: "Sparse", title: "Sparse (~15–25% · high-signal terms & core claims only)" },
      { id: "balanced", label: "Balanced", title: "Balanced (~30–45% · crisp visual hierarchy)" },
      { id: "thorough", label: "Thorough", title: "Thorough (~50–65% · dense qualitative coding)" },
    ];

    const refreshPreviewIfEnabled = ({ forceShow = false } = {}) => {
      if (!isExpanded) return;
      if (forceShow || this._aiPreviewEl || this.settings.aiShowStylePreview !== false) {
        this.showAiStylePreviewCard(bar, { autoFadeMs: 7000 });
      }
    };

    const renderAiContents = () => {
      while (bar.firstChild) bar.removeChild(bar.firstChild);

      if (!isExpanded) {
        const pill = doc.createElement("button");
        pill.type = "button";
        pill.className = "tnt-ai-zing-btn tnt-ai-compact-pill";
        const spGlyph = doc.createElement("span");
        spGlyph.className = "tnt-sparkle-glyph";
        spGlyph.textContent = "✨";
        spGlyph.addEventListener("click", (ev) => {
          if (this.recordSparkleClick(bar)) {
            ev.preventDefault();
            ev.stopPropagation();
          }
        });
        pill.appendChild(spGlyph);
        pill.appendChild(doc.createTextNode(" AI Zing ▾"));
        setZingTip(pill, "Open AI Semantic Highlighting controls (or rapid-click ✨ 5× for Atelier themes)");
        const openFull = (e) => {
          if (e) {
            e.preventDefault();
            e.stopPropagation();
          }
          isExpanded = true;
          renderAiContents();
          this.positionAiBar(bar, rect, viewport);
          refreshPreviewIfEnabled();
        };
        pill.addEventListener("click", openFull);
        pill.addEventListener("mouseenter", () => {
          isExpanded = true;
          renderAiContents();
          this.positionAiBar(bar, rect, viewport);
          refreshPreviewIfEnabled();
        });
        bar.appendChild(pill);
        return;
      }

      const curStyle = STYLE_CYCLE.find((x) => x.id === this.settings.aiDefaultStyle) || STYLE_CYCLE[0];
      const curDensity = DENSITY_CYCLE.find((x) => x.id === this.settings.aiDefaultDensity) || DENSITY_CYCLE[1];
      const isCross = this.settings.aiLayeredMode === "cross-code";
      const status = bridge.getMarkdownCodingStatus?.();
      const modelHint = status ? ` (${status.model})` : "";

      const zingBtn = doc.createElement("button");
      zingBtn.type = "button";
      zingBtn.className = "tnt-ai-zing-btn";
      const zingSparkle = doc.createElement("span");
      zingSparkle.className = "tnt-sparkle-glyph";
      zingSparkle.textContent = "✨";
      zingSparkle.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const unlockedNow = this.recordSparkleClick(bar);
        if (!unlockedNow && this._sparkleTapTimes && this._sparkleTapTimes.length === 1) {
          // Wait briefly on single sparkle tap; clicking the 'Zing' label runs immediately
          window.setTimeout(() => {
            if (this._sparkleTapTimes && this._sparkleTapTimes.length === 1) {
              this._sparkleTapTimes = [];
              this.runAiZingOnSelection(ed, noteLeaf, rect);
            }
          }, 340);
        }
      });
      zingBtn.appendChild(zingSparkle);
      zingBtn.appendChild(doc.createTextNode(" Zing"));
      setZingTip(zingBtn, `AI semantic-highlight this selection verbatim with ${curStyle.label} · ${curDensity.label}${modelHint}`);
      zingBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.runAiZingOnSelection(ed, noteLeaf, rect);
      });
      bar.appendChild(zingBtn);

      const styleBtn = doc.createElement("button");
      styleBtn.type = "button";
      styleBtn.className = "tnt-ai-chip";
      styleBtn.textContent = curStyle.label;
      setZingTip(styleBtn, `${curStyle.title} — click to cycle style`);
      styleBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const idx = STYLE_CYCLE.findIndex((x) => x.id === curStyle.id);
        this.settings.aiDefaultStyle = STYLE_CYCLE[(idx + 1) % STYLE_CYCLE.length].id;
        this.saveSettings();
        renderAiContents();
        this.positionAiBar(bar, rect, viewport);
        refreshPreviewIfEnabled({ forceShow: true });
      });
      bar.appendChild(styleBtn);

      if (curStyle.id === "layered") {
        const layerBtn = doc.createElement("button");
        layerBtn.type = "button";
        layerBtn.className = "tnt-ai-chip" + (isCross ? " is-cross" : "");
        layerBtn.textContent = isCross ? "⇄ Cross-Code" : "== Same-Color";
        setZingTip(
          layerBtn,
          isCross
            ? "Cross-Category Dual-Coding: overlapping categories get a contrasting underline color — click to switch to Same-Color"
            : "Same-Color Emphasis: anchor phrases get a matching bright underline — click to switch to Cross-Category Dual-Coding"
        );
        layerBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.settings.aiLayeredMode = isCross ? "same-color" : "cross-code";
          this.saveSettings();
          renderAiContents();
          this.positionAiBar(bar, rect, viewport);
          refreshPreviewIfEnabled({ forceShow: true });
        });
        bar.appendChild(layerBtn);
      }

      const denBtn = doc.createElement("button");
      denBtn.type = "button";
      denBtn.className = "tnt-ai-chip";
      denBtn.textContent = curDensity.label;
      setZingTip(denBtn, `${curDensity.title} — click to cycle density`);
      denBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const idx = DENSITY_CYCLE.findIndex((x) => x.id === curDensity.id);
        this.settings.aiDefaultDensity = DENSITY_CYCLE[(idx + 1) % DENSITY_CYCLE.length].id;
        this.saveSettings();
        renderAiContents();
        this.positionAiBar(bar, rect, viewport);
        refreshPreviewIfEnabled({ forceShow: true });
      });
      bar.appendChild(denBtn);

      const eyeBtn = doc.createElement("button");
      eyeBtn.type = "button";
      eyeBtn.className = "tnt-ai-chip tnt-ai-eye" + (this._aiPreviewEl ? " is-open" : "");
      eyeBtn.textContent = "👁";
      setZingTip(eyeBtn, "Show or hide live style sample preview card");
      eyeBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this._aiPreviewEl) this.hideAiPreview();
        else this.showAiStylePreviewCard(bar, { autoFadeMs: 9000 });
      });
      bar.appendChild(eyeBtn);

      if (this.hasManualStyleMarkup(rawSel)) {
        const layManBtn = doc.createElement("button");
        layManBtn.type = "button";
        const isPerm = !!this.settings.aiPermitLayering;
        layManBtn.className = "tnt-ai-chip" + (isPerm ? " is-cross" : "");
        layManBtn.textContent = isPerm ? "🔀 Layer: On" : "🔀 Layer: Off";
        setZingTip(
          layManBtn,
          isPerm
            ? "Permit Layering ON — AI layers orthogonally over existing manual highlights without altering them (click to skip manual highlights instead)"
            : "Manual highlights are currently skipped — click to enable orthogonal AI layering over existing manual highlights"
        );
        layManBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.settings.aiPermitLayering = !this.settings.aiPermitLayering;
          this.saveSettings();
          renderAiContents();
          this.positionAiBar(bar, rect, viewport);
        });
        bar.appendChild(layManBtn);
      }

      if (this.hasAiMarkup(rawSel)) {
        const clrAi = doc.createElement("button");
        clrAi.type = "button";
        clrAi.className = "tnt-ai-chip tnt-ai-clear";
        clrAi.textContent = "🧹 AI";
        setZingTip(clrAi, "Strip only [AI] highlights in selection (preserves your manual highlights)");
        clrAi.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.clearAiHighlightsInSelection(ed);
          this.hideFloatingBar({ forceAi: true });
        });
        bar.appendChild(clrAi);
      }
    };

    renderAiContents();
    doc.body.appendChild(bar);
    this.positionAiBar(bar, rect, viewport);
    this._aiBarEl = bar;
    if (isExpanded && this.settings.aiShowStylePreview !== false) {
      this.showAiStylePreviewCard(bar, { autoFadeMs: 7000 });
    }
  }

  computeEndPosForInsertedText(fromPos, text) {
    const lines = String(text || "").split("\n");
    if (lines.length === 1) {
      return { line: fromPos.line, ch: fromPos.ch + lines[0].length };
    }
    return {
      line: fromPos.line + lines.length - 1,
      ch: lines[lines.length - 1].length,
    };
  }

  async runAiZingOnSelection(ed, noteLeaf, rect, overrides = null) {
    const bridge = this.getTriageBridge();
    if (!bridge) {
      new Notice("Install and enable Taxonomy Triage (≥ 1.8.0) to use AI Zing.");
      return;
    }
    if (this._aiBusy) return;

    const fromPos = overrides?.fromPos || (typeof ed.getCursor === "function" ? ed.getCursor("from") : null);
    const toPos = overrides?.toPos || (typeof ed.getCursor === "function" ? ed.getCursor("to") : null);
    const originalText = overrides?.originalText ?? (ed.getSelection?.() || "");
    if (!originalText || originalText.trim().length < 10) {
      new Notice("Select at least one sentence or paragraph to AI Zing.");
      return;
    }

    const style = overrides?.style || this.settings.aiDefaultStyle || "layered";
    const density = overrides?.density || this.settings.aiDefaultDensity || "balanced";
    const layeredMode = overrides?.layeredMode || this.settings.aiLayeredMode || "same-color";
    const includeTooltips = this.settings.aiIncludeTooltips !== false;
    const permitLayeringOnManual =
      overrides?.permitLayeringOnManual != null ? Boolean(overrides.permitLayeringOnManual) : !!this.settings.aiPermitLayering;
    const isZfNote = noteLeaf?.view?.getViewType?.() === ZF_NOTE_VIEW || Boolean(noteLeaf?.view?.editor?.isZoteroHtmlNote);
    const fmtPref = this.settings.highlightFormat || "auto";
    const highlightFormat = fmtPref === "span" || (fmtPref === "auto" && isZfNote) ? "span" : "mark";

    // Hide the manual top bar while Zing runs; morph the below bar into a sleek live progress strip
    if (this._fmtEl) { this._fmtEl.remove(); this._fmtEl = null; }
    if (this._barEl) { this._barEl.remove(); this._barEl = null; }
    this.hideAiBar({ force: true });

    let cancelled = false;
    this._aiBusy = true;

    const { doc } = this.getTargetDocWin(noteLeaf);
    if (!doc || !doc.body) {
      this._aiBusy = false;
      return;
    }

    const bar = doc.createElement("div");
    bar.className = "tnt-ai-bar is-running";
    bar.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    const wordCount = originalText.trim().split(/\s+/).length;
    const statusInfo = bridge.getMarkdownCodingStatus?.();
    const spinSpan = doc.createElement("span");
    spinSpan.className = "tnt-ai-status-text";
    spinSpan.textContent = `✨ Coding ${wordCount} words${statusInfo?.model ? ` (${statusInfo.model})` : ""}…`;
    bar.appendChild(spinSpan);

    const cancelBtn = doc.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "tnt-ai-chip tnt-ai-clear";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      cancelled = true;
      this._aiBusy = false;
      this.hideAiBar({ force: true });
      new Notice("AI Zing cancelled.");
    });
    bar.appendChild(cancelBtn);

    doc.body.appendChild(bar);
    this.positionAiBar(bar, rect, this._lastAiViewport);
    this._aiBarEl = bar;

    try {
      // Strip prior AI tags cleanly if re-running with different density/layered mode
      const cleanSource = overrides?.originalText ? originalText : this.stripAiMarkup(originalText);
      const res = await bridge.autoHighlightMarkdownSelection({
        text: cleanSource,
        taxonomy: { slots: this.getVisibleSlots() },
        style,
        density,
        layeredMode,
        includeTooltips,
        permitLayeringOnManual,
        highlightFormat,
        backgroundAlpha: this.settings.backgroundAlpha || "80",
        isWholeNote: false,
        isCancelled: () => cancelled,
      });

      if (cancelled) return;
      this._aiBusy = false;

      if (!res || !res.appliedCount) {
        this.hideAiBar({ force: true });
        new Notice("AI found 0 verbatim-verifiable spans in this selection (protected syntax & existing manual highlights stay untouched).");
        return;
      }

      if (fromPos && toPos && typeof ed.replaceRange === "function") {
        ed.replaceRange(res.text, fromPos, toPos);
      } else {
        ed.replaceSelection(res.text);
      }
      const insertedEndPos = fromPos ? this.computeEndPosForInsertedText(fromPos, res.text) : null;

      // Show sleek floating Result Toast Pill with 1-click Undo & quick refinement buttons!
      this.showAiResultToast(ed, noteLeaf, rect, {
        fromPos,
        insertedEndPos,
        originalText,
        appliedCount: res.appliedCount,
        elapsedMs: res.elapsedMs || 0,
        style,
        density,
        layeredMode,
      });
    } catch (e) {
      this._aiBusy = false;
      this.hideAiBar({ force: true });
      if (!cancelled && !/cancelled/i.test(String(e?.message || ""))) {
        new Notice(`AI Zing failed: ${e?.message || e}`, 6000);
      }
    }
  }

  showAiResultToast(ed, noteLeaf, rect, info) {
    this.hideAiBar({ force: true });
    const { doc } = this.getTargetDocWin(noteLeaf);
    if (!doc || !doc.body) return;
    const bar = doc.createElement("div");
    bar.className = "tnt-ai-bar is-done";
    bar.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    const sec = ((info.elapsedMs || 0) / 1000).toFixed(1);
    const lbl = doc.createElement("span");
    lbl.className = "tnt-ai-status-text";
    lbl.textContent = `✅ ${info.appliedCount} span${info.appliedCount === 1 ? "" : "s"} (${sec}s)`;
    bar.appendChild(lbl);

    if (info.fromPos && info.insertedEndPos && typeof ed.replaceRange === "function") {
      const undoBtn = doc.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "tnt-ai-chip";
      undoBtn.textContent = "↩ Undo";
      setObsTip(undoBtn, "Restore the exact original selection");
      undoBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        ed.replaceRange(info.originalText, info.fromPos, info.insertedEndPos);
        this.hideAiBar({ force: true });
      });
      bar.appendChild(undoBtn);

      if (info.density !== "sparse") {
        const sparseBtn = doc.createElement("button");
        sparseBtn.type = "button";
        sparseBtn.className = "tnt-ai-chip";
        sparseBtn.textContent = "Try Sparse";
        setObsTip(sparseBtn, "Re-run with Sparse density (~15–25% high-signal snippets only)");
        sparseBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.settings.aiDefaultDensity = "sparse";
          this.saveSettings();
          this.runAiZingOnSelection(ed, noteLeaf, rect, {
            fromPos: info.fromPos,
            toPos: info.insertedEndPos,
            originalText: info.originalText,
            style: info.style,
            density: "sparse",
            layeredMode: info.layeredMode,
          });
        });
        bar.appendChild(sparseBtn);
      }

      if (info.style === "layered") {
        const altLayer = info.layeredMode === "cross-code" ? "same-color" : "cross-code";
        const flipBtn = doc.createElement("button");
        flipBtn.type = "button";
        flipBtn.className = "tnt-ai-chip";
        flipBtn.textContent = altLayer === "cross-code" ? "⇄ Cross-Code" : "== Same-Color";
        setObsTip(flipBtn, `Re-run Layered style using ${altLayer === "cross-code" ? "Cross-Category Dual-Coding" : "Same-Color Emphasis"}`);
        flipBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.settings.aiLayeredMode = altLayer;
          this.saveSettings();
          this.runAiZingOnSelection(ed, noteLeaf, rect, {
            fromPos: info.fromPos,
            toPos: info.insertedEndPos,
            originalText: info.originalText,
            style: "layered",
            density: info.density,
            layeredMode: altLayer,
          });
        });
        bar.appendChild(flipBtn);
      }
    }

    const dismiss = doc.createElement("button");
    dismiss.type = "button";
    dismiss.className = "tnt-ai-dismiss";
    dismiss.textContent = "×";
    setObsTip(dismiss, "Dismiss");
    dismiss.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.hideAiBar({ force: true });
    });
    bar.appendChild(dismiss);

    doc.body.appendChild(bar);
    this.positionAiBar(bar, rect, this._lastAiViewport);
    this._aiBarEl = bar;
    this._aiToastTimer = window.setTimeout(() => {
      this.hideAiBar({ force: true });
    }, 9000);
  }

  showReadingPronouncePill(text, rect, ref = null) {
    this.hideFloatingBar();
    this.hideAiSpanHoverBar();
    const { doc, win } = this.getTargetDocWin(ref);
    if (!rect || !text || !doc || !doc.body || !win) return;
    const bar = doc.createElement("div");
    bar.className = "tnt-floating-bar";
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Pronounce selection");
    bar.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    const pronBtn = doc.createElement("button");
    pronBtn.type = "button";
    pronBtn.className = "tnt-action tnt-read-pron";
    const preview = text.length > 22 ? text.slice(0, 22) + "…" : text;
    pronBtn.textContent = `🔊 ${preview}`;
    setObsTip(pronBtn, `Pronounce "${text}" (Studio Audio)`);
    pronBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.playWordPronunciation(text, pronBtn);
    });
    bar.appendChild(pronBtn);
    doc.body.appendChild(bar);
    const bw = bar.offsetWidth || 120;
    const bh = bar.offsetHeight || 30;
    const left = Math.max(8, Math.min(win.innerWidth - bw - 8, rect.left + rect.width / 2 - bw / 2));
    let top = rect.top - bh - 8;
    if (top < 8) top = Math.min(win.innerHeight - bh - 8, rect.bottom + 8);
    bar.style.left = `${Math.round(left)}px`;
    bar.style.top = `${Math.round(top)}px`;
    this._barEl = bar;
  }

  hideAiSpanHoverBar() {
    if (this._aiHoverHideTimer) {
      window.clearTimeout(this._aiHoverHideTimer);
      this._aiHoverHideTimer = null;
    }
    if (this._aiHoverEl) {
      this._aiHoverEl.remove();
      this._aiHoverEl = null;
    }
    this._aiHoverTargetEl = null;
    this._aiHoverAnchorRect = null;
    this._aiHoverLastPtr = null;
  }

  isPointerInHoverCorridor(clientX, clientY, pad = 16) {
    if (!this._aiHoverEl || !this._aiHoverEl.isConnected || !this._aiHoverAnchorRect) return false;
    if (typeof clientX !== "number" || typeof clientY !== "number") return false;
    const br = this._aiHoverEl.getBoundingClientRect();
    const ar = this._aiHoverAnchorRect;
    const minX = Math.min(br.left, ar.left) - pad;
    const maxX = Math.max(br.right, ar.right) + pad;
    const minY = Math.min(br.top, ar.top) - pad;
    const maxY = Math.max(br.bottom, ar.bottom) + pad;
    return clientX >= minX && clientX <= maxX && clientY >= minY && clientY <= maxY;
  }

  scheduleAiHoverHide(delayMs = 550) {
    if (this._aiHoverHideTimer) window.clearTimeout(this._aiHoverHideTimer);
    this._aiHoverHideTimer = window.setTimeout(() => {
      this._aiHoverHideTimer = null;
      if (this._aiHoverLastPtr && this.isPointerInHoverCorridor(this._aiHoverLastPtr.x, this._aiHoverLastPtr.y, 12)) {
        return;
      }
      this.hideAiSpanHoverBar();
    }, delayMs);
  }

  applySpanEditUndoable(editor, span, mode, targetSlot = null) {
    if (!editor || typeof editor.getValue !== "function" || !span) return false;
    const cur = editor.getValue();
    const replacement = buildSpanReplacementSnippet(span, mode, targetSlot, {
      backgroundAlpha: this.settings.backgroundAlpha || "80",
    });
    if (replacement === null || replacement === span.full) return false;
    if (
      typeof editor.replaceRange === "function" &&
      typeof editor.offsetToPos === "function" &&
      cur.slice(span.start, span.end) === span.full
    ) {
      editor.replaceRange(replacement, editor.offsetToPos(span.start), editor.offsetToPos(span.end));
      return true;
    }
    const next = cur.slice(0, span.start) + replacement + cur.slice(span.end);
    if (next !== cur) {
      editor.setValue(next);
      return true;
    }
    return false;
  }

  findOutermostHighlightElement(node) {
    if (!node || typeof node.closest !== "function") return null;
    const matchSelector = (el) => {
      if (!el || el.nodeType !== 1) return false;
      const tag = String(el.tagName || "").toLowerCase();
      if (tag !== "mark" && tag !== "span" && tag !== "u") return false;
      if (el.getAttribute?.("data-tnt-ai") === "1") return true;
      const cls = String(el.className || "");
      if (/\bhl-[a-z0-9_-]+\b/i.test(cls)) return true;
      const st = String(el.getAttribute?.("style") || "");
      if (tag === "u" && /text-decoration-color:/i.test(st)) return true;
      if (tag === "span" && /(?:background-color:|color:)/i.test(st) && String(el.textContent || "").trim().length >= 3) {
        return true;
      }
      if (tag === "mark" && /background-color:/i.test(st)) return true;
      return false;
    };
    let cur = node.nodeType === 1 ? node : node.parentElement;
    let outermost = null;
    while (cur && cur.nodeType === 1) {
      if (cur.classList?.contains("markdown-preview-view") || cur.classList?.contains("cm-content")) break;
      if (matchSelector(cur)) outermost = cur;
      cur = cur.parentElement;
    }
    return outermost;
  }

  showAiSpanHoverBar(domEl, ptrEvt = null) {
    const { doc, win } = this.getTargetDocWin(domEl);
    if (!domEl || !doc || !doc.body || !win) return;
    if (this._aiHoverHideTimer) {
      window.clearTimeout(this._aiHoverHideTimer);
      this._aiHoverHideTimer = null;
    }
    const outerEl = this.findOutermostHighlightElement(domEl) || domEl;
    if (this._aiHoverEl && this._aiHoverEl.isConnected && this._aiHoverTargetEl === outerEl) {
      return;
    }
    const spanText = String(outerEl.textContent || "").trim();
    if (!spanText) return;
    const isAiDom =
      outerEl.getAttribute?.("data-tnt-ai") === "1" ||
      Boolean(outerEl.querySelector?.('[data-tnt-ai="1"]'));
    this.hideAiSpanHoverBar();

    // Pick the exact hovered line rect on multi-line highlights so the bar appears right next to the pointer (not 120px above!)
    const lineRects = typeof outerEl.getClientRects === "function"
      ? Array.from(outerEl.getClientRects()).filter((r) => r && r.width > 0 && r.height > 0)
      : [];
    let rect = outerEl.getBoundingClientRect();
    if (lineRects.length > 0) {
      const py = ptrEvt && typeof ptrEvt.clientY === "number" ? ptrEvt.clientY : null;
      if (py !== null) {
        let best = lineRects[0];
        let bestDist = Infinity;
        for (const lr of lineRects) {
          const dist = py >= lr.top && py <= lr.bottom ? 0 : Math.min(Math.abs(py - lr.top), Math.abs(py - lr.bottom));
          if (dist < bestDist) {
            bestDist = dist;
            best = lr;
          }
        }
        rect = best;
      } else {
        rect = lineRects[0];
      }
    }
    if (!rect || (rect.width === 0 && rect.height === 0) || rect.bottom < 0 || rect.top > win.innerHeight) return;

    // Detect current slot hex or CSS mark class (e.g. hl-orange on AI Zing <mark>) so active swatch lights up cleanly
    const rawStyle = String(outerEl.getAttribute?.("style") || "");
    const hexMatch = /#([0-9a-f]{6})/i.exec(rawStyle);
    const currentHex = hexMatch ? ("#" + hexMatch[1]).toLowerCase() : "";
    const outerClassList = outerEl.classList ? Array.from(outerEl.classList) : String(outerEl.className || "").split(/\s+/);

    const pill = doc.createElement("div");
    pill.className = "tnt-ai-hover-bar";
    pill.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    pill.addEventListener("mouseenter", () => {
      if (this._aiHoverHideTimer) {
        window.clearTimeout(this._aiHoverHideTimer);
        this._aiHoverHideTimer = null;
      }
    });
    pill.addEventListener("mouseleave", (e) => {
      const rel = e.relatedTarget;
      if (rel && this._aiHoverTargetEl && (rel === this._aiHoverTargetEl || this._aiHoverTargetEl.contains(rel))) return;
      this.scheduleAiHoverHide(420);
    });

    const applyAction = async (mode, targetSlot = null) => {
      const leaf = this.findNoteLeafForElement(outerEl) || this.app.workspace.getMostRecentLeaf?.();
      const file = leaf?.view?.file || this.app.workspace.getActiveFile?.();
      const isReadingView = typeof leaf?.view?.getMode === "function" && leaf.view.getMode() === "preview";
      const ed = !isReadingView ? ((leaf ? this.getEditorApiForLeaf(leaf) : null) || this.getActiveEditorAnyView()) : null;
      const locateSpan = (docText) =>
        (isAiDom ? findAiSpanByInnerText(docText, spanText) : null) ||
        findHighlightSpanByInnerText(docText, spanText);

      let didChange = false;
      if (ed && typeof ed.getValue === "function") {
        const cur = ed.getValue();
        const span = locateSpan(cur);
        if (span) {
          didChange = this.applySpanEditUndoable(ed, span, mode, targetSlot);
        }
      } else if (file && this.app.vault?.process) {
        await this.app.vault.process(file, (docText) => {
          const span = locateSpan(docText);
          if (!span) return docText;
          const replacement = buildSpanReplacementSnippet(span, mode, targetSlot, {
            backgroundAlpha: this.settings.backgroundAlpha || "80",
          });
          if (replacement === null || replacement === span.full) return docText;
          didChange = true;
          return docText.slice(0, span.start) + replacement + docText.slice(span.end);
        });
      }
      this.hideAiSpanHoverBar();
      if (!didChange) return;
      if (mode === "promote") new Notice("✓ Promoted AI Zing span to manual highlight (Ctrl+Z to undo).");
      else if (mode === "reslot" && targetSlot) new Notice(`🎨 Re-slotted highlight to ${targetSlot.name}${isReadingView ? "" : " (Ctrl+Z to undo)"}.`);
      else if (mode === "dismiss") new Notice(isAiDom ? "Dismissed AI Zing span (Ctrl+Z to undo)." : "Cleared highlight.");
    };

    if (isAiDom) {
      const btnProm = doc.createElement("button");
      btnProm.type = "button";
      btnProm.className = "tnt-ai-hover-btn is-promote";
      btnProm.textContent = "✓ Promote";
      setObsTip(btnProm, "Promote to manual highlight (keeps color, removes [AI] tag; Ctrl+Z undoable)");
      btnProm.addEventListener("click", () => applyAction("promote"));
      pill.appendChild(btnProm);
    }

    let reslotArmed = false;
    const swatchTray = doc.createElement("span");
    swatchTray.className = "tnt-ai-reslot-tray";
    for (const s of this.getVisibleSlots()) {
      const dot = doc.createElement("button");
      dot.type = "button";
      const isCur = Boolean(
        (currentHex && String(s.hex || "").toLowerCase() === currentHex) ||
        (s.mark && outerClassList.includes(s.mark))
      );
      dot.className = "tnt-ai-reslot-dot" + (isCur ? " is-current" : "");
      if (isCur) dot.setAttribute("aria-current", "true");
      dot.style.backgroundColor = s.hex;
      setObsTip(dot, isCur ? `Current slot: ${s.name}` : `Click to re-slot to ${s.name}`);
      dot.addEventListener("click", () => {
        reslotArmed = false;
        btnReslot.classList.remove("is-active");
        btnReslot.setAttribute("aria-pressed", "false");
        swatchTray.classList.remove("is-armed");
        void applyAction("reslot", s);
      });
      swatchTray.appendChild(dot);
    }

    const btnReslot = doc.createElement("button");
    btnReslot.type = "button";
    btnReslot.className = "tnt-ai-hover-btn is-reslot";
    btnReslot.textContent = "🎨 Re-Slot";
    btnReslot.setAttribute("aria-pressed", "false");
    setObsTip(btnReslot, "Click any color dot on the right to re-slot immediately (Ctrl+Z to undo)");
    btnReslot.addEventListener("mouseenter", () => {
      swatchTray.classList.add("is-hover-cue");
    });
    btnReslot.addEventListener("mouseleave", () => {
      swatchTray.classList.remove("is-hover-cue");
    });
    btnReslot.addEventListener("click", () => {
      reslotArmed = !reslotArmed;
      btnReslot.classList.toggle("is-active", reslotArmed);
      btnReslot.setAttribute("aria-pressed", reslotArmed ? "true" : "false");
      swatchTray.classList.toggle("is-armed", reslotArmed);
    });
    pill.appendChild(btnReslot);
    pill.appendChild(swatchTray);

    const btnDismiss = doc.createElement("button");
    btnDismiss.type = "button";
    btnDismiss.className = "tnt-ai-hover-btn is-dismiss";
    btnDismiss.textContent = isAiDom ? "× Dismiss" : "× Clear";
    setObsTip(
      btnDismiss,
      isAiDom
        ? "Remove this AI highlight while keeping the plain text (Ctrl+Z undoable)"
        : "Clear this highlight while keeping the plain text (Ctrl+Z undoable)"
    );
    btnDismiss.addEventListener("click", () => applyAction("dismiss"));
    pill.appendChild(btnDismiss);

    doc.body.appendChild(pill);
    const pw = pill.offsetWidth || 260;
    const ph = pill.offsetHeight || 30;
    const anchorCenterX =
      ptrEvt && typeof ptrEvt.clientX === "number" && ptrEvt.clientX >= rect.left - 24 && ptrEvt.clientX <= rect.right + 24
        ? ptrEvt.clientX
        : rect.left + rect.width / 2;
    const left = Math.max(8, Math.min(win.innerWidth - pw - 8, anchorCenterX - pw / 2));
    const placeAbove = rect.top - ph - 2 >= 8;
    const rawTop = placeAbove ? rect.top - ph - 2 : rect.bottom + 2;
    const maxTop = Math.max(8, win.innerHeight - ph - 8);
    const top = Math.max(8, Math.min(maxTop, rawTop));
    pill.classList.add(placeAbove ? "is-above" : "is-below");
    pill.style.left = `${Math.round(left)}px`;
    pill.style.top = `${Math.round(top)}px`;
    this._aiHoverEl = pill;
    this._aiHoverTargetEl = outerEl;
    this._aiHoverAnchorRect = { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
    if (ptrEvt && typeof ptrEvt.clientX === "number" && typeof ptrEvt.clientY === "number") {
      this._aiHoverLastPtr = { x: ptrEvt.clientX, y: ptrEvt.clientY };
    }
  }

  registerFloatingBarEvents() {
    const scheduleCheck = (evt) => {
      if (!this.settings.showFloatingBar) return;
      if (evt.target?.closest?.(".tnt-floating-bar, .tnt-aa-float-orb, .tnt-edge-rail, .tnt-fmt-popover, .tnt-font-flyout, .tnt-card-popover, .tnt-ai-bar, .aa-suite-orb-menu, .tpt-study-status-menu, input, textarea")) return;
      const cmEl = evt.target?.closest?.(".cm-editor, .tzs-note-editor");
      const previewEl = !cmEl ? evt.target?.closest?.(".markdown-preview-view") : null;
      if (!cmEl && !previewEl) return;

      // Collision-free Ctrl+Shift+Click at cursor: invoke floating palette even with zero text selected
      if (
        cmEl &&
        evt.type === "mouseup" &&
        evt.button === 0 &&
        evt.ctrlKey &&
        evt.shiftKey &&
        !evt.altKey &&
        !evt.metaKey &&
        this.settings.ctrlShiftClickPalette !== false
      ) {
        const noteLeaf = this.findNoteLeafForElement(cmEl);
        if (noteLeaf) {
          if (this._barTimer) window.clearTimeout(this._barTimer);
          this._barTimer = window.setTimeout(() => {
            this._barTimer = null;
            if (this._unloaded || !noteLeaf?.containerEl?.isConnected) return;
            this.openFloatingBarAtCursor({ x: evt.clientX, y: evt.clientY }, noteLeaf);
          }, 25);
          return;
        }
      }

      if (previewEl) {
        if (!this.settings.showPronounce) return;
        if (this._barTimer) window.clearTimeout(this._barTimer);
        this._barTimer = window.setTimeout(() => {
          this._barTimer = null;
          if (this._unloaded || !previewEl.isConnected) return;
          const { doc: pDoc, win: pWin } = this.getTargetDocWin(previewEl);
          const domSel = pWin?.getSelection?.();
          const raw = domSel && !domSel.isCollapsed ? domSel.toString() : "";
          const clean = cleanPronounceText(raw);
          const minChars = Math.max(2, parseInt(this.settings.floatingBarMinChars, 10) || 2);
          if (clean.length >= minChars && clean.length <= 60 && domSel.rangeCount > 0) {
            const r = domSel.getRangeAt(0).getBoundingClientRect();
            if (r && (r.width > 0 || r.height > 0)) {
              this.showReadingPronouncePill(clean, r, pDoc);
              return;
            }
          }
          this.hideFloatingBar();
        }, 40);
        return;
      }

      const noteLeaf = this.findNoteLeafForElement(cmEl);
      if (!noteLeaf) return;

      if (this._barTimer) window.clearTimeout(this._barTimer);
      this._barTimer = window.setTimeout(() => {
        this._barTimer = null;
        if (this._unloaded || !noteLeaf?.containerEl?.isConnected) return;
        if (!this.settings.showFloatingBar) return;
        const ed = this.getEditorApiForLeaf(noteLeaf) || this.getActiveEditorAnyView();
        const sel = ed?.getSelection?.() || "";
        const minChars = Math.max(1, parseInt(this.settings.floatingBarMinChars, 10) || 2);
        if (sel.trim().length >= minChars) {
          if (this._stickyPainter && evt.type === "mouseup") {
            this.repeatLastStyle(ed, noteLeaf);
            this.hideFloatingBar();
            return;
          }
          // Avoid duplicate toolbars when docked as a vertical edge rail (Ctrl+Shift+Click / Alt+P still invoke manually)
          if (this.settings.paletteDockMode && this.settings.paletteDockMode !== "floating") {
            return;
          }
          const cmView = ed?.cm || noteLeaf.view?.editor?.cm || noteLeaf.view?.editor?.editor?.cm;
          this.showFloatingBar(ed, cmView, noteLeaf);
        } else {
          this.hideFloatingBar();
        }
      }, 30);
    };

    const bindDocument = (doc) => {
      if (!doc || !this._boundDocs || this._boundDocs.has(doc)) return;
      const win = doc.defaultView || (typeof window !== "undefined" ? window : null);
      const cleanups = [];
      const addListener = (target, type, fn, opts) => {
        if (!target || typeof target.addEventListener !== "function") return;
        target.addEventListener(type, fn, opts);
        cleanups.push(() => {
          try { target.removeEventListener(type, fn, opts); } catch (_) {}
        });
      };

      addListener(doc, "mouseup", scheduleCheck);
      addListener(doc, "keyup", (evt) => {
        if (evt.key === "Escape") {
          if (doc.querySelector(".modal-container, .aa-cart-drawer-backdrop, .aa-cart-lightbox-backdrop, .ao-doc-lightbox-backdrop, body > .menu")) {
            return;
          }
          this.hideFloatingBar();
          this.hideAiSpanHoverBar();
          if (this._stickyPainter) this.disarmStickyFormatPainter();
          return;
        }
        scheduleCheck(evt);
      });
      // Human-in-the-Loop Hover Controls on AI Zing & Manual Taxonomy highlights (Reading View & Live Preview)
      addListener(doc, "mousemove", (evt) => {
        if (!this._aiHoverEl || !this._aiHoverEl.isConnected) return;
        this._aiHoverLastPtr = { x: evt.clientX, y: evt.clientY };
        if (this.isPointerInHoverCorridor(evt.clientX, evt.clientY, 16)) {
          if (this._aiHoverHideTimer) {
            window.clearTimeout(this._aiHoverHideTimer);
            this._aiHoverHideTimer = null;
          }
        }
      });
      addListener(doc, "mouseover", (evt) => {
        if (!evt.target || evt.target.closest?.(".tnt-ai-hover-bar, .tnt-floating-bar, .tnt-aa-float-orb, .tnt-ai-bar")) return;
        const target = this.findOutermostHighlightElement(evt.target);
        if (!target) return;
        const inView = target.closest(".markdown-preview-view, .cm-content");
        if (!inView) return;
        if (this._barEl) return;
        // If moving straight toward the currently open bar through an adjacent highlight line, keep the open bar stable
        if (
          this._aiHoverEl &&
          this._aiHoverTargetEl &&
          target !== this._aiHoverTargetEl &&
          this.isPointerInHoverCorridor(evt.clientX, evt.clientY, 12)
        ) {
          return;
        }
        this.showAiSpanHoverBar(target, evt);
      });
      addListener(doc, "mouseout", (evt) => {
        if (!this._aiHoverEl) return;
        const related = evt.relatedTarget;
        if (
          related &&
          (this._aiHoverEl.contains(related) ||
            (this._aiHoverTargetEl && (related === this._aiHoverTargetEl || this._aiHoverTargetEl.contains(related))))
        ) {
          return;
        }
        this._aiHoverLastPtr = { x: evt.clientX, y: evt.clientY };
        this.scheduleAiHoverHide(550);
      });
      addListener(
        doc,
        "mousedown",
        (evt) => {
          if (this._aiHoverEl && !evt.target?.closest?.(".tnt-ai-hover-bar")) {
            this.hideAiSpanHoverBar();
          }
          if ((this._barEl || this._aiBarEl || this._aiPreviewEl || this._cardPopEl || this._fontFlyoutEl) && !evt.target?.closest?.(".tnt-floating-bar, .tnt-aa-float-orb, .tnt-fmt-popover, .tnt-font-flyout, .tnt-card-popover, .tnt-ai-bar, .tnt-ai-preview-card, .aa-suite-orb-menu, .tpt-study-status-menu")) {
            this.hideFloatingBar();
          }
        },
        true
      );
      addListener(
        doc,
        "keydown",
        (evt) => {
          if (evt.key === "Escape" && (this._barEl || this._aiBarEl || this._aiPreviewEl || this._cardPopEl || this._fontFlyoutEl)) {
            if (doc.querySelector(".modal-container, .aa-cart-drawer-backdrop, .aa-cart-lightbox-backdrop, .ao-doc-lightbox-backdrop, body > .menu")) {
              return;
            }
            evt.preventDefault();
            evt.stopPropagation();
            this.hideFloatingBar({ forceAi: true });
          }
        },
        true
      );
      addListener(
        doc,
        "scroll",
        (evt) => {
          if (this._aiHoverEl && !evt.target?.closest?.(".tnt-ai-hover-bar")) {
            this.hideAiSpanHoverBar();
          }
          if ((this._barEl || this._aiBarEl || this._aiPreviewEl || this._cardPopEl || this._fontFlyoutEl) && !evt.target?.closest?.(".tnt-floating-bar, .tnt-aa-float-orb, .tnt-fmt-popover, .tnt-font-flyout, .tnt-card-popover, .tnt-ai-bar, .tnt-ai-preview-card, .aa-suite-orb-menu, .tpt-study-status-menu")) {
            this.hideFloatingBar();
          }
        },
        true
      );
      if (win) addListener(win, "blur", () => {
        this.hideFloatingBar();
        this.hideAiSpanHoverBar();
      });
      this._boundDocs.set(doc, cleanups);
      if (doc !== document) {
        this.injectDynamicStyles(doc);
      }
    };

    const unbindDocument = (doc) => {
      if (!doc || !this._boundDocs || !this._boundDocs.has(doc)) return;
      const cleanups = this._boundDocs.get(doc) || [];
      for (const fn of cleanups) {
        try { fn(); } catch (_) {}
      }
      this._boundDocs.delete(doc);
      try { doc.getElementById?.(STYLE_ID)?.remove(); } catch (_) {}
      try { doc.getElementById?.(GFONT_ID)?.remove(); } catch (_) {}
    };

    // Bind main document + any already-popped-out Obsidian windows
    for (const d of this.getAllWorkspaceDocuments()) {
      bindDocument(d);
    }

    // Bind future pop-out windows dynamically and clean up cleanly on close
    this.registerEvent(
      this.app.workspace.on("window-open", (_wsWin, win) => {
        if (win?.document) {
          bindDocument(win.document);
          this.syncAllLeafNoteFonts();
        }
      })
    );
    this.registerEvent(
      this.app.workspace.on("window-close", (_wsWin, win) => {
        if (win?.document) {
          if (this._barEl?.ownerDocument === win.document || this._aiBarEl?.ownerDocument === win.document) {
            this.hideFloatingBar({ forceAi: true });
          }
          if (this._aiHoverEl?.ownerDocument === win.document) {
            this.hideAiSpanHoverBar();
          }
          unbindDocument(win.document);
        }
      })
    );
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", (leaf) => {
        this.hideFloatingBar();
        this.hideAiSpanHoverBar();
        const leafDoc = leaf?.containerEl?.ownerDocument || leaf?.view?.containerEl?.ownerDocument;
        if (leafDoc && !this._boundDocs.has(leafDoc)) {
          bindDocument(leafDoc);
        }
        this.syncAllLeafNoteFonts();
      })
    );
    this.registerEvent(this.app.workspace.on("layout-change", () => this.hideAiSpanHoverBar()));
    this.registerEvent(this.app.workspace.on("file-open", () => this.syncAllLeafNoteFonts()));
    this.syncAllLeafNoteFonts();
  }

  // ── 1.10.0 Unified Suite Health, Atelier Unlock Shimmer & 60-Sec Playground ──

  isAtelierUnlocked() {
    if (this.settings.atelierUnlocked || globalThis.__ASSTROLE_ATELIER_UNLOCKED__) return true;
    const plugins = this.app?.plugins?.plugins || {};
    if (plugins["taxonomy-pdf-triage"]?.settings?.atelierUnlocked) return true;
    if (plugins["taxonomy-constellation"]?.settings?.atelierUnlocked) return true;
    return false;
  }

  propagateAtelierStateToSuite(unlocked, showThemes = true) {
    if (unlocked) globalThis.__ASSTROLE_ATELIER_UNLOCKED__ = true;
    const plugins = this.app?.plugins?.plugins || {};
    for (const id of ["taxonomy-pdf-triage", "taxonomy-constellation"]) {
      const p = plugins[id];
      if (p && p.settings) {
        p.settings.atelierUnlocked = Boolean(unlocked);
        p.settings.showAtelierThemes = Boolean(showThemes);
        if (typeof p.saveSettings === "function") {
          Promise.resolve(p.saveSettings()).catch(() => {});
        }
      }
    }
  }

  playPrismaticShimmer(targetEl) {
    const hostDoc =
      (targetEl && targetEl.ownerDocument) ||
      (typeof activeDocument !== "undefined" && activeDocument) ||
      (typeof document !== "undefined" ? document : null);
    const el =
      targetEl ||
      this._barEl ||
      this._aiBarEl ||
      (hostDoc ? hostDoc.querySelector(".tnt-suite-strip") : null);
    if (!el || !el.classList) return;
    const elWin = el.ownerDocument?.defaultView || (typeof window !== "undefined" ? window : null);
    el.classList.remove("tnt-is-prismatic-shimmer");
    void el.offsetWidth;
    el.classList.add("tnt-is-prismatic-shimmer");
    if (elWin && typeof elWin.setTimeout === "function") {
      elWin.setTimeout(() => {
        try {
          el.classList.remove("tnt-is-prismatic-shimmer");
        } catch (_) {}
      }, 1550);
    }
  }

  async unlockAtelierThemes({ targetEl = null, silent = false } = {}) {
    const wasUnlocked = this.settings.atelierUnlocked;
    this.settings.atelierUnlocked = true;
    this.settings.showAtelierThemes = true;
    await this.saveSettings();
    this.propagateAtelierStateToSuite(true, true);
    this.playPrismaticShimmer(targetEl);
    if (!silent) {
      new Notice(
        wasUnlocked
          ? "✨ Epoché! Atelier Collector Themes active (1890s Cyanotype · Illuminated Parchment · Swiss Bauhaus · Obsidian Synthwave)."
          : "✨ Epoché! Unlocked 4 Atelier Collector Visual Book Themes across Aporia Atelier!",
        5500
      );
    }
    return true;
  }

  recordSparkleClick(targetEl = null, onUnlocked = null) {
    const now = Date.now();
    this._sparkleTapTimes = (this._sparkleTapTimes || []).filter((t) => now - t <= 2200);
    this._sparkleTapTimes.push(now);
    if (this._sparkleTapTimes.length >= 5) {
      this._sparkleTapTimes = [];
      this.unlockAtelierThemes({ targetEl }).then(() => {
        if (typeof onUnlocked === "function") onUnlocked();
      });
      return true;
    }
    return false;
  }

  getSuiteHealthStatus() {
    const plugins = this.app?.plugins?.plugins || {};
    const zdPlugin = plugins["taxonomy-zotero-sync"] || null;
    const bridgePlugin =
      plugins["zotlit-zotflow-bridge"] ||
      plugins["obsidian-zotlit-zotflow-bridge"] ||
      plugins["zotflow"] ||
      null;
    const triagePlugin = plugins["taxonomy-pdf-triage"] || null;
    const constPlugin = plugins["taxonomy-constellation"] || null;
    const loomPlugin = plugins["evidence-loom"] || null;
    const provPlugin = plugins["citation-provenance"] || null;
    const fleetPlugin = plugins["vault-fleet-sync"] || null;

    const companions = [
      {
        id: "bridge",
        label: zdPlugin ? "Zotero Desk" : "Bridge",
        active: Boolean(zdPlugin || bridgePlugin),
        version: zdPlugin?.manifest?.version || bridgePlugin?.manifest?.version || "",
        tooltip: zdPlugin
          ? "Zotero Desk Layer 0 active (in-tab PDF reader, Personal & Group sync, annotation search)"
          : bridgePlugin
          ? "Zotero ⇄ Obsidian literature bridge active"
          : "Optional: install Zotero Desk (or legacy ZotLit + ZotFlow Bridge) for 1-click Zotero PDF & note links",
      },
      {
        id: "notetaker",
        label: "Note-Taker",
        active: true,
        version: this.manifest?.version || "1.16.6",
        tooltip: "Taxonomy Note-Taker active (canonical 9-slot semantic palette)",
      },
      {
        id: "triage",
        label: "Taxonomy Triage",
        active: Boolean(triagePlugin),
        version: triagePlugin?.manifest?.version || "",
        tooltip: triagePlugin
          ? "Taxonomy Triage active (AI Zing, PDF & Note Triage & Visual Books ready)"
          : "Optional: install Taxonomy Triage for verbatim PDF & Note auto-highlighting, ✨ Zing & Visual Books",
      },
      {
        id: "constellation",
        label: "Constellation",
        active: Boolean(constPlugin),
        version: constPlugin?.manifest?.version || "",
        tooltip: constPlugin
          ? "Taxonomy Constellation active (cross-corpus Louvain clusters, Swanson A-B-C bridges & 5-Zone Murals)"
          : "Optional: install Taxonomy Constellation for cross-corpus synthesis & Swanson bridge discovery",
      },
      {
        id: "evidence-loom",
        label: "Evidence Loom",
        active: Boolean(loomPlugin),
        version: loomPlugin?.manifest?.version || "",
        tooltip: loomPlugin
          ? "Evidence Loom Layer 3.5 active (claim-grounded manuscript outliner & evidence meters)"
          : "Optional: install Evidence Loom for evidence cart outlining, saturation meters & clean exports",
      },
      {
        id: "citation-provenance",
        label: "Provenance",
        active: Boolean(provPlugin),
        version: provPlugin?.manifest?.version || "",
        tooltip: provPlugin
          ? "Citation Provenance Auditor Layer 4 active (verbatim quote verification & retraction shield)"
          : "Optional: install Citation Provenance Auditor for draft quote checking & retraction watch",
      },
      {
        id: "vault-fleet-sync",
        label: "Fleet Sync",
        active: Boolean(fleetPlugin),
        version: fleetPlugin?.manifest?.version || "",
        tooltip: fleetPlugin
          ? "Vault Fleet Sync active (multi-vault plugin, appearance & SecretStorage relay matrix)"
          : "Optional: install Vault Fleet Sync for cross-vault plugin & settings parity",
      },
    ];

    let providerSummary = "Offline / Manual Mode (Zero AI required)";
    const srcSettings = triagePlugin?.settings || constPlugin?.settings || null;
    if (srcSettings) {
      const prov = String(srcSettings.provider || "gemini").toLowerCase();
      if (prov === "anthropic") {
        providerSummary = `Anthropic Claude (${srcSettings.anthropicModel || "claude-sonnet-5-5"})`;
      } else if (prov === "openai") {
        const isLocal = /localhost|127\.0\.0\.1|11434|1234/i.test(String(srcSettings.openaiBaseURL || ""));
        providerSummary = `${isLocal ? "Local LLM" : "OpenAI-Compatible"} (${srcSettings.openaiModel || "qwen2.5:7b"})`;
      } else {
        providerSummary = `Google Gemini (${srcSettings.geminiModel || "gemini-3.8-flash"})`;
      }
    }

    return { companions, providerSummary };
  }

  async syncPaletteAcrossSuite() {
    const plugins = this.app?.plugins?.plugins || {};
    const payload = this.exportPaletteJSON();
    let syncedCount = 0;

    const triage = plugins["taxonomy-pdf-triage"];
    if (triage) {
      if (typeof triage.syncPaletteFromNoteTaker === "function") {
        await triage.syncPaletteFromNoteTaker();
        syncedCount++;
      } else if (triage.settings) {
        triage.settings.paletteSource = "auto";
        if (typeof triage.saveSettings === "function") await triage.saveSettings();
        syncedCount++;
      }
    }

    const constellation = plugins["taxonomy-constellation"];
    if (constellation) {
      if (typeof constellation.refreshCompanionPalette === "function") {
        await constellation.refreshCompanionPalette(payload);
      }
      syncedCount++;
    }
    return syncedCount;
  }

  buildPlaygroundMarkdown() {
    const slotByNum = (num, fb) => {
      const found = (this.settings.slots || DEFAULT_SLOTS).find((s) => String(s.num) === String(num));
      return validHex(found?.hex, fb).toLowerCase();
    };
    const h4 = slotByNum("4", "#5FB236");
    const h5 = slotByNum("5", "#2EA8E5");
    const h2 = slotByNum("2", "#F19837");
    const h7 = slotByNum("7", "#E56EEE");
    const iso = new Date().toISOString().slice(0, 10);

    return [
      "---",
      'title: "60-Second Live Playground — Urban Microclimate Sensors & Civic Adaptation"',
      'citekey: "sandbox2026microclimate"',
      "year: 2026",
      `created: "${iso}"`,
      "tags:",
      "  - taxonomy-playground",
      "  - cc-by-sandbox",
      "---",
      "",
      "# 🧪 60-Second Aporia Atelier Playground (CC-BY 4.0 Sandbox)",
      "",
      "> [!tip]+ Try Every Feature Right Here in 60 Seconds (Zero Downloads Required)",
      "> 1. **10s — Manual Palette (`Alt+1..9`):** Select any sentence in **Section 1** below to pop up the floating 9-color semantic palette (or press `Alt+6` for Methods, `Alt+4` for Findings, `Alt+7` for Gaps).",
      "> 2. **25s — AI Semantic Zing (`✨ Zing`):** Select **Section 2** (60+ characters) and click **`✨ Zing`** below your selection (uses local Ollama or your BYOK key when Taxonomy Triage is enabled).",
      "> 3. **40s — Summary Card & Offline Visual Book (Works Offline Right Now!):** Section 3 is already pre-coded below. Click **`📊`** on the floating palette (or run **`Taxonomy: Insert Visual Taxonomy Summary Card`** / **`Build Offline Visual Book`**) to generate visual outputs with **zero API key**!",
      "> 4. **55s — Collector Easter Egg (*Epoché!*):** Press **`Alt+Shift+E`** (or rapid-click the **`✨`** sparkle icon 5×) to shimmer-unlock all 4 museum-grade **Atelier Visual Book Themes** (*1890s Cyanotype*, *Illuminated Parchment*, *Swiss Bauhaus*, and *Obsidian Synthwave*).",
      "",
      "## 1. Methods & Deployment Scope *(Select a sentence here to test `Alt+1..9`)*",
      "",
      "Across fourteen consecutive months, eighteen solar-powered microclimate sensor nodes were co-deployed with public branch libraries and neighborhood cooling coalitions across three dense transit corridors (N = 18 stations, 5-minute sampling intervals) [p. 14]. Calibration audits paired low-cost aspirated thermistors against reference meteorological stations while resident stewards logged canopy shade, pavement albedo, and evening plaza occupancy in shared field ledgers [p. 15].",
      "",
      "## 2. Empirical Cooling & Governance Dynamics *(Select this paragraph to test `✨ Zing`)*",
      "",
      "Block-level street-tree corridors combined with permeable courtyard surfacing reduced nocturnal ambient temperatures by a mean of 2.4 °C compared with adjacent unshaded arterial blocks during four July heat-advisory waves (95% CI: 1.9–2.8 °C) [p. 19]. Crucially, sensor stations co-maintained by library youth fellows and tenant associations achieved 96.4% continuous data uptime, outperforming contractor-only municipal kiosks by twenty-two percentage points while directly informing hyperlocal misting-station hours [p. 21].",
      "",
      "## 3. Pre-Coded Synthesis Paragraph *(Ready right now for `📊` Summary Card, Offline Visual Book & Constellation!)*",
      "",
      `<span style="background-color: ${h5}40" title="Framework & Concepts">Civic microclimate commons treat environmental sensing not merely as passive telemetry, but as accountable public infrastructure linking neighborhood observation to municipal adaptation budgets</span> [p. 22]. <span style="background-color: ${h4}40" title="Empirical Findings">Neighborhoods that paired open telemetry dashboards with quarterly cooling-charter hearings secured three times as many shade-corridor retrofits within a single budget cycle</span> [p. 23]. <span style="background-color: ${h2}40" title="Tensions & Limits">However, short-term grant horizons and fragmented liability rules around sidewalk hardware repeatedly delayed sensor mounting on privately owned commercial facades</span> [p. 24]. <span style="background-color: ${h7}40" title="Knowledge Gaps">Future longitudinal studies should examine whether participatory thermal mapping sustains municipal maintenance funding across multi-year administrative transitions</span> [p. 26].`,
      "",
    ].join("\n");
  }

  async launchLivePlayground() {
    const folder = "_Taxonomy_Playground";
    const filePath = typeof normalizePath === "function"
      ? normalizePath(`${folder}/60-Second Aporia Atelier Playground.md`)
      : `${folder}/60-Second Aporia Atelier Playground.md`;
    if (!this.app.vault.getAbstractFileByPath(folder)) {
      try {
        await this.app.vault.createFolder(folder);
      } catch (_) {}
    }
    const md = this.buildPlaygroundMarkdown();
    const existing = this.app.vault.getAbstractFileByPath(filePath);
    let file;
    if (existing && typeof this.app.vault.modify === "function") {
      await this.app.vault.modify(existing, md);
      file = existing;
    } else {
      file = await this.app.vault.create(filePath, md);
    }
    try {
      const leaf = this.app.workspace.getLeaf?.(false) || this.app.workspace.getMostRecentLeaf?.();
      if (leaf && typeof leaf.openFile === "function") {
        await leaf.openFile(file);
      } else if (typeof this.app.workspace.openLinkText === "function") {
        await this.app.workspace.openLinkText(file.path, "", false);
      }
    } catch (_) {}
    new Notice("🧪 Opened 60-Second Live Playground — try semantic coding, ✨ Zing, 📊 Summary Cards, or Epoché!");
    return file;
  }

  async clearLivePlayground() {
    const folder = "_Taxonomy_Playground";
    const filePath = typeof normalizePath === "function"
      ? normalizePath(`${folder}/60-Second Aporia Atelier Playground.md`)
      : `${folder}/60-Second Aporia Atelier Playground.md`;
    const existing = this.app.vault.getAbstractFileByPath(filePath);
    if (!existing) {
      new Notice("60-Second Live Playground note is already cleared.");
      return false;
    }
    try {
      await this.app.fileManager.trashFile(existing);
      const dir = this.app.vault.getAbstractFileByPath(folder);
      if (dir && Array.isArray(dir.children) && dir.children.length === 0) {
        await this.app.fileManager.trashFile(dir);
      }
      new Notice("Cleared 60-Second Live Playground sandbox note.");
      return true;
    } catch (e) {
      console.error("[taxonomy-notetaker] clearLivePlayground failed", e);
      new Notice("Could not clear Playground note — remove _Taxonomy_Playground manually.");
      return false;
    }
  }

  // ── 5-Tier Studio Audio Pronunciation Engine ───────────────────────────────
  async playWordPronunciation(rawWord, triggerEl = null) {
    const clean = cleanPronounceText(rawWord);
    if (!clean) return;
    const accent = this.settings.pronunciationAccent === "gb" ? "gb" : "us";
    const key = `${accent}:${clean.toLowerCase()}`;

    if (this._activePronAudio) {
      try {
        this._activePronAudio.pause();
        this._activePronAudio.currentTime = 0;
      } catch (_) {}
      this._activePronAudio = null;
    }

    const markBusy = (on) => {
      if (triggerEl && triggerEl.classList) triggerEl.classList.toggle("is-speaking", on);
    };
    markBusy(true);

    const playBlobUrl = (blobUrl) =>
      new Promise((resolve, reject) => {
        const audio = new Audio(blobUrl);
        this._activePronAudio = audio;
        audio.onended = () => {
          if (this._activePronAudio === audio) this._activePronAudio = null;
          markBusy(false);
          resolve(true);
        };
        audio.onerror = (e) => {
          if (this._activePronAudio === audio) this._activePronAudio = null;
          markBusy(false);
          reject(e);
        };
        audio.play().catch((e) => {
          markBusy(false);
          reject(e);
        });
      });

    try {
      if (this._pronAudioCache.has(key)) {
        await playBlobUrl(this._pronAudioCache.get(key));
        return;
      }

      const fetchMp3Blob = async (url) => {
        const res = await requestUrl({
          url,
          method: "GET",
          headers: { "User-Agent": "Mozilla/5.0" },
          throw: false,
        });
        if (res.status === 200 && res.arrayBuffer && res.arrayBuffer.byteLength > 400) {
          return URL.createObjectURL(new Blob([res.arrayBuffer], { type: "audio/mpeg" }));
        }
        return null;
      };

      let blobUrl = null;
      const lower = clean.toLowerCase();
      const singleWord = /^[a-z]+(?:-[a-z]+)?$/.test(lower);
      if (singleWord) {
        const urls = [
          `https://ssl.gstatic.com/dictionary/static/sounds/20200429/${encodeURIComponent(lower)}--_${accent}_1.mp3`,
          `https://ssl.gstatic.com/dictionary/static/sounds/oxford/${encodeURIComponent(lower)}--_${accent}_1.mp3`,
        ];
        if (accent !== "us") {
          urls.push(`https://ssl.gstatic.com/dictionary/static/sounds/20200429/${encodeURIComponent(lower)}--_us_1.mp3`);
        }
        for (const u of urls) {
          try {
            blobUrl = await fetchMp3Blob(u);
            if (blobUrl) break;
          } catch (_) {}
        }

        if (!blobUrl) {
          try {
            const jres = await requestUrl({
              url: `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lower)}`,
              method: "GET",
              throw: false,
            });
            if (jres.status === 200 && Array.isArray(jres.json)) {
              const prefRe = accent === "gb" ? /(?:uk|gb)\.mp3/i : /us\.mp3/i;
              let audioUrl = "";
              for (const entry of jres.json) {
                for (const ph of entry.phonetics || []) {
                  if (ph.audio && prefRe.test(ph.audio)) {
                    audioUrl = ph.audio;
                    break;
                  }
                  if (ph.audio && !audioUrl) audioUrl = ph.audio;
                }
                if (audioUrl && prefRe.test(audioUrl)) break;
              }
              if (audioUrl) blobUrl = await fetchMp3Blob(audioUrl);
            }
          } catch (_) {}
        }
      }

      if (!blobUrl) {
        const tl = accent === "gb" ? "en-GB" : "en";
        try {
          blobUrl = await fetchMp3Blob(
            `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(clean)}`
          );
        } catch (_) {}
      }

      if (blobUrl) {
        if (this._pronAudioCache.size >= 50 && !this._pronAudioCache.has(key)) {
          const oldestKey = this._pronAudioCache.keys().next().value;
          const oldestUrl = this._pronAudioCache.get(oldestKey);
          this._pronAudioCache.delete(oldestKey);
          try { if (oldestUrl) URL.revokeObjectURL(oldestUrl); } catch (_) {}
        }
        this._pronAudioCache.set(key, blobUrl);
        await playBlobUrl(blobUrl);
        return;
      }

      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(clean);
        utt.lang = accent === "gb" ? "en-GB" : "en-US";
        utt.onend = () => markBusy(false);
        utt.onerror = () => markBusy(false);
        window.speechSynthesis.speak(utt);
        return;
      }

      markBusy(false);
      new Notice(`🔇 Could not play pronunciation for "${clean}"`);
    } catch (err) {
      markBusy(false);
      new Notice(`🔇 Audio unavailable for "${clean}"`);
    }
  }

  // ── Sprint 4: #subcode Chips, Vertical Edge Rail, Batch Recolor & WCAG Auditor ──
  openQuickStartModal(sourceEl = null, initialTab = "anatomy") {
    const anchor = sourceEl || this._barEl || this._edgeRailEl || null;
    return openModalInHostDoc(new TaxonomyQuickStartModal(this.app, this, anchor, initialTab), anchor);
  }

  openSubcodePickerModal(editor = null, sourceEl = null) {
    const anchor = sourceEl || this._barEl || this._edgeRailEl || null;
    return openModalInHostDoc(
      new TaxonomySubcodePickerModal(this.app, this, editor || this.getActiveEditorAnyView()),
      anchor
    );
  }

  openBatchRecolorModal(sourceEl = null) {
    const anchor = sourceEl || this._barEl || this._edgeRailEl || null;
    return openModalInHostDoc(new TaxonomyBatchRecolorModal(this.app, this), anchor);
  }

  openContrastAuditModal(onUpdated = null, sourceEl = null) {
    const anchor = sourceEl || this._barEl || this._edgeRailEl || null;
    return openModalInHostDoc(new TaxonomyContrastAuditModal(this.app, this, onUpdated), anchor);
  }

  async refreshCodingTelemetryForFile(file) {
    if (!file || !file.path || !String(file.path).endsWith(".md")) return 0;
    const p = String(file.path);
    if (!this._codingFileStats) this._codingFileStats = new Map();
    if (isExcludedFromCodingTelemetry(p)) {
      this._codingFileStats.delete(p);
      return 0;
    }
    try {
      const readFn = this.app?.vault?.cachedRead
        ? this.app.vault.cachedRead.bind(this.app.vault)
        : this.app?.vault?.read
        ? this.app.vault.read.bind(this.app.vault)
        : null;
      if (!readFn) return 0;
      const text = await readFn(file);
      const cache = this.app?.metadataCache?.getFileCache?.(file) || null;
      const highlights = countCodedHighlightsInNote(text, cache);
      const mtime = (file.stat && Number(file.stat.mtime)) || 0;
      this._codingFileStats.set(p, { mtime, highlights });
      return highlights;
    } catch (_) {
      return 0;
    }
  }

  async refreshCodingTelemetryIndex() {
    const files = this.app?.vault?.getMarkdownFiles?.() || [];
    if (!this._codingFileStats) this._codingFileStats = new Map();
    for (const f of files) {
      await this.refreshCodingTelemetryForFile(f);
    }
    this._codingTelemetryWarm = true;
    return this.getCodingTelemetry();
  }

  getCodingTelemetry() {
    const slots = (this.settings && Array.isArray(this.settings.slots) ? this.settings.slots : DEFAULT_SLOTS).filter(
      (s) => s && s.enabled !== false
    );
    const activeColorSlots = slots.length;
    if (!this._codingFileStats) this._codingFileStats = new Map();
    const files = this.app?.vault?.getMarkdownFiles?.() || [];
    const noteRecords = [];
    for (const f of files) {
      const p = String((f && f.path) || "");
      if (!p || isExcludedFromCodingTelemetry(p)) continue;
      const mtime = (f.stat && Number(f.stat.mtime)) || 0;
      const cachedStat = this._codingFileStats.get(p);
      if (cachedStat && (!mtime || cachedStat.mtime === mtime)) {
        noteRecords.push({ path: p, precountedHighlights: cachedStat.highlights });
        continue;
      }
      const syncText = typeof f.content === "string"
        ? f.content
        : typeof f._content === "string"
        ? f._content
        : (this.app?.vault?.readSync && typeof this.app.vault.readSync === "function" ? this.app.vault.readSync(f) : null);
      const metaCache = this.app?.metadataCache?.getFileCache?.(f) || null;
      if (typeof syncText === "string") {
        const hCount = countCodedHighlightsInNote(syncText, metaCache);
        this._codingFileStats.set(p, { mtime, highlights: hCount });
        noteRecords.push({ path: p, precountedHighlights: hCount });
      } else {
        noteRecords.push({ path: p, text: "", cache: metaCache });
        void this.refreshCodingTelemetryForFile(f);
      }
    }
    let tel = computeCodingTelemetryFromNotes(noteRecords, slots);
    if (tel.codedHighlights === 0 && !this._codingTelemetryWarm) {
      const qs = this.app?.plugins?.plugins?.["qualitative-studio"];
      const segs = Array.isArray(qs?.index?.segments) ? qs.index.segments : [];
      const validSegs = segs.filter((s) => s && s.docPath && !isExcludedFromCodingTelemetry(s.docPath));
      if (validSegs.length > 0) {
        tel = {
          codedHighlights: validSegs.length,
          codedNotes: new Set(validSegs.map((s) => s.docPath)).size,
          activeColorSlots,
        };
      }
    }
    return tel;
  }

  getChronicleLevelReport() {
    const slots = (this.settings && Array.isArray(this.settings.slots) ? this.settings.slots : DEFAULT_SLOTS).filter(
      (s) => s && s.enabled !== false
    );
    const tel = this.getCodingTelemetry();
    const codedHighlights = Number(tel.codedHighlights) || 0;
    const codedNotes = Number(tel.codedNotes) || 0;
    const activeColorSlots = Number(tel.activeColorSlots) || slots.length;
    const hasRun = codedNotes > 0 || codedHighlights > 0;
    return pipeCore.normalizeChronicleLevelReport({
      levelCode: "L1",
      hasRun,
      runAt: hasRun ? new Date().toISOString() : "",
      pluginId: "taxonomy-notetaker",
      pluginName: "Taxonomy Note-Taker",
      platform: "obsidian",
      headline: hasRun
        ? `${codedHighlights} coded highlight${codedHighlights === 1 ? "" : "s"} across ${codedNotes} note${codedNotes === 1 ? "" : "s"} · ${activeColorSlots}-slot active coding palette`
        : "No close-reading highlights or #subcodes recorded yet",
      metrics: {
        codedHighlights,
        codedNotes,
        activeColorSlots,
      },
      rehydration: {
        paletteName: (this.settings && this.settings.paletteName) || "Active Taxonomy",
        paletteSlots: slots,
      },
    }, "L1");
  }

  getActiveNoteSubcodeEntries(editor = null) {
    const ed = editor || this.getActiveEditorAnyView();
    const content = ed && typeof ed.getValue === "function" ? ed.getValue() : "";
    if (!content || !NotetakerCore.extractSubcodeChipsFromText) return [];
    return NotetakerCore.extractSubcodeChipsFromText(content);
  }

  async insertSubcodeChip(editor, rawPath, slot = null) {
    const norm = NotetakerCore.normalizeSubcodePath ? NotetakerCore.normalizeSubcodePath(rawPath) : "";
    if (!norm) return false;
    const ed = editor || this.getActiveEditorAnyView();
    if (!ed) {
      new Notice("Open a Markdown note first to insert a #subcode chip.");
      return false;
    }
    const sel = String(ed.getSelection?.() || "");
    const snippet = NotetakerCore.formatSubcodeChipMarkdown(norm, {
      slot,
      selection: sel,
      mode: this.settings.subcodeOutputMode === "chip" ? "chip" : "tag",
    });
    if (!snippet) return false;
    ed.replaceSelection(snippet);
    const list = Array.isArray(this.settings.recentSubcodes) ? [...this.settings.recentSubcodes] : [];
    const next = [norm, ...list.filter((p) => p !== norm)].slice(0, 40);
    this.settings.recentSubcodes = next;
    await this.saveSettings();
    new Notice(`Inserted #${norm}`);
    return true;
  }

  registerSubcodePostProcessor() {
    if (typeof this.registerMarkdownPostProcessor !== "function") return;
    this.registerMarkdownPostProcessor((el) => {
      const chips = el.querySelectorAll?.(".tnt-subcode-chip[data-tnt-subcode]") || [];
      const isLight = getTntUiTheme() === "light";
      const chipBg = isLight ? "#E8E0F7" : "#2D263E";
      for (const chip of chips) {
        const path = chip.getAttribute("data-tnt-subcode") || "";
        const slotNum = chip.getAttribute("data-tnt-slot") || "";
        if (slotNum && NotetakerCore.suggestAccessibleHex) {
          const sl = this.settings.slots.find((s) => String(s.num) === String(slotNum));
          if (sl && sl.hex) {
            const fg = NotetakerCore.suggestAccessibleHex(sl.hex, chipBg, 5.0);
            chip.style.color = fg;
            chip.style.borderColor = isLight ? fg : sl.hex;
          }
        }
        if (path && !chip.getAttribute("aria-label")) {
          setObsTip(chip, `Hierarchical subcode #${path}${slotNum ? ` · Slot ${slotNum}` : ""}`, "top");
        }
      }
    });
  }

  unmountEdgeRail() {
    if (this._edgeRailHost) {
      try {
        this._edgeRailHost.classList.remove("tnt-has-rail-left", "tnt-has-rail-right");
        const scroller = this._edgeRailHost.querySelector?.(".cm-scroller");
        if (scroller) {
          scroller.style.removeProperty("padding-left");
          scroller.style.removeProperty("padding-right");
        }
        const preview = this._edgeRailHost.querySelector?.(".markdown-preview-view");
        if (preview) {
          preview.style.removeProperty("padding-left");
          preview.style.removeProperty("padding-right");
        }
      } catch (_) {}
      this._edgeRailHost = null;
    }
    if (this._edgeRailEl) {
      try { this._edgeRailEl.remove(); } catch (_) {}
      this._edgeRailEl = null;
    }
    this._edgeRailLeaf = null;
  }

  async cyclePaletteDockMode() {
    const order = ["floating", "rail-left", "rail-right"];
    const cur = NotetakerCore.normalizeDockMode ? NotetakerCore.normalizeDockMode(this.settings.paletteDockMode) : "floating";
    const next = order[(order.indexOf(cur) + 1) % order.length];
    this.settings.paletteDockMode = next;
    await this.saveSettings();
    if (next !== "floating") this.hideFloatingBar();
    this.refreshEdgeRail();
    const label =
      next === "rail-left"
        ? "Left Vertical Edge Rail"
        : next === "rail-right"
        ? "Right Vertical Edge Rail"
        : "Floating above selection";
    new Notice(`Taxonomy palette dock mode: ${label}`);
    return next;
  }

  async toggleEdgeRailCollapsed() {
    this.settings.railCollapsed = !this.settings.railCollapsed;
    await this.saveSettings();
    this.refreshEdgeRail();
  }

  refreshEdgeRail() {
    this.mountEdgeRail();
  }

  mountEdgeRail() {
    this.unmountEdgeRail();
    const dockMode = NotetakerCore.normalizeDockMode ? NotetakerCore.normalizeDockMode(this.settings.paletteDockMode) : "floating";
    if (dockMode === "floating") return;

    const leaf = this.app.workspace.getMostRecentLeaf?.() || null;
    const viewType = leaf?.view?.getViewType?.() || "";
    if (!leaf || !leaf.view || !leaf.view.containerEl) return;
    if (viewType && viewType !== "markdown" && viewType !== ZF_NOTE_VIEW && viewType !== TZS_NOTE_VIEW) return;
    const host = leaf.view.containerEl.querySelector?.(".view-content") || leaf.view.containerEl;
    if (!host) return;
    const doc = host.ownerDocument || document;
    const layout = NotetakerCore.computeEdgeRailLayout(this.settings, { collapsed: Boolean(this.settings.railCollapsed) });

    const rail = doc.createElement("div");
    rail.className = `tnt-edge-rail ${layout.side === "left" ? "is-left" : "is-right"}${layout.collapsed ? " is-collapsed" : ""}`;
    rail.setAttribute("role", "toolbar");
    rail.setAttribute("aria-label", "Taxonomy Note-Taker vertical edge rail");
    rail.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    const mkBtn = (label, tip, cls, onClick) => {
      const b = doc.createElement("button");
      b.type = "button";
      b.className = `tnt-rail-btn${cls ? ` ${cls}` : ""}`;
      b.textContent = label;
      setObsTip(b, tip, layout.side === "left" ? "right" : "left");
      b.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick(b);
      });
      rail.appendChild(b);
      return b;
    };

    const collapseGlyph = layout.side === "left"
      ? (layout.collapsed ? "▸" : "◂")
      : (layout.collapsed ? "◂" : "▸");
    mkBtn(collapseGlyph, layout.collapsed ? "Expand edge rail" : "Collapse edge rail", "tnt-rail-collapse", () => {
      this.toggleEdgeRailCollapsed();
    });

    if (!layout.collapsed) {
      mkBtn(
        dockMode === "rail-left" ? "⫥" : "⊡",
        dockMode === "rail-left" ? "Move to Right Edge Rail" : "Return to Floating Palette",
        "tnt-rail-dock",
        () => this.cyclePaletteDockMode()
      );

      const addSep = () => {
        const s = doc.createElement("div");
        s.className = "tnt-rail-sep";
        rail.appendChild(s);
      };

      const mode = layout.effectiveMode;
      if (layout.showModeSwitcher) {
        addSep();
        for (const ms of [
          { id: "text", label: "A", tip: "Mode: Text Color" },
          { id: "highlight", label: "🖍", tip: "Mode: Background Highlight" },
          { id: "underline", label: "U", tip: "Mode: Colored Underline" },
        ]) {
          if (!layout.enabledModes.includes(ms.id)) continue;
          mkBtn(ms.label, ms.tip, `tnt-rail-mode${mode === ms.id ? " is-active" : ""}`, () => {
            this.settings.floatingBarMode = ms.id;
            this.saveSettings().catch(() => {});
            this.refreshEdgeRail();
          });
        }
      }

      addSep();
      for (const slot of layout.visibleSlots) {
        const hex = validHex(slot.hex, "#FFD400");
        const dot = doc.createElement("button");
        dot.type = "button";
        dot.className = "tnt-rail-dot" + (mode === "highlight" ? " is-bgmode" : mode === "underline" ? " is-umode" : "");
        if (mode === "highlight") {
          dot.style.backgroundColor = `${hex}80`;
          dot.style.borderColor = hex;
        } else if (mode === "underline") {
          dot.style.borderBottom = `2.5px solid ${hex}`;
          dot.textContent = slot.num;
        } else {
          dot.style.backgroundColor = hex;
          dot.style.color = hexLuminance(hex) > 0.45 ? "#1b1b1b" : "#ffffff";
          dot.textContent = slot.num;
        }
        setObsTip(dot, `${slot.name}${slot.label ? ` — ${slot.label}` : ""}`, layout.side === "left" ? "right" : "left");
        dot.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const ed = this.getEditorApiForLeaf(leaf) || this.getActiveEditorAnyView();
          if (!ed) return;
          if (mode === "highlight" || (mode === "text" && e.shiftKey)) {
            this.applyHighlight(ed, slot, leaf);
          } else if (mode === "underline") {
            this.applyColoredUnderline(ed, hex);
          } else {
            this.applyTextColor(ed, hex);
          }
        });
        rail.appendChild(dot);
      }

      addSep();
      if (layout.tools.includes("subcode")) {
        mkBtn("#", "Insert Hierarchical #subcode Chip", "tnt-rail-subcode", (btn) => {
          this.openSubcodePickerModal(this.getEditorApiForLeaf(leaf) || this.getActiveEditorAnyView(), btn);
        });
      }
      if (layout.tools.includes("clear")) {
        mkBtn("🧹", "Clear Inline Color, Highlight & Underline (Alt+0)", "tnt-rail-clear", () => {
          const ed = this.getEditorApiForLeaf(leaf) || this.getActiveEditorAnyView();
          if (ed) this.clearFormattingColors(ed);
        });
      }
      mkBtn("🎨", "Batch Recolor Notes (Preview First)", "tnt-rail-recolor", (btn) => {
        this.openBatchRecolorModal(btn);
      });
      mkBtn("◐", "Audit Palette Contrast (WCAG 2.1 AA/AAA)", "tnt-rail-contrast", (btn) => {
        this.openContrastAuditModal(null, btn);
      });
      if (layout.tools.includes("pronounce")) {
        mkBtn("🔊", "Pronounce Selected Word / Phrase", "tnt-rail-pron", (btn) => {
          const ed = this.getEditorApiForLeaf(leaf) || this.getActiveEditorAnyView();
          const sel = cleanPronounceText(stripColorMarkup(ed?.getSelection?.() || ""));
          if (sel) this.playWordPronunciation(sel, btn);
        });
      }
      addSep();
      const railAa = doc.createElement("button");
      railAa.type = "button";
      railAa.className = "tnt-rail-btn tnt-rail-aa-orb";
      appendSafeTntLogoSvg(railAa, renderAporiaAtelierEmblemSVG(getTntUiTheme(), 18));
      setObsTip(
        railAa,
        TNT_APORIA_ORB_TIP,
        layout.side === "left" ? "right" : "left"
      );
      railAa.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (typeof handleAporiaOrbActivation === "function") {
          handleAporiaOrbActivation(this.app, railAa, e, { stageId: "l1", source: "orb" });
          return;
        }
        const cmds = this.app?.commands?.commands || {};
        if (cmds["taxonomy-pdf-triage:open-command-center"]) {
          this.app.commands.executeCommandById("taxonomy-pdf-triage:open-command-center");
        } else if (cmds["taxonomy-notetaker:taxonomy-quick-start-guide"]) {
          this.app.commands.executeCommandById("taxonomy-notetaker:taxonomy-quick-start-guide");
        }
      });
      rail.appendChild(railAa);
    }

    host.classList.add(layout.side === "left" ? "tnt-has-rail-left" : "tnt-has-rail-right");
    const padProp = layout.side === "left" ? "padding-left" : "padding-right";
    const padVal = layout.collapsed ? "38px" : "60px";
    const scroller = host.querySelector?.(".cm-scroller");
    if (scroller) scroller.style.setProperty(padProp, padVal);
    const preview = host.querySelector?.(".markdown-preview-view");
    if (preview) preview.style.setProperty(padProp, padVal);
    host.appendChild(rail);
    this._edgeRailHost = host;
    this._edgeRailEl = rail;
    this._edgeRailLeaf = leaf;
  }
};

module.exports._helpers = {
  NotetakerCore,
  matchColorToSlot,
  extractCodedPassages,
  formatDigestMarkdown,
  extractZotFlowAnnotationsToItems,
  extractZotLitAnnotationsToItems,
  parseZotLitIndexedKey,
  buildDynamicCalloutCSS,
  computeFloatingBarLayout,
  convertDigestItemsToVisualBookGroups,
  buildStandaloneExcalidrawBento,
  groupDigestItemsForCard,
  renderVisualSummaryCardSVG,
  renderTaxonomyKeyCardSVG,
  formatTaxonomyCodebookMD,
  parseSharedTaxonomyInput,
  formatSlotDotHTML,
  isNearWhiteHex,
  stripLeadingCardEmoji,
  findAiSpanAtOffset,
  findAiSpanByInnerText,
  findHighlightSpanAtOffset,
  findHighlightSpanByInnerText,
  promoteAiSpanInText,
  reslotAiSpanInText,
  dismissAiSpanInText,
  buildSpanReplacementSnippet,
  stripTextColorOnly,
  stripUnderlineColorOnly,
  scanTaxonomySpansInText,
  isExcludedFromCodingTelemetry,
  countCodedHighlightsInNote,
  computeCodingTelemetryFromNotes,
  renderNoteTakerQuickGuideDiagramSVG,
};

function isExcludedFromCodingTelemetry(rawPath) {
  const p = String(rawPath || "").replace(/\\/g, "/").replace(/^\/+/, "").trim();
  if (!p) return true;
  if (/\.excalidraw\.md$/i.test(p)) return true;
  if (/^(?:_Study_Chronicles|_Aporia_Atelier|_Templates)(?:\/|$)/i.test(p)) return true;
  if (/\/(?:_Study_Chronicles|_Aporia_Atelier|_Templates)\//i.test(p)) return true;
  return false;
}

function stripFrontmatterAndCodeForTelemetry(rawText) {
  let s = String(rawText || "");
  if (!s) return "";
  s = s.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "");
  s = s.replace(/```[\s\S]*?```/g, "");
  s = s.replace(/~~~[\s\S]*?~~~/g, "");
  s = s.replace(/`[^`\r\n]+`/g, "");
  return s;
}

function countCodedHighlightsInNote(rawText, metaCache = null) {
  let total = 0;
  const clean = stripFrontmatterAndCodeForTelemetry(rawText);
  if (clean) {
    const spans = scanTaxonomySpansInText(clean, { onlyAi: false });
    total += spans.length;
    const subChipMatches = clean.match(/\bdata-tnt-subcode=["'][^"']+["']/gi);
    if (subChipMatches) total += subChipMatches.length;
    const calloutMatches = clean.match(/^\s*>\s*\[!tnt-[a-z0-9_-]+\]/gim);
    if (calloutMatches) total += calloutMatches.length;
    const inlineTags = clean.match(/(?:^|[\s(])#(?:slot-[1-9a-z_-]+|tnt-[a-z0-9_-]+|subcode(?:\/[a-z0-9/_-]+)?|code\/[a-z0-9/_-]+)\b/gi);
    if (inlineTags) total += inlineTags.length;
  }
  if (total === 0 && metaCache && Array.isArray(metaCache.tags)) {
    const tagHits = metaCache.tags.filter((t) =>
      /^#(?:slot-[1-9a-z_-]+|tnt-[a-z0-9_-]+|subcode(?:\/|$)|code\/)/i.test(String((t && t.tag) || t || ""))
    );
    total += tagHits.length;
  }
  return total;
}

function computeCodingTelemetryFromNotes(noteRecords, slots = DEFAULT_SLOTS) {
  const list = Array.isArray(noteRecords) ? noteRecords : [];
  const activeColorSlots = (Array.isArray(slots) ? slots : DEFAULT_SLOTS).filter((s) => s && s.enabled !== false).length;
  let codedNotes = 0;
  let codedHighlights = 0;
  for (let i = 0; i < list.length; i++) {
    const rec = list[i];
    if (!rec || isExcludedFromCodingTelemetry(rec.path)) continue;
    const count = typeof rec.precountedHighlights === "number"
      ? Math.max(0, Math.round(rec.precountedHighlights))
      : countCodedHighlightsInNote(rec.text || "", rec.cache || null);
    if (count > 0) {
      codedNotes++;
      codedHighlights += count;
    }
  }
  return {
    codedHighlights,
    codedNotes,
    activeColorSlots,
  };
}

function isTaxonomyHighlightAttrs(tag, attrs) {
  const a = String(attrs || "");
  if (/\bdata-tnt-ai=["']1["']/i.test(a)) return true;
  if (/\bclass=["'][^"']*\bhl-[a-z0-9_-]+\b[^"']*["']/i.test(a)) return true;
  if (tag === "u" && /text-decoration-color:/i.test(a)) return true;
  if (tag === "mark" && /background-color:/i.test(a)) return true;
  if (tag === "span" && /(?:background-color:|color:)/i.test(a)) return true;
  return false;
}

function scanTaxonomySpansInText(docText, { onlyAi = false } = {}) {
  const s = String(docText || "");
  const tokenRe = /<(\/?)(mark|span|u)\b([^>]*)>/gi;
  const spans = [];
  const stack = [];
  let m;
  while ((m = tokenRe.exec(s)) !== null) {
    const isClose = m[1] === "/";
    const tag = m[2].toLowerCase();
    const attrs = m[3] || "";
    if (!isClose) {
      stack.push({ tag, attrs, start: m.index, openEnd: m.index + m[0].length });
    } else {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === tag) {
          const open = stack.splice(i, 1)[0];
          if (!isTaxonomyHighlightAttrs(tag, open.attrs)) break;
          const end = m.index + m[0].length;
          const inner = s.slice(open.openEnd, m.index);
          const plainInner = stripHtmlTags(inner).trim();
          if (plainInner.length < 3 || plainInner === "●") break;
          const isAi =
            /\bdata-tnt-ai=["']1["']/i.test(open.attrs) ||
            /\bdata-tnt-ai=["']1["']/i.test(inner);
          if (!onlyAi || isAi) {
            spans.push({
              start: open.start,
              end,
              full: s.slice(open.start, end),
              tag,
              attrs: open.attrs,
              inner,
              isAi,
            });
          }
          break;
        }
      }
    }
  }
  spans.sort((a, b) => a.start - b.start || b.end - a.end);
  const outermost = [];
  for (const sp of spans) {
    const insidePrev = outermost.some((o) => sp.start >= o.start && sp.end <= o.end);
    if (!insidePrev) outermost.push(sp);
  }
  return outermost;
}

function findAiSpanAtOffset(docText, offset) {
  const spans = scanTaxonomySpansInText(docText, { onlyAi: true });
  for (const sp of spans) {
    if (offset >= sp.start && offset <= sp.end) return sp;
  }
  return null;
}

function findHighlightSpanAtOffset(docText, offset) {
  const spans = scanTaxonomySpansInText(docText, { onlyAi: false });
  for (const sp of spans) {
    if (offset >= sp.start && offset <= sp.end) return sp;
  }
  return null;
}

function findAiSpanByInnerText(docText, targetPlainText) {
  const needle = String(targetPlainText || "").replace(/\s+/g, " ").trim().toLowerCase();
  if (!needle) return null;
  const spans = scanTaxonomySpansInText(docText, { onlyAi: true });
  for (const sp of spans) {
    const plain = stripHtmlTags(sp.inner).replace(/\s+/g, " ").trim().toLowerCase();
    if (plain === needle) return sp;
  }
  if (needle.length >= 10) {
    for (const sp of spans) {
      const plain = stripHtmlTags(sp.inner).replace(/\s+/g, " ").trim().toLowerCase();
      if (plain.includes(needle) || needle.includes(plain)) return sp;
    }
  }
  return null;
}

function findHighlightSpanByInnerText(docText, targetPlainText) {
  const needle = String(targetPlainText || "").replace(/\s+/g, " ").trim().toLowerCase();
  if (!needle) return null;
  const spans = scanTaxonomySpansInText(docText, { onlyAi: false });
  for (const sp of spans) {
    const plain = stripHtmlTags(sp.inner).replace(/\s+/g, " ").trim().toLowerCase();
    if (plain === needle) return sp;
  }
  if (needle.length >= 10) {
    for (const sp of spans) {
      const plain = stripHtmlTags(sp.inner).replace(/\s+/g, " ").trim().toLowerCase();
      if (plain.includes(needle) || needle.includes(plain)) return sp;
    }
  }
  return null;
}

function recolorTagAttrsForSlot(tag, attrs, targetSlot, hex, alpha) {
  let out = String(attrs || "");
  if (tag === "mark") {
    const markCls = targetSlot.mark || `hl-slot-${targetSlot.num || "1"}`;
    if (/\bclass=["'][^"']*["']/i.test(out)) {
      out = out.replace(/\bclass=["'][^"']*["']/i, `class="${markCls}"`);
    } else {
      out = ` class="${markCls}"` + out;
    }
    if (/background-color:/i.test(out)) {
      out = out.replace(/background-color:\s*[^;"']+/i, `background-color: ${hex.toLowerCase()}${alpha}`);
    }
    if (/border-bottom-color:/i.test(out)) {
      out = out.replace(/border-bottom-color:\s*[^;"']+/i, `border-bottom-color: ${hex}`);
    }
  } else if (tag === "u") {
    if (/text-decoration-color:/i.test(out)) {
      out = out.replace(/text-decoration-color:\s*[^;"']+/i, `text-decoration-color: ${hex}`);
    }
  } else if (tag === "span") {
    if (/background-color:/i.test(out)) {
      out = out.replace(/background-color:\s*[^;"']+/i, `background-color: ${hex.toLowerCase()}${alpha}`);
    } else if (/color:/i.test(out)) {
      out = out.replace(/color:\s*[^;"']+/i, `color: ${hex}`);
    }
  }
  if (targetSlot.name && /\btitle=["']\[AI\][^"']*["']/i.test(out)) {
    const safeName = String(targetSlot.name).replace(/"/g, "&quot;");
    out = out.replace(
      /\btitle=["'](\[AI\]\s*)([^:"']*)(:[^"']*)?["']/i,
      (_, pre, _oldName, tail) => `title="${pre}${safeName}${tail || ""}"`
    );
  }
  return out;
}

function unwrapAllTaxonomyHighlightTags(html) {
  let cur = String(html || "");
  for (let pass = 0; pass < 6; pass++) {
    const next = cur.replace(/<(mark|span|u)\b([^>]*)>([\s\S]*?)<\/\1>/gi, (full, tag, attrs, inner) => {
      return isTaxonomyHighlightAttrs(tag.toLowerCase(), attrs) ? inner : full;
    });
    if (next === cur) break;
    cur = next;
  }
  return cur;
}

function buildSpanReplacementSnippet(span, mode, targetSlot = null, { backgroundAlpha = "80" } = {}) {
  if (!span) return null;
  if (mode === "promote") {
    const stripAiAttrs = (attrs) =>
      String(attrs || "")
        .replace(/\s*\bdata-tnt-ai=["']1["']/gi, "")
        .replace(/\s*\btitle=["']\[AI\][^"']*["']/gi, "");
    const cleanOuter = stripAiAttrs(span.attrs);
    const cleanInner = String(span.inner || "").replace(/<(mark|span|u)\b([^>]*)>/gi, (full, tag, attrs) =>
      `<${tag}${stripAiAttrs(attrs)}>`
    );
    return `<${span.tag}${cleanOuter}>${cleanInner}</${span.tag}>`;
  }
  if (mode === "reslot" && targetSlot) {
    const hex = validHex(targetSlot.hex, "#FFD400");
    const alpha = /^[0-9a-f]{2}$/i.test(String(backgroundAlpha || "")) ? String(backgroundAlpha).toLowerCase() : "80";
    const outerAttrs = recolorTagAttrsForSlot(span.tag, span.attrs, targetSlot, hex, alpha);
    const updatedInner = String(span.inner || "").replace(/<(mark|span|u)\b([^>]*)>/gi, (full, tag, attrs) => {
      const tLow = tag.toLowerCase();
      if (!isTaxonomyHighlightAttrs(tLow, attrs)) return full;
      return `<${tag}${recolorTagAttrsForSlot(tLow, attrs, targetSlot, hex, alpha)}>`;
    });
    return `<${span.tag}${outerAttrs}>${updatedInner}</${span.tag}>`;
  }
  if (mode === "dismiss") {
    return unwrapAllTaxonomyHighlightTags(span.inner);
  }
  return null;
}

function promoteAiSpanInText(docText, span) {
  if (!span) return String(docText || "");
  const s = String(docText || "");
  const promoted = buildSpanReplacementSnippet(span, "promote");
  return promoted === null ? s : s.slice(0, span.start) + promoted + s.slice(span.end);
}

function reslotAiSpanInText(docText, span, targetSlot, { backgroundAlpha = "80" } = {}) {
  if (!span || !targetSlot) return String(docText || "");
  const s = String(docText || "");
  const updated = buildSpanReplacementSnippet(span, "reslot", targetSlot, { backgroundAlpha });
  return updated === null ? s : s.slice(0, span.start) + updated + s.slice(span.end);
}

function dismissAiSpanInText(docText, span) {
  if (!span) return String(docText || "");
  const s = String(docText || "");
  const unwrapped = buildSpanReplacementSnippet(span, "dismiss");
  return unwrapped === null ? s : s.slice(0, span.start) + unwrapped + s.slice(span.end);
}
