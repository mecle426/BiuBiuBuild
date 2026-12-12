<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import type { SelectionMeta } from "../api/projects";
import { mentionLabel, resolveSelectionsForPrompt } from "../lib/mention";
import ModeToggle from "./ModeToggle.vue";

const props = defineProps<{
  disabled?: boolean;
  raceMode?: boolean;
  pickMode?: boolean;
  pickDisabled?: boolean;
  selections?: SelectionMeta[];
}>();

const emit = defineEmits<{
  send: [payload: { prompt: string; selections: SelectionMeta[] }];
  "update:raceMode": [v: boolean];
  "update:pickMode": [v: boolean];
  clearSelections: [];
  removeSelection: [index: number];
}>();

const text = ref("");
const mentionError = ref("");
const showMentionMenu = ref(false);
const mentionFilter = ref("");
const mentionIndex = ref(0);
const textareaRef = ref<HTMLTextAreaElement | null>(null);
const mentionStart = ref<number | null>(null);

const list = computed(() => props.selections || []);
const multi = computed(() => list.value.length > 1);
const single = computed(() => list.value.length === 1);

const filteredMentions = computed(() => {
  const q = mentionFilter.value.toLowerCase();
  return list.value
    .map((item, index) => ({ item, index, label: mentionLabel(item, index) }))
    .filter((row) => {
      if (!q) return true;
      return (
        row.label.toLowerCase().includes(q) ||
        String(row.index + 1).includes(q) ||
        (row.item.tagName || "").toLowerCase().includes(q)
      );
    });
});

const placeholder = computed(() => {
  if (single.value) {
    const tip = mentionLabel(list.value[0], 0).replace(/^@1\s*/, "");
    return `直接描述怎么改 ${tip}（单个元素无需 @）`;
  }
  if (multi.value) {
    return `输入 @ 选择元素，例如：@1 改成红色，@2 字号加大`;
  }
  return "描述你想做的应用，例如：做一个带筛选的待办清单";
});

const sendLabel = computed(() => {
  if (single.value) return "修改选中元素";
  if (multi.value) return "修改选中元素";
  return "生成应用";
});

watch(
  () => list.value.length,
  () => {
    mentionError.value = "";
    if (!multi.value) {
      showMentionMenu.value = false;
      mentionStart.value = null;
    }
  },
);

function openMentionMenu(start: number, filter: string) {
  if (!multi.value) return;
  mentionStart.value = start;
  mentionFilter.value = filter;
  mentionIndex.value = 0;
  showMentionMenu.value = true;
}

function closeMentionMenu() {
  showMentionMenu.value = false;
  mentionStart.value = null;
  mentionFilter.value = "";
}

function onInput() {
  mentionError.value = "";
  if (!multi.value) {
    closeMentionMenu();
    return;
  }
  const el = textareaRef.value;
  if (!el) return;
  const pos = el.selectionStart ?? text.value.length;
  const before = text.value.slice(0, pos);
  const match = before.match(/@(\d*[^\s@]*)$/);
  if (match) {
    openMentionMenu(pos - match[0].length, match[1] || "");
  } else {
    closeMentionMenu();
  }
}

async function insertMention(index: number) {
  const token = `@${index + 1}`;
  const el = textareaRef.value;
  const start = mentionStart.value ?? text.value.length;
  const pos = el?.selectionStart ?? text.value.length;
  const before = text.value.slice(0, start);
  const after = text.value.slice(pos);
  const needsSpace = after.length === 0 || !/^\s/.test(after);
  text.value = `${before}${token}${needsSpace ? " " : ""}${after}`;
  closeMentionMenu();
  await nextTick();
  if (el) {
    const caret = before.length + token.length + (needsSpace ? 1 : 0);
    el.focus();
    el.setSelectionRange(caret, caret);
  }
}

function onKeydown(e: KeyboardEvent) {
  if (showMentionMenu.value && filteredMentions.value.length) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      mentionIndex.value = (mentionIndex.value + 1) % filteredMentions.value.length;
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      mentionIndex.value =
        (mentionIndex.value - 1 + filteredMentions.value.length) % filteredMentions.value.length;
      return;
    }
    if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      const row = filteredMentions.value[mentionIndex.value];
      if (row) void insertMention(row.index);
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      closeMentionMenu();
      return;
    }
  }

  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    submit();
  }
}

function onBlur() {
  window.setTimeout(() => closeMentionMenu(), 120);
}

function submit() {
  const v = text.value.trim();
  if (!v || props.disabled) return;

  const resolved = resolveSelectionsForPrompt(v, list.value);
  if (!resolved.ok) {
    mentionError.value = resolved.message;
    if (multi.value) {
      showMentionMenu.value = true;
      mentionStart.value = text.value.length;
      mentionFilter.value = "";
    }
    return;
  }

  emit("send", { prompt: resolved.prompt, selections: resolved.selections });
  text.value = "";
  mentionError.value = "";
  closeMentionMenu();
}

</script>

<template>
  <div class="shrink-0 space-y-3 border-t border-stone-200/70 pt-3">
    <div
      v-if="list.length"
      class="rounded-xl border px-3 py-2"
      :class="
        multi
          ? 'border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50'
          : 'border-teal-200 bg-gradient-to-r from-teal-50 to-cyan-50'
      "
    >
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <p
            class="text-xs font-semibold"
            :class="multi ? 'text-orange-900' : 'text-teal-900'"
          >
            <template v-if="single">已选 1 个元素 · 直接说改动即可</template>
            <template v-else>已选 {{ list.length }} 个 · 输入 @ 指定要改的</template>
          </p>
          <div class="mt-1.5 flex flex-wrap gap-1.5">
            <button
              v-for="(item, index) in list"
              :key="`${item.cssPath}-${index}`"
              type="button"
              class="inline-flex max-w-full items-center gap-1 rounded-lg border bg-white/90 px-2 py-1 text-[11px] transition"
              :class="
                multi
                  ? 'border-orange-200 text-orange-950 hover:border-orange-400'
                  : 'border-teal-200 text-teal-950'
              "
              :title="multi ? `插入 ${mentionLabel(item, index)}` : item.cssPath"
              @click="multi ? insertMention(index) : emit('removeSelection', index)"
            >
              <span
                class="grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white"
                :class="multi ? 'bg-orange-500' : 'bg-teal-700'"
              >
                {{ index + 1 }}
              </span>
              <span class="truncate">{{ mentionLabel(item, index) }}</span>
              <span
                v-if="!multi"
                class="text-teal-400"
                @click.stop="emit('removeSelection', index)"
              >×</span>
            </button>
          </div>
        </div>
        <button
          type="button"
          class="shrink-0 text-[11px] font-semibold underline"
          :class="multi ? 'text-orange-800' : 'text-teal-800'"
          @click="emit('clearSelections')"
        >
          清空
        </button>
      </div>
      <p v-if="multi" class="mt-1.5 text-[10px] text-orange-800/70">
        点击上方标签可插入 @；也可在输入框直接键入 @
      </p>
    </div>

    <div class="flex flex-col gap-2 sm:flex-row">
      <ModeToggle
        :model-value="Boolean(raceMode)"
        :disabled="disabled || list.length > 0"
        title="Race 双方案"
        hint="一次生成两版，左右对比选用"
        tone="teal"
        @update:model-value="emit('update:raceMode', $event)"
      >
        <template #icon>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="1.5" y="2.5" width="5.5" height="11" rx="1.2" stroke="currentColor" stroke-width="1.4" />
            <rect x="9" y="2.5" width="5.5" height="11" rx="1.2" stroke="currentColor" stroke-width="1.4" />
          </svg>
        </template>
      </ModeToggle>

      <ModeToggle
        :model-value="Boolean(pickMode)"
        :disabled="disabled || pickDisabled"
        title="点选修改"
        hint="多选后用 @ 指定；单选直接描述"
        tone="orange"
        @update:model-value="emit('update:pickMode', $event)"
      >
        <template #icon>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3 2.5 L3 12.5 L6.2 9.8 L8.1 14 L9.6 13.3 L7.7 9.1 L11.5 9.1 Z" fill="currentColor" />
          </svg>
        </template>
      </ModeToggle>
    </div>

    <p v-if="mentionError" class="text-xs font-medium text-rose-600">{{ mentionError }}</p>
    <p v-else class="text-[11px] text-stone-400">
      {{ disabled ? "生成中…" : "Enter 发送 · Shift+Enter 换行" }}
    </p>

    <div class="relative rounded-2xl border border-stone-200 bg-white/90 p-2 shadow-inner focus-within:border-teal-700/40 focus-within:ring-2 focus-within:ring-teal-700/15">
      <div
        v-if="showMentionMenu && filteredMentions.length"
        class="absolute bottom-[calc(100%-4px)] left-2 right-2 z-20 overflow-hidden rounded-xl border border-orange-200 bg-white shadow-xl"
      >
        <p class="border-b border-orange-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-orange-700/80">
          选择要修改的元素
        </p>
        <button
          v-for="(row, i) in filteredMentions"
          :key="row.index"
          type="button"
          class="flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition"
          :class="i === mentionIndex ? 'bg-orange-50 text-orange-950' : 'hover:bg-stone-50'"
          @mousedown.prevent="insertMention(row.index)"
        >
          <span class="grid h-5 w-5 place-items-center rounded-full bg-orange-500 text-[10px] font-bold text-white">
            {{ row.index + 1 }}
          </span>
          <span class="truncate">{{ row.label }}</span>
        </button>
      </div>

      <textarea
        ref="textareaRef"
        v-model="text"
        rows="3"
        class="w-full resize-none border-0 bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-stone-400"
        :placeholder="placeholder"
        :disabled="disabled"
        @input="onInput"
        @keydown="onKeydown"
        @blur="onBlur"
      />
      <div class="flex justify-end px-1 pb-1">
        <button
          type="button"
          class="btn-primary !px-4 !py-2"
          :disabled="disabled || !text.trim()"
          @click="submit"
        >
          <span v-if="disabled" class="flex items-center gap-2">
            <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            生成中
          </span>
          <span v-else>{{ sendLabel }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
