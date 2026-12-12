import { apiBase } from "./client";
import { getAnonId } from "../lib/anonId";

export type SseHandlers = {
  onEvent: (event: string, data: unknown) => void;
  onError?: (err: unknown) => void;
};

export function subscribeProjectEvents(
  projectId: string,
  handlers: SseHandlers,
): { abort: () => void; ready: Promise<void> } {
  const controller = new AbortController();
  let resolveReady!: () => void;
  const ready = new Promise<void>((r) => {
    resolveReady = r;
  });

  (async () => {
    try {
      const res = await fetch(`${apiBase()}/api/projects/${projectId}/events`, {
        headers: { "X-Anon-Id": getAnonId() },
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        throw new Error(`SSE 连接失败: ${res.status}`);
      }
      resolveReady();

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let eventName = "message";
      let dataLines: string[] = [];

      const flush = () => {
        if (!dataLines.length) return;
        const raw = dataLines.join("\n");
        dataLines = [];
        try {
          handlers.onEvent(eventName, JSON.parse(raw));
        } catch {
          handlers.onEvent(eventName, raw);
        }
        eventName = "message";
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split("\n");
        buf = parts.pop() || "";
        for (const line of parts) {
          if (line.startsWith(":")) continue;
          if (line.startsWith("event:")) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            dataLines.push(line.slice(5).trim());
          } else if (line === "") {
            flush();
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        handlers.onError?.(err);
      }
    } finally {
      resolveReady();
    }
  })();

  return {
    abort: () => controller.abort(),
    ready,
  };
}
