<script setup lang="ts">
defineProps<{
  html: string;
  emptyText?: string;
  loading?: boolean;
  streaming?: boolean;
}>();
</script>

<template>
  <div class="relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_18px_40px_rgba(20,17,15,0.08)]">
    <div class="flex shrink-0 items-center gap-2 border-b border-stone-100 bg-stone-50/90 px-3 py-2">
      <span class="h-2.5 w-2.5 rounded-full bg-rose-400" />
      <span class="h-2.5 w-2.5 rounded-full bg-amber-400" />
      <span class="h-2.5 w-2.5 rounded-full bg-emerald-400" />
      <div class="ml-2 flex-1 truncate rounded-md bg-white px-2 py-1 text-[11px] text-stone-400 ring-1 ring-stone-200">
        preview://biubiu-build
      </div>
      <span
        v-if="streaming && html"
        class="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800"
      >
        {{ loading ? "实时修改中" : "实时生成中" }}
      </span>
    </div>

    <div class="relative min-h-0 flex-1 overflow-hidden">
      <!-- 有实时 HTML 时不遮挡，只在角落轻提示 -->
      <div
        v-if="loading && !html"
        class="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white/80 backdrop-blur-sm"
      >
        <div class="relative h-12 w-12">
          <span class="orbit-dot absolute inset-0 rounded-full border-2 border-teal-500/40" />
          <span
            class="absolute inset-2 animate-spin rounded-full border-2 border-transparent border-t-teal-700 border-r-orange-500"
          />
        </div>
        <p class="text-sm font-medium text-stone-600">Agent 正在规划 / 编写 / 构建预览…</p>
        <div class="h-1.5 w-40 overflow-hidden rounded-full bg-stone-100">
          <div class="h-full w-1/2 rounded-full bg-gradient-to-r from-teal-600 to-orange-500 loading-shimmer" />
        </div>
      </div>

      <div
        v-else-if="!html"
        class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_30%_20%,rgba(13,115,119,0.08),transparent_45%),radial-gradient(circle_at_80%_70%,rgba(232,93,4,0.08),transparent_40%)] px-6 text-center"
      >
        <div class="grid h-16 w-16 place-items-center rounded-2xl border border-dashed border-teal-700/30 bg-white/70 text-2xl shadow-sm">
          ▤
        </div>
        <p class="max-w-xs text-sm leading-relaxed text-stone-500">
          {{ emptyText || "生成完成后，应用将在这里实时预览" }}
        </p>
      </div>

      <template v-else>
        <iframe
          title="preview"
          class="absolute inset-0 h-full w-full border-0 bg-white"
          sandbox="allow-scripts"
          :srcdoc="html"
        />
        <div
          v-if="loading && streaming"
          class="pointer-events-none absolute bottom-3 right-3 z-10 rounded-full bg-stone-900/80 px-3 py-1 text-[11px] text-white shadow-lg"
        >
          页面实时更新中…
        </div>
      </template>
    </div>
  </div>
</template>
