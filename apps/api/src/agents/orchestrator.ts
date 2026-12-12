import { ArtifactVariant, GenerationMode, Prisma } from "@prisma/client";
import { emitSse } from "../lib/bus.js";
import { AppError } from "../lib/errors.js";
import {
  applyOuterPatches,
  mergeSelectionsFromFullHtml,
  parseOuterPatches,
} from "../lib/domPatch.js";
import { demoFallbackHtml, extractHtml, previewFromPartial } from "../lib/html.js";
import { prisma } from "../lib/prisma.js";
import { findPendingSuggestion, isAffirmativePrompt } from "./advisor.js";
import { runBuilder, runFixer } from "./builder.js";
import { classifyIntent } from "./intent.js";
import { isLlmConfigured } from "./llm.js";
import { runPlanner } from "./planner.js";

type Selection = {
  tagName: string;
  cssPath: string;
  outerHTML: string;
  label?: string;
  mentionIndex?: number;
};

function historyText(
  messages: { role: string; agentName: string | null; content: string }[],
): string {
  return messages
    .slice(-12)
    .map((m) => {
      const who = m.role === "user" ? "用户" : m.agentName || "agent";
      return `${who}: ${m.content.slice(0, 500)}`;
    })
    .join("\n");
}

async function resolveHtml(raw: string, prompt: string): Promise<string> {
  let html = extractHtml(raw);
  if (html) return html;
  const fixed = await runFixer({ prompt, raw });
  html = extractHtml(fixed);
  if (html) return html;
  throw new AppError("LLM_FAILED", "无法解析为可运行 HTML", 502);
}

/** 定点修改：只把目标节点补丁写回原 HTML，避免整页重写误伤邻元素 */
async function resolveSelectionHtml(input: {
  raw: string;
  prompt: string;
  currentHtml: string;
  selections: Selection[];
}): Promise<string> {
  const { currentHtml, selections, raw, prompt } = input;
  if (!currentHtml) return resolveHtml(raw, prompt);

  const patches = parseOuterPatches(raw, selections);
  if (patches.length) {
    const result = applyOuterPatches({ html: currentHtml, selections, patches });
    if (result.applied > 0) return result.html;
  }

  const full = extractHtml(raw);
  if (full) {
    const merged = mergeSelectionsFromFullHtml({
      baseHtml: currentHtml,
      nextHtml: full,
      selections,
    });
    if (merged.applied > 0) return merged.html;
  }

  // 再让模型按补丁格式重试一次
  const retry = await runBuilder({
    prompt: `${prompt}\n\n上次输出无法精确写回。请只输出 JSON 数组补丁，不要整页 HTML。`,
    plan: "只返回目标节点修改后的 outerHTML JSON 补丁",
    historyText: "",
    currentHtml,
    selections,
  });
  const retryPatches = parseOuterPatches(retry, selections);
  if (retryPatches.length) {
    const result = applyOuterPatches({
      html: currentHtml,
      selections,
      patches: retryPatches,
    });
    if (result.applied > 0) return result.html;
  }

  const retryFull = extractHtml(retry);
  if (retryFull) {
    const merged = mergeSelectionsFromFullHtml({
      baseHtml: currentHtml,
      nextHtml: retryFull,
      selections,
    });
    if (merged.applied > 0) return merged.html;
  }

  throw new AppError("LLM_FAILED", "定点修改未能精确写回选中元素，请重试或换种描述", 502);
}

function createPreviewEmitter(projectId: string) {
  let lastAt = 0;
  return (full: string, force = false) => {
    const now = Date.now();
    if (!force && now - lastAt < 180) return;
    const html = force
      ? extractHtml(full) || previewFromPartial(full)
      : previewFromPartial(full);
    if (!html) return;
    lastAt = now;
    emitSse(projectId, "preview", { html, streaming: true });
  };
}

async function sleep(ms: number) {
  await new Promise((r) => setTimeout(r, ms));
}

function newAgentMsgId() {
  return `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/** 压缩 Planner 输出：去掉套话与空行，最多保留 4 条要点 */
function compactPlannerText(raw: string): string {
  const fluff =
    /单文件\s*HTML|内联\s*(CSS|JS|JavaScript)|不要外部依赖|零依赖|iframe|完整 HTML|不要输出|Markdown|代码块/i;
  const lines = raw
    .split(/\n+/)
    .map((l) => l.replace(/^[\s*•\-]+/, "").replace(/^\d+[\.\)、]\s*/, "").trim())
    .filter((l) => l && !fluff.test(l) && l.length > 2);

  const uniq: string[] = [];
  for (const line of lines) {
    const key = line.slice(0, 18);
    if (uniq.some((u) => u.startsWith(key) || key.startsWith(u.slice(0, 18)))) continue;
    uniq.push(line);
    if (uniq.length >= 4) break;
  }

  if (!uniq.length) {
    return raw.replace(/\s+/g, " ").trim().slice(0, 120) || "按需求实现页面结构与核心交互。";
  }
  return uniq.map((l, i) => `${i + 1}. ${l}`).join("\n");
}

/** 把一段文本按字符流式推给前端 */
async function streamAgentText(opts: {
  projectId: string;
  agentName: string;
  text: string;
  persist?: boolean;
  messageId?: string;
  charDelayMs?: number;
}) {
  const id = opts.messageId || newAgentMsgId();
  const text = opts.text;
  emitSse(opts.projectId, "agent_delta", {
    id,
    agentName: opts.agentName,
    content: "",
    done: false,
  });

  let acc = "";
  const step = Math.max(1, Math.ceil(text.length / 48));
  for (let i = 0; i < text.length; i += step) {
    const chunk = text.slice(i, i + step);
    acc += chunk;
    emitSse(opts.projectId, "agent_delta", {
      id,
      agentName: opts.agentName,
      delta: chunk,
      content: acc,
      done: false,
    });
    await sleep(opts.charDelayMs ?? 16);
  }

  emitSse(opts.projectId, "agent_delta", {
    id,
    agentName: opts.agentName,
    content: acc,
    done: true,
  });

  if (opts.persist) {
    await prisma.message.create({
      data: {
        projectId: opts.projectId,
        role: "agent",
        agentName: opts.agentName,
        content: acc,
      },
    });
  }
  return id;
}

/** 离线 Demo：分段推送预览（head 阶段 previewFromPartial 会返回 null，自然跳过白屏） */
async function emitOfflineProgress(projectId: string, finalHtml: string) {
  const emitPreview = createPreviewEmitter(projectId);
  const step = Math.max(60, Math.floor(finalHtml.length / 18));
  for (let i = step; i < finalHtml.length; i += step) {
    emitPreview(finalHtml.slice(0, i));
    await sleep(70);
  }
  emitPreview(finalHtml, true);
}

export async function runGenerate(opts: {
  projectId: string;
  prompt: string;
  mode: "normal" | "race";
  selections?: Selection[] | null;
}) {
  const { projectId } = opts;
  const selections = opts.selections?.length ? opts.selections : null;
  const mode = selections ? "normal" : opts.mode;
  const userSaid = opts.prompt;

  await prisma.project.update({
    where: { id: projectId },
    data: { status: "generating" },
  });

  // 先读历史，判断「可以」是否确认上一条建议
  const before = await prisma.project.findUniqueOrThrow({
    where: { id: projectId },
    include: {
      messages: { orderBy: { createdAt: "asc" }, take: 40 },
      artifacts: { orderBy: { createdAt: "desc" }, take: 6 },
    },
  });

  let prompt = userSaid;
  let acceptedSuggestion = false;
  if (!selections && isAffirmativePrompt(userSaid)) {
    const pending = findPendingSuggestion(before.messages);
    if (pending) {
      prompt = pending;
      acceptedSuggestion = true;
    }
  }

  await prisma.message.create({
    data: {
      projectId,
      role: "user",
      content: userSaid,
      selectionMeta: selections
        ? (selections as Prisma.InputJsonValue)
        : acceptedSuggestion
          ? ({ kind: "accept_suggestion", actionPrompt: prompt } as Prisma.InputJsonValue)
          : undefined,
    },
  });

  if (acceptedSuggestion) {
    await streamAgentText({
      projectId,
      agentName: "Builder",
      text: `好的，按上次建议继续：${prompt}`,
      persist: false,
    });
  }

  try {
    const project = await prisma.project.findUniqueOrThrow({
      where: { id: projectId },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
        artifacts: { orderBy: { createdAt: "desc" }, take: 6 },
      },
    });

    const selected =
      project.artifacts.find((a) => a.id === project.selectedArtifactId) ||
      project.artifacts[0];
    const currentHtml = selected?.content || "";
    const hist = historyText(project.messages);

    // 点选修改 / 确认建议：视为相关，跳过意图闸门
    if (!selections && !acceptedSuggestion) {
      const intent = await classifyIntent({
        prompt,
        historyText: hist,
        currentHtml,
        projectTitle: project.title,
      });

      if (!intent.relevant) {
        const reply =
          intent.reply ||
          `我识别到意图是「${intent.intentLabel}」，和当前项目关系不大。请改成具体的页面生成或修改需求。`;
        await streamAgentText({
          projectId,
          agentName: "Guide",
          text: `意图：${intent.intentLabel}\n\n${reply}`,
          persist: true,
        });
        await prisma.project.update({
          where: { id: projectId },
          data: { status: "ready" },
        });
        emitSse(projectId, "done", {
          status: "ready",
          selectedArtifactId: project.selectedArtifactId,
          skipped: true,
          intent: {
            intent: intent.intent,
            intentLabel: intent.intentLabel,
          },
        });
        return;
      }

      // 相关时轻量提示意图（不阻断生成）
      await streamAgentText({
        projectId,
        agentName: "Guide",
        text: `已识别意图：${intent.intentLabel}`,
        persist: false,
      });
    }

    let plan: string;
    let htmlA: string;
    let htmlB: string | null = null;
    if (!isLlmConfigured()) {
      plan = acceptedSuggestion
        ? `按建议修改：${prompt}`
        : "离线 Demo：用本地模板生成可交互页面。";
      await streamAgentText({
        projectId,
        agentName: "Planner",
        text: plan,
        persist: true,
      });

      if (mode === "race") {
        htmlA = demoFallbackHtml(prompt + " · 方案 A 极简");
        htmlB = demoFallbackHtml(prompt + " · 方案 B 强调视觉");
        await emitOfflineProgress(projectId, htmlA);
        await streamAgentText({
          projectId,
          agentName: "Builder-A",
          text: "已生成方案 A（离线 Demo）",
          persist: true,
        });
        await streamAgentText({
          projectId,
          agentName: "Builder-B",
          text: "已生成方案 B（离线 Demo）",
          persist: true,
        });
      } else {
        if (currentHtml && selections?.length) {
          const patched = applyOuterPatches({
            html: currentHtml,
            selections,
            patches: selections.map((s, i) => {
              const n = s.mentionIndex ?? i + 1;
              const tip = prompt.replace(/只改 @[^：:]+[：:]/, "").trim().slice(0, 24);
              const next = s.outerHTML.replace(
                /(>)([^<]*)(<\/)/,
                `$1${tip || "已修改"}$3`,
              );
              return { mentionIndex: n, outerHTML: next === s.outerHTML ? s.outerHTML : next };
            }),
          });
          htmlA =
            patched.applied > 0
              ? patched.html
              : demoFallbackHtml(`已按点选修改 ${selections.length} 个元素：${prompt}`);
        } else {
          htmlA = demoFallbackHtml(prompt);
        }
        await emitOfflineProgress(projectId, htmlA);
        await streamAgentText({
          projectId,
          agentName: "Builder",
          text: "已生成可预览应用（离线 Demo）",
          persist: true,
        });
      }
    } else {
      const plannerId = newAgentMsgId();
      emitSse(projectId, "agent_delta", {
        id: plannerId,
        agentName: "Planner",
        content: "",
        done: false,
      });
      plan = await runPlanner({
        prompt,
        historyText: hist,
        currentHtml,
        selections,
        compact: acceptedSuggestion,
        onDelta: (_chunk, full) => {
          emitSse(projectId, "agent_delta", {
            id: plannerId,
            agentName: "Planner",
            content: full,
            done: false,
          });
        },
      });
      // 去掉 Planner 常见套话，只留要点
      plan = compactPlannerText(plan);
      emitSse(projectId, "agent_delta", {
        id: plannerId,
        agentName: "Planner",
        content: plan,
        done: true,
      });
      await prisma.message.create({
        data: {
          projectId,
          role: "agent",
          agentName: "Planner",
          content: plan,
        },
      });

      const emitPreview = createPreviewEmitter(projectId);

      if (mode === "race") {
        await streamAgentText({
          projectId,
          agentName: "Builder",
          text: "正在并行生成方案 A / B…",
          persist: false,
        });
        const [rawA, rawB] = await Promise.all([
          runBuilder({
            prompt,
            plan,
            historyText: hist,
            currentHtml,
            styleSeed: "minimal",
            onDelta: (_c, full) => emitPreview(full),
          }),
          runBuilder({
            prompt,
            plan,
            historyText: hist,
            currentHtml,
            styleSeed: "expressive",
          }),
        ]);
        htmlA = await resolveHtml(rawA, prompt);
        htmlB = await resolveHtml(rawB, prompt);
        emitPreview(htmlA, true);
        await streamAgentText({
          projectId,
          agentName: "Builder-A",
          text: "已生成方案 A",
          persist: true,
        });
        await streamAgentText({
          projectId,
          agentName: "Builder-B",
          text: "已生成方案 B",
          persist: true,
        });
      } else if (selections?.length && currentHtml) {
        await streamAgentText({
          projectId,
          agentName: "Builder",
          text: `正在定点修改 ${selections.length} 个元素…`,
          persist: false,
        });
        // 定点修改输出 JSON 补丁，不把中间 token 当 HTML 预览
        emitSse(projectId, "preview", { html: currentHtml, streaming: true });
        const raw = await runBuilder({
          prompt,
          plan,
          historyText: hist,
          currentHtml,
          selections,
        });
        htmlA = await resolveSelectionHtml({
          raw,
          prompt,
          currentHtml,
          selections,
        });
        emitPreview(htmlA, true);
        await streamAgentText({
          projectId,
          agentName: "Builder",
          text: `已定点更新 ${selections.length} 个元素`,
          persist: true,
        });
      } else {
        await streamAgentText({
          projectId,
          agentName: "Builder",
          text: "正在编写页面…",
          persist: false,
        });
        const raw = await runBuilder({
          prompt,
          plan,
          historyText: hist,
          currentHtml,
          selections,
          onDelta: (_c, full) => emitPreview(full),
        });
        htmlA = await resolveHtml(raw, prompt);
        emitPreview(htmlA, true);
        await streamAgentText({
          projectId,
          agentName: "Builder",
          text: "已生成可预览应用",
          persist: true,
        });
      }
    }

    const agg = await prisma.artifact.aggregate({
      where: { projectId },
      _max: { version: true },
    });
    const nextVersion = (agg._max.version ?? 0) + 1;
    const genMode: GenerationMode = mode === "race" ? "race" : "normal";

    if (mode === "race" && htmlB) {
      const a = await prisma.artifact.create({
        data: {
          projectId,
          content: htmlA,
          version: nextVersion,
          variant: ArtifactVariant.A,
          mode: genMode,
        },
      });
      const b = await prisma.artifact.create({
        data: {
          projectId,
          content: htmlB,
          version: nextVersion,
          variant: ArtifactVariant.B,
          mode: genMode,
        },
      });
      await prisma.project.update({
        where: { id: projectId },
        data: { status: "ready", selectedArtifactId: a.id },
      });
      maybeRename(projectId, prompt);
      emitSse(projectId, "artifact", {
        id: a.id,
        variant: "A",
        version: nextVersion,
      });
      emitSse(projectId, "artifact", {
        id: b.id,
        variant: "B",
        version: nextVersion,
      });
      emitSse(projectId, "done", {
        status: "ready",
        selectedArtifactId: a.id,
      });
      return;
    }

    const art = await prisma.artifact.create({
      data: {
        projectId,
        content: htmlA,
        version: nextVersion,
        variant: ArtifactVariant.single,
        mode: genMode,
      },
    });
    await prisma.project.update({
      where: { id: projectId },
      data: { status: "ready", selectedArtifactId: art.id },
    });
    maybeRename(projectId, prompt);
    emitSse(projectId, "artifact", {
      id: art.id,
      variant: "single",
      version: nextVersion,
    });
    emitSse(projectId, "done", {
      status: "ready",
      selectedArtifactId: art.id,
    });
  } catch (err) {
    const code = err instanceof AppError ? err.code : "INTERNAL";
    const message = err instanceof Error ? err.message : "生成失败";
    await prisma.project.update({
      where: { id: projectId },
      data: { status: "error" },
    });
    emitSse(projectId, "error", { code, message });
  }
}

async function maybeRename(projectId: string, prompt: string) {
  const p = await prisma.project.findUnique({ where: { id: projectId } });
  if (!p || p.title !== "未命名项目") return;
  const title = prompt.replace(/\s+/g, " ").trim().slice(0, 20) || "未命名项目";
  await prisma.project.update({ where: { id: projectId }, data: { title } });
}
