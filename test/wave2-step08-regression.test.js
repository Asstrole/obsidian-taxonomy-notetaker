"use strict";
const fs = require("node:fs");
const path = require("node:path");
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

  it("routes floating (.tnt-aa-float-orb), edge-rail (.tnt-rail-aa-orb), and header (.tnt-aa-mark) Atelier orbs to unified Suite & Active Study menu", () => {
    const uiSrc = fs.readFileSync(path.join(__dirname, "..", "src", "ui", "pipeline-guide-ui.js"), "utf8");
    assert.ok(uiSrc.includes('".tnt-aa-float-orb"'), "APORIA_UNIFIED_ORB_SELECTOR must include .tnt-aa-float-orb");
    assert.ok(uiSrc.includes('".tnt-rail-aa-orb"'), "APORIA_UNIFIED_ORB_SELECTOR must include .tnt-rail-aa-orb");

    const mainSrc = fs.readFileSync(path.join(__dirname, "..", "src", "main.js"), "utf8");
    assert.ok(mainSrc.includes("handleAporiaOrbActivation,"), "src/main.js must import handleAporiaOrbActivation");
    const matches = mainSrc.match(/handleAporiaOrbActivation\s*\(/g) || [];
    assert.equal(matches.length, 3, "src/main.js must invoke handleAporiaOrbActivation across mark, float orb, and rail orb");
    assert.ok(
      mainSrc.includes("Click for L0 → L5 Suite & Active Study menu · Shift+Click for Command Center"),
      "Note-Taker orbs must expose unified L0 -> L5 Suite & Active Study menu tooltip"
    );
  });
});
