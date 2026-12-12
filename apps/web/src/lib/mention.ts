import type { SelectionMeta } from "../api/projects";

export function mentionLabel(item: SelectionMeta, index: number): string {
  const textLabel = (item.label || "").trim();
  const tag = item.tagName || "el";
  if (textLabel && textLabel.toLowerCase() !== tag.toLowerCase()) {
    return `@${index + 1} <${tag}> ${textLabel}`;
  }
  return `@${index + 1} <${tag}>`;
}

/** 从文案中解析 @1 @2 …（1-based） */
export function parseMentionIndexes(prompt: string): number[] {
  const found = new Set<number>();
  const re = /@(\d+)\b/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(prompt))) {
    const n = Number(match[1]);
    if (Number.isFinite(n) && n >= 1) found.add(n);
  }
  return [...found].sort((a, b) => a - b);
}

/** 把选中目标写成短标签，便于拼进发给模型的需求文案 */
export function selectionTargetLabel(item: SelectionMeta, index = 0): string {
  const tag = item.tagName || "el";
  const text = (item.label || "").trim();
  if (text && text.toLowerCase() !== tag.toLowerCase()) return `@${index + 1} <${tag}>「${text}」`;
  return `@${index + 1} <${tag}>`;
}

/**
 * 单选：无需手写 @，自动绑定该元素（并在 prompt 中显式带上目标，避免模型丢掉上下文）。
 * 多选：必须用 @n 指定；返回被引用的元素（保持 @ 编号对应的原始序号信息）。
 */
export function resolveSelectionsForPrompt(
  prompt: string,
  selections: SelectionMeta[],
): { ok: true; selections: SelectionMeta[]; prompt: string } | { ok: false; message: string } {
  if (!selections.length) {
    return { ok: true, selections: [], prompt };
  }

  if (selections.length === 1) {
    const target = selections[0];
    const indexes = parseMentionIndexes(prompt);
    // 未写 @ 时补上目标，保证 Planner/Builder 用户消息里也能看到要改谁
    const boundPrompt =
      indexes.length > 0
        ? prompt
        : `只改 ${selectionTargetLabel(target, 0)}：${prompt}`;
    return {
      ok: true,
      selections: [{ ...target, mentionIndex: 1 }],
      prompt: boundPrompt,
    };
  }

  const indexes = parseMentionIndexes(prompt);
  if (!indexes.length) {
    return {
      ok: false,
      message: "已选多个元素，请在输入中用 @1 @2 指定要修改的目标",
    };
  }

  const picked: SelectionMeta[] = [];
  const invalid: number[] = [];
  for (const n of indexes) {
    const item = selections[n - 1];
    if (!item) invalid.push(n);
    else picked.push({ ...item, mentionIndex: n });
  }

  if (invalid.length) {
    return {
      ok: false,
      message: `找不到 ${invalid.map((n) => `@${n}`).join("、")}，当前可选 @1–@${selections.length}`,
    };
  }

  return { ok: true, selections: picked, prompt };
}
