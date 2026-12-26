"use strict";
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const NT = require("../src/core/notetaker-core.js");

describe("Wave 2 Step 08 Regressions — Taxonomy Note-Taker", () => {
  it("B2-W2-FA-11: formatSubcodeChipHtml escapes selected HTML and validates hex color", () => {
    const html = NT.formatSubcodeChipHtml("theory/test", {
      selection: 'a <img src=x onerror=alert(1)> b',
      slot: { num: "custom", hex: "#ff0000;background:url(evil)" },
    });
    assert.equal(html.includes("<img"), false, "raw HTML must be escaped in selection");
    assert.ok(html.includes("&lt;img src=x onerror=alert(1)&gt;"));
    assert.equal(html.includes("url(evil)"), false, "invalid hex must be rejected");
    assert.ok(html.includes("#2ea8e5"), "invalid slot hex falls back cleanly to safe hex");
  });
});
