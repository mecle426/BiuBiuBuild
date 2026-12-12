import { chatCompletion, chatCompletionStream } from "./llm.js";
import {
  BUILDER_SYSTEM,
  FIXER_SYSTEM,
  builderSystemWithSelection,
  builderSystemWithStyle,
} from "./prompts.js";

function clipHtml(html: string, max = 100_000): string {
  if (html.length <= max) return html;
  return html.slice(0, max) + "\n<!-- truncated -->";
}

type SelectionItem = {
  tagName: string;
  cssPath: string;
  outerHTML: string;
  label?: string;
  mentionIndex?: number;
};

function formatSelectionHint(
  selections?: SelectionItem[] | null,
): string {
  if (!selections?.length) return "";
  const lines = selections.map((s, i) => {
    const n = s.mentionIndex ?? i + 1;
    const label = s.label ? `「${s.label}」` : "";
    return `- @${n} <${s.tagName}>${label} path=${s.cssPath}`;
  });
  return `定点修改目标（必须只改这些节点，禁止动兄弟/相邻/父级）：
${lines.join("\n")}

`;
}

function buildUser(input: {
  prompt: string;
  plan: string;
  historyText: string;
  currentHtml: string;
  selections?: SelectionItem[] | null;
}): string {
  if (input.selections?.length) {
    const targets = input.selections
      .map((s, i) => {
        const n = s.mentionIndex ?? i + 1;
        return `### @${n} <${s.tagName}>${s.label ? ` ${s.label}` : ""}
path: ${s.cssPath}
outerHTML:
${s.outerHTML}`;
      })
      .join("\n\n");
    return `${formatSelectionHint(input.selections)}用户需求：
${input.prompt}

Planner 计划：
${input.plan}

目标节点（只改这些）：
${targets}

页面上下文（只读参考，禁止整页输出）：
${clipHtml(input.currentHtml || "(无)", 24_000)}`;
  }

  return `用户需求：
${input.prompt}

Planner 计划：
${input.plan}

当前 HTML（可能为空）：
${clipHtml(input.currentHtml || "(无)")}

最近对话摘要：
${input.historyText || "(无)"}`;
}

/** 去掉点选注入残留，避免 LLM 按脏 HTML 误匹配相邻节点 */
function sanitizeSelection(item: SelectionItem): SelectionItem {
  let outer = item.outerHTML || "";
  outer = outer
    .replace(/\s*biubiu-pick-(?:hover|selected)/g, "")
    .replace(/\s*class="\s*"/g, "")
    .replace(/<span[^>]*class="[^"]*biubiu-pick-badge[^"]*"[^>]*>[\s\S]*?<\/span>/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return { ...item, outerHTML: outer.slice(0, 2000) };
}

function pickSystem(input: {
  selections?: SelectionItem[] | null;
  styleSeed?: "minimal" | "expressive";
}): string {
  if (input.selections?.length) {
    return builderSystemWithSelection(input.selections.map(sanitizeSelection));
  }
  if (input.styleSeed) {
    return builderSystemWithStyle(input.styleSeed);
  }
  return BUILDER_SYSTEM;
}

export async function runBuilder(input: {
  prompt: string;
  plan: string;
  historyText: string;
  currentHtml: string;
  selections?: SelectionItem[] | null;
  styleSeed?: "minimal" | "expressive";
  onDelta?: (chunk: string, full: string) => void;
}): Promise<string> {
  const system = pickSystem(input);
  const user = buildUser({
    prompt: input.prompt,
    plan: input.plan,
    historyText: input.historyText,
    currentHtml: input.currentHtml,
    selections: input.selections,
  });
  const temperature = input.selections?.length
    ? 0.15
    : input.styleSeed === "expressive"
      ? 0.85
      : 0.55;

  const maxTokens = input.selections?.length ? 2500 : undefined;

  if (input.onDelta) {
    return chatCompletionStream({
      system,
      user,
      temperature,
      maxTokens,
      onDelta: input.onDelta,
    });
  }
  return chatCompletion({ system, user, temperature, maxTokens });
}

export async function runFixer(input: { prompt: string; raw: string }): Promise<string> {
  const user = `用户需求：
${input.prompt}

上一次错误输出：
${input.raw.slice(0, 8000)}`;
  return chatCompletion({ system: FIXER_SYSTEM, user, temperature: 0.3 });
}
