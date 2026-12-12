import { chatCompletionStream } from "./llm.js";
import { PLANNER_SYSTEM, plannerSystemWithSelection } from "./prompts.js";

type SelectionItem = {
  tagName: string;
  cssPath: string;
  outerHTML: string;
  label?: string;
  mentionIndex?: number;
};

export async function runPlanner(input: {
  prompt: string;
  historyText: string;
  currentHtml: string;
  selections?: SelectionItem[] | null;
  /** 按建议执行时用更短计划 */
  compact?: boolean;
  onDelta?: (chunk: string, full: string) => void;
}): Promise<string> {
  const system = input.selections?.length
    ? plannerSystemWithSelection(input.selections)
    : input.compact
      ? `你是 Planner。用户已确认一条修改建议。只输出 1 行中文：将执行什么修改。≤40 字。不要套话。`
      : PLANNER_SYSTEM;

  const htmlHint = input.currentHtml
    ? `当前已有页面（摘要可忽略细节）：长度 ${input.currentHtml.length} 字符`
    : "当前无页面，需新建";

  const selectionHint = input.selections?.length
    ? `定点目标（计划必须只围绕这些节点）：\n${input.selections
        .map((s, i) => {
          const n = s.mentionIndex ?? i + 1;
          const label = s.label ? `「${s.label}」` : "";
          return `- @${n} <${s.tagName}>${label} path=${s.cssPath}`;
        })
        .join("\n")}\n\n`
    : "";

  const user = input.compact
    ? `将执行的修改：\n${input.prompt}`
    : `${selectionHint}用户需求：
${input.prompt}

${htmlHint}

最近对话（仅供避免重复已完成事项）：
${input.historyText || "(无)"}`;

  return chatCompletionStream({
    system,
    user,
    temperature: input.selections?.length || input.compact ? 0.2 : 0.35,
    maxTokens: input.compact ? 80 : 160,
    onDelta: input.onDelta,
  });
}
