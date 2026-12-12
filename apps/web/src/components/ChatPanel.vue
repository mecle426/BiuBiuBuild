<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import type { Message, SelectionMeta } from "../api/projects";
import AgentTimeline from "./AgentTimeline.vue";
import Composer from "./Composer.vue";

const props = defineProps<{
  messages: Message[];
  disabled?: boolean;
  raceMode?: boolean;
  pickMode?: boolean;
  pickDisabled?: boolean;
  selections?: SelectionMeta[];
  errorMessage?: string;
}>();

const emit = defineEmits<{
  send: [payload: { prompt: string; selections: SelectionMeta[] }];
  "update:raceMode": [v: boolean];
  "update:pickMode": [v: boolean];
  clearSelections: [];
  removeSelection: [index: number];
  retry: [];
}>();

const scrollEl = ref<HTMLElement | null>(null);
const bottomAnchor = ref<HTMLElement | null>(null);

async function scrollToLatest(behavior: ScrollBehavior = "auto") {
  await nextTick();
  const el = scrollEl.value;
  if (!el) return;
  if (bottomAnchor.value) {
    bottomAnchor.value.scrollIntoView({ block: "end", behavior });
  } else {
    el.scrollTop = el.scrollHeight;
  }
}

watch(
  () => props.messages.map((m) => m.id).join("|"),
  (ids, prev) => {
    if (!props.messages.length) return;
    // 进入页面 / 切换项目首次灌入：瞬间到底；生成过程追加：平滑滚到底
    const initial = prev === undefined || prev === "";
    scrollToLatest(initial ? "auto" : "smooth");
  },
  { immediate: true },
);
</script>

<template>
  <div class="flex h-full min-h-0 flex-col overflow-hidden">
    <div
      ref="scrollEl"
      class="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-xl bg-gradient-to-b from-white/40 to-transparent p-1"
    >
      <AgentTimeline :messages="messages" />
      <div ref="bottomAnchor" class="h-px w-full" aria-hidden="true" />
    </div>
    <div
      v-if="errorMessage"
      class="mt-2 flex shrink-0 items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
    >
      <span>{{ errorMessage }}</span>
      <button type="button" class="font-semibold underline" @click="$emit('retry')">重试</button>
    </div>
    <div data-guide="composer" class="shrink-0">
      <Composer
        :disabled="disabled"
        :race-mode="raceMode"
        :pick-mode="pickMode"
        :pick-disabled="pickDisabled"
        :selections="selections"
        @send="emit('send', $event)"
        @update:race-mode="$emit('update:raceMode', $event)"
        @update:pick-mode="$emit('update:pickMode', $event)"
        @clear-selections="$emit('clearSelections')"
        @remove-selection="$emit('removeSelection', $event)"
      />
    </div>
  </div>
</template>
