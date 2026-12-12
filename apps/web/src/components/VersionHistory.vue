<script setup lang="ts">
import { computed, ref } from "vue";
import type { Artifact } from "../api/projects";

const props = defineProps<{
  versions: Artifact[];
  selectedId: string | null;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  restore: [artifactId: string];
}>();

const open = ref(false);
const restoringId = ref<string | null>(null);

const currentVersion = computed(() => {
  const cur = props.versions.find((v) => v.id === props.selectedId);
  return cur ? `v${cur.version}` : null;
});

function formatTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(+d)) return "";
  return d.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function variantTag(v: Artifact) {
  if (v.variant === "A") return "A";
  if (v.variant === "B") return "B";
  return v.mode === "race" ? "Race" : "单";
}

async function onRestore(id: string) {
  if (props.disabled || id === props.selectedId) return;
  restoringId.value = id;
  try {
    emit("restore", id);
    open.value = false;
  } finally {
    restoringId.value = null;
  }
}
</script>

<template>
  <div class="relative">
    <button
      type="button"
      class="btn-ghost inline-flex items-center gap-1.5"
      :disabled="disabled || !versions.length"
      @click="open = !open"
    >
      版本管理
      <span v-if="currentVersion" class="text-xs text-stone-400">{{ currentVersion }}</span>
    </button>

    <div
      v-if="open"
      class="absolute right-0 z-30 mt-2 w-72 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-[0_16px_40px_rgba(20,17,15,0.12)]"
    >
      <div class="border-b border-stone-100 px-3 py-2 text-xs font-medium text-stone-500">
        历史版本 · 点击回滚
      </div>
      <ul class="max-h-72 overflow-y-auto py-1">
        <li v-for="v in versions" :key="v.id">
          <button
            type="button"
            class="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm transition hover:bg-stone-50"
            :class="v.id === selectedId ? 'bg-teal-50/80' : ''"
            :disabled="disabled || restoringId === v.id"
            @click="onRestore(v.id)"
          >
            <span
              class="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[11px] font-semibold"
              :class="
                v.id === selectedId
                  ? 'bg-teal-700 text-white'
                  : 'bg-stone-100 text-stone-600'
              "
            >
              v{{ v.version }}
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate font-medium text-stone-800">
                {{ variantTag(v) }} · {{ formatTime(v.createdAt) }}
              </span>
              <span class="block text-[11px] text-stone-400">
                {{ v.id === selectedId ? "当前预览" : "回滚到此版本" }}
              </span>
            </span>
          </button>
        </li>
        <li v-if="!versions.length" class="px-3 py-4 text-center text-xs text-stone-400">
          暂无历史版本
        </li>
      </ul>
    </div>

    <button
      v-if="open"
      type="button"
      class="fixed inset-0 z-20 cursor-default"
      aria-label="关闭版本列表"
      @click="open = false"
    />
  </div>
</template>
