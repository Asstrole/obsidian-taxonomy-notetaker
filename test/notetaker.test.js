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
  return {
    Plugin,
    Notice,
    Modal,
    PluginSettingTab,
    Setting,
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
      assert.ok(boxesMd.includes("> [!tnt-4] 🟢 Green"));
      assert.ok(boxesMd.includes("> [!tnt-5] 🔵 Blue"));
      assert.ok(boxesMd.includes("zotero://open-pdf/library/items/PDF00001?page=14&annotation=ANN00001"));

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
});
