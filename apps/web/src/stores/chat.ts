import { defineStore } from "pinia";
import { ref } from "vue";
import type { Message, ProjectStatus, SelectionMeta } from "../api/projects";
import { generate } from "../api/projects";
import { subscribeProjectEvents } from "../api/sse";
import { usePreviewStore } from "./preview";

export type ChatMessage = Message & {
  /** 客户端流式输出中 */
  streaming?: boolean;
};

export const useChatStore = defineStore("chat", () => {
  const messages = ref<ChatMessage[]>([]);
  const status = ref<ProjectStatus>("idle");
  const errorMessage = ref("");
  const pendingSelections = ref<SelectionMeta[]>([]);
  const raceMode = ref(false);

  function hydrate(msgs: Message[], projectStatus: ProjectStatus) {
    messages.value = msgs.map((m) => ({ ...m, streaming: false }));
    status.value = projectStatus;
    errorMessage.value = "";
  }

  function setSelections(list: SelectionMeta[]) {
    pendingSelections.value = list;
  }

  function clearSelections() {
    pendingSelections.value = [];
  }

  function removeSelection(index: number) {
    pendingSelections.value = pendingSelections.value.filter((_, i) => i !== index);
  }

  function upsertAgentDelta(d: {
    id: string;
    agentName: string;
    content?: string;
    delta?: string;
    done?: boolean;
    suggestion?: { kind?: string; actionPrompt?: string };
  }) {
    const idx = messages.value.findIndex((m) => m.id === d.id);
    const suggestionMeta =
      d.suggestion?.kind === "next_suggestion" && d.suggestion.actionPrompt
        ? {
            kind: "next_suggestion" as const,
            actionPrompt: d.suggestion.actionPrompt,
          }
        : undefined;

    if (idx < 0) {
      messages.value = [
        ...messages.value,
        {
          id: d.id,
          role: "agent",
          agentName: d.agentName,
          content: d.content ?? d.delta ?? "",
          selectionMeta: suggestionMeta ?? null,
          createdAt: new Date().toISOString(),
          streaming: !d.done,
        },
      ];
      return;
    }

    const prev = messages.value[idx];
    const nextContent =
      d.content !== undefined
        ? d.content
        : d.delta
          ? prev.content + d.delta
          : prev.content;

    const next = [...messages.value];
    next[idx] = {
      ...prev,
      agentName: d.agentName || prev.agentName,
      content: nextContent,
      streaming: !d.done,
      selectionMeta:
        suggestionMeta !== undefined
          ? suggestionMeta
          : d.done
            ? prev.selectionMeta
            : prev.selectionMeta,
    };
    messages.value = next;
  }

  /** 兼容旧 agent_step：落到一条流式消息 */
  function appendAgentStep(d: {
    agentName: string;
    content: string;
    suggestion?: { kind?: string; actionPrompt?: string };
  }) {
    if (d.agentName === "System") return;
    const id = `evt-${Date.now()}-${d.agentName}-${Math.random().toString(36).slice(2, 6)}`;
    upsertAgentDelta({
      id,
      agentName: d.agentName,
      content: "",
      done: false,
    });
    // 前端本地打字机，避免整段蹦出
    const text = d.content || "";
    const step = Math.max(1, Math.ceil(text.length / 36));
    let i = 0;
    const tick = () => {
      i = Math.min(text.length, i + step);
      upsertAgentDelta({
        id,
        agentName: d.agentName,
        content: text.slice(0, i),
        done: i >= text.length,
        suggestion: i >= text.length ? d.suggestion : undefined,
      });
      if (i < text.length) window.setTimeout(tick, 18);
    };
    tick();
  }

  async function send(
    projectId: string,
    prompt: string,
    onDone: () => Promise<void>,
    overrideSelections?: SelectionMeta[] | null,
  ) {
    if (!prompt.trim() || status.value === "generating") return;
    status.value = "generating";
    errorMessage.value = "";

    const preview = usePreviewStore();
    preview.beginStream();

    const selections =
      overrideSelections !== undefined
        ? [...(overrideSelections || [])]
        : [...pendingSelections.value];
    pendingSelections.value = [];

    const localUser: ChatMessage = {
      id: `local-${Date.now()}`,
      role: "user",
      agentName: null,
      content: prompt,
      selectionMeta: selections.length ? selections : null,
      createdAt: new Date().toISOString(),
      streaming: false,
    };
    messages.value = [...messages.value, localUser];

    const sub = subscribeProjectEvents(projectId, {
      onEvent: (event, data) => {
        if (event === "preview") {
          const d = data as { html?: string; streaming?: boolean };
          if (d.html) preview.setLivePreview(d.html);
          return;
        }
        if (event === "agent_delta") {
          upsertAgentDelta(
            data as {
              id: string;
              agentName: string;
              content?: string;
              delta?: string;
              done?: boolean;
              suggestion?: { kind?: string; actionPrompt?: string };
            },
          );
          return;
        }
        if (event === "agent_step") {
          appendAgentStep(
            data as {
              agentName: string;
              content: string;
              suggestion?: { kind?: string; actionPrompt?: string };
            },
          );
          return;
        }
        if (event === "error") {
          const d = data as { message: string };
          status.value = "error";
          errorMessage.value = d.message || "生成失败";
          preview.endStream();
        }
        if (event === "done") {
          status.value = "ready";
        }
      },
      onError: (err) => {
        status.value = "error";
        errorMessage.value = err instanceof Error ? err.message : "事件流断开";
        preview.endStream();
      },
    });

    try {
      await sub.ready;
      await generate(projectId, {
        prompt,
        mode: raceMode.value ? "race" : "normal",
        selection: selections.length ? selections : null,
      });
      await waitUntilNotGenerating(90_000);
      await onDone();
      preview.endStream();
    } catch (err) {
      status.value = "error";
      errorMessage.value = err instanceof Error ? err.message : "生成失败";
      preview.endStream();
    } finally {
      sub.abort();
    }
  }

  function waitUntilNotGenerating(timeoutMs: number) {
    return new Promise<void>((resolve) => {
      const start = Date.now();
      const timer = setInterval(() => {
        if (status.value !== "generating" || Date.now() - start > timeoutMs) {
          clearInterval(timer);
          resolve();
        }
      }, 200);
    });
  }

  return {
    messages,
    status,
    errorMessage,
    pendingSelections,
    raceMode,
    hydrate,
    setSelections,
    clearSelections,
    removeSelection,
    send,
  };
});
