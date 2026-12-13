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

const { Plugin, Notice, PluginSettingTab, Setting, Modal, requestUrl } = require("obsidian");

const STYLE_ID = "tnt-obsidian-dynamic-style";
const ZF_NOTE_VIEW = "zotflow-note-editor-view";
const ZF_READER_VIEW = "zotflow-zotero-reader-view";
const ZF_IDB_NAME = "zotflow-dev";
const HEX_RE = /^#[0-9a-f]{6}$/i;

const DEFAULT_SLOTS = [
  { num: "1", id: "yellow",  emoji: "🟡", hex: "#FFD400", name: "Yellow",         label: "Noteworthy, Emphasis, Important, Directives",               mark: "hl-yellow" },
  { num: "2", id: "orange",  emoji: "🟠", hex: "#F19837", name: "Orange",         label: "Questions, Ethics, Conflict, Doubt, Ambiguity, Speculation", mark: "hl-orange" },
  { num: "3", id: "red",     emoji: "🔴", hex: "#FF6666", name: "Red",            label: "Reserved, Consequential Emphasis, Imperatives",             mark: "hl-red" },
  { num: "4", id: "green",   emoji: "🟢", hex: "#5FB236", name: "Green",          label: "Results, Findings, Assertions, Outcomes, Effects",          mark: "hl-green" },
  { num: "5", id: "blue",    emoji: "🔵", hex: "#2EA8E5", name: "Blue",           label: "Framework, Theories, Concepts, Variables, Terms",           mark: "hl-blue" },
  { num: "6", id: "violet",  emoji: "🟣", hex: "#9956BE", name: "Deep Violet",    label: "Purpose, Methods, Procedures, Research Questions, Hypotheses", mark: "hl-violet" },
  { num: "7", id: "magenta", emoji: "🌸", hex: "#E56EEE", name: "Bright Magenta", label: "Knowledge Gaps, Further Research",                          mark: "hl-magenta" },
  { num: "8", id: "gray",    emoji: "⚫", hex: "#7E8386", name: "Slate Gray",     label: "Manavelins, Literature Abstracts, Archival Context",        mark: "hl-gray" },
  { num: "9", id: "white",   emoji: "⚪", hex: "#FFFFFF", name: "Pure White",     label: "Crisp White Standout Emphasis",                             mark: "hl-white" },
];

const DEFAULT_SOFT_SLOT = {
  num: "soft",
  id: "soft",
  emoji: "🩶",
  hex: "#B0B4BC",
  name: "Default Soft Gray",
  label: "Explicit Soft Gray",
  mark: "hl-default",
};

function cloneDefaultSlots() {
  return DEFAULT_SLOTS.map((s) => Object.assign({}, s));
}

const DEFAULT_SETTINGS = {
  // Soft default dark-mode prose (opt-in by default so user themes are respected)
  softProseEnabled: false,
  softProseColor: "#B0B4BC",
  softProseBoldColor: "#D0D4DC",

  // Editable 9-slot palette + soft gray slot
  slots: cloneDefaultSlots(),
  softSlot: Object.assign({}, DEFAULT_SOFT_SLOT),

  // Highlight & underline output
  // "auto" = Zotero-native <span style="background-color: #hex80"> in ZotFlow note tabs, <mark class="hl-..."> in regular Markdown
  // "mark" = always <mark class="hl-...">
  // "span" = always <span style="background-color: #hex80">
  highlightFormat: "auto",
  backgroundAlpha: "80",
  underlineThickness: "2px",

  // Floating bar & controls
  showFloatingBar: true,
  floatingBarMinChars: 2,
  floatingBarMode: "text", // "text" | "highlight" | "underline"
  showDigits: true,
  showFormatMenu: true,
  showHeadwordButton: true,
  headwordColor: "#2EA8E5",
  showPronounce: true,
  pronunciationAccent: "us", // "us" | "gb"
  showContextMenu: true,
};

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
      .replace(/<span\s+style=["']\s*color:\s*[^"';]+;?\s*["']\s*>([\s\S]*?)<\/span>/gi, "$1")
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
      .replace(/<span\s+style=["']\s*background-color:\s*[^"';]+;?\s*["']\s*>([\s\S]*?)<\/span>/gi, "$1")
      .replace(/<mark(?:\s+[^>]*)?>([\s\S]*?)<\/mark>/gi, "$1");
  }
  return cur;
}

function stripUnderlineColorOnly(s) {
  let prev = "";
  let cur = String(s || "");
  while (cur !== prev) {
    prev = cur;
    cur = cur.replace(/<u\s+style=["']\s*text-decoration-color:\s*[^"';]+;?\s*["']\s*>([\s\S]*?)<\/u>/gi, "$1");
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
          slotEmoji: slot ? slot.emoji : "🎨",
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
        if (!text) continue;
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
        const dedupKey = `${slotId}|${pat.kind}|${text}|${linkInfo.linkUrl}`;
        if (lineSeen.has(dedupKey)) continue;
        lineSeen.add(dedupKey);
        lineItems.push({
          line: lineIdx,
          col: m.index,
          kind: pat.kind,
          text,
          comment: "",
          linkUrl: linkInfo.linkUrl,
          pageLabel: linkInfo.pageLabel,
          source: "note",
          hex: slot ? validHex(slot.hex, hex || "#888888") : hex,
          slotNum: slot ? slot.num : "custom",
          slotId,
          slotEmoji: slot ? slot.emoji : "🎨",
          slotName: slot ? slot.name : hex,
          slotLabel: slot ? slot.label : "Custom Color",
        });
      }
    }
    lineItems.sort((a, b) => a.col - b.col);
    for (const it of lineItems) items.push(it);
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
      const head = `${g.emoji} ${g.name}${g.label ? ` — ${g.label}` : ""} (${g.items.length})`;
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
    const head = `${g.emoji} **${g.name}**${g.label ? ` — ${g.label}` : ""} (${g.items.length})`;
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
    contentEl.addClass("tnt-digest-modal");
    contentEl.createEl("h3", { text: `Taxonomy Digest — ${this.noteTitle}` });

    if (!this.noteItems.length && !this.pdfItems.length) {
      contentEl.createEl("p", {
        cls: "tnt-modal-desc",
        text: "No semantic color, highlight, colored underline passages, or PDF annotations were found.",
      });
      const row = contentEl.createDiv({ cls: "tnt-modal-actions" });
      row.createEl("button", { text: "Close" }).addEventListener("click", () => this.close());
      return;
    }

    const sourceWrap =
      this.noteItems.length && this.pdfItems.length ? contentEl.createDiv({ cls: "tnt-digest-sources" }) : null;

    const searchInp = contentEl.createEl("input", {
      type: "search",
      cls: "tnt-digest-search",
      placeholder: "Filter coded passages by keyword…",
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
        const b = sourceWrap.createEl("button", {
          type: "button",
          cls: "tnt-digest-pill" + (this.sourceMode === mode ? " is-active" : ""),
          text: label,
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
        const b = pillWrap.createEl("button", {
          type: "button",
          cls: "tnt-digest-pill" + (this.activeSlotId === id ? " is-active" : ""),
          text: label,
        });
        if (title) b.title = title;
        if (hex) b.style.borderLeftColor = hex;
        b.addEventListener("click", () => {
          this.activeSlotId = id;
          renderPills();
          renderList();
        });
      };
      mkPill("all", `All (${this.allItems.length})`, "Show all coded passages", "");
      for (const b of counts.values()) {
        mkPill(b.slotId, `${b.emoji} ${b.name} (${b.count})`, b.label || b.name, b.hex);
      }
    };

    const renderList = () => {
      listWrap.empty();
      const filtered = getFiltered();
      if (!filtered.length) {
        listWrap.createDiv({ cls: "tnt-modal-desc", text: "No passages match this filter." });
        return;
      }
      for (const it of filtered) {
        const row = listWrap.createDiv({ cls: "tnt-digest-item" });
        row.style.borderLeftColor = it.hex;
        const meta = row.createDiv({ cls: "tnt-digest-meta" });
        meta.createSpan({ cls: "tnt-digest-cat", text: `${it.slotEmoji} ${it.slotName}` });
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
        meta.createSpan({ cls: "tnt-digest-badge", text: `${modeLbl} · ${locLbl}` });
        row.createDiv({ cls: "tnt-digest-text", text: it.text });
        if (it.comment) {
          row.createDiv({ cls: "tnt-digest-comment", text: `Note: ${it.comment}` });
        }
        row.addEventListener("click", () => {
          if (it.source !== "pdf" && this.editor && typeof this.editor.setCursor === "function" && it.line >= 0) {
            try {
              this.editor.setCursor({ line: it.line, ch: 0 });
              if (typeof this.editor.scrollIntoView === "function") {
                this.editor.scrollIntoView({ from: { line: it.line, ch: 0 }, to: { line: it.line, ch: 0 } }, true);
              }
              if (typeof this.editor.focus === "function") this.editor.focus();
            } catch (_) {}
          } else if (it.linkUrl) {
            try {
              window.open(it.linkUrl);
            } catch (_) {}
          }
          this.close();
        });
      }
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
      try {
        await navigator.clipboard.writeText(md);
        new Notice(`Copied ${filtered.length} passage(s) as Colored Summary Boxes.`);
      } catch (e) {
        new Notice(`Clipboard error: ${e.message || e}`);
      }
    });

    const copyBtn = footer.createEl("button", { text: "Copy Grouped Markdown" });
    copyBtn.addEventListener("click", async () => {
      const filtered = getFiltered();
      if (!filtered.length) return;
      const md = formatDigestMarkdown(filtered, "markdown", slots, softSlot);
      try {
        await navigator.clipboard.writeText(md);
        new Notice(`Copied ${filtered.length} coded passage(s) as grouped Markdown.`);
      } catch (e) {
        new Notice(`Clipboard error: ${e.message || e}`);
      }
    });

    footer.createEl("button", { text: "Close" }).addEventListener("click", () => this.close());

    renderSources();
    renderPills();
    renderList();
  }

  onClose() {
    this.contentEl.empty();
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
    contentEl.createEl("h3", { text: "Import Taxonomy Palette JSON" });
    contentEl.createEl("p", {
      cls: "tnt-modal-desc",
      text: "Paste a Taxonomy Note-Taker palette JSON object exported from Obsidian or Zotero.",
    });
    const ta = contentEl.createEl("textarea", { cls: "tnt-import-textarea" });
    ta.placeholder = '{ "version": 1, "slots": { "1": { "hex": "#FFD400", "name": "Yellow", "label": "..." } } }';
    const row = contentEl.createDiv({ cls: "tnt-modal-actions" });
    const cancelBtn = row.createEl("button", { text: "Cancel" });
    cancelBtn.addEventListener("click", () => this.close());
    const importBtn = row.createEl("button", { text: "Import Palette", cls: "mod-cta" });
    importBtn.addEventListener("click", async () => {
      try {
        const parsed = JSON.parse(ta.value.trim());
        await this.plugin.applyImportedPalette(parsed);
        new Notice("Taxonomy palette imported.");
        if (this.onImported) this.onImported();
        this.close();
      } catch (e) {
        new Notice(`Invalid palette JSON: ${e.message || e}`);
      }
    });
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

    new Setting(containerEl).setName("Taxonomy Note-Taker").setHeading();

    // ── 1. Default note prose ───────────────────────────────────────────────
    new Setting(containerEl).setName("Default note prose (dark mode)").setHeading();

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
    new Setting(containerEl).setName("Semantic color palette (Alt+1..9 & Alt+Shift+8)").setHeading();

    const table = containerEl.createEl("table", { cls: "tnt-palette-table" });
    const thead = table.createEl("thead");
    const hrow = thead.createEl("tr");
    for (const h of ["Key", "Color", "Name", "Semantic meaning"]) {
      hrow.createEl("th", { text: h });
    }
    const tbody = table.createEl("tbody");

    const addSlotRow = (slotObj, keyLabel) => {
      const tr = tbody.createEl("tr");
      tr.createEl("td").createEl("code", { text: keyLabel });

      const colorTd = tr.createEl("td");
      const picker = colorTd.createEl("input", { type: "color", cls: "tnt-color-input" });
      picker.value = validHex(slotObj.hex, "#FFD400");
      picker.addEventListener("input", async () => {
        slotObj.hex = picker.value.toUpperCase();
        await this.plugin.saveSettings();
        this.plugin.injectDynamicStyles();
      });

      const nameTd = tr.createEl("td");
      const nameInp = nameTd.createEl("input", { type: "text", cls: "tnt-name-input" });
      nameInp.value = slotObj.name || "";
      nameInp.addEventListener("change", async () => {
        slotObj.name = nameInp.value.trim() || slotObj.name;
        await this.plugin.saveSettings();
      });

      const labelTd = tr.createEl("td");
      const labelInp = labelTd.createEl("input", { type: "text", cls: "tnt-label-input" });
      labelInp.value = slotObj.label || "";
      labelInp.addEventListener("change", async () => {
        slotObj.label = labelInp.value.trim();
        await this.plugin.saveSettings();
      });
    };

    for (const slot of this.plugin.settings.slots) {
      addSlotRow(slot, `Alt+${slot.num}`);
    }
    addSlotRow(this.plugin.settings.softSlot, "Alt+Shift+8");

    new Setting(containerEl)
      .setName("Highlight markup style")
      .setDesc("Auto emits Zotero-compatible <span style=\"background-color: #hex80\"> inside ZotFlow child-note tabs and styled <mark> in regular Markdown notes.")
      .addDropdown((dd) =>
        dd
          .addOption("auto", "Auto (ZotFlow-aware: <span> in ZotFlow, <mark> in Markdown)")
          .addOption("mark", "Always <mark class=\"hl-...\"> (Obsidian styled)")
          .addOption("span", "Always <span style=\"background-color: #hex80\"> (Zotero 7 native)")
          .setValue(this.plugin.settings.highlightFormat || "auto")
          .onChange(async (val) => {
            this.plugin.settings.highlightFormat = val;
            await this.plugin.saveSettings();
          })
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

    new Setting(containerEl)
      .setName("Floating quick-swatch bar above selected text")
      .setDesc("Shows the 3-mode (A Text · 🖍 Highlight · U Colored Underline) palette when selecting text in any note.")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.showFloatingBar).onChange(async (val) => {
          this.plugin.settings.showFloatingBar = val;
          await this.plugin.saveSettings();
          if (!val) this.plugin.hideFloatingBar();
        })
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
      .setName("Include \"🔊\" Studio Audio Pronunciation")
      .setDesc("5-tier pronunciation (Google Dictionary MP3 → Oxford MP3 → Free Dictionary API → Google TTS → offline speechSynthesis) in the floating bar and right-click menu.")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.showPronounce).onChange(async (val) => {
          this.plugin.settings.showPronounce = val;
          await this.plugin.saveSettings();
        })
      )
      .addDropdown((dd) =>
        dd
          .addOption("us", "US English (en-US)")
          .addOption("gb", "UK English (en-GB)")
          .setValue(this.plugin.settings.pronunciationAccent || "us")
          .onChange(async (val) => {
            this.plugin.settings.pronunciationAccent = val;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Show taxonomy submenus in the editor right-click menu")
      .addToggle((tg) =>
        tg.setValue(this.plugin.settings.showContextMenu).onChange(async (val) => {
          this.plugin.settings.showContextMenu = val;
          await this.plugin.saveSettings();
        })
      );

    // ── 4. Palette sync / reset ─────────────────────────────────────────────
    new Setting(containerEl).setName("Palette backup, sync & reset").setHeading();

    new Setting(containerEl)
      .setName("Export / Import palette JSON")
      .setDesc("Copy your palette configuration as JSON or paste a saved JSON preset to keep vaults and devices in sync.")
      .addButton((btn) =>
        btn.setButtonText("Copy Palette JSON").onClick(async () => {
          const payload = this.plugin.exportPaletteJSON();
          try {
            await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
            new Notice("Copied Taxonomy Palette JSON to clipboard.");
          } catch (e) {
            new Notice(`Clipboard error: ${e.message || e}`);
          }
        })
      )
      .addButton((btn) =>
        btn.setButtonText("Import JSON…").onClick(() => {
          new PaletteImportModal(this.app, this.plugin, () => this.display()).open();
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
}

module.exports = class TaxonomyNotetakerPlugin extends Plugin {
  async onload() {
    await this.loadSettings();
    this._barEl = null;
    this._fmtEl = null;
    this._barTimer = null;
    this._pronAudioCache = new Map();
    this._activePronAudio = null;

    this.injectDynamicStyles();
    this.registerCommands();
    this.registerEditorContextMenu();
    this.registerZotLitMenus();
    this.registerFloatingBarEvents();
    this.addSettingTab(new TaxonomyNotetakerSettingTab(this.app, this));
  }

  onunload() {
    this.hideFloatingBar();
    document.getElementById(STYLE_ID)?.remove();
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
      this.settings.slots = DEFAULT_SLOTS.map((def, i) => Object.assign({}, def, this.settings.slots[i] || {}));
    }
    this.settings.softSlot = Object.assign({}, DEFAULT_SOFT_SLOT, this.settings.softSlot || {});
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  exportPaletteJSON() {
    const slots = {};
    for (const s of this.settings.slots) {
      slots[s.num] = { hex: validHex(s.hex, "#FFD400"), name: s.name, label: s.label };
    }
    slots.soft = {
      hex: validHex(this.settings.softSlot.hex, "#B0B4BC"),
      name: this.settings.softSlot.name,
      label: this.settings.softSlot.label,
    };
    return {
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
        }
      }
      if (obj.slots.soft && typeof obj.slots.soft === "object") {
        const inc = obj.slots.soft;
        if (inc.hex) this.settings.softSlot.hex = validHex(inc.hex, this.settings.softSlot.hex);
        if (typeof inc.name === "string" && inc.name.trim()) this.settings.softSlot.name = inc.name.trim();
        if (typeof inc.label === "string") this.settings.softSlot.label = inc.label.trim();
      }
    }
    await this.saveSettings();
    this.injectDynamicStyles();
  }

  injectDynamicStyles() {
    let el = document.getElementById(STYLE_ID);
    if (!el) {
      el = document.createElement("style");
      el.id = STYLE_ID;
      document.head.appendChild(el);
    }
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
    el.textContent = rules.join("\n");
  }

  // ── Editor resolution (standard Markdown + optional ZotFlow standalone note view) ──
  getActiveEditorAnyView() {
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
    return vt === "markdown" || vt === ZF_NOTE_VIEW ? found : null;
  }

  getEditorApiForLeaf(leaf) {
    const v = leaf?.view;
    if (!v) return null;
    if (v.getViewType?.() === "markdown") return v.editor || null;
    if (v.getViewType?.() === ZF_NOTE_VIEW) {
      const ed = v.editor?.editor || v.editor;
      return ed && typeof ed.replaceSelection === "function" ? ed : null;
    }
    return null;
  }

  isZotFlowLeaf(leaf) {
    const target = leaf || this.app.workspace.getMostRecentLeaf?.();
    return target?.view?.getViewType?.() === ZF_NOTE_VIEW;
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

  clearHighlightOnly(editor) {
    const ed = editor || this.getActiveEditorAnyView();
    const sel = ed?.getSelection?.() || "";
    if (ed && sel) ed.replaceSelection(stripHighlightOnly(sel));
  }

  cycleFloatingBarMode() {
    const order = ["text", "highlight", "underline"];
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
    const base = `http://localhost:23119/api/${prefix}`;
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

  async resolvePdfAnnotationsForItem({ libraryID, attachmentKey, parentKey, groupID } = {}) {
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
              new TaxonomyDigestModal(this.app, this, parsed.key, [], null, {
                pdfItems,
                initialSource: "pdf",
              }).open();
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
              new TaxonomyDigestModal(this.app, this, "ZotLit Annotations", [], null, {
                pdfItems,
                initialSource: "pdf",
              }).open();
            });
        });
      })
    );
  }

  async openTaxonomyDigest(editor) {
    const ed = editor || this.getActiveEditorAnyView();
    const leafView = this.app.workspace.getMostRecentLeaf?.()?.view;
    const viewType = leafView?.getViewType?.();

    if (viewType === ZF_READER_VIEW) {
      const st = typeof leafView.getState === "function" ? leafView.getState() : leafView.readerState;
      const libraryID = Number(st?.libraryID || leafView.attachmentItem?.libraryID);
      const attachmentKey = String(st?.itemKey || leafView.attachmentItem?.key || "").trim();
      const title =
        (typeof leafView.getDisplayText === "function" && leafView.getDisplayText()) || "PDF Annotations";
      const pdfItems = await this.resolvePdfAnnotationsForItem({ libraryID, attachmentKey });
      new TaxonomyDigestModal(this.app, this, title, [], null, { pdfItems, initialSource: "pdf" }).open();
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
    if (viewType === ZF_NOTE_VIEW && leafView?.noteItem?.parentItem) {
      const ni = leafView.noteItem;
      pdfItems = await this.resolvePdfAnnotationsForItem({
        libraryID: Number(ni.libraryID || this.getDefaultZoteroLibraryId()),
        parentKey: String(ni.parentItem).trim(),
      });
    } else if (leafView?.file) {
      const cache = this.app.metadataCache?.getFileCache?.(leafView.file);
      const fm = cache?.frontmatter;
      const zKey = fm && String(fm["zotero-key"] || fm["item-key"] || fm["zotero_key"] || "").trim();
      const libId = fm && fm["library-id"] != null ? Number(fm["library-id"]) : this.getDefaultZoteroLibraryId();
      if (zKey && /^[A-Z0-9]{8}$/i.test(zKey)) {
        pdfItems = await this.resolvePdfAnnotationsForItem({ libraryID: libId, parentKey: zKey });
      } else {
        // Fallback: inspect ZotLit / ZotFlow PDF links in note body
        const allLinks = [...(cache?.links || []), ...(cache?.embeds || [])];
        for (const ref of allLinks) {
          const raw = String(ref.original || ref.link || "");
          const mZf = /obsidian:\/\/zotflow\?[^)\s]*type=open-attachment[^)\s]*key=([A-Z0-9]{8})/i.exec(raw);
          if (mZf) {
            const mLib = /libraryID=(\d+)/i.exec(raw);
            pdfItems = await this.resolvePdfAnnotationsForItem({
              libraryID: mLib ? Number(mLib[1]) : this.getDefaultZoteroLibraryId(),
              attachmentKey: mZf[1],
            });
            break;
          }
          const mZot = /zotero:\/\/open-pdf\/(?:library|groups\/(\d+))\/items\/([A-Z0-9]{8})/i.exec(raw);
          if (mZot) {
            pdfItems = await this.resolvePdfAnnotationsForItem({
              libraryID: mZot[1] ? Number(mZot[1]) : this.getDefaultZoteroLibraryId(),
              attachmentKey: mZot[2],
              groupID: mZot[1] || null,
            });
            break;
          }
        }
      }
    }

    const initialSource = !noteItems.length && pdfItems.length ? "pdf" : "note";
    new TaxonomyDigestModal(this.app, this, title, noteItems, ed, { pdfItems, initialSource }).open();
  }

  insertPaletteLegend(editor) {
    const ed = editor || this.getActiveEditorAnyView();
    if (!ed) {
      new Notice("Open a note in edit mode first to insert the taxonomy legend.");
      return;
    }
    const rows = [
      "| Shortcut | Swatch | Category | Semantic Meaning |",
      "|---|---|---|---|",
    ];
    for (const s of this.settings.slots) {
      const hex = validHex(s.hex, "#FFD400");
      rows.push(`| \`Alt+${s.num}\` | <span style="color: ${hex}">${s.emoji} **${s.name}**</span> | \`${hex}\` | ${s.label || ""} |`);
    }
    const soft = this.settings.softSlot;
    const softHex = validHex(soft.hex, "#B0B4BC");
    rows.push(`| \`Alt+Shift+8\` | <span style="color: ${softHex}">${soft.emoji} **${soft.name}**</span> | \`${softHex}\` | ${soft.label || ""} |`);
    ed.replaceSelection(rows.join("\n") + "\n");
    new Notice("Inserted Taxonomy Palette legend table.");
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
    ed.replaceSelection(`<span class="onenote-headword-lg" style="color: ${hex}">${clean}</span> `);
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
        hotkeys: [{ modifiers: ["Alt"], key: num }],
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
      name: "Taxonomy Text Color: 🩶 Default Soft Gray",
      hotkeys: [{ modifiers: ["Alt", "Shift"], key: "8" }],
      callback: () => this.applyTextColor(null, this.settings.softSlot.hex),
    });

    this.addCommand({
      id: "taxonomy-headword-large",
      name: "Taxonomy Headword: 🔤 Format Selected Word as Large Headword (No Underline)",
      hotkeys: [{ modifiers: ["Alt", "Shift"], key: "5" }],
      callback: () => this.applyHeadword(null),
    });

    this.addCommand({
      id: "taxonomy-clear-all",
      name: "Taxonomy Color: 🧹 Clear Inline Color, Highlight & Colored Underline",
      hotkeys: [{ modifiers: ["Alt"], key: "0" }],
      callback: () => this.clearFormattingColors(null),
    });

    this.addCommand({
      id: "taxonomy-clear-highlight",
      name: "Taxonomy Highlight: Clear Background Highlight Only (Preserve Text Color)",
      hotkeys: [{ modifiers: ["Alt", "Shift"], key: "0" }],
      callback: () => this.clearHighlightOnly(null),
    });

    this.addCommand({
      id: "taxonomy-repeat-last",
      name: "Taxonomy: ↻ Repeat Last Applied Color, Highlight, or Underline",
      hotkeys: [{ modifiers: ["Alt"], key: "r" }],
      callback: () => this.repeatLastStyle(null),
    });

    this.addCommand({
      id: "taxonomy-cycle-mode",
      name: "Taxonomy: Cycle Floating Palette Mode (Text → Highlight → Underline)",
      hotkeys: [{ modifiers: ["Alt"], key: "m" }],
      callback: () => this.cycleFloatingBarMode(),
    });

    this.addCommand({
      id: "taxonomy-extract-digest",
      name: "Taxonomy: 📊 Extract & Filter Coded Passages (Note / PDF)",
      callback: () => this.openTaxonomyDigest(null),
    });

    this.addCommand({
      id: "taxonomy-insert-legend",
      name: "Taxonomy: Insert Semantic Palette Legend Table",
      callback: () => this.insertPaletteLegend(null),
    });

    this.addCommand({
      id: "taxonomy-pronounce-selection",
      name: "🔊 Pronounce Selected Word / Phrase (Studio Audio)",
      callback: () => {
        const ed = this.getActiveEditorAnyView();
        const sel = cleanPronounceText(stripColorMarkup(ed?.getSelection?.() || ""));
        if (sel) this.playWordPronunciation(sel);
        else new Notice("Select a word or phrase first to pronounce it.");
      },
    });
  }

  // ── Right-click Editor Context Menu ────────────────────────────────────────
  registerEditorContextMenu() {
    this.registerEvent(
      this.app.workspace.on("editor-menu", (menu, editor) => {
        if (!this.settings.showContextMenu) return;
        const sel = editor?.getSelection?.() || "";
        if (!sel) {
          menu.addSeparator();
          menu.addItem((item) =>
            item
              .setTitle("📊 Taxonomy Digest: Extract / Filter Coded Passages")
              .onClick(() => this.openTaxonomyDigest(editor))
          );
          return;
        }

        menu.addSeparator();

        // 1. Text Color submenu
        menu.addItem((item) => {
          item
            .setTitle("🎨 Taxonomy Text Color")
            .onClick(() => this.applyTextColor(editor, this.settings.slots[0].hex));
          if (typeof item.setSubmenu === "function") {
            const sub = item.setSubmenu();
            for (const s of this.settings.slots) {
              sub.addItem((si) =>
                si
                  .setTitle(`${s.emoji} ${s.name}${s.label ? ` — ${s.label}` : ""} (Alt+${s.num})`)
                  .onClick(() => this.applyTextColor(editor, s.hex))
              );
            }
            sub.addSeparator();
            sub.addItem((si) =>
              si
                .setTitle(`🩶 ${this.settings.softSlot.name} (Alt+Shift+8)`)
                .onClick(() => this.applyTextColor(editor, this.settings.softSlot.hex))
            );
          }
        });

        // 2. Background Highlight submenu
        menu.addItem((item) => {
          item
            .setTitle("🖍️ Taxonomy Highlight")
            .onClick(() => this.applyHighlight(editor, this.settings.slots[0]));
          if (typeof item.setSubmenu === "function") {
            const sub = item.setSubmenu();
            for (const s of this.settings.slots) {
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
            .onClick(() => this.applyColoredUnderline(editor, this.settings.slots[2].hex));
          if (typeof item.setSubmenu === "function") {
            const sub = item.setSubmenu();
            for (const s of this.settings.slots) {
              sub.addItem((si) =>
                si
                  .setTitle(`${s.emoji} ${s.name}${s.label ? ` — ${s.label}` : ""}`)
                  .onClick(() => this.applyColoredUnderline(editor, s.hex))
              );
            }
          }
        });

        if (this.settings.showHeadwordButton) {
          menu.addItem((item) =>
            item
              .setTitle("🔤 Large Headword (Alt+Shift+5)")
              .onClick(() => this.applyHeadword(editor))
          );
        }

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
      })
    );
  }

  // ── 3-Mode Floating Selection Palette + Aa Formatting Popover ──────────────
  hideFloatingBar() {
    if (this._barTimer) {
      window.clearTimeout(this._barTimer);
      this._barTimer = null;
    }
    if (this._fmtEl) {
      this._fmtEl.remove();
      this._fmtEl = null;
    }
    if (this._barEl) {
      this._barEl.remove();
      this._barEl = null;
    }
  }

  getSelectionRect(cmView) {
    try {
      const sel = window.getSelection();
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

  showFloatingBar(ed, cmView, noteLeaf) {
    this.hideFloatingBar();
    const rect = this.getSelectionRect(cmView);
    if (!rect) return;

    const bar = document.createElement("div");
    bar.className = "tnt-floating-bar";
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Taxonomy Note-Taker palette");
    bar.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    const closeFmt = () => {
      if (this._fmtEl) {
        this._fmtEl.remove();
        this._fmtEl = null;
      }
      bar.querySelector(".tnt-aa-btn")?.classList.remove("is-active");
    };

    const openFmt = (anchorBtn) => {
      if (this._fmtEl) {
        closeFmt();
        return;
      }
      const pop = document.createElement("div");
      pop.className = "tnt-fmt-popover";
      pop.addEventListener("mousedown", (e) => {
        e.preventDefault();
        e.stopPropagation();
      });

      const addRow = (items) => {
        const row = document.createElement("div");
        row.className = "tnt-fmt-row";
        for (const it of items) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "tnt-fmt-btn";
          b.textContent = it.text;
          b.title = it.title;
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

      const sep = document.createElement("div");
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
        const btn = document.createElement("button");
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

      const sep2 = document.createElement("div");
      sep2.className = "tnt-fmt-sep";
      pop.appendChild(sep2);

      const clrFmt = document.createElement("button");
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

      document.body.appendChild(pop);
      anchorBtn.classList.add("is-active");
      const br = anchorBtn.getBoundingClientRect();
      const pw = pop.offsetWidth || 186;
      const ph = pop.offsetHeight || 280;
      const left = Math.max(8, Math.min(window.innerWidth - pw - 8, br.left));
      let top = br.bottom + 6;
      if (top + ph > window.innerHeight - 8) top = Math.max(8, br.top - ph - 6);
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;
      this._fmtEl = pop;
    };

    const reposition = () => {
      const bw = bar.offsetWidth || 360;
      const bh = bar.offsetHeight || 32;
      const centerX = rect.left + rect.width / 2 - bw / 2;
      const left = Math.max(8, Math.min(window.innerWidth - bw - 8, centerX));
      let top = rect.top - bh - 8;
      if (top < 8) top = Math.min(window.innerHeight - bh - 8, rect.bottom + 8);
      bar.style.left = `${Math.round(left)}px`;
      bar.style.top = `${Math.round(top)}px`;
    };

    const renderContents = () => {
      closeFmt();
      bar.textContent = "";
      const mode =
        this.settings.floatingBarMode === "highlight"
          ? "highlight"
          : this.settings.floatingBarMode === "underline"
          ? "underline"
          : "text";
      const showDigits = !!this.settings.showDigits;

      // 3-mode segmented switcher
      const modes = document.createElement("span");
      modes.className = "tnt-modes";
      for (const ms of [
        { id: "text", label: "A", title: "Mode: Text Color" },
        { id: "highlight", label: "🖍", title: "Mode: Background Highlight" },
        { id: "underline", label: "U", title: "Mode: Colored Underline", u: true },
      ]) {
        const mb = document.createElement("button");
        mb.type = "button";
        mb.className = "tnt-mode-btn" + (mode === ms.id ? " is-active" : "");
        mb.textContent = ms.label;
        if (ms.u) mb.style.textDecoration = "underline";
        mb.title = ms.title;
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
      bar.appendChild(modes);

      // 9 semantic color swatches
      for (const slot of this.settings.slots) {
        const hex = validHex(slot.hex, "#FFD400");
        const dot = document.createElement("button");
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
        dot.title = `${slot.name}${slot.label ? ` — ${slot.label}` : ""}${modeHint}`;
        dot.setAttribute("aria-label", dot.title);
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
        bar.appendChild(dot);
      }

      // Soft gray dot in Text mode
      if (mode === "text") {
        const sepSoft = document.createElement("span");
        sepSoft.className = "tnt-sep";
        bar.appendChild(sepSoft);
        const soft = this.settings.softSlot;
        const softHex = validHex(soft.hex, "#B0B4BC");
        const softDot = document.createElement("button");
        softDot.type = "button";
        softDot.className = "tnt-dot";
        softDot.style.backgroundColor = softHex;
        softDot.title = `${soft.name} (${softHex} · Alt+Shift+8)`;
        softDot.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.applyTextColor(ed, softHex);
          this.hideFloatingBar();
        });
        bar.appendChild(softDot);
      }

      const sep = document.createElement("span");
      sep.className = "tnt-sep";
      bar.appendChild(sep);

      if (this.settings.showFormatMenu) {
        const aaBtn = document.createElement("button");
        aaBtn.type = "button";
        aaBtn.className = "tnt-action tnt-aa-btn";
        aaBtn.textContent = "Aa";
        aaBtn.title = "Format Text (Bold, Italic, Underline, Headings, Lists…)";
        aaBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          openFmt(aaBtn);
        });
        bar.appendChild(aaBtn);
      }

      if (this.settings.showHeadwordButton) {
        const hwBtn = document.createElement("button");
        hwBtn.type = "button";
        hwBtn.className = "tnt-action";
        hwBtn.textContent = "🔤";
        hwBtn.title = "Large Colored Headword (Alt+Shift+5, no forced underline)";
        hwBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.applyHeadword(ed);
          this.hideFloatingBar();
        });
        bar.appendChild(hwBtn);
      }

      const clrBtn = document.createElement("button");
      clrBtn.type = "button";
      clrBtn.className = "tnt-action";
      clrBtn.textContent = "🧹";
      clrBtn.title = "Clear Inline Color, Highlight & Colored Underline (Alt+0)";
      clrBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.clearFormattingColors(ed);
        this.hideFloatingBar();
      });
      bar.appendChild(clrBtn);

      if (this.settings.showPronounce) {
        const pronBtn = document.createElement("button");
        pronBtn.type = "button";
        pronBtn.className = "tnt-action";
        pronBtn.textContent = "🔊";
        pronBtn.title = "Pronounce Selected Word / Phrase (Studio Audio)";
        pronBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const sel = cleanPronounceText(stripColorMarkup(ed.getSelection() || ""));
          if (sel) this.playWordPronunciation(sel, pronBtn);
        });
        bar.appendChild(pronBtn);
      }
    };

    renderContents();
    document.body.appendChild(bar);
    reposition();
    this._barEl = bar;
  }

  showReadingPronouncePill(text, rect) {
    this.hideFloatingBar();
    if (!rect || !text) return;
    const bar = document.createElement("div");
    bar.className = "tnt-floating-bar";
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Pronounce selection");
    bar.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    const pronBtn = document.createElement("button");
    pronBtn.type = "button";
    pronBtn.className = "tnt-action tnt-read-pron";
    const preview = text.length > 22 ? text.slice(0, 22) + "…" : text;
    pronBtn.textContent = `🔊 ${preview}`;
    pronBtn.title = `Pronounce "${text}" (Studio Audio)`;
    pronBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.playWordPronunciation(text, pronBtn);
    });
    bar.appendChild(pronBtn);
    document.body.appendChild(bar);
    const bw = bar.offsetWidth || 120;
    const bh = bar.offsetHeight || 30;
    const left = Math.max(8, Math.min(window.innerWidth - bw - 8, rect.left + rect.width / 2 - bw / 2));
    let top = rect.top - bh - 8;
    if (top < 8) top = Math.min(window.innerHeight - bh - 8, rect.bottom + 8);
    bar.style.left = `${Math.round(left)}px`;
    bar.style.top = `${Math.round(top)}px`;
    this._barEl = bar;
  }

  registerFloatingBarEvents() {
    const scheduleCheck = (evt) => {
      if (!this.settings.showFloatingBar) return;
      if (evt.target?.closest?.(".tnt-floating-bar, .tnt-fmt-popover, input, textarea")) return;
      const cmEl = evt.target?.closest?.(".cm-editor");
      const previewEl = !cmEl ? evt.target?.closest?.(".markdown-preview-view") : null;
      if (!cmEl && !previewEl) return;

      if (previewEl) {
        if (!this.settings.showPronounce) return;
        if (this._barTimer) window.clearTimeout(this._barTimer);
        this._barTimer = window.setTimeout(() => {
          this._barTimer = null;
          const domSel = window.getSelection();
          const raw = domSel && !domSel.isCollapsed ? domSel.toString() : "";
          const clean = cleanPronounceText(raw);
          const minChars = Math.max(2, parseInt(this.settings.floatingBarMinChars, 10) || 2);
          if (clean.length >= minChars && clean.length <= 60 && domSel.rangeCount > 0) {
            const r = domSel.getRangeAt(0).getBoundingClientRect();
            if (r && (r.width > 0 || r.height > 0)) {
              this.showReadingPronouncePill(clean, r);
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
        if (!this.settings.showFloatingBar) return;
        const ed = this.getEditorApiForLeaf(noteLeaf) || this.getActiveEditorAnyView();
        const sel = ed?.getSelection?.() || "";
        const minChars = Math.max(1, parseInt(this.settings.floatingBarMinChars, 10) || 2);
        if (sel.trim().length >= minChars) {
          const cmView = ed?.cm || noteLeaf.view?.editor?.cm || noteLeaf.view?.editor?.editor?.cm;
          this.showFloatingBar(ed, cmView, noteLeaf);
        } else {
          this.hideFloatingBar();
        }
      }, 30);
    };

    this.registerDomEvent(document, "mouseup", scheduleCheck);
    this.registerDomEvent(document, "keyup", (evt) => {
      if (evt.key === "Escape") {
        this.hideFloatingBar();
        return;
      }
      scheduleCheck(evt);
    });
    this.registerDomEvent(
      document,
      "mousedown",
      (evt) => {
        if (this._barEl && !evt.target?.closest?.(".tnt-floating-bar, .tnt-fmt-popover")) {
          this.hideFloatingBar();
        }
      },
      true
    );
    this.registerDomEvent(
      document,
      "keydown",
      (evt) => {
        if (evt.key === "Escape" && this._barEl) this.hideFloatingBar();
      },
      true
    );
    this.registerDomEvent(
      document,
      "scroll",
      (evt) => {
        if (this._barEl && !evt.target?.closest?.(".tnt-floating-bar, .tnt-fmt-popover")) {
          this.hideFloatingBar();
        }
      },
      true
    );
    this.registerDomEvent(window, "blur", () => this.hideFloatingBar());
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.hideFloatingBar()));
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
};

module.exports._helpers = {
  matchColorToSlot,
  extractCodedPassages,
  formatDigestMarkdown,
  extractZotFlowAnnotationsToItems,
  extractZotLitAnnotationsToItems,
  parseZotLitIndexedKey,
  buildDynamicCalloutCSS,
};
