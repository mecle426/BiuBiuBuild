import { chatCompletion, isLlmConfigured } from "./llm.js";
import { ADVISOR_SYSTEM } from "./prompts.js";

export type NextSuggestion = {
  actionPrompt: string;
  display: string;
};

function clip(html: string, max = 60_000): string {
  if (html.length <= max) return html;
  return html.slice(0, max) + "\n<!-- truncated -->";
}

function parseSuggestion(raw: string): NextSuggestion | null {
  const text = raw.trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (fenced ? fenced[1] : text).trim();
  const jsonMatch = body.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;
  try {
    const data = JSON.parse(jsonMatch[0]) as {
      actionPrompt?: unknown;
      display?: unknown;
    };
    const actionPrompt =
      typeof data.actionPrompt === "string" ? data.actionPrompt.trim() : "";
    const display = typeof data.display === "string" ? data.display.trim() : "";
    if (!actionPrompt || !display) return null;
    return { actionPrompt: actionPrompt.slice(0, 500), display: display.slice(0, 800) };
  } catch {
    return null;
  }
}

export function offlineNextSuggestion(prompt: string): NextSuggestion {
  const tip = prompt.replace(/\s+/g, " ").trim().slice(0, 24) || "当前页面";
  return {
    actionPrompt: `在「${tip}」基础上：把主按钮改成更醒目的强调色，并加一句简短副标题说明用途`,
    display:
      "下一步可以试试：把主按钮换成更醒目的强调色，并加一句副标题说明用途。回复「可以」我就按这个改。",
  };
}

export async function runNextSuggestion(input: {
  prompt: string;
  html: string;
}): Promise<NextSuggestion> {
  if (!isLlmConfigured()) {
    return offlineNextSuggestion(input.prompt);
  }

  const user = `用户原需求：
${input.prompt}

当前已生成 HTML：
${clip(input.html)}`;

  try {
    const raw = await chatCompletion({
      system: ADVISOR_SYSTEM,
      user,
      temperature: 0.7,
      maxTokens: 220,
    });
    return parseSuggestion(raw) || offlineNextSuggestion(input.prompt);
  } catch {
    return offlineNextSuggestion(input.prompt);
  }
}

/** 用户是否在确认上一条建议 */
export function isAffirmativePrompt(prompt: string): boolean {
  const t = prompt.trim().toLowerCase();
  return /^(可以|好的?|行|没问题|同意|就这样|按这个(来|改|做)?|按建议(来|改|做)?|ok(ay)?|yes|yep|sure|go|do it)([，,。.!！？?\s]*)$/i.test(
    t,
  );
}

export function extractActionPrompt(
  selectionMeta: unknown,
): string | null {
  if (!selectionMeta || typeof selectionMeta !== "object") return null;
  const meta = selectionMeta as { kind?: unknown; actionPrompt?: unknown };
  if (meta.kind !== "next_suggestion") return null;
  if (typeof meta.actionPrompt !== "string") return null;
  const p = meta.actionPrompt.trim();
  return p || null;
}

/** 从最近消息中取尚未被新一轮需求覆盖的建议 */
export function findPendingSuggestion(
  messages: { role: string; selectionMeta: unknown }[],
): string | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const m = messages[i];
    if (m.role === "user") continue;
    const action = extractActionPrompt(m.selectionMeta);
    if (action) return action;
  }
  return null;
}
