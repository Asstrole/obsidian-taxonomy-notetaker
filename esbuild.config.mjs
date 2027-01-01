const AA_GUIDE_SLICE_DEFINES = {
  __AA_STRIP_GUIDE_ZOTERO_DESK__: '"1"',
  __AA_STRIP_GUIDE_TEMPLATE_STUDIO__: '"1"',
  __AA_STRIP_GUIDE_LIBRARY_SENTINEL__: '"1"',
  __AA_STRIP_GUIDE_QUALITATIVE_STUDIO__: '"1"',
  __AA_STRIP_GUIDE_RESEARCH_RADAR__: '"1"',
  __AA_STRIP_GUIDE_TAXONOMY_CONSTELLATION__: '"1"',
  __AA_STRIP_GUIDE_SYNTHESIS_MATRIX__: '"1"',
  __AA_STRIP_GUIDE_EVIDENCE_LOOM__: '"1"',
  __AA_STRIP_GUIDE_CITATION_PROVENANCE__: '"1"',
  __AA_STRIP_GUIDE_ATELIER_ORGANON__: '"1"',
  __AA_STRIP_GUIDE_BLUEPRINT_STUDIO__: '"1"',
  __AA_STRIP_GUIDE_VAULT_FLEET_SYNC__: '"1"',
};
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import esbuild from "esbuild";

const CORE_PATH = "src/core/notetaker-core.js";
const PIPE_CORE_PATH = "src/core/pipeline-guide-core.js";
const PIPE_UI_PATH = "src/ui/pipeline-guide-ui.js";
const MAIN_SRC = "src/main.js";
const OUT_MAIN = "main.js";

execFileSync(process.execPath, ["--check", CORE_PATH], { stdio: "inherit" });
execFileSync(process.execPath, ["--check", PIPE_CORE_PATH], { stdio: "inherit" });
execFileSync(process.execPath, ["--check", PIPE_UI_PATH], { stdio: "inherit" });
execFileSync(process.execPath, ["--check", MAIN_SRC], { stdio: "inherit" });

const coreSrc = fs.readFileSync(CORE_PATH, "utf8");
const pipeCoreSrc = fs.readFileSync(PIPE_CORE_PATH, "utf8");
const pipeUiSrc = fs
  .readFileSync(PIPE_UI_PATH, "utf8")
  .replace(/:\s*require\(["']\.\.\/core\/pipeline-guide-core\.js["']\)/g, ": null");
const mainSrc = fs
  .readFileSync(MAIN_SRC, "utf8")
  .replace(/:\s*require\(["']\.\/ui\/pipeline-guide-ui\.js["']\)/g, ": null");

const banner = [
  "/* Bundled with src/core/notetaker-core.js + pipeline-guide modules via esbuild.config.mjs */",
  "var __TNT_CORE__ = (function () {",
  "  var module = { exports: {} };",
  "  var exports = module.exports;",
  coreSrc,
  "  return module.exports;",
  "})();",
  "var AporiaPipelineGuideCore = (function () {",
  "  var module = { exports: {} };",
  "  var exports = module.exports;",
  pipeCoreSrc,
  "  return module.exports;",
  "})();",
  "var AporiaPipelineGuideUI = (function () {",
  "  var module = { exports: {} };",
  "  var exports = module.exports;",
  pipeUiSrc,
  "  return module.exports;",
  "})();",
  "",
].join("\n");

// Keep leading license/comment cleanly above or prepend bundle right after "use strict";
const useStrictIdx = mainSrc.indexOf('"use strict";');
const bundled =
  useStrictIdx !== -1
    ? mainSrc.slice(0, useStrictIdx + '"use strict";'.length) + "\n\n" + banner + mainSrc.slice(useStrictIdx + '"use strict";'.length)
    : banner + mainSrc;

const minified = esbuild.transformSync(bundled, {
  define: AA_GUIDE_SLICE_DEFINES,
  loader: "js",
  target: "es2020",
  minify: true,
  keepNames: true,
  banner: "/* Taxonomy Note-Taker for Obsidian (MIT) — bundled build */",
}).code;

fs.writeFileSync(OUT_MAIN, minified, "utf8");
execFileSync(process.execPath, ["--check", OUT_MAIN], { stdio: "inherit" });
console.log(`[build] Bundled, minified & verified ${CORE_PATH} + ${MAIN_SRC} -> ${OUT_MAIN} (${minified.length} bytes)`);
