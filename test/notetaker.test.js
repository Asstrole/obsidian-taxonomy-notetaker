"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

function createStubObsidian() {
  class Plugin {
    constructor(app, manifest) {
      this.app = app;
      this.manifest = manifest;
      this._commands = [];
      this._events = [];
    }
    addCommand(c) { this._commands.push(c); return c; }
    addSettingTab() {}
    registerEvent(ev) { this._events.push(ev); }
    registerDomEvent() {}
    async loadData() { return {}; }
    async saveData() {}
  }
  class Notice { constructor(m) { this.message = m; } }
  class Modal { constructor(app) { this.app = app; } open() {} close() {} }
  class PluginSettingTab {}
  class Setting {}
  class TFile {}
  class FuzzySuggestModal {}
  return {
    Plugin,
    Notice,
    Modal,
    PluginSettingTab,
    Setting,
    TFile,
    FuzzySuggestModal,
    normalizePath: (p) => String(p || "").replace(/\\/g, "/"),
    requestUrl: async () => ({ status: 200, json: [] }),
  };
}

describe("obsidian-taxonomy-notetaker v1.3.0", () => {
  it("parses ZotLit indexedKeys, converts ZotLit/Local-API annotations into colored summary boxes, and registers passive ZotLit hooks", async () => {
    const origLoad = Module._load;
    const stub = createStubObsidian();
    Module._load = function (req) {
      if (req === "obsidian") return stub;
      return origLoad.apply(this, arguments);
    };

    const listeners = {};
    globalThis.window = {};
    globalThis.document = {
      getElementById: () => null,
      createElement: () => ({ id: "", textContent: "", remove() {} }),
      head: { appendChild() {} },
    };

    try {
      const PluginClass = require("../main.js");
      const h = PluginClass._helpers;

      assert.deepEqual(h.parseZotLitIndexedKey("ART2FULL"), { key: "ART2FULL", groupID: null });
      assert.deepEqual(h.parseZotLitIndexedKey("art2fullg4488267"), { key: "ART2FULL", groupID: "4488267" });
      assert.equal(h.parseZotLitIndexedKey("bad"), null);

      const zotlitItems = h.extractZotLitAnnotationsToItems([
        {
          key: "ANN00001",
          parentKey: "PDF00001",
          text: "Empirical finding from ZotLit annotation view.",
          comment: "Core claim",
          color: "#5fb236",
          pageLabel: "14",
          position: { pageIndex: 13 },
          type: "highlight",
          sortIndex: "00013|000001|00001",
        },
        {
          key: "ANN00002",
          library: { type: "group", id: 4488267 },
          data: {
            parentItem: "PDF00002",
            annotationType: "underline",
            annotationText: "Conceptual framework from Zotero local API.",
            annotationComment: "",
            annotationColor: "#2ea8e5",
            annotationPageLabel: "22",
            annotationPosition: JSON.stringify({ pageIndex: 21 }),
            annotationSortIndex: "00021|000001|00001",
          },
        },
      ]);

      assert.equal(zotlitItems.length, 2);
      assert.equal(zotlitItems[0].slotId, "green");
      assert.equal(zotlitItems[0].linkUrl, "zotero://open-pdf/library/items/PDF00001?page=14&annotation=ANN00001");
      assert.equal(zotlitItems[1].slotId, "blue");
      assert.equal(zotlitItems[1].linkUrl, "zotero://open-pdf/groups/4488267/items/PDF00002?page=22&annotation=ANN00002");

      const boxesMd = h.formatDigestMarkdown(zotlitItems, "boxes");
      assert.ok(boxesMd.includes('> [!tnt-4] <span style="color: #5FB236;">●</span> Green'));
      assert.ok(boxesMd.includes('> [!tnt-5] <span style="color: #2EA8E5;">●</span> Blue'));
      assert.ok(boxesMd.includes("zotero://open-pdf/library/items/PDF00001?page=14&annotation=ANN00001"));
      // Pure White (#FFFFFF) gets .tnt-dot-glyph contrast class; legacy U+1F338 stripped cleanly
      assert.ok(h.formatSlotDotHTML("#FFFFFF").includes('class="tnt-dot-glyph"'));
      assert.equal(h.formatSlotDotHTML("#E56EEE"), '<span style="color: #E56EEE;">●</span>');
      assert.equal(h.stripLeadingCardEmoji("\u{1F338} Bright Magenta"), "Bright Magenta");
      assert.equal(h.stripLeadingCardEmoji('<span style="color: #E56EEE;">●</span> Bright Magenta'), "Bright Magenta");

      const mockApp = {
        workspace: {
          on: (ev, cb) => { listeners[ev] = cb; return { ev }; },
          getMostRecentLeaf: () => null,
        },
        plugins: { plugins: {} },
      };
      const plugin = new PluginClass(mockApp, { id: "taxonomy-notetaker", version: "1.3.0" });
      await plugin.onload();

      assert.ok(typeof listeners["zotlit:item-menu"] === "function", "zotlit:item-menu registered");
      assert.ok(typeof listeners["zotlit:annotation-menu"] === "function", "zotlit:annotation-menu registered");

      const itemTitles = [];
      listeners["zotlit:item-menu"](
        { addItem(fn) { fn({ setTitle(t) { itemTitles.push(t); return this; }, setIcon() { return this; }, onClick() { return this; } }); } },
        { source: "library-view", indexedKey: "ART2FULL" }
      );
      assert.ok(itemTitles.some((t) => t.includes("Taxonomy Digest")));

      const annTitles = [];
      listeners["zotlit:annotation-menu"](
        { addItem(fn) { fn({ setTitle(t) { annTitles.push(t); return this; }, setIcon() { return this; }, onClick() { return this; } }); } },
        { source: "annotation-view", annotations: [{ key: "A1", parentKey: "P1", text: "Quote", color: "#ffd400" }] }
      );
      assert.ok(annTitles.some((t) => t.includes("Extract Selected Annotations")));
      plugin.onunload();
    } finally {
      Module._load = origLoad;
      delete globalThis.document;
      delete globalThis.window;
    }
  });

  it("supports per-color truncation, single-mode auto-selection, zero trailing/double separators, JSON enabled round-trip, and Digest Visual Book handoff + fallback", async () => {
    const origLoad = Module._load;
    const stub = createStubObsidian();
    Module._load = function (req) {
      if (req === "obsidian") return stub;
      return origLoad.apply(this, arguments);
    };

    const listeners = {};
    globalThis.window = {};
    globalThis.document = {
      body: { classList: { contains: () => false } },
      getElementById: () => null,
      createElement: () => ({ id: "", textContent: "", remove() {} }),
      head: { appendChild() {} },
    };

    try {
      const PluginClass = require("../main.js");
      const h = PluginClass._helpers;

      const createdFiles = new Map();
      let triageHandoffArg = null;
      const mockApp = {
        workspace: {
          on: (ev, cb) => { listeners[ev] = cb; return { ev }; },
          getMostRecentLeaf: () => null,
          getLeaf: () => ({ openFile: async () => {} }),
        },
        vault: {
          getAbstractFileByPath: (p) => createdFiles.get(p) || null,
          createFolder: async () => {},
          create: async (p, content) => {
            const f = { path: p, content };
            createdFiles.set(p, f);
            return f;
          },
          modify: async (f, content) => { f.content = content; },
        },
        plugins: { plugins: {} },
      };

      const plugin = new PluginClass(mockApp, { id: "taxonomy-notetaker", version: "1.4.0" });
      await plugin.onload();

      // 1. Truncate to 3 colors (slots 1, 4, 5 only) + disable soft gray
      for (const s of plugin.settings.slots) {
        s.enabled = ["1", "4", "5"].includes(s.num);
      }
      plugin.settings.softSlot.enabled = false;

      // Single active mode (highlight only) + all tools hidden
      plugin.settings.floatingBarMode = "text";
      plugin.settings.showModeText = false;
      plugin.settings.showModeHighlight = true;
      plugin.settings.showModeUnderline = false;
      plugin.settings.showFormatMenu = false;
      plugin.settings.showHeadwordButton = false;
      plugin.settings.showClearButton = false;
      plugin.settings.showCardButton = false;
      plugin.settings.showPronounce = false;

      const lay1 = h.computeFloatingBarLayout(plugin.settings);
      assert.equal(lay1.effectiveMode, "highlight", "sole enabled mode must be auto-selected");
      assert.equal(lay1.showModeSwitcher, false, "segmented mode switcher must hide when <= 1 mode enabled");
      assert.deepEqual(lay1.visibleSlots.map((s) => s.num), ["1", "4", "5"]);
      assert.equal(lay1.showSoftSwatch, false);
      assert.equal(lay1.showSoftSep, false);
      assert.equal(lay1.tools.length, 0);
      assert.equal(lay1.showToolsSep, false, "no trailing separator when all tools disabled");
      assert.equal(lay1.isEmpty, false);

      // Tools-only (0 modes, only Pronounce enabled) -> zero leading separator!
      plugin.settings.showModeHighlight = false;
      plugin.settings.showPronounce = true;
      const layToolsOnly = h.computeFloatingBarLayout(plugin.settings);
      assert.equal(layToolsOnly.effectiveMode, null);
      assert.equal(layToolsOnly.visibleSlots.length, 0);
      assert.equal(layToolsOnly.showToolsSep, false, "no leading separator when only tools are enabled");
      assert.deepEqual(layToolsOnly.tools, ["pronounce"]);

      // Legend table & right-click submenu respect enabled slots, while Digest still recognizes disabled slot 7!
      let insertedLegend = "";
      plugin.insertPaletteLegend({ replaceSelection: (s) => { insertedLegend = s; } });
      assert.ok(insertedLegend.includes("Alt+1") && insertedLegend.includes("Alt+4") && insertedLegend.includes("Alt+5"));
      assert.ok(!insertedLegend.includes("Alt+7") && !insertedLegend.includes("Alt+Shift+8"));

      const digestItems = h.extractCodedPassages(
        '<mark class="hl-magenta">Future research gap on disabled slot 7.</mark>',
        plugin.settings.slots,
        plugin.settings.softSlot
      );
      assert.equal(digestItems.length, 1);
      assert.equal(digestItems[0].slotNum, "7");

      // Palette JSON enabled round-trip & v1 backwards compatibility
      const exported = plugin.exportPaletteJSON();
      assert.equal(exported.slots["1"].enabled, true);
      assert.equal(exported.slots["2"].enabled, false);
      assert.equal(exported.slots.soft.enabled, false);

      // Legacy v1 JSON lacking `enabled` must not break or flip enabled flags erroneously
      await plugin.applyImportedPalette({ version: 1, slots: { "1": { hex: "#112233", name: "Custom One", label: "M1" } } });
      assert.equal(plugin.settings.slots[0].hex, "#112233");
      assert.equal(plugin.settings.slots[0].enabled, true);
      await plugin.applyImportedPalette({ version: 1, slots: { "2": { hex: "#F19837", name: "Orange", label: "M2", enabled: true } } });
      assert.equal(plugin.settings.slots[1].enabled, true);

      // Digest Visual Book Export: fallback standalone Bento when triage plugin absent
      const sampleItems = [
        { slotId: "yellow", slotNum: "1", slotEmoji: "🟡", slotName: "Custom One", slotLabel: "M1", hex: "#112233", text: "Pass one.", comment: "Note 1", pageLabel: "4", linkUrl: "zotero://open-pdf/library/items/ATT1?page=4" },
        { slotId: "green", slotNum: "4", slotEmoji: "🟢", slotName: "Green", slotLabel: "Findings", hex: "#5FB236", text: "Pass two.", comment: "", pageLabel: "9", linkUrl: "zotero://open-pdf/library/items/ATT1?page=9" },
      ];
      const fallbackFile = await plugin.exportDigestAsVisualBook({ title: "Fallback Study", items: sampleItems });
      assert.ok(fallbackFile && fallbackFile.path.endsWith(".excalidraw.md"));
      assert.ok(fallbackFile.content.includes("excalidraw-plugin: parsed"));
      assert.ok(fallbackFile.content.includes("Custom One"));
      assert.ok(fallbackFile.content.includes("#112233") || fallbackFile.content.includes("Pass one."));

      // Digest Visual Book Export: Layer 1 handoff when taxonomy-pdf-triage >= 1.2.1 is installed
      mockApp.plugins.plugins["taxonomy-pdf-triage"] = {
        async generateVisualBookFromDigest(arg) {
          triageHandoffArg = arg;
          return { handedOff: true };
        },
      };
      const handoffRes = await plugin.exportDigestAsVisualBook({ title: "Handoff Study", items: sampleItems, citekey: "doe2026" });
      assert.deepEqual(handoffRes, { handedOff: true });
      assert.equal(triageHandoffArg.title, "Handoff Study");
      assert.equal(triageHandoffArg.citekey, "doe2026");
      assert.equal(triageHandoffArg.groups.length, 2);

      // v1.5.0: Shareable Taxonomy Codebook (.md) export + universal .md / Methodology Pack / Legend Table / JSON import
      const codebookMd = plugin.exportTaxonomyCodebookMarkdown("Lab Codebook");
      assert.ok(codebookMd.includes("tpt_schema: tnt-palette-v1"));
      assert.ok(codebookMd.includes("```json tnt-palette-v1"));
      assert.ok(codebookMd.includes("#112233"));

      const parsedCb = h.parseSharedTaxonomyInput(codebookMd);
      assert.equal(parsedCb.sourceKind, "codebook-md");
      assert.equal(parsedCb.slotCount, 10);
      assert.equal(parsedCb.payload.slots["1"].hex, "#112233");

      const packMd = [
        "# Research Methodology Pack",
        "```json tpt-methodology-pack-v1",
        JSON.stringify({ version: 1, palette: { version: 1, slots: { "1": { hex: "#AABBCC", name: "PackOne", label: "From Pack", enabled: true } } }, objectives: [] }),
        "```",
      ].join("\n");
      const parsedPack = h.parseSharedTaxonomyInput(packMd);
      assert.equal(parsedPack.sourceKind, "methodology-pack");
      assert.equal(parsedPack.payload.slots["1"].name, "PackOne");

      // Plain Markdown Legend Table without JSON block
      const plainTable = [
        "| Shortcut | Swatch | Category | Semantic Meaning |",
        "|---|---|---|---|",
        '| `Alt+1` | <span style="color: #FACC15">🟡 **Claims**</span> | `#FACC15` | Core claims |',
        '| `Alt+4` | <span style="color: #22C55E">🟢 **Data**</span> | `#22C55E` | Empirical evidence |',
      ].join("\n");
      const parsedTable = h.parseSharedTaxonomyInput(plainTable);
      assert.equal(parsedTable.sourceKind, "markdown-table");
      assert.equal(parsedTable.slotCount, 2);
      assert.equal(parsedTable.payload.slots["1"].hex, "#FACC15");
      assert.equal(parsedTable.payload.slots["4"].label, "Empirical evidence");

      const impRes = await plugin.importSharedTaxonomyText(packMd);
      assert.equal(impRes.sourceKind, "methodology-pack");
      assert.equal(plugin.settings.slots[0].hex, "#AABBCC");
      assert.equal(plugin.settings.slots[0].name, "PackOne");

      // v1.6.0: Below-selection AI Zing bridge, layered Digest deduplication, cross-code preservation & lossless AI strip
      assert.equal(plugin.getTriageBridge(), null, "bridge stays null when Triage lacks autoHighlightMarkdownSelection");
      mockApp.plugins.plugins["taxonomy-pdf-triage"].autoHighlightMarkdownSelection = async () => ({ appliedCount: 1, text: "" });
      assert.ok(plugin.getTriageBridge(), "bridge unlocks automatically when Triage >= 1.8.0 is installed");

      // Reset slot 1 back to yellow for layered Digest checks
      plugin.settings.slots[0].hex = "#FFD400";
      plugin.settings.slots[0].mark = "hl-yellow";
      const layeredSample =
        '<mark class="hl-yellow" data-tnt-ai="1" title="[AI] Yellow: Core thesis"><u style="text-decoration-color: #FFD400" data-tnt-ai="1">calibrated trust</u></mark> and ' +
        '<mark class="hl-green" data-tnt-ai="1" title="[AI] Green + Blue: Empirical concept"><u style="text-decoration-color: #2EA8E5" data-tnt-ai="1">dual-route finding</u></mark> plus ' +
        '<mark class="hl-yellow">manual note</mark>.';
      const layeredDigest = h.extractCodedPassages(layeredSample, plugin.settings.slots, plugin.settings.softSlot);
      const yellowHits = layeredDigest.filter((it) => it.text === "calibrated trust");
      assert.equal(yellowHits.length, 1, "Same-color layered highlight+underline must deduplicate to 1 Digest entry");
      assert.equal(yellowHits[0].comment, "[AI] Yellow: Core thesis", "AI hover rationale title must surface as Digest comment");
      const crossHits = layeredDigest.filter((it) => it.text === "dual-route finding");
      assert.equal(crossHits.length, 2, "Cross-category dual-coded span must appear under both Green and Blue slots");

      assert.equal(plugin.hasAiMarkup(layeredSample), true);
      const strippedAi = plugin.stripAiMarkup(layeredSample);
      assert.equal(
        strippedAi,
        'calibrated trust and dual-route finding plus <mark class="hl-yellow">manual note</mark>.',
        "stripAiMarkup must unwrap nested AI tags cleanly while preserving manual highlights"
      );
      assert.equal(plugin.hasAiMarkup(strippedAi), false);

      // v1.7.0: On-the-fly Compact SVG Taxonomy Summary Card, Color Key Card, showCardButton layout & Copy for Zotero HTML
      const layoutWithCard = h.computeFloatingBarLayout({
        ...plugin.settings,
        showCardButton: true,
        showFormatMenu: true,
        showHeadwordButton: false,
        showClearButton: true,
        showPronounce: false,
      });
      assert.ok(layoutWithCard.tools.includes("card"), "showCardButton=true must include card tool");
      const layoutNoCard = h.computeFloatingBarLayout({ ...plugin.settings, showCardButton: false });
      assert.equal(layoutNoCard.tools.includes("card"), false, "showCardButton=false must omit card tool");

      const sampleGroups = h.groupDigestItemsForCard(layeredDigest, plugin.settings.slots, plugin.settings.softSlot);
      assert.equal(sampleGroups.length, 3, "3 distinct slots in sample digest (Yellow, Green, Blue)");
      const summarySvgDark = h.renderVisualSummaryCardSVG({
        title: "Algorithmic Aversion & High-Stakes Judgment",
        groups: sampleGroups,
        theme: "dark",
      });
      assert.ok(summarySvgDark.startsWith("<svg ") && summarySvgDark.endsWith("</svg>"), "valid SVG wrapper");
      assert.ok(summarySvgDark.includes("Visual Taxonomy Summary"), "header chrome title");
      assert.ok(summarySvgDark.includes("calibrated trust"), "includes coded passage text");
      assert.ok(summarySvgDark.includes("#FFD400") && summarySvgDark.includes("#5FB236") && summarySvgDark.includes("#2EA8E5"));

      const summarySvgLight = h.renderVisualSummaryCardSVG({
        title: "Light Theme Check & <XML> Safety",
        groups: sampleGroups,
        theme: "light",
      });
      assert.ok(summarySvgLight.includes("#f8fafc"), "light theme card background");
      assert.ok(summarySvgLight.includes("&amp; &lt;XML&gt;"), "XML escaping must be spotless");

      const keySvgTruncated = h.renderTaxonomyKeyCardSVG({
        slots: plugin.settings.slots.slice(0, 5),
        softSlot: plugin.settings.softSlot,
        theme: "dark",
      });
      assert.ok(keySvgTruncated.includes("Visual Taxonomy Key") && keySvgTruncated.includes("Alt+1"));
      assert.equal(keySvgTruncated.includes("Alt+Shift+8"), false, "disabled softSlot must be omitted from Color Key Card");
      const keySvgWithSoft = h.renderTaxonomyKeyCardSVG({
        slots: plugin.settings.slots.slice(0, 5),
        softSlot: { ...plugin.settings.softSlot, enabled: true },
        theme: "dark",
      });
      assert.ok(keySvgWithSoft.includes("Alt+Shift+8"), "enabled softSlot must appear in Color Key Card");

      const zHtml = plugin.markdownToZoteroHtml(
        '## Heading\n\n<mark class="hl-yellow">Core <u style="text-decoration-color: #FFD400">claim</u></mark> and <span style="color: #2EA8E5">theory</span>.'
      );
      assert.ok(zHtml.includes("<h2>Heading</h2>"), "heading converts to h2");
      assert.ok(zHtml.includes("background-color: #ffd40080"), "mark converts to Zotero hex80 span");
      assert.ok(zHtml.includes('text-decoration-color: #FFD400'), "colored underline preserved");
      assert.ok(zHtml.includes('color: #2EA8E5'), "text color preserved");

      // v1.8.0: Alt+P cursor palette command, hasManualStyleMarkup, per-note & global Note Font, and zero-selection right-click menu
      assert.ok(
        plugin._commands.some((c) => c.id === "taxonomy-open-floating-palette"),
        "Alt+P open-floating-palette command must be registered"
      );
      assert.equal(plugin.hasManualStyleMarkup('<mark class="hl-yellow">manual</mark>'), true);
      assert.equal(plugin.hasManualStyleMarkup('<span style="color: #2EA8E5">manual</span>'), true);
      assert.equal(plugin.hasManualStyleMarkup('<mark class="hl-yellow" data-tnt-ai="1">ai only</mark>'), false, "AI-only span must not be flagged as manual");
      assert.equal(plugin.hasManualStyleMarkup("plain prose only"), false);

      plugin.settings.noteFontFamily = '"Lora", Georgia, serif';
      assert.deepEqual(plugin.getNoteFontForFile("Notes/Test.md"), { family: '"Lora", Georgia, serif', isPerNote: false });
      await plugin.setPerNoteFont("Notes/Test.md", '"Roboto Slab", Georgia, serif');
      assert.deepEqual(plugin.getNoteFontForFile("Notes/Test.md"), { family: '"Roboto Slab", Georgia, serif', isPerNote: true });
      await plugin.setPerNoteFont("Notes/Test.md", "");
      assert.deepEqual(plugin.getNoteFontForFile("Notes/Test.md"), { family: '"Lora", Georgia, serif', isPerNote: false });

      // Right-click menu with ZERO selection must still expose Insert Taxonomy Card, Note Font & Copy Note for Zotero!
      const menuTitlesZeroSel = [];
      const mockMenu = {
        addItem(fn) {
          const item = {
            setTitle(t) { menuTitlesZeroSel.push(t); return this; },
            setIcon() { return this; },
            onClick() { return this; },
            setSubmenu() { return mockMenu; },
          };
          fn(item);
        },
        addSeparator() {},
      };
      listeners["editor-menu"](mockMenu, { getSelection: () => "" }, { file: { path: "Notes/Test.md" } });
      assert.ok(menuTitlesZeroSel.some((t) => /Insert Taxonomy Card/.test(t)), "Insert Taxonomy Card must appear with empty selection");
      assert.ok(menuTitlesZeroSel.some((t) => /Note Font/.test(t)), "Note Font must appear with empty selection");
      assert.ok(menuTitlesZeroSel.some((t) => /Copy Note for Zotero/.test(t)), "Copy Note for Zotero must appear with empty selection");

      plugin.onunload();
    } finally {
      Module._load = origLoad;
      delete globalThis.document;
      delete globalThis.window;
    }
  });

  it("v1.9.0 true-color circular dots, legacy flower import upgrade, Multi-Profile Palette Presets, and HITL Zing span controls", async () => {
    const origLoad = Module._load;
    const stub = createStubObsidian();
    Module._load = function (req) {
      if (req === "obsidian") return stub;
      return origLoad.apply(this, arguments);
    };

    const listeners = {};
    globalThis.window = {};
    globalThis.document = {
      body: { classList: { contains: () => false } },
      getElementById: () => null,
      createElement: () => ({ id: "", textContent: "", remove() {} }),
      head: { appendChild() {} },
    };

    try {
      const PluginClass = require("../main.js");
      const h = PluginClass._helpers;

      // 1. Zero U+1F338 in defaults/output; pure white gets .tnt-dot-glyph; decorative dot spans ignored by extractCodedPassages
      const mockApp = {
        workspace: {
          on: (ev, cb) => { listeners[ev] = cb; return { ev }; },
          getMostRecentLeaf: () => null,
        },
        plugins: { plugins: {} },
      };
      const plugin = new PluginClass(mockApp, { id: "taxonomy-notetaker", version: "1.9.0" });
      await plugin.onload();

      for (const s of plugin.settings.slots) {
        assert.equal(s.emoji, "●", `Slot ${s.num} default emoji must be crisp ●`);
        assert.ok(!String(s.emoji || "").includes("\u{1F338}"));
      }
      await plugin.saveCurrentAsPalettePreset("My Custom Preset");
      const codebookMd = plugin.exportTaxonomyCodebookMarkdown();
      assert.ok(!codebookMd.includes("\u{1F338}"), "Codebook MD must never emit U+1F338");
      assert.ok(codebookMd.includes('<span style="color: #E56EEE;">●</span>'), "Slot 7 must emit exact-hex circular dot");
      assert.ok(codebookMd.includes('class="tnt-dot-glyph"'), "Pure White slot 9 must include .tnt-dot-glyph class");
      assert.ok(codebookMd.includes('"activePreset": "custom_my_custom_preset"'), "Codebook JSON must carry activePreset");
      assert.ok(codebookMd.includes('"My Custom Preset"'), "Codebook JSON must carry custom presets");

      // Decorative dot spans inside tables/callouts must NOT be extracted as coded passages
      const extracted = h.extractCodedPassages(
        '| `7` | <span style="color: #E56EEE;">●</span> **Bright Magenta** | Gaps |\nReal passage: <mark class="hl-magenta">Future work needed.</mark>',
        plugin.settings.slots,
        plugin.settings.softSlot
      );
      assert.equal(extracted.length, 1, "Decorative dot span must be ignored by extractCodedPassages");
      assert.equal(extracted[0].text, "Future work needed.");

      // 2. Backwards-compatible import of legacy U+1F338 Codebook upgrades cleanly
      const legacyCodebook = [
        "| Key | Color | Meaning |",
        "| :---: | :--- | :--- |",
        "| `Alt+7` | \u{1F338} **Bright Magenta** (`#E56EEE`) | Legacy Knowledge Gaps |",
      ].join("\n");
      const parsedLegacy = h.parseSharedTaxonomyInput(legacyCodebook);
      assert.ok(parsedLegacy && parsedLegacy.payload && parsedLegacy.payload.slots && parsedLegacy.payload.slots["7"]);
      assert.equal(parsedLegacy.payload.slots["7"].hex, "#E56EEE");
      assert.equal(parsedLegacy.payload.slots["7"].label, "Legacy Knowledge Gaps");

      // 3. Built-in Multi-Profile Palette Presets
      const allPresets = plugin.getAllPalettePresets();
      assert.ok(allPresets["full-9"] && allPresets["minimal-4"] && allPresets["qualitative"] && allPresets["peer-review"], "All 4 built-in presets must exist");
      assert.equal(await plugin.loadPalettePreset("minimal-4"), true);
      const enabledNums = plugin.settings.slots.filter((s) => s.enabled !== false).map((s) => s.num);
      assert.equal(enabledNums.length, 4, "Minimal 4-Slot preset should enable exactly 4 slots");

      // 4. Human-in-the-Loop Zing Span Controls (Promote / Re-Slot / Dismiss)
      const aiDoc = 'Intro <mark class="hl-yellow" data-tnt-ai="1" title="[AI] Yellow: Core claim">calibrated trust</mark> outro.';
      const foundByOffset = h.findAiSpanAtOffset(aiDoc, aiDoc.indexOf("calibrated") + 2);
      assert.ok(foundByOffset, "findAiSpanAtOffset must locate AI span at cursor");
      assert.equal(foundByOffset.inner, "calibrated trust");

      const foundByText = h.findAiSpanByInnerText(aiDoc, "calibrated trust");
      assert.ok(foundByText && foundByText.start === foundByOffset.start);

      const promoted = h.promoteAiSpanInText(aiDoc, foundByOffset);
      assert.ok(!promoted.includes("data-tnt-ai"), "Promote must strip data-tnt-ai marker");
      assert.ok(!promoted.includes('title="[AI]'), "Promote must strip AI tooltip");
      assert.ok(promoted.includes('<mark class="hl-yellow">calibrated trust</mark>'), "Promote must preserve highlight & text");

      const greenSlot = plugin.settings.slots.find((s) => s.num === "4");
      const reslotted = h.reslotAiSpanInText(aiDoc, foundByOffset, greenSlot);
      assert.ok(reslotted.includes('class="hl-green"'), "Re-Slot must update highlight class to target slot");
      assert.ok(reslotted.includes("calibrated trust") && reslotted.includes('data-tnt-ai="1"'));

      const dismissed = h.dismissAiSpanInText(aiDoc, foundByOffset);
      assert.equal(dismissed, "Intro calibrated trust outro.", "Dismiss must unwrap span cleanly preserving exact text");

      // 4b. v1.11.1 Layered nested <mark>...<u ...>...</u></mark> Re-Slot, Promote, Dismiss & Manual Highlight lookup
      const layeredDoc =
        'Before <mark class="hl-green" data-tnt-ai="1" title="[AI] Empirical Effects: key">Provenance produced a <u style="text-decoration-color: #5FB236" data-tnt-ai="1">robust main effect</u></mark> after.';
      const outerFromInnerText = h.findAiSpanByInnerText(layeredDoc, "robust main effect");
      assert.ok(outerFromInnerText && outerFromInnerText.tag === "mark", "Must resolve outermost <mark> even when hovering inner <u>");
      const slot3 = plugin.settings.slots.find((s) => s.num === "3");
      const layeredReslot = h.reslotAiSpanInText(layeredDoc, outerFromInnerText, slot3, { backgroundAlpha: "80" });
      assert.ok(layeredReslot.includes(`class="${slot3.mark}"`), "Outer <mark> must switch to slot 3 mark class");
      assert.ok(
        layeredReslot.toLowerCase().includes(slot3.hex.toLowerCase()),
        "Inner <u> underline must also switch to slot 3 hex (never left green)"
      );
      assert.ok(!layeredReslot.includes("#5FB236"), "Old green hex must be fully replaced across nested layers");

      const layeredPromoted = h.promoteAiSpanInText(layeredDoc, outerFromInnerText);
      assert.ok(!layeredPromoted.includes("data-tnt-ai"), "Promote must strip data-tnt-ai from both outer <mark> and inner <u>");
      const manualFound = h.findHighlightSpanByInnerText(layeredPromoted, "Provenance produced a robust main effect");
      assert.ok(manualFound && manualFound.isAi === false, "Promoted manual highlight must remain discoverable for hover Clear/Re-Slot");

      const layeredDismissed = h.dismissAiSpanInText(layeredDoc, outerFromInnerText);
      assert.equal(
        layeredDismissed,
        "Before Provenance produced a robust main effect after.",
        "Dismiss must cleanly unwrap both outer <mark> and inner <u> back to plain text"
      );

      // 5. Sticky Format Painter command registered
      assert.ok(
        plugin._commands.some((c) => c.id === "taxonomy-sticky-format-painter"),
        "Sticky Format Painter command must be registered"
      );

      // 6. v1.10.0 Suite Health Strip, 60-Second Live Playground & 5x Sparkle / Alt+Shift+E Atelier Unlock
      assert.ok(plugin._commands.some((c) => c.id === "taxonomy-open-live-playground"));
      assert.ok(plugin._commands.some((c) => c.id === "taxonomy-unlock-atelier-epoche"));
      const suite = plugin.getSuiteHealthStatus();
      assert.equal(suite.companions.length, 4);
      assert.equal(suite.companions.find((c) => c.id === "notetaker").active, true);

      const sampleMd = plugin.buildPlaygroundMarkdown();
      assert.ok(sampleMd.includes("sandbox2026microclimate") && sampleMd.includes("Alt+Shift+E"));
      const samplePassages = h.extractCodedPassages(sampleMd, plugin.settings.slots, plugin.settings.softSlot);
      assert.equal(samplePassages.length, 4, "Pre-coded Section 3 must yield 4 extractable passages immediately");

      assert.equal(plugin.isAtelierUnlocked(), false);
      for (let i = 0; i < 4; i++) assert.equal(plugin.recordSparkleClick(null), false);
      assert.equal(plugin.recordSparkleClick(null), true, "5th rapid sparkle click must unlock Atelier themes");
      assert.equal(plugin.isAtelierUnlocked(), true);

      // 7. v1.12.0: Registry registration, AI-tag unwrap, multi-line passages, decorative dot guard, getSettingDefinitions
      assert.ok(globalThis.window.__researcherSuiteRegistry?.getPlugin("taxonomy-notetaker"), "Registers on __researcherSuiteRegistry");
      assert.ok(Array.isArray(plugin._settingTab?.getSettingDefinitions?.()) || typeof plugin.registerWithSuiteRegistry === "function");
      assert.equal(h.stripTextColorOnly('<span style="color: #FFD400" data-tnt-ai="1" title="[AI] key">hello world</span>'), "hello world");
      assert.equal(h.stripTextColorOnly('<span style="background-color: #FFD40080" data-tnt-ai="1">keep bg</span>'), '<span style="background-color: #FFD40080" data-tnt-ai="1">keep bg</span>');
      assert.equal(h.stripUnderlineColorOnly('<u style="text-decoration-color: #2EA8E5" data-tnt-ai="1">term</u>'), "term");
      const mlMd = 'Before <mark class="hl-green">First line\nsecond line</mark> after.';
      const mlPassages = h.extractCodedPassages(mlMd, plugin.settings.slots, plugin.settings.softSlot);
      assert.equal(mlPassages.length, 1, "Multi-line <mark> must be captured");
      assert.ok(mlPassages[0].text.includes("First line second line"));
      const dotOnly = h.scanTaxonomySpansInText('<span style="color: #5FB236;">●</span> <mark class="hl-green">Real coded passage</mark>');
      assert.equal(dotOnly.length, 1, "Decorative ● dot must be ignored by scanTaxonomySpansInText");

      plugin.onunload();
      assert.equal(globalThis.window.__researcherSuiteRegistry?.getPlugin("taxonomy-notetaker"), null, "Unregisters cleanly on onunload");
      delete globalThis.__ASSTROLE_ATELIER_UNLOCKED__;
    } finally {
      Module._load = origLoad;
      delete globalThis.document;
      delete globalThis.window;
    }
  });
});
