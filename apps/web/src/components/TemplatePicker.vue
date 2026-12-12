<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { listTemplates, type TemplateItem } from "../api/templates";

const emit = defineEmits<{ pick: [id: string] }>();
const items = ref<TemplateItem[]>([]);

const visuals: Record<string, { tone: string; badge: string; pattern: string }> = {
  company: {
    tone: "from-slate-900 to-blue-800",
    badge: "官网",
    pattern: "company",
  },
  landing: {
    tone: "from-orange-600 to-amber-800",
    badge: "落地页",
    pattern: "landing",
  },
  dashboard: {
    tone: "from-slate-800 to-teal-950",
    badge: "仪表盘",
    pattern: "dashboard",
  },
};

onMounted(async () => {
  try {
    const res = await listTemplates();
    items.value = res.items;
  } catch {
    items.value = [];
  }
});

const enriched = computed(() =>
  items.value.map((t) => ({
    ...t,
    visual: visuals[t.slug] || {
      tone: "from-stone-700 to-stone-900",
      badge: "模板",
      pattern: "company",
    },
  })),
);
</script>

<template>
  <div class="grid gap-4 sm:grid-cols-3">
    <button
      v-for="t in enriched"
      :key="t.id"
      type="button"
      class="group overflow-hidden rounded-2xl border border-stone-200/80 bg-white/80 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-teal-700/35 hover:shadow-[0_18px_40px_rgba(13,115,119,0.12)]"
      @click="emit('pick', t.id)"
    >
      <div class="relative h-28 overflow-hidden bg-gradient-to-br p-4 text-white" :class="t.visual.tone">
        <div class="absolute inset-0 opacity-30">
          <div
            v-if="t.visual.pattern === 'company'"
            class="absolute inset-3 flex flex-col justify-between"
          >
            <div class="flex items-center justify-between">
              <div class="h-2.5 w-16 rounded bg-white/55" />
              <div class="flex gap-1">
                <div class="h-1.5 w-6 rounded bg-white/25" />
                <div class="h-1.5 w-6 rounded bg-white/25" />
                <div class="h-1.5 w-8 rounded-full bg-white/45" />
              </div>
            </div>
            <div class="space-y-1.5">
              <div class="h-3 w-3/4 rounded bg-white/60" />
              <div class="h-2 w-1/2 rounded bg-white/30" />
              <div class="mt-2 flex gap-1.5">
                <div class="h-5 w-14 rounded-full bg-sky-300/70" />
                <div class="h-5 w-14 rounded-full bg-white/25" />
              </div>
            </div>
            <div class="grid grid-cols-3 gap-1">
              <div class="h-8 rounded bg-white/20" />
              <div class="h-8 rounded bg-white/30" />
              <div class="h-8 rounded bg-white/15" />
            </div>
          </div>
          <div
            v-else-if="t.visual.pattern === 'landing'"
            class="absolute inset-0 flex items-end p-4"
          >
            <div class="w-full space-y-2">
              <div class="h-3 w-2/3 rounded bg-white/60" />
              <div class="h-2 w-1/2 rounded bg-white/35" />
              <div class="mt-2 flex gap-2">
                <div class="h-5 w-14 rounded-full bg-white/70" />
                <div class="h-5 w-14 rounded-full bg-white/30" />
              </div>
            </div>
          </div>
          <div v-else class="absolute inset-3 grid grid-cols-4 gap-1.5">
            <div class="h-7 rounded-md bg-white/25" />
            <div class="h-7 rounded-md bg-white/40" />
            <div class="h-7 rounded-md bg-white/20" />
            <div class="h-7 rounded-md bg-white/30" />
            <div class="col-span-3 flex items-end gap-1 rounded-md bg-white/10 px-1.5 pb-1 pt-2">
              <div class="h-5 flex-1 rounded-sm bg-teal-300/50" />
              <div class="h-7 flex-1 rounded-sm bg-teal-200/60" />
              <div class="h-4 flex-1 rounded-sm bg-teal-300/40" />
              <div class="h-8 flex-1 rounded-sm bg-teal-100/70" />
              <div class="h-6 flex-1 rounded-sm bg-teal-300/45" />
            </div>
            <div class="space-y-1 rounded-md bg-white/10 p-1">
              <div class="h-1.5 rounded bg-white/35" />
              <div class="h-1.5 w-2/3 rounded bg-white/25" />
              <div class="h-1.5 w-4/5 rounded bg-white/20" />
            </div>
          </div>
        </div>
        <span class="relative rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur">
          {{ t.visual.badge }}
        </span>
        <div
          class="absolute bottom-3 right-3 grid h-8 w-8 place-items-center rounded-full bg-white/20 text-sm opacity-0 transition group-hover:opacity-100"
        >
          →
        </div>
      </div>
      <div class="p-4">
        <div class="font-display text-lg font-semibold tracking-tight">{{ t.title }}</div>
        <p class="mt-1.5 text-sm leading-relaxed text-stone-500">{{ t.description }}</p>
      </div>
    </button>
  </div>
</template>
