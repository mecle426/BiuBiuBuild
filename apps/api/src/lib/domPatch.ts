import * as cheerio from "cheerio";

export interface SelectionTarget {
  tagName: string;
  cssPath: string;
  outerHTML: string;
  label?: string;
  mentionIndex?: number;
}

export interface OuterPatch {
  mentionIndex: number;
  outerHTML: string;
}

function stripPickerArtifacts(html: string): string {
  return html
    .replace(/\s*biubiu-pick-(?:hover|selected)/g, "")
    .replace(/<span[^>]*class="[^"]*biubiu-pick-badge[^"]*"[^>]*>[\s\S]*?<\/span>/gi, "")
    .replace(/\s*class="\s*"/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function normalizeSnippet(html: string): string {
  return stripPickerArtifacts(html)
    .replace(/\s+/g, " ")
    .replace(/\s*=\s*/g, "=")
    .replace(/'/g, '"')
    .toLowerCase();
}

function replaceExactOnce(haystack: string, needle: string, replacement: string): string | null {
  if (!needle) return null;
  const start = haystack.indexOf(needle);
  if (start < 0) return null;
  if (haystack.indexOf(needle, start + 1) >= 0) return null;
  return haystack.slice(0, start) + replacement + haystack.slice(start + needle.length);
}

function loadDoc(html: string) {
  return cheerio.load(html);
}

function serializeDoc($: cheerio.CheerioAPI, original: string): string {
  const out = $.html() || original;
  if (/^<!DOCTYPE/i.test(original) && !/^<!DOCTYPE/i.test(out))
    return `<!DOCTYPE html>\n${out}`;
  return out;
}

function findByPath($: cheerio.CheerioAPI, cssPath: string) {
  if (!cssPath) return null;
  try {
    const nodes = $(cssPath);
    if (nodes.length >= 1) return nodes.first();
  } catch {
    /* invalid selector */
  }
  return null;
}

function findByOuterGuess($: cheerio.CheerioAPI, target: SelectionTarget) {
  const tag = (target.tagName || "").toLowerCase() || "*";
  const want = normalizeSnippet(target.outerHTML || "");
  const label = (target.label || "").trim().toLowerCase();
  const candidates = $(tag).toArray();

  let bestIndex = -1;
  let bestScore = -1;

  for (let i = 0; i < candidates.length; i += 1) {
    const el = candidates[i];
    const node = $(el);
    const outer = normalizeSnippet($.html(el) || "");
    if (!outer) continue;

    let score = 0;
    if (want && outer === want) score += 100;
    else if (want && (outer.includes(want.slice(0, 80)) || want.includes(outer.slice(0, 80))))
      score += 40;

    const text = node.text().replace(/\s+/g, " ").trim().toLowerCase();
    if (label && text.includes(label)) score += 25;
    if (label && text === label) score += 20;

    if (score > bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  }

  if (bestIndex < 0 || bestScore < 25) return null;
  return $(candidates[bestIndex]);
}

/** 在原文档上只替换目标节点 outerHTML，其它节点保持不动 */
export function applyOuterPatches(input: {
  html: string;
  selections: SelectionTarget[];
  patches: OuterPatch[];
}): { html: string; applied: number; missed: number[] } {
  let html = input.html;
  let applied = 0;
  const missed: number[] = [];

  for (const selection of input.selections) {
    const n = selection.mentionIndex ?? input.selections.indexOf(selection) + 1;
    const patch =
      input.patches.find((p) => p.mentionIndex === n) ||
      (input.selections.length === 1 ? input.patches[0] : undefined);
    if (!patch?.outerHTML) {
      missed.push(n);
      continue;
    }

    const nextOuter = stripPickerArtifacts(patch.outerHTML).slice(0, 8000);
    const oldOuter = stripPickerArtifacts(selection.outerHTML || "");

    const exact = oldOuter ? replaceExactOnce(html, oldOuter, nextOuter) : null;
    if (exact) {
      html = exact;
      applied += 1;
      continue;
    }

    const $ = loadDoc(html);
    let node = findByPath($, selection.cssPath);
    if (node && selection.tagName) {
      const tag = String(node.prop("tagName") || "").toLowerCase();
      if (tag && tag !== selection.tagName.toLowerCase()) node = null;
    }
    if (!node) node = findByOuterGuess($, selection);

    if (!node || !node.length) {
      missed.push(n);
      continue;
    }

    node.replaceWith(nextOuter);
    html = serializeDoc($, html);
    applied += 1;
  }

  return { html, applied, missed };
}

/**
 * 若模型仍返回了整页 HTML：只从新文档取目标节点，写回旧文档。
 * 这样即使用户侧「整页重写」，也不会带上邻节点的误改。
 */
export function mergeSelectionsFromFullHtml(input: {
  baseHtml: string;
  nextHtml: string;
  selections: SelectionTarget[];
}): { html: string; applied: number; missed: number[] } {
  const $next = loadDoc(input.nextHtml);
  const patches: OuterPatch[] = [];

  for (const selection of input.selections) {
    const n = selection.mentionIndex ?? input.selections.indexOf(selection) + 1;
    let node = findByPath($next, selection.cssPath);
    if (!node) node = findByOuterGuess($next, selection);
    if (!node || !node.length) continue;
    const el = node.get(0);
    const outer = el ? $next.html(el) || "" : "";
    if (!outer) continue;
    patches.push({ mentionIndex: n, outerHTML: outer });
  }

  if (!patches.length) {
    return {
      html: input.baseHtml,
      applied: 0,
      missed: input.selections.map((s, i) => s.mentionIndex ?? i + 1),
    };
  }

  return applyOuterPatches({
    html: input.baseHtml,
    selections: input.selections,
    patches,
  });
}

/** 从模型输出里解析定点补丁；失败返回空数组 */
export function parseOuterPatches(raw: string, selections: SelectionTarget[]): OuterPatch[] {
  const text = raw.trim();
  const fenced = text.match(/```(?:json|html)?\s*([\s\S]*?)```/i);
  const body = (fenced ? fenced[1] : text).trim();

  const tryParse = (s: string): unknown => {
    try {
      return JSON.parse(s);
    } catch {
      return null;
    }
  };

  let data = tryParse(body);
  if (!data) {
    const arr = body.match(/\[[\s\S]*\]/);
    if (arr) data = tryParse(arr[0]);
  }
  if (!data) {
    const obj = body.match(/\{[\s\S]*\}/);
    if (obj) data = tryParse(obj[0]);
  }

  const toPatch = (item: unknown, fallbackIndex: number): OuterPatch | null => {
    if (!item || typeof item !== "object") return null;
    const row = item as Record<string, unknown>;
    const html =
      (typeof row.html === "string" && row.html) ||
      (typeof row.outerHTML === "string" && row.outerHTML) ||
      (typeof row.content === "string" && row.content) ||
      "";
    if (!html.trim() || /<!DOCTYPE|<html[\s>]/i.test(html)) return null;
    const i =
      typeof row.i === "number"
        ? row.i
        : typeof row.mentionIndex === "number"
          ? row.mentionIndex
          : typeof row.index === "number"
            ? row.index
            : fallbackIndex;
    return { mentionIndex: i, outerHTML: stripPickerArtifacts(html) };
  };

  if (Array.isArray(data)) {
    return data
      .map((item, idx) => toPatch(item, selections[idx]?.mentionIndex ?? idx + 1))
      .filter((p): p is OuterPatch => Boolean(p));
  }

  if (data && typeof data === "object") {
    const one = toPatch(data, selections[0]?.mentionIndex ?? 1);
    return one ? [one] : [];
  }

  // 容错：整段就是单个元素 HTML
  if (/^<[a-z][\s\S]*>$/i.test(body) && !/<html[\s>]/i.test(body)) {
    return [
      {
        mentionIndex: selections[0]?.mentionIndex ?? 1,
        outerHTML: stripPickerArtifacts(body),
      },
    ];
  }

  return [];
}
