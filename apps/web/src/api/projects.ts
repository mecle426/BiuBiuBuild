import { api, apiBase } from "./client";
import { getAnonId } from "../lib/anonId";

export type ProjectStatus = "idle" | "generating" | "ready" | "error";

export type Message = {
  id: string;
  role: "user" | "agent" | "system";
  agentName: string | null;
  content: string;
  selectionMeta: unknown;
  createdAt: string;
};

export type Artifact = {
  id: string;
  type: "html";
  variant: "single" | "A" | "B";
  version: number;
  mode: "normal" | "race";
  content: string;
  createdAt: string;
};

export type ProjectDetail = {
  id: string;
  title: string;
  status: ProjectStatus;
  selectedArtifactId: string | null;
  createdAt: string;
  updatedAt: string;
  messages: Message[];
  artifacts: Artifact[];
};

export type ProjectSummary = {
  id: string;
  title: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
};

export type SelectionMeta = {
  cssPath: string;
  tagName: string;
  outerHTML: string;
  label?: string;
  /** 文案中的 @n（1-based），多选过滤后保留原编号 */
  mentionIndex?: number;
};

export type NextSuggestionMeta = {
  kind: "next_suggestion";
  actionPrompt: string;
};

export function getNextSuggestion(meta: unknown): NextSuggestionMeta | null {
  if (!meta || typeof meta !== "object") return null;
  const m = meta as { kind?: unknown; actionPrompt?: unknown };
  if (m.kind !== "next_suggestion") return null;
  if (typeof m.actionPrompt !== "string" || !m.actionPrompt.trim()) return null;
  return { kind: "next_suggestion", actionPrompt: m.actionPrompt.trim() };
}

/** 取对话中最近一条未消费的下一步建议（跳过尾部用户消息） */
export function findLatestNextSuggestion(
  messages: Message[],
): { messageId: string; actionPrompt: string; display: string } | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg.role === "user") continue;
    const s = getNextSuggestion(msg.selectionMeta);
    if (s) {
      return {
        messageId: msg.id,
        actionPrompt: s.actionPrompt,
        display: msg.content,
      };
    }
  }
  return null;
}

export function listProjects() {
  return api<{ items: ProjectSummary[] }>("/api/projects");
}

export function createProject(body: { title?: string; templateId?: string | null }) {
  return api<ProjectSummary>("/api/projects", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function getProject(id: string) {
  return api<ProjectDetail>(`/api/projects/${id}`);
}

export function renameProject(id: string, title: string) {
  return api<ProjectSummary>(`/api/projects/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ title }),
  });
}

export function generate(
  id: string,
  body: {
    prompt: string;
    mode: "normal" | "race";
    selection?: SelectionMeta[] | null;
  },
) {
  return api<{ ok: boolean; projectId: string; status: string }>(
    `/api/projects/${id}/generate`,
    { method: "POST", body: JSON.stringify(body) },
  );
}

export function selectVariant(id: string, artifactId: string) {
  return api<{ selectedArtifactId: string }>(`/api/projects/${id}/select-variant`, {
    method: "POST",
    body: JSON.stringify({ artifactId }),
  });
}

export function restoreArtifact(id: string, artifactId: string) {
  return api<{
    selectedArtifactId: string;
    artifact: Pick<Artifact, "id" | "version" | "variant" | "content" | "createdAt">;
  }>(`/api/projects/${id}/restore`, {
    method: "POST",
    body: JSON.stringify({ artifactId }),
  });
}

export function createShare(id: string) {
  return api<{ id: string; urlPath: string }>(`/api/projects/${id}/share`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function downloadExport(id: string) {
  const res = await fetch(`${apiBase()}/api/projects/${id}/export`, {
    headers: { "X-Anon-Id": getAnonId() },
  });
  if (!res.ok) throw new Error("导出失败");
  const blob = await res.blob();
  const cd = res.headers.get("Content-Disposition") || "";
  const match = cd.match(/filename="(.+)"/);
  const filename = match?.[1] || `biubiu-${id}.html`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
