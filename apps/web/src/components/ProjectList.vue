<script setup lang="ts">
import type { ProjectSummary } from "../api/projects";

defineProps<{ items: ProjectSummary[]; loading?: boolean }>();
defineEmits<{ open: [id: string] }>();

function formatTime(v: string) {
  return new Date(v).toLocaleString();
}

function statusClass(status: string) {
  switch (status) {
    case "ready":
      return "bg-emerald-100 text-emerald-800";
    case "generating":
      return "bg-amber-100 text-amber-800";
    case "error":
      return "bg-rose-100 text-rose-800";
    default:
      return "bg-stone-100 text-stone-600";
  }
}
</script>

<template>
  <div class="space-y-3">
    <div v-if="loading" class="space-y-3">
      <div v-for="i in 3" :key="i" class="h-20 rounded-2xl loading-shimmer" />
    </div>

    <div
      v-else-if="!items.length"
      class="panel-glass flex flex-col items-center justify-center gap-3 px-6 py-14 text-center"
    >
      <div class="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-teal-700 to-teal-900 text-2xl text-white shadow-lg">
        ✦
      </div>
      <p class="font-display text-lg font-semibold">还没有项目</p>
      <p class="max-w-sm text-sm text-stone-500">新建空白项目，或从上方模板一键开始。</p>
    </div>

    <button
      v-for="item in items"
      :key="item.id"
      type="button"
      class="group flex w-full items-center gap-4 rounded-2xl border border-stone-200/80 bg-white/75 px-4 py-4 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-teal-700/30 hover:bg-white hover:shadow-[0_14px_30px_rgba(20,17,15,0.07)]"
      @click="$emit('open', item.id)"
    >
      <div
        class="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-stone-800 to-teal-900 font-display text-sm font-bold text-white shadow-inner transition group-hover:scale-105"
      >
        {{ item.title.slice(0, 1) || "B" }}
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <span class="truncate font-semibold tracking-tight">{{ item.title }}</span>
          <span class="status-pill" :class="statusClass(item.status)">{{ item.status }}</span>
        </div>
        <div class="mt-1 text-xs text-stone-500">更新于 {{ formatTime(item.updatedAt) }}</div>
      </div>
      <span class="text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-teal-700">→</span>
    </button>
  </div>
</template>
