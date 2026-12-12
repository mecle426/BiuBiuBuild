import { EventEmitter } from "node:events";

const buses = new Map<string, EventEmitter>();

export function bus(projectId: string): EventEmitter {
  let b = buses.get(projectId);
  if (!b) {
    b = new EventEmitter();
    b.setMaxListeners(50);
    buses.set(projectId, b);
  }
  return b;
}

export type SseEventName =
  | "agent_step"
  | "agent_delta"
  | "preview"
  | "artifact"
  | "done"
  | "error";

export function emitSse(projectId: string, event: SseEventName, data: unknown) {
  bus(projectId).emit("sse", { event, data });
}
