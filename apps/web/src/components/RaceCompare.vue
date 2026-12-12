<script setup lang="ts">
import type { Artifact } from "../api/projects";

defineProps<{ a: Artifact; b: Artifact; selectedId: string | null }>();
defineEmits<{ choose: [id: string] }>();
</script>

<template>
  <div class="grid h-full min-h-0 gap-3 overflow-hidden md:grid-cols-2">
    <div
      v-for="item in [
        { art: a, label: '方案 A · 极简', accent: 'border-teal-600 ring-teal-600/25' },
        { art: b, label: '方案 B · 强调', accent: 'border-orange-500 ring-orange-500/25' },
      ]"
      :key="item.art.id"
      class="flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition"
      :class="selectedId === item.art.id ? item.accent + ' ring-2' : 'border-stone-200'"
    >
      <div class="flex shrink-0 items-center justify-between border-b border-stone-100 bg-stone-50/80 px-3 py-2 text-xs">
        <span class="font-semibold text-stone-600">{{ item.label }}</span>
        <button type="button" class="btn-primary !rounded-lg !px-2.5 !py-1 !text-[11px]" @click="$emit('choose', item.art.id)">
          选用
        </button>
      </div>
      <div class="relative min-h-0 flex-1 overflow-hidden">
        <iframe
          class="absolute inset-0 h-full w-full border-0"
          sandbox="allow-scripts"
          :srcdoc="item.art.content"
          :title="item.label"
        />
      </div>
    </div>
  </div>
</template>
