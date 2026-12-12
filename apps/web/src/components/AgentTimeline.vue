<script setup lang="ts">
import type { Message } from "../api/projects";
import { getNextSuggestion } from "../api/projects";
import type { ChatMessage } from "../stores/chat";

defineProps<{ messages: Array<Message | ChatMessage> }>();

function agentTone(name: string | null, role: string) {
  if (role === "user") return "from-teal-700 to-teal-900";
  if (!name) return "from-stone-600 to-stone-800";
  if (name.includes("Guide")) return "from-amber-500 to-orange-700";
  if (name.includes("Planner")) return "from-sky-600 to-teal-700";
  if (name.includes("Builder-B")) return "from-orange-500 to-amber-700";
  if (name.includes("Builder")) return "from-emerald-600 to-teal-800";
  if (name.includes("Fixer")) return "from-slate-600 to-stone-800";
  return "from-stone-600 to-stone-800";
}

function label(m: Message) {
  if (m.role === "user") return "You";
  if (getNextSuggestion(m.selectionMeta)) return "Builder · 建议";
  if (m.agentName === "Guide") return "Guide · 意图";
  return m.agentName || "Agent";
}

function isSuggestion(m: Message) {
  return Boolean(getNextSuggestion(m.selectionMeta));
}

function formatTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(+d)) return "";
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const hm = d.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  if (sameDay) return hm;
  const md = d.toLocaleDateString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
  });
  return `${md} ${hm}`;
}
</script>

<template>
  <div class="space-y-3 pr-1">
    <div
      v-if="!messages.length"
      class="flex min-h-[140px] flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300/80 bg-white/40 px-4 text-center"
    >
      <div class="mb-3 flex -space-x-2">
        <span class="h-8 w-8 rounded-full bg-gradient-to-br from-sky-500 to-teal-600 ring-2 ring-white" />
        <span class="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-800 ring-2 ring-white" />
      </div>
      <p class="text-sm font-medium text-stone-600">Agent 待命中</p>
      <p class="mt-1 text-xs text-stone-400">发送需求后，这里会展示 Planner / Builder 协作过程</p>
    </div>

    <div
      v-for="m in messages"
      :key="m.id"
      class="flex gap-3 animate-fade-up"
      :class="m.role === 'user' ? 'flex-row-reverse' : ''"
    >
      <div
        class="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br text-[10px] font-bold text-white shadow-md"
        :class="agentTone(m.agentName, m.role)"
      >
        {{ label(m).slice(0, 1) }}
      </div>
      <div
        class="max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-sm"
        :class="
          m.role === 'user'
            ? 'rounded-tr-md bg-gradient-to-br from-teal-800 to-teal-950 text-teal-50'
            : isSuggestion(m)
              ? 'rounded-tl-md border border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-white'
              : 'rounded-tl-md border border-stone-200/90 bg-white/90'
        "
      >
        <div
          class="mb-1 flex items-baseline justify-between gap-3"
          :class="m.role === 'user' ? 'flex-row-reverse' : ''"
        >
          <span
            class="text-[10px] font-semibold uppercase tracking-[0.14em]"
            :class="m.role === 'user' ? 'text-teal-200/80' : 'text-stone-400'"
          >
            {{ label(m) }}
          </span>
          <time
            class="shrink-0 text-[10px] tabular-nums"
            :class="m.role === 'user' ? 'text-teal-200/70' : 'text-stone-400'"
            :datetime="m.createdAt"
          >
            {{ formatTime(m.createdAt) }}
          </time>
        </div>
        <div class="whitespace-pre-wrap text-sm leading-relaxed">
          {{ m.content }}<span
            v-if="'streaming' in m && m.streaming"
            class="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-current opacity-70"
          />
        </div>
      </div>
    </div>
  </div>
</template>
