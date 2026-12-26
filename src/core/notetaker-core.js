/* Taxonomy Note-Taker — Shared Pure-JS Core (notetaker-core.js)
 *
 * Byte-identical shared engine between:
 *   - obsidian-taxonomy-notetaker/src/core/notetaker-core.js
 *   - zotero-taxonomy-notetaker/addon/content/notetaker-core.js
 *
 * Contains:
 *   1. Hierarchical #subcode chip normalization, formatting, parsing & tree builder
 *   2. Dockable vertical edge rail layout helper (floating | rail-left | rail-right)
 *   3. Preview-first Note-Wide / Vault-Wide / Library-Wide Batch Recolor engine
 *   4. Live WCAG 2.1 AA/AAA Contrast Auditor & hue-preserving 1-click auto-fix
 *
 * Pure JS: zero DOM dependencies, zero Node built-ins, zero regex lookbehinds,
 * cross-realm safe (no instanceof Map/Set/Array/Uint8Array traps).
 * License: MIT
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (typeof globalThis !== "undefined") {
    globalThis.TaxonomyNotetakerCore = api;
  } else if (root && typeof root === "object") {
    root.TaxonomyNotetakerCore = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const CORE_VERSION = "1.0.0";
  const MAX_SUBCODE_DEPTH = 6;
  const MAX_SUBCODE_LEN = 120;

  const LEGACY_MARK_BY_SLOT = {
    1: ["hl-yellow", "hl-slot-1"],
    2: ["hl-orange", "hl-slot-2"],
    3: ["hl-red", "hl-slot-3"],
    4: ["hl-green", "hl-slot-4"],
    5: ["hl-blue", "hl-slot-5"],
    6: ["hl-violet", "hl-purple", "hl-slot-6"],
    7: ["hl-magenta", "hl-pink", "hl-slot-7"],
    8: ["hl-slate", "hl-gray", "hl-grey", "hl-slot-8"],
    9: ["hl-white", "hl-slot-9"],
    soft: ["hl-soft", "hl-slot-soft"],
  };

  function isArrayLike(v) {
    return Array.isArray(v);
  }

  function escapeHtmlText(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function escapeAttr(str) {
    return escapeHtmlText(str).replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function normalizeAlphaHex(raw, fallback = "80") {
    const clean = String(raw == null ? "" : raw)
      .trim()
      .replace(/[^0-9a-f]/gi, "")
      .toLowerCase();
    if (clean.length === 2) return clean;
    if (clean.length === 1) return clean + clean;
    return fallback;
  }

  function normalizeHexColor(raw) {
    const s = String(raw == null ? "" : raw).trim();
    if (!s) return "";
    if (/^#[0-9a-f]{6}$/i.test(s)) return s.toUpperCase();
    if (/^#[0-9a-f]{8}$/i.test(s)) return s.slice(0, 7).toUpperCase();
    if (/^#[0-9a-f]{3}$/i.test(s)) {
      const r = s[1];
      const g = s[2];
      const b = s[3];
      return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
    }
    if (/^#[0-9a-f]{4}$/i.test(s)) {
      const r = s[1];
      const g = s[2];
      const b = s[3];
      return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
    }
    const rgbMatch = /^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*[0-9.]+)?\s*\)$/i.exec(s);
    if (rgbMatch) {
      return rgbToHex(Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3]));
    }
    return "";
  }

  function hexToRgb(hex) {
    const norm = normalizeHexColor(hex);
    if (!norm) return null;
    return {
      r: parseInt(norm.slice(1, 3), 16),
      g: parseInt(norm.slice(3, 5), 16),
      b: parseInt(norm.slice(5, 7), 16),
    };
  }

  function rgbToHex(r, g, b) {
    const clamp = (n) => Math.max(0, Math.min(255, Math.round(Number.isFinite(n) ? n : 0)));
    const hx = (n) => clamp(n).toString(16).padStart(2, "0").toUpperCase();
    return `#${hx(r)}${hx(g)}${hx(b)}`;
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case rn:
          h = (gn - bn) / d + (gn < bn ? 6 : 0);
          break;
        case gn:
          h = (bn - rn) / d + 2;
          break;
        default:
          h = (rn - gn) / d + 4;
          break;
      }
      h /= 6;
    }
    return { h, s, l };
  }

  function hslToRgb(h, s, l) {
    if (s === 0) {
      const v = Math.round(l * 255);
      return { r: v, g: v, b: v };
    }
    const hue2rgb = (p, q, t) => {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    return {
      r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
      g: Math.round(hue2rgb(p, q, h) * 255),
      b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
    };
  }

  // ── 1. Hierarchical #subcode Chip Engine ──────────────────────────────────

  function normalizeSubcodePath(raw) {
    let s = String(raw == null ? "" : raw).trim();
    if (!s) return "";
    s = s.replace(/^#+/, "");
    s = s.replace(/::/g, "/").replace(/\\/g, "/");
    const rawParts = s.split("/");
    const parts = [];
    for (let i = 0; i < rawParts.length; i++) {
      let seg = rawParts[i].trim().replace(/\s+/g, "-");
      seg = seg.replace(/[^\p{L}\p{N}_-]+/gu, "");
      seg = seg.replace(/-{2,}/g, "-").replace(/^[-_]+|[-_]+$/g, "");
      if (!seg) continue;
      parts.push(seg.toLowerCase());
      if (parts.length >= MAX_SUBCODE_DEPTH) break;
    }
    if (!parts.length) return "";
    let joined = parts.join("/");
    if (joined.length > MAX_SUBCODE_LEN) {
      joined = joined.slice(0, MAX_SUBCODE_LEN).replace(/\/+$/g, "").replace(/[-_]+$/g, "");
    }
    // Reject pure hex-looking single segments when accidentally passed as a tag
    if (parts.length === 1 && /^[0-9a-f]{3}$|^[0-9a-f]{6}$|^[0-9a-f]{8}$/i.test(parts[0])) {
      return "";
    }
    return joined;
  }

  function splitSubcodePath(path) {
    const norm = normalizeSubcodePath(path);
    return norm ? norm.split("/") : [];
  }

  function resolveSlotObj(slot) {
    if (!slot || typeof slot !== "object") return null;
    const num = slot.num != null ? String(slot.num).trim() : "";
    const hex = normalizeHexColor(slot.hex) || "#2EA8E5";
    const name = String(slot.name || "").trim();
    const mark = String(slot.mark || (num ? `hl-slot-${num}` : "hl-slot-1")).trim();
    return { num, hex, name, mark };
  }

  function formatSubcodeChipMarkdown(path, opts = {}) {
    const norm = normalizeSubcodePath(path);
    if (!norm) return "";
    const slot = resolveSlotObj(opts.slot);
    const sel = String(opts.selection || "");
    const mode = opts.mode === "chip" ? "chip" : "tag";
    const alpha = normalizeAlphaHex(opts.backgroundAlpha, "24");

    if (mode === "chip") {
      const hex = slot ? slot.hex : "#7C3AED";
      const slotAttr = slot && slot.num ? ` data-tnt-slot="${escapeAttr(slot.num)}"` : "";
      const chip = `<span class="tnt-subcode-chip"${slotAttr} data-tnt-subcode="${escapeAttr(norm)}" style="color: ${hex}; border-color: ${hex.toLowerCase()}99; background-color: ${hex.toLowerCase()}${alpha};">#${norm}</span>`;
      if (sel.trim()) {
        if (slot) {
          return `<mark class="${escapeAttr(slot.mark)}" data-tnt-slot="${escapeAttr(slot.num)}" data-tnt-subcode="${escapeAttr(norm)}">${sel}</mark> ${chip}`;
        }
        return `${sel} ${chip}`;
      }
      return chip;
    }

    // Default "tag": Obsidian-native searchable #parent/child tag + semantic slot mark when text selected
    if (sel.trim()) {
      if (slot) {
        return `<mark class="${escapeAttr(slot.mark)}" data-tnt-slot="${escapeAttr(slot.num)}" data-tnt-subcode="${escapeAttr(norm)}">${sel}</mark> #${norm}`;
      }
      return `<span class="tnt-subcode-chip" data-tnt-subcode="${escapeAttr(norm)}">${sel}</span> #${norm}`;
    }
    return `#${norm}`;
  }

  function formatSubcodeChipHtml(path, opts = {}) {
    const norm = normalizeSubcodePath(path);
    if (!norm) return "";
    const slot = resolveSlotObj(opts.slot);
    const rawHex = slot && typeof slot.hex === "string" ? slot.hex.trim() : "#7C3AED";
    const hex = /^#[0-9a-f]{6}$/i.test(rawHex) ? rawHex : "#7C3AED";
    const alpha = normalizeAlphaHex(opts.backgroundAlpha, "26");
    const sel = String(opts.selection || "");
    const slotAttr = slot && slot.num ? ` data-tnt-slot="${escapeAttr(slot.num)}"` : "";
    const chip = `<span class="tnt-subcode-chip"${slotAttr} data-tnt-subcode="${escapeAttr(norm)}" style="background-color: ${hex.toLowerCase()}${alpha}; color: ${hex}; border: 1px solid ${hex.toLowerCase()}80; border-radius: 999px; padding: 0 6px; font-size: 0.85em; font-weight: 600;">#${escapeHtmlText(norm)}</span>`;
    if (sel.trim()) {
      const hiAlpha = normalizeAlphaHex(opts.highlightAlpha, "80");
      return `<span style="background-color: ${hex.toLowerCase()}${hiAlpha};"${slotAttr} data-tnt-subcode="${escapeAttr(norm)}">${escapeHtmlText(sel)}</span> ${chip}`;
    }
    return chip;
  }

  // Linear scanner for YAML frontmatter, fenced code blocks, and inline code spans (zero lookbehinds)
  function findProtectedMarkdownRanges(text) {
    const s = String(text == null ? "" : text);
    const ranges = [];
    const len = s.length;
    let i = 0;

    // 1. YAML frontmatter at index 0 (with optional UTF-8 BOM)
    const fmOffset = s.charCodeAt(0) === 0xfeff ? 1 : 0;
    const fmMatch = /^---[ \t]*\r?\n(?:[\s\S]*?\r?\n)?---[ \t]*(?:\r?\n|$)/.exec(fmOffset ? s.slice(1) : s);
    if (fmMatch) {
      const end = fmOffset + fmMatch[0].length;
      ranges.push({ start: 0, end, kind: "frontmatter" });
      i = end;
    }

    while (i < len) {
      const atLineStart = i === 0 || s[i - 1] === "\n";
      if (atLineStart && (s.startsWith("```", i) || s.startsWith("~~~", i))) {
        const ch = s[i];
        let fenceLen = 0;
        while (i + fenceLen < len && s[i + fenceLen] === ch) fenceLen++;
        const fenceStr = ch.repeat(fenceLen);
        const nl = s.indexOf("\n", i + fenceLen);
        let searchPos = nl === -1 ? len : nl + 1;
        let closeEnd = len;
        while (searchPos < len) {
          if (s.startsWith(fenceStr, searchPos)) {
            const closeNl = s.indexOf("\n", searchPos + fenceLen);
            closeEnd = closeNl === -1 ? len : closeNl + 1;
            break;
          }
          const nextNl = s.indexOf("\n", searchPos);
          searchPos = nextNl === -1 ? len : nextNl + 1;
        }
        ranges.push({ start: i, end: closeEnd, kind: "fence" });
        i = closeEnd;
        continue;
      }

      if (s[i] === "`") {
        let tickLen = 0;
        while (i + tickLen < len && s[i + tickLen] === "`") tickLen++;
        const tickStr = "`".repeat(tickLen);
        let j = i + tickLen;
        let found = -1;
        while (j < len) {
          if (s[j] === "\n" && tickLen === 1) break;
          if (s.startsWith(tickStr, j)) {
            found = j + tickLen;
            break;
          }
          j++;
        }
        if (found !== -1) {
          ranges.push({ start: i, end: found, kind: "code" });
          i = found;
          continue;
        }
        i += tickLen;
        continue;
      }

      i++;
    }
    return ranges;
  }

  function isIndexProtected(idx, ranges) {
    for (let i = 0; i < ranges.length; i++) {
      const r = ranges[i];
      if (idx >= r.start && idx < r.end) return true;
      if (r.start > idx) break;
    }
    return false;
  }

  function maskProtectedRanges(text) {
    const s = String(text == null ? "" : text);
    const ranges = findProtectedMarkdownRanges(s);
    if (!ranges.length) return s;
    const out = [];
    let cursor = 0;
    for (let i = 0; i < ranges.length; i++) {
      const r = ranges[i];
      if (r.start > cursor) out.push(s.slice(cursor, r.start));
      out.push(" ".repeat(r.end - r.start));
      cursor = r.end;
    }
    if (cursor < s.length) out.push(s.slice(cursor));
    return out.join("");
  }

  function stripSimpleTags(html) {
    return String(html || "").replace(/<[^>]*>/g, "");
  }

  function extractSubcodeChipsFromText(text, opts = {}) {
    const includeBareNestedTags = opts.includeBareNestedTags !== false;
    const isHtmlOnly = Boolean(opts.isHtmlOnly);
    const source = isHtmlOnly ? String(text == null ? "" : text) : maskProtectedRanges(text);
    const results = [];
    const attrRanges = [];

    // 1. Explicit data-tnt-subcode or data-subcode attributes
    const attrRe = /<(mark|span|u)\b([^>]*\bdata-(?:tnt-)?subcode=["']([^"']+)["'][^>]*)>([\s\S]*?)<\/\1>/gi;
    let m;
    while ((m = attrRe.exec(source)) !== null) {
      const attrs = m[2] || "";
      const norm = normalizeSubcodePath(m[3]);
      if (!norm) continue;
      const slotM = /\bdata-(?:tnt-)?slot=["']([^"']+)["']/i.exec(attrs);
      const snippet = stripSimpleTags(m[4]).replace(/^#/, "").trim().slice(0, 120);
      results.push({
        path: norm,
        segments: norm.split("/"),
        slotNum: slotM ? slotM[1] : "",
        source: "attr",
        snippet,
        index: m.index,
      });
      attrRanges.push({ path: norm, start: m.index, end: m.index + m[0].length });
    }

    // 2. Native nested hierarchical #parent/child tags (zero lookbehinds; skips URLs, single words, hex colors)
    if (includeBareNestedTags) {
      const noHtmlTags = source.replace(/<[^>]*>/g, (tok) => " ".repeat(tok.length));
      // Blank out markdown URLs like (https://example.com/#a/b) or http://.../#a/b
      const noUrls = noHtmlTags.replace(/https?:\/\/[^\s)>"']+/gi, (tok) => " ".repeat(tok.length));
      const tagRe = /(^|[\s(>\[{,;])#([\p{L}][\p{L}\p{N}_-]*(?:\/[\p{L}\p{N}_-]+)+)/gu;
      while ((m = tagRe.exec(noUrls)) !== null) {
        const prefixLen = (m[1] || "").length;
        const idx = m.index + prefixLen;
        const norm = normalizeSubcodePath(m[2]);
        if (!norm || norm.indexOf("/") === -1) continue;
        // Skip duplicate inside or immediately following an explicit data-tnt-subcode mark/chip
        let dup = false;
        for (let rIdx = 0; rIdx < attrRanges.length; rIdx++) {
          const ar = attrRanges[rIdx];
          if (ar.path === norm && idx >= ar.start && idx <= ar.end + 6) {
            dup = true;
            break;
          }
        }
        if (dup) continue;
        results.push({
          path: norm,
          segments: norm.split("/"),
          slotNum: "",
          source: "tag",
          snippet: `#${norm}`,
          index: idx,
        });
      }
    }

    results.sort((a, b) => a.index - b.index);
    return results.map(({ path, segments, slotNum, source: src, snippet }) => ({
      path,
      segments,
      slotNum,
      source: src,
      snippet,
    }));
  }

  function buildSubcodeHierarchyTree(entries = []) {
    const nodeMap = Object.create(null);
    const rootChildren = [];
    let totalChips = 0;
    const uniqueSet = new Set();

    function ensureNode(segments) {
      let parentChildren = rootChildren;
      let acc = "";
      let node = null;
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        acc = acc ? `${acc}/${seg}` : seg;
        node = nodeMap[acc];
        if (!node) {
          node = {
            name: seg,
            path: acc,
            directCount: 0,
            totalCount: 0,
            slotNums: [],
            children: [],
          };
          nodeMap[acc] = node;
          parentChildren.push(node);
        }
        parentChildren = node.children;
      }
      return node;
    }

    const list = isArrayLike(entries) ? entries : [];
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      const rawPath = typeof e === "string" ? e : e && e.path;
      const norm = normalizeSubcodePath(rawPath);
      if (!norm) continue;
      const count = typeof e === "object" && e && Number.isFinite(e.count) && e.count > 0 ? e.count : 1;
      const slotNum = typeof e === "object" && e && e.slotNum != null ? String(e.slotNum).trim() : "";
      const segs = norm.split("/");
      totalChips += count;
      uniqueSet.add(norm);

      for (let depth = 1; depth <= segs.length; depth++) {
        const subNode = ensureNode(segs.slice(0, depth));
        subNode.totalCount += count;
        if (depth === segs.length) {
          subNode.directCount += count;
        }
        if (slotNum && subNode.slotNums.indexOf(slotNum) === -1) {
          subNode.slotNums.push(slotNum);
        }
      }
    }

    function sortNodes(nodes) {
      nodes.sort((a, b) => b.totalCount - a.totalCount || a.name.localeCompare(b.name));
      for (let i = 0; i < nodes.length; i++) {
        sortNodes(nodes[i].children);
      }
    }
    sortNodes(rootChildren);

    return {
      totalChips,
      uniquePaths: uniqueSet.size,
      roots: rootChildren,
    };
  }

  function suggestSubcodeRootsFromSlots(slots = []) {
    const out = [];
    const seen = new Set();
    const list = isArrayLike(slots)
      ? slots
      : slots && typeof slots === "object"
      ? Object.keys(slots).map((k) => Object.assign({ num: k }, slots[k]))
      : [];
    for (let i = 0; i < list.length; i++) {
      const sl = list[i];
      if (!sl || sl.enabled === false) continue;
      const num = String(sl.num || "").trim();
      if (num === "soft") continue;
      const rawName = String(sl.name || `slot-${num}`).trim();
      const rootSlug = normalizeSubcodePath(rawName.split(/[&,/+]+/)[0] || rawName);
      if (!rootSlug || seen.has(rootSlug)) continue;
      seen.add(rootSlug);
      out.push({
        slotNum: num,
        hex: normalizeHexColor(sl.hex) || "#2EA8E5",
        name: rawName,
        rootSlug,
        starterPath: `${rootSlug}/key`,
      });
    }
    return out;
  }

  // ── 2. Dockable Vertical Edge Rail Layout Helper ──────────────────────────

  function normalizeDockMode(mode) {
    if (mode === "rail-left" || mode === "rail-right") return mode;
    return "floating";
  }

  function computeEdgeRailLayout(settings = {}, opts = {}) {
    const s = settings || {};
    const dockMode = normalizeDockMode(s.paletteDockMode || s.dockMode);
    const isDocked = dockMode !== "floating";
    const side = dockMode === "rail-left" ? "left" : dockMode === "rail-right" ? "right" : null;
    const collapsed = Boolean(opts.collapsed != null ? opts.collapsed : s.railCollapsed);

    const enabledModes = [];
    if (s.showModeText !== false) enabledModes.push("text");
    if (s.showModeHighlight !== false) enabledModes.push("highlight");
    if (s.showModeUnderline !== false) enabledModes.push("underline");
    const rawMode = s.floatingBarMode === "highlight" || s.floatingBarMode === "underline" || s.floatingBarMode === "bg"
      ? (s.floatingBarMode === "bg" ? "highlight" : s.floatingBarMode)
      : "text";
    const effectiveMode = enabledModes.length === 0 ? null : enabledModes.includes(rawMode) ? rawMode : enabledModes[0];

    const slotList = isArrayLike(s.slots)
      ? s.slots
      : s.slots && typeof s.slots === "object"
      ? Object.keys(s.slots).filter((k) => k !== "soft").map((k) => Object.assign({ num: k }, s.slots[k]))
      : [];
    const visibleSlots = effectiveMode ? slotList.filter((sl) => sl && sl.enabled !== false) : [];
    const showSoftSwatch = effectiveMode === "text" && (!s.softSlot || s.softSlot.enabled !== false);

    const tools = [];
    if (s.showFormatMenu !== false) tools.push("format");
    if (s.showHeadwordButton !== false && s.includeHeadword !== false) tools.push("headword");
    if (s.showSubcodeButton !== false) tools.push("subcode");
    if (s.showClearButton !== false) tools.push("clear");
    if (s.showCardButton !== false) tools.push("card");
    if (s.showPronounce !== false) tools.push("pronounce");
    if (isDocked) {
      tools.push("recolor");
      tools.push("contrast");
    }

    return {
      dockMode,
      isDocked,
      side,
      orientation: isDocked ? "vertical" : "horizontal",
      collapsed,
      railWidthPx: collapsed ? 22 : 42,
      enabledModes,
      effectiveMode,
      showModeSwitcher: enabledModes.length >= 2,
      visibleSlots,
      showSoftSwatch,
      tools,
    };
  }

  // ── 3. Preview-First Batch Recolor Engine ─────────────────────────────────

  function parseStyleDecls(styleValue) {
    const decls = [];
    const parts = String(styleValue || "").split(";");
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const colon = p.indexOf(":");
      if (colon === -1) continue;
      const prop = p.slice(0, colon).trim().toLowerCase();
      const val = p.slice(colon + 1).trim();
      if (prop) decls.push({ prop, val });
    }
    return decls;
  }

  function serializeStyleDecls(decls) {
    return decls.map((d) => `${d.prop}: ${d.val}`).join("; ");
  }

  const _getAttrReCache = new Map();
  const _setAttrReCache = new Map();

  function getAttrValue(attrs, attrName) {
    let re = _getAttrReCache.get(attrName);
    if (!re) {
      re = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i");
      _getAttrReCache.set(attrName, re);
    }
    const m = re.exec(String(attrs || ""));
    return m ? (m[1] !== undefined ? m[1] : m[2]) : null;
  }

  function setAttrValue(attrs, attrName, newVal) {
    let re = _setAttrReCache.get(attrName);
    if (!re) {
      re = new RegExp(`(\\b${attrName}\\s*=\\s*)(?:"[^"]*"|'[^']*')`, "i");
      _setAttrReCache.set(attrName, re);
    }
    const s = String(attrs || "");
    const esc = escapeAttr(newVal);
    if (re.test(s)) {
      return s.replace(re, `$1"${esc}"`);
    }
    return `${s} ${attrName}="${esc}"`;
  }

  function extractHexAlphaFromCss(val) {
    const s = String(val || "").trim();
    const m8 = /^#[0-9a-f]{6}([0-9a-f]{2})$/i.exec(s);
    if (m8) return m8[1].toLowerCase();
    const m4 = /^#[0-9a-f]{3}([0-9a-f])$/i.exec(s);
    if (m4) return (m4[1] + m4[1]).toLowerCase();
    return "";
  }

  function applyBatchRecolorToText(text, opts = {}) {
    const src = String(text == null ? "" : text);
    const mode = opts.mode === "strip" ? "strip" : "recolor";
    const includeAi = opts.includeAi !== false;
    const isHtmlOnly = Boolean(opts.isHtmlOnly);
    const targets = Object.assign(
      { text: true, highlight: true, underline: true, subcode: true },
      opts.targets && typeof opts.targets === "object" ? opts.targets : {}
    );
    const fromHex = normalizeHexColor(opts.fromHex);
    const fromSlotNum = opts.fromSlotNum != null && String(opts.fromSlotNum).trim() !== "" ? String(opts.fromSlotNum).trim() : "";
    const fromClasses = new Set();
    if (isArrayLike(opts.fromMarkClasses)) {
      for (let i = 0; i < opts.fromMarkClasses.length; i++) {
        const c = String(opts.fromMarkClasses[i] || "").trim().toLowerCase();
        if (c) fromClasses.add(c);
      }
    }
    if (fromSlotNum && LEGACY_MARK_BY_SLOT[fromSlotNum]) {
      for (let i = 0; i < LEGACY_MARK_BY_SLOT[fromSlotNum].length; i++) {
        fromClasses.add(LEGACY_MARK_BY_SLOT[fromSlotNum][i]);
      }
    }
    if (fromSlotNum) fromClasses.add(`hl-slot-${fromSlotNum}`);

    const toSlotResolved = opts.toSlot
      ? resolveSlotObj(opts.toSlot)
      : opts.toHex
      ? resolveSlotObj({ hex: opts.toHex, num: opts.toSlotNum || "", name: opts.toSlotName || "", mark: opts.toMark || "" })
      : null;
    const bgAlpha = normalizeAlphaHex(opts.backgroundAlpha, "80");

    const byTarget = { text: 0, highlight: 0, underline: 0, subcode: 0 };
    const samples = [];

    if (!fromHex && !fromSlotNum && fromClasses.size === 0) {
      return { text: src, changed: false, changes: 0, byTarget, samples };
    }
    if (mode === "recolor" && !toSlotResolved) {
      return { text: src, changed: false, changes: 0, byTarget, samples };
    }

    const protectedRanges = isHtmlOnly ? [] : findProtectedMarkdownRanges(src);
    const tokenRe = /<(\/?)(mark|span|u)\b([^>]*)>/gi;
    const edits = [];
    const stack = [];
    let m;

    const hexMatches = (cssVal) => {
      if (!fromHex) return false;
      return normalizeHexColor(cssVal) === fromHex;
    };

    const classMatches = (clsStr) => {
      if (!clsStr || fromClasses.size === 0) return false;
      const parts = clsStr.toLowerCase().split(/\s+/);
      for (let i = 0; i < parts.length; i++) {
        if (fromClasses.has(parts[i])) return true;
      }
      return false;
    };

    while ((m = tokenRe.exec(src)) !== null) {
      if (protectedRanges.length && isIndexProtected(m.index, protectedRanges)) continue;
      const isClose = m[1] === "/";
      const tag = m[2].toLowerCase();
      const attrs = m[3] || "";
      if (!isClose) {
        stack.push({ tag, attrs, start: m.index, openEnd: m.index + m[0].length, rawOpen: m[0] });
        continue;
      }
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag !== tag) continue;
        const open = stack.splice(i, 1)[0];
        if (!includeAi && /\bdata-tnt-ai=["']1["']/i.test(open.attrs)) break;

        const cls = getAttrValue(open.attrs, "class") || "";
        const styleStr = getAttrValue(open.attrs, "style") || "";
        const slotAttr = getAttrValue(open.attrs, "data-tnt-slot") || getAttrValue(open.attrs, "data-slot") || "";
        const ulAttr = getAttrValue(open.attrs, "data-tzs-ul-color") || "";
        const isSubcode =
          /\btnt-subcode-chip\b/i.test(cls) ||
          getAttrValue(open.attrs, "data-tnt-subcode") !== null ||
          getAttrValue(open.attrs, "data-subcode") !== null;
        const decls = parseStyleDecls(styleStr);

        let matchedKind = null;
        let hasColorProp = false;
        let hasBgProp = false;
        let hasUlProp = false;

        for (let j = 0; j < decls.length; j++) {
          const d = decls[j];
          if (d.prop === "background-color" || d.prop === "background") {
            if (hexMatches(d.val)) hasBgProp = true;
          } else if (d.prop === "color") {
            if (hexMatches(d.val)) hasColorProp = true;
          } else if (d.prop === "text-decoration-color" || d.prop === "border-bottom-color") {
            if (hexMatches(d.val)) hasUlProp = true;
          }
        }
        if (ulAttr && hexMatches(ulAttr)) hasUlProp = true;

        const slotAttrMatches = Boolean(fromSlotNum && slotAttr && String(slotAttr) === fromSlotNum);
        const clsMatched = classMatches(cls);

        if (isSubcode && targets.subcode && (slotAttrMatches || hasBgProp || hasColorProp || clsMatched)) {
          matchedKind = "subcode";
        } else if (tag === "mark" && targets.highlight && (clsMatched || slotAttrMatches || hasBgProp || hasUlProp)) {
          matchedKind = "highlight";
        } else if (tag === "u" && targets.underline && (hasUlProp || slotAttrMatches)) {
          matchedKind = "underline";
        } else if (tag === "span") {
          if (targets.highlight && (hasBgProp || (clsMatched && /background/i.test(styleStr)))) {
            matchedKind = "highlight";
          } else if (targets.underline && (hasUlProp || (ulAttr && slotAttrMatches))) {
            matchedKind = "underline";
          } else if (targets.text && (hasColorProp || (slotAttrMatches && !hasBgProp && !hasUlProp))) {
            matchedKind = "text";
          }
        }

        if (!matchedKind) break;
        const closeStart = m.index;
        const closeEnd = m.index + m[0].length;
        const rawFull = src.slice(open.start, closeEnd);

        if (mode === "strip") {
          edits.push({
            openStart: open.start,
            openEnd: open.openEnd,
            closeStart,
            closeEnd,
            newOpen: "",
            newClose: "",
            kind: matchedKind,
            before: rawFull.slice(0, 120),
            after: stripSimpleTags(src.slice(open.openEnd, closeStart)).slice(0, 120),
          });
        } else {
          let newAttrs = open.attrs;
          const nextHex = toSlotResolved.hex;
          const nextNum = toSlotResolved.num;
          const nextMark = toSlotResolved.mark || (nextNum ? `hl-slot-${nextNum}` : "hl-slot-1");

          if (cls && clsMatched && tag === "mark") {
            const parts = cls.split(/\s+/).map((tok) => (fromClasses.has(tok.toLowerCase()) ? nextMark : tok));
            newAttrs = setAttrValue(newAttrs, "class", parts.join(" "));
          } else if (tag === "mark" && !cls && nextMark) {
            newAttrs = setAttrValue(newAttrs, "class", nextMark);
          }

          if (slotAttr !== null && nextNum) {
            newAttrs = setAttrValue(newAttrs, "data-tnt-slot", nextNum);
          }
          if (ulAttr && hexMatches(ulAttr)) {
            newAttrs = setAttrValue(newAttrs, "data-tzs-ul-color", nextHex);
          }

          let styleMutated = false;
          const nextDecls = decls.map((d) => {
            if (d.prop === "background-color" || d.prop === "background") {
              if (hasBgProp || slotAttrMatches || clsMatched || matchedKind === "subcode") {
                const origAlpha = extractHexAlphaFromCss(d.val);
                const useAlpha = matchedKind === "subcode" ? origAlpha || "26" : origAlpha || bgAlpha;
                styleMutated = true;
                return { prop: d.prop, val: `${nextHex.toLowerCase()}${useAlpha}` };
              }
            } else if (d.prop === "color") {
              if (hasColorProp || matchedKind === "text" || matchedKind === "subcode" || slotAttrMatches) {
                styleMutated = true;
                return { prop: d.prop, val: nextHex };
              }
            } else if (d.prop === "text-decoration-color" || d.prop === "border-bottom-color") {
              if (hasUlProp || slotAttrMatches || clsMatched) {
                styleMutated = true;
                return { prop: d.prop, val: nextHex };
              }
            } else if (d.prop === "border" && matchedKind === "subcode") {
              const borderHexMatch = /#[0-9a-f]{6}([0-9a-f]{2})?/i.exec(d.val);
              if (borderHexMatch) {
                const bAlpha = borderHexMatch[1] ? borderHexMatch[1].toLowerCase() : "80";
                styleMutated = true;
                return { prop: d.prop, val: d.val.replace(/#[0-9a-f]{6,8}/i, `${nextHex.toLowerCase()}${bAlpha}`) };
              }
            } else if (d.prop === "border-color" && matchedKind === "subcode") {
              const origAlpha = extractHexAlphaFromCss(d.val) || "99";
              styleMutated = true;
              return { prop: d.prop, val: `${nextHex.toLowerCase()}${origAlpha}` };
            }
            return d;
          });
          if (styleMutated) {
            newAttrs = setAttrValue(newAttrs, "style", serializeStyleDecls(nextDecls));
          }

          const titleAttr = getAttrValue(newAttrs, "title");
          if (titleAttr && toSlotResolved.name && /^\[AI\]\s*/i.test(titleAttr)) {
            const updatedTitle = titleAttr.replace(/^(\[AI\]\s*)([^:]*)(:.*)?$/i, `$1${toSlotResolved.name}$3`);
            newAttrs = setAttrValue(newAttrs, "title", updatedTitle);
          }

          const newOpen = `<${tag}${newAttrs}>`;
          if (newOpen !== open.rawOpen) {
            edits.push({
              openStart: open.start,
              openEnd: open.openEnd,
              closeStart,
              closeEnd,
              newOpen,
              newClose: `</${tag}>`,
              kind: matchedKind,
              before: open.rawOpen.slice(0, 120),
              after: newOpen.slice(0, 120),
            });
          }
        }
        break;
      }
    }

    if (!edits.length) {
      return { text: src, changed: false, changes: 0, byTarget, samples };
    }

    // Apply non-overlapping splice patches cleanly (handle nested edits safely using offset replacements)
    const ops = [];
    for (let i = 0; i < edits.length; i++) {
      const e = edits[i];
      byTarget[e.kind] = (byTarget[e.kind] || 0) + 1;
      if (samples.length < 5) {
        samples.push({ target: e.kind, before: e.before, after: e.after });
      }
      ops.push({ start: e.openStart, end: e.openEnd, text: e.newOpen });
      if (e.newClose !== `</${src.slice(e.closeStart + 2, e.closeEnd - 1).toLowerCase()}>`) {
        ops.push({ start: e.closeStart, end: e.closeEnd, text: e.newClose });
      }
    }
    ops.sort((a, b) => b.start - a.start || b.end - a.end);

    let out = src;
    for (let i = 0; i < ops.length; i++) {
      const op = ops[i];
      out = out.slice(0, op.start) + op.text + out.slice(op.end);
    }

    const total = edits.length;
    return { text: out, changed: total > 0 && out !== src, changes: total, byTarget, samples };
  }

  function planBatchRecolor(documents = [], opts = {}) {
    const docs = isArrayLike(documents) ? documents : [];
    const byTarget = { text: 0, highlight: 0, underline: 0, subcode: 0 };
    const items = [];
    let totalChanges = 0;

    for (let i = 0; i < docs.length; i++) {
      const doc = docs[i];
      const rawText = doc && (typeof doc.text === "string" ? doc.text : typeof doc.content === "string" ? doc.content : null);
      if (rawText === null) continue;
      const res = applyBatchRecolorToText(rawText, opts);
      if (res.changed) {
        totalChanges += res.changes;
        byTarget.text += res.byTarget.text;
        byTarget.highlight += res.byTarget.highlight;
        byTarget.underline += res.byTarget.underline;
        byTarget.subcode += res.byTarget.subcode;
        items.push({
          id: doc.id != null ? String(doc.id) : doc.path || String(i),
          title: String(doc.title || doc.path || `Document ${i + 1}`),
          path: String(doc.path || ""),
          changes: res.changes,
          byTarget: res.byTarget,
          samples: res.samples,
          nextText: res.text,
          nextContent: res.text,
        });
      }
    }

    return {
      scannedDocs: docs.length,
      matchedDocs: items.length,
      totalChanges,
      byTarget,
      items,
    };
  }

  // ── 4. Live WCAG 2.1 AA/AAA Contrast Auditor Engine ───────────────────────

  function relativeLuminance(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return 0;
    const lin = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
  }

  function contrastRatio(hexA, hexB) {
    const l1 = relativeLuminance(hexA);
    const l2 = relativeLuminance(hexB);
    const hi = Math.max(l1, l2);
    const lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  function blendAlphaHex(fgHex, alphaHexOrFloat, bgHex) {
    const fg = hexToRgb(fgHex);
    const bg = hexToRgb(bgHex);
    if (!fg || !bg) return normalizeHexColor(bgHex) || "#FFFFFF";
    let alpha = 0.5;
    if (typeof alphaHexOrFloat === "number" && Number.isFinite(alphaHexOrFloat)) {
      alpha = Math.max(0, Math.min(1, alphaHexOrFloat));
    } else {
      const clean = normalizeAlphaHex(alphaHexOrFloat, "80");
      alpha = parseInt(clean, 16) / 255;
    }
    return rgbToHex(
      fg.r * alpha + bg.r * (1 - alpha),
      fg.g * alpha + bg.g * (1 - alpha),
      fg.b * alpha + bg.b * (1 - alpha)
    );
  }

  function wcagGrade(ratio, opts = {}) {
    const r = Number(ratio) || 0;
    if (opts && opts.isNonText) {
      if (r >= 4.5) return "AA+";
      if (r >= 3.0) return "AA";
      return "FAIL";
    }
    if (r >= 7.0) return "AAA";
    if (r >= 4.5) return "AA";
    if (r >= 3.0) return "AA-Large";
    return "FAIL";
  }

  function auditSlotContrast(slot, opts = {}) {
    const darkBg = normalizeHexColor(opts.darkBg) || "#1E1E1E";
    const lightBg = normalizeHexColor(opts.lightBg) || "#FFFFFF";
    const darkProse = normalizeHexColor(opts.darkProse) || "#DCDEE4";
    const lightProse = normalizeHexColor(opts.lightProse) || "#1E1E1E";
    const alpha = normalizeAlphaHex(opts.backgroundAlpha, "80");

    const hex = normalizeHexColor(slot && slot.hex) || "#FFD400";
    const num = slot && slot.num != null ? String(slot.num) : "";
    const name = String((slot && slot.name) || (num ? `Slot ${num}` : hex));
    const enabled = !(slot && slot.enabled === false);

    const dTextR = contrastRatio(hex, darkBg);
    const lTextR = contrastRatio(hex, lightBg);
    const dBlend = blendAlphaHex(hex, alpha, darkBg);
    const lBlend = blendAlphaHex(hex, alpha, lightBg);
    const dHiR = contrastRatio(darkProse, dBlend);
    const lHiR = contrastRatio(lightProse, lBlend);
    const dUlR = contrastRatio(hex, darkBg);
    const lUlR = contrastRatio(hex, lightBg);

    return {
      num,
      name,
      hex,
      enabled,
      darkText: { ratio: dTextR, grade: wcagGrade(dTextR), passAA: dTextR >= 4.5, passAAA: dTextR >= 7.0 },
      lightText: { ratio: lTextR, grade: wcagGrade(lTextR), passAA: lTextR >= 4.5, passAAA: lTextR >= 7.0 },
      darkHighlight: { blendedBg: dBlend, ratio: dHiR, grade: wcagGrade(dHiR), passAA: dHiR >= 4.5, passAAA: dHiR >= 7.0 },
      lightHighlight: { blendedBg: lBlend, ratio: lHiR, grade: wcagGrade(lHiR), passAA: lHiR >= 4.5, passAAA: lHiR >= 7.0 },
      darkUnderline: { ratio: dUlR, grade: wcagGrade(dUlR, { isNonText: true }), passAA: dUlR >= 3.0 },
      lightUnderline: { ratio: lUlR, grade: wcagGrade(lUlR, { isNonText: true }), passAA: lUlR >= 3.0 },
    };
  }

  function auditPaletteContrast(slots = [], opts = {}) {
    const list = isArrayLike(slots)
      ? slots
      : slots && typeof slots === "object"
      ? Object.keys(slots).map((k) => Object.assign({ num: k }, slots[k]))
      : [];
    const results = [];
    let enabledCount = 0;
    let darkTextPassAA = 0;
    let lightTextPassAA = 0;
    let darkHighlightPassAA = 0;
    let lightHighlightPassAA = 0;
    let darkFailures = 0;
    let lightFailures = 0;

    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!s) continue;
      const r = auditSlotContrast(s, opts);
      results.push(r);
      if (r.enabled) {
        enabledCount++;
        if (r.darkText.passAA) darkTextPassAA++;
        else darkFailures++;
        if (r.lightText.passAA) lightTextPassAA++;
        else lightFailures++;
        if (r.darkHighlight.passAA) darkHighlightPassAA++;
        if (r.lightHighlight.passAA) lightHighlightPassAA++;
      }
    }

    return {
      slots: results,
      summary: {
        total: results.length,
        enabledCount,
        darkTextPassAA,
        lightTextPassAA,
        darkHighlightPassAA,
        lightHighlightPassAA,
        darkFailures,
        lightFailures,
      },
    };
  }

  function suggestAccessibleHex(hex, bgHex, targetRatio = 4.5) {
    const norm = normalizeHexColor(hex);
    const bg = normalizeHexColor(bgHex) || "#1E1E1E";
    const target = Math.max(1.0, Math.min(21.0, Number(targetRatio) || 4.5));
    if (!norm) return relativeLuminance(bg) > 0.5 ? "#000000" : "#FFFFFF";
    if (contrastRatio(norm, bg) >= target) return norm;

    const rgb = hexToRgb(norm);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    const bgLum = relativeLuminance(bg);
    const lighten = bgLum <= 0.45;
    const goal = target + 0.05;

    // Check extreme end first (guaranteed fallback if saturated hue can't reach target)
    const extremeHex = lighten ? "#FFFFFF" : "#000000";
    const endRgb = hslToRgb(hsl.h, hsl.s, lighten ? 1 : 0);
    const endHex = rgbToHex(endRgb.r, endRgb.g, endRgb.b);
    if (contrastRatio(endHex, bg) < target) {
      return extremeHex;
    }

    let lo = lighten ? hsl.l : 0;
    let hi = lighten ? 1 : hsl.l;
    let best = endHex;

    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      const candRgb = hslToRgb(hsl.h, hsl.s, mid);
      const candHex = rgbToHex(candRgb.r, candRgb.g, candRgb.b);
      const r = contrastRatio(candHex, bg);
      if (r >= goal) {
        best = candHex;
        if (lighten) hi = mid;
        else lo = mid;
      } else {
        if (lighten) lo = mid;
        else hi = mid;
      }
    }

    if (contrastRatio(best, bg) < target) {
      return contrastRatio(endHex, bg) >= target ? endHex : extremeHex;
    }
    return best;
  }

  // ── 2-Way Obsidian Markdown -> Zotero ProseMirror HTML (Keep Colors, XSS-Safe) ──

  const DEFAULT_SLOT_HEX_MAP = {
    "1": "#FFD400",
    "2": "#F19837",
    "3": "#FF6666",
    "4": "#5FB236",
    "5": "#2EA8E5",
    "6": "#9956BE",
    "7": "#E56EEE",
    "8": "#7E8386",
    "9": "#FFFFFF",
  };

  function sanitizeSafeUrl(rawUrl) {
    const u = String(rawUrl || "").trim();
    if (!u) return "";
    if (/^(?:https?:|zotero:|obsidian:|mailto:)/i.test(u)) return u;
    return "";
  }

  function resolveSlotHex(slotNum, slotMap) {
    const key = String(slotNum || "").trim();
    if (slotMap && slotMap[key]) {
      const n = normalizeHexColor(slotMap[key]);
      if (n) return n;
    }
    return DEFAULT_SLOT_HEX_MAP[key] || "#FFD400";
  }

  const LEGACY_CLASS_TO_SLOT = {
    "hl-yellow": "1",
    "hl-orange": "2",
    "hl-red": "3",
    "hl-green": "4",
    "hl-blue": "5",
    "hl-violet": "6",
    "hl-purple": "6",
    "hl-magenta": "7",
    "hl-pink": "7",
    "hl-slate": "8",
    "hl-gray": "8",
    "hl-grey": "8",
    "hl-white": "9",
  };

  function isMarkdownTableSeparatorLine(line) {
    const s = String(line || "").trim();
    if (!s || s.indexOf("-") === -1) return false;
    return /^\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?$/.test(s) || /^\|\s*:?-{2,}:?\s*\|$/.test(s);
  }

  function splitMarkdownTableRow(rowLine) {
    let s = String(rowLine || "").trim();
    if (s.startsWith("|")) s = s.slice(1);
    if (s.endsWith("|")) {
      let bs = 0;
      for (let k = s.length - 2; k >= 0 && s[k] === "\\"; k--) bs++;
      if (bs % 2 === 0) s = s.slice(0, -1);
    }
    const cells = [];
    let cur = "";
    for (let i = 0; i < s.length; i++) {
      if (s[i] === "\\" && i + 1 < s.length && s[i + 1] === "|") {
        cur += "|";
        i++;
      } else if (s[i] === "|") {
        cells.push(cur.trim());
        cur = "";
      } else {
        cur += s[i];
      }
    }
    cells.push(cur.trim());
    return cells;
  }

  function parseBlockquoteDepth(line) {
    const s = String(line || "");
    let idx = 0;
    let depth = 0;
    const len = s.length;
    while (idx < len) {
      while (idx < len && (s[idx] === " " || s[idx] === "\t")) idx++;
      if (idx < len && s[idx] === ">") {
        depth++;
        idx++;
        if (idx < len && s[idx] === " ") idx++;
      } else {
        break;
      }
    }
    return { depth, content: s.slice(idx) };
  }

  function renderNestedBlockquoteLines(bqLines, slotMap, hlAlpha) {
    let html = "";
    let curDepth = 0;
    let hasParagraph = false;
    for (let k = 0; k < bqLines.length; k++) {
      const parsed = parseBlockquoteDepth(bqLines[k]);
      const targetDepth = Math.min(8, Math.max(1, parsed.depth));
      while (curDepth < targetDepth) {
        html += "<blockquote>";
        curDepth++;
      }
      while (curDepth > targetDepth) {
        html += "</blockquote>";
        curDepth--;
      }
      const txt = parsed.content.trim();
      if (txt) {
        html += `<p>${convertInlineMdToZoteroHtml(txt, slotMap, hlAlpha)}</p>`;
        hasParagraph = true;
      }
    }
    while (curDepth > 0) {
      html += "</blockquote>";
      curDepth--;
    }
    return hasParagraph ? html : "";
  }

  function convertObsidianMarkdownToZoteroHtml(mdText, opts = {}) {
    const raw = String(mdText == null ? "" : mdText).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    if (!raw.trim()) return "";
    const slotMap = opts && typeof opts.slotColors === "object" && opts.slotColors ? opts.slotColors : {};
    const hlAlpha = normalizeAlphaHex(opts.highlightAlpha, "80");

    // Strip dangerous blocks & attributes first (XSS-safe)
    let cleaned = raw
      .replace(/<(script|style|iframe|object|embed|form)[^>]*>[\s\S]*?<\/\1>/gi, "")
      .replace(/<(script|iframe|object|embed)\b[^>]*\/?>/gi, "");

    // Convert Obsidian [!tnt-1..9] callout blocks, tables, nested blockquotes, headings & lists
    const lines = cleaned.split("\n");
    const blocks = [];
    let i = 0;
    while (i < lines.length) {
      const calloutM = /^\s*>\s*\[!tnt-([1-9])\][+-]?\s*(.*)$/i.exec(lines[i]);
      if (calloutM) {
        const slotNum = calloutM[1];
        const hex = resolveSlotHex(slotNum, slotMap);
        const title = calloutM[2] ? calloutM[2].trim() : `Slot ${slotNum}`;
        const bodyLines = [];
        i++;
        while (i < lines.length && /^\s*>/.test(lines[i])) {
          bodyLines.push(lines[i].replace(/^\s*>\s?/, ""));
          i++;
        }
        const inner = bodyLines.map((l) => convertInlineMdToZoteroHtml(l, slotMap, hlAlpha)).join("<br/>");
        blocks.push(
          `<blockquote data-tnt-slot="${escapeAttr(slotNum)}" style="border-left: 3px solid ${hex}; padding-left: 10px; margin: 6px 0;"><p><strong><span style="color: ${hex};">●</span> ${convertInlineMdToZoteroHtml(title, slotMap, hlAlpha)}</strong></p><p>${inner}</p></blockquote>`
        );
        continue;
      }
      const line = lines[i];
      if (!line.trim()) {
        i++;
        continue;
      }
      const hM = /^(#{1,4})\s+(.+)$/.exec(line);
      if (hM) {
        const lvl = hM[1].length;
        blocks.push(`<h${lvl}>${convertInlineMdToZoteroHtml(hM[2].trim(), slotMap, hlAlpha)}</h${lvl}>`);
        i++;
        continue;
      }
      // Markdown pipe table (header + separator + body rows)
      if (line.indexOf("|") !== -1 && i + 1 < lines.length && isMarkdownTableSeparatorLine(lines[i + 1])) {
        const headerCells = splitMarkdownTableRow(line);
        const colCount = Math.max(1, headerCells.length);
        const thead = `<thead><tr>${headerCells.map((c) => `<th>${convertInlineMdToZoteroHtml(c, slotMap, hlAlpha)}</th>`).join("")}</tr></thead>`;
        i += 2;
        const bodyRows = [];
        while (i < lines.length) {
          const rowTrim = lines[i].trim();
          if (!rowTrim || rowTrim.indexOf("|") === -1 || /^(?:#{1,6}\s|>)/.test(rowTrim)) break;
          const cells = splitMarkdownTableRow(rowTrim);
          const padded = [];
          for (let ci = 0; ci < Math.max(colCount, cells.length); ci++) {
            padded.push(`<td>${convertInlineMdToZoteroHtml(cells[ci] || "", slotMap, hlAlpha)}</td>`);
          }
          bodyRows.push(`<tr>${padded.join("")}</tr>`);
          i++;
        }
        blocks.push(`<table>${thead}<tbody>${bodyRows.join("")}</tbody></table>`);
        continue;
      }
      // Nested Markdown blockquotes (> ... / > > ...)
      if (/^\s*>/.test(line)) {
        const bqLines = [];
        while (i < lines.length && /^\s*>/.test(lines[i]) && !/^\s*>\s*\[!tnt-[1-9]\]/i.test(lines[i])) {
          bqLines.push(lines[i]);
          i++;
        }
        const bqHtml = renderNestedBlockquoteLines(bqLines, slotMap, hlAlpha);
        if (bqHtml) blocks.push(bqHtml);
        continue;
      }
      if (/^\s*[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          items.push(`<li>${convertInlineMdToZoteroHtml(lines[i].replace(/^\s*[-*]\s+/, ""), slotMap, hlAlpha)}</li>`);
          i++;
        }
        blocks.push(`<ul>${items.join("")}</ul>`);
        continue;
      }
      blocks.push(`<p>${convertInlineMdToZoteroHtml(line, slotMap, hlAlpha)}</p>`);
      i++;
    }
    return blocks.join("\n");
  }

  function convertInlineMdToZoteroHtml(line, slotMap, hlAlpha) {
    let s = String(line || "");
    // Preserve safe inline semantic HTML tags via temporary placeholders before escaping raw text
    const tokens = [];
    const stash = (htmlStr) => {
      const idx = tokens.length;
      tokens.push(htmlStr);
      return `\uE010TNT${idx}\uE011`;
    };

    // 1. <mark class="hl-slot-N" ...>...</mark> -> Zotero ProseMirror background highlight span
    s = s.replace(/<mark\b([^>]*)>([\s\S]*?)<\/mark>/gi, (_m, attrs, inner) => {
      const slotAttr = getAttrValue(attrs, "data-tnt-slot") || getAttrValue(attrs, "data-slot");
      const taxAttr = getAttrValue(attrs, "data-taxonomy") || "";
      const taxM = /^slot-([1-9])$/i.exec(taxAttr.trim());
      const clsAttr = getAttrValue(attrs, "class") || "";
      const subAttr = getAttrValue(attrs, "data-tnt-subcode");
      const clsSlotM = /\b(?:hl|hltr|ul)-slot-([1-9])\b|\btnt-s([1-9])\b/i.exec(clsAttr);
      const legM = /\b(hl-(?:yellow|orange|red|green|blue|violet|purple|magenta|pink|slate|gray|grey|white))\b/i.exec(clsAttr);
      const slotNum = slotAttr || (taxM ? taxM[1] : "") || (clsSlotM ? (clsSlotM[1] || clsSlotM[2]) : "") || (legM ? LEGACY_CLASS_TO_SLOT[legM[1].toLowerCase()] : "") || "1";
      let bgCss = `${resolveSlotHex(slotNum, slotMap).toLowerCase()}${hlAlpha}`;
      const styleVal = getAttrValue(attrs, "style") || "";
      if (styleVal) {
        const decls = parseStyleDecls(styleVal);
        for (let k = 0; k < decls.length; k++) {
          if (decls[k].prop === "background-color" || decls[k].prop === "background") {
            const normBg = normalizeHexColor(decls[k].val);
            if (normBg) {
              const alpha = extractHexAlphaFromCss(decls[k].val) || hlAlpha;
              bgCss = `${normBg.toLowerCase()}${alpha}`;
            }
            break;
          }
        }
      }
      const safeInner = escapeHtmlText(stripSimpleTags(inner));
      const subData = subAttr ? ` data-tnt-subcode="${escapeAttr(normalizeSubcodePath(subAttr))}"` : "";
      return stash(`<span style="background-color: ${bgCss};" data-tnt-slot="${escapeAttr(slotNum)}"${subData}>${safeInner}</span>`);
    });

    // 2. <span ...>...</span> (color / background-color / subcode chip) -> strictly whitelisted styles only
    s = s.replace(/<span\b([^>]*)>([\s\S]*?)<\/span>/gi, (_m, attrs, inner) => {
      const styleVal = getAttrValue(attrs, "style") || "";
      const subAttr = getAttrValue(attrs, "data-tnt-subcode");
      const slotAttr = getAttrValue(attrs, "data-tnt-slot");
      const decls = parseStyleDecls(styleVal);
      const safeDecls = [];
      for (let k = 0; k < decls.length; k++) {
        const p = decls[k].prop;
        const v = decls[k].val;
        if ((p === "color" || p === "background-color") && /^#[0-9a-f]{3,8}$/i.test(v)) {
          safeDecls.push(`${p}: ${v}`);
        }
      }
      const safeInner = escapeHtmlText(stripSimpleTags(inner));
      if (subAttr) {
        const norm = normalizeSubcodePath(subAttr);
        const hex = resolveSlotHex(slotAttr || "6", slotMap);
        return stash(formatSubcodeChipHtml(norm, { slot: { num: slotAttr || "6", hex } }));
      }
      if (!safeDecls.length) return escapeHtmlText(stripSimpleTags(inner));
      const sAttr = slotAttr ? ` data-tnt-slot="${escapeAttr(slotAttr)}"` : "";
      return stash(`<span style="${safeDecls.join("; ")};"${sAttr}>${safeInner}</span>`);
    });

    // 3. <u style="text-decoration-color: #hex">...</u> -> Zotero colored underline
    s = s.replace(/<u\b([^>]*)>([\s\S]*?)<\/u>/gi, (_m, attrs, inner) => {
      const styleVal = getAttrValue(attrs, "style") || "";
      const decls = parseStyleDecls(styleVal);
      let ulHex = "";
      for (let k = 0; k < decls.length; k++) {
        if ((decls[k].prop === "text-decoration-color" || decls[k].prop === "border-bottom-color") && /^#[0-9a-f]{3,8}$/i.test(decls[k].val)) {
          ulHex = decls[k].val;
          break;
        }
      }
      const safeInner = escapeHtmlText(stripSimpleTags(inner));
      if (ulHex) {
        return stash(`<u style="text-decoration-color: ${ulHex};">${safeInner}</u>`);
      }
      return stash(`<u>${safeInner}</u>`);
    });

    // 4. Escape remaining raw HTML so zero script/event attributes survive
    s = escapeHtmlText(s);

    // 5. Obsidian ==highlight== followed optionally by #code/subcode
    s = s.replace(/==([^=\n]+)==(?:\s+#([\p{L}][\p{L}\p{N}_-]*(?:\/[\p{L}\p{N}_-]+)*))?/gu, (_m, body, code) => {
      const hex = resolveSlotHex("1", slotMap);
      const norm = code ? normalizeSubcodePath(code) : "";
      const chip = norm ? ` ${formatSubcodeChipHtml(norm, { slot: { num: "1", hex } })}` : "";
      return stash(`<span style="background-color: ${hex.toLowerCase()}${hlAlpha};" data-tnt-slot="1"${norm ? ` data-tnt-subcode="${escapeAttr(norm)}"` : ""}>${body}</span>${chip}`);
    });

    // 6. Markdown links [label](url) with safe scheme check
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, lbl, url) => {
      const safe = sanitizeSafeUrl(url);
      if (!safe) return lbl;
      return stash(`<a href="${escapeAttr(safe)}">${lbl}</a>`);
    });

    // 7. Inline code, bold, italic
    s = s.replace(/`([^`\n]+)`/g, (_m, code) => stash(`<code>${code}</code>`));
    s = s.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");

    // 8. Restore stashed safe HTML tokens
    s = s.replace(/\uE010TNT(\d+)\uE011/g, (_m, idx) => tokens[Number(idx)] || "");
    return s;
  }

  const SLOT_STOPWORDS = new Set([
    "and", "or", "the", "a", "an", "of", "to", "for", "with", "in", "on", "by", "as", "from",
    "crisp", "white", "pure", "deep", "bright", "slate", "soft", "default", "custom",
  ]);
  const GENERIC_EMPHASIS_WORDS = new Set([
    "emphasis", "important", "noteworthy", "highlight", "highlights", "standout", "reserved",
    "consequential", "imperatives", "directives", "key", "misc", "other", "general", "notes",
  ]);

  function detectSemanticSlotOverlap(slots = []) {
    const list = isArrayLike(slots) ? slots : [];
    const active = list.filter((s) => s && s.enabled !== false && /^[1-9]$/.test(String(s.num || "")));
    const tokenized = active.map((s) => {
      const raw = String(s.label || "").toLowerCase();
      const words = raw
        .replace(/[^a-z0-9\s]+/g, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !SLOT_STOPWORDS.has(w));
      const set = new Set(words);
      const nonGeneric = words.filter((w) => !GENERIC_EMPHASIS_WORDS.has(w));
      const isGenericOnly = words.length > 0 && nonGeneric.length === 0;
      return { slot: s, words, set, nonGeneric, isGenericOnly };
    });

    const genericSlots = tokenized
      .filter((t) => t.isGenericOnly)
      .map((t) => ({ num: String(t.slot.num), name: String(t.slot.name || `Slot ${t.slot.num}`), label: String(t.slot.label || "") }));

    const overlappingPairs = [];
    for (let i = 0; i < tokenized.length; i++) {
      for (let j = i + 1; j < tokenized.length; j++) {
        const a = tokenized[i];
        const b = tokenized[j];
        if (!a.set.size || !b.set.size) continue;
        const shared = [];
        for (const w of a.set) {
          if (b.set.has(w)) shared.push(w);
        }
        if (!shared.length) continue;
        const unionSize = a.set.size + b.set.size - shared.length;
        const jaccard = unionSize > 0 ? shared.length / unionSize : 0;
        const bothGeneric = a.isGenericOnly && b.isGenericOnly;
        if (jaccard >= 0.34 || (bothGeneric && shared.includes("emphasis"))) {
          overlappingPairs.push({
            slotA: String(a.slot.num),
            nameA: String(a.slot.name || `Slot ${a.slot.num}`),
            slotB: String(b.slot.num),
            nameB: String(b.slot.name || `Slot ${b.slot.num}`),
            sharedTokens: shared,
            jaccard: Number(jaccard.toFixed(2)),
          });
        }
      }
    }

    const hasWarnings = overlappingPairs.length > 0 || genericSlots.length >= 2;
    let summaryText = "";
    if (hasWarnings) {
      const slotTags = genericSlots.length >= 2
        ? genericSlots.map((g) => `Slot ${g.num} (${g.name})`).join(", ")
        : overlappingPairs.map((p) => `Slots ${p.slotA}/${p.slotB}`).join(", ");
      summaryText = `Semantic Overlap Hint: ${slotTags} share broad emphasis wording — adding concrete domain criteria (e.g., "Quotes/Definitions", "Limitations/Bias", "Policy/Implications") improves full 9-slot AI Triage dispersion.`;
    }
    return { hasWarnings, genericSlots, overlappingPairs, summaryText };
  }

  return {
    CORE_VERSION,
    LEGACY_MARK_BY_SLOT,
    escapeHtmlText,
    escapeAttr,
    normalizeAlphaHex,
    normalizeHexColor,
    hexToRgb,
    rgbToHex,
    normalizeSubcodePath,
    splitSubcodePath,
    formatSubcodeChipMarkdown,
    formatSubcodeChipHtml,
    findProtectedMarkdownRanges,
    extractSubcodeChipsFromText,
    buildSubcodeHierarchyTree,
    suggestSubcodeRootsFromSlots,
    normalizeDockMode,
    computeEdgeRailLayout,
    applyBatchRecolorToText,
    planBatchRecolor,
    relativeLuminance,
    contrastRatio,
    blendAlphaHex,
    wcagGrade,
    auditSlotContrast,
    auditPaletteContrast,
    suggestAccessibleHex,
    detectSemanticSlotOverlap,
    convertObsidianMarkdownToZoteroHtml,
  };
});
