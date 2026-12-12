<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";

export type GuideStep = {
  title: string;
  body: string;
  /** CSS selector，缺省则居中卡片 */
  target?: string;
  placement?: "top" | "bottom" | "left" | "right" | "center";
};

const props = defineProps<{
  open: boolean;
  steps: GuideStep[];
}>();

const emit = defineEmits<{
  close: [];
  finish: [];
}>();

const index = ref(0);
const hole = ref({ top: 0, left: 0, width: 0, height: 0, ready: false });
const tipStyle = ref<Record<string, string>>({});
const tipEl = ref<HTMLElement | null>(null);

const step = computed(() => props.steps[index.value] || null);
const isLast = computed(() => index.value >= props.steps.length - 1);
const progress = computed(() =>
  props.steps.length ? `${index.value + 1} / ${props.steps.length}` : "",
);

function measure() {
  const s = props.steps[index.value];
  if (!s?.target) {
    hole.value = { top: 0, left: 0, width: 0, height: 0, ready: false };
    tipStyle.value = {
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
    };
    return;
  }
  const el = document.querySelector(s.target) as HTMLElement | null;
  if (!el) {
    hole.value = { top: 0, left: 0, width: 0, height: 0, ready: false };
    tipStyle.value = {
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
    };
    return;
  }
  const pad = 10;
  const r = el.getBoundingClientRect();
  hole.value = {
    top: Math.max(8, r.top - pad),
    left: Math.max(8, r.left - pad),
    width: Math.min(window.innerWidth - 16, r.width + pad * 2),
    height: Math.min(window.innerHeight - 16, r.height + pad * 2),
    ready: true,
  };

  const placement = s.placement || "bottom";
  const gap = 14;
  const tipW = tipEl.value?.offsetWidth || 320;
  const tipH = tipEl.value?.offsetHeight || 180;
  let top = r.bottom + gap;
  let left = r.left + r.width / 2 - tipW / 2;

  if (placement === "top") top = r.top - tipH - gap;
  if (placement === "left") {
    top = r.top + r.height / 2 - tipH / 2;
    left = r.left - tipW - gap;
  }
  if (placement === "right") {
    top = r.top + r.height / 2 - tipH / 2;
    left = r.right + gap;
  }
  if (placement === "center") {
    top = window.innerHeight / 2 - tipH / 2;
    left = window.innerWidth / 2 - tipW / 2;
  }

  top = Math.min(Math.max(12, top), window.innerHeight - tipH - 12);
  left = Math.min(Math.max(12, left), window.innerWidth - tipW - 12);
  tipStyle.value = {
    top: `${top}px`,
    left: `${left}px`,
    transform: "none",
  };
}

async function refresh() {
  await nextTick();
  measure();
  requestAnimationFrame(measure);
}

function next() {
  if (isLast.value) {
    emit("finish");
    emit("close");
    return;
  }
  index.value += 1;
}

function prev() {
  if (index.value <= 0) return;
  index.value -= 1;
}

function skip() {
  emit("close");
}

watch(
  () => props.open,
  async (open) => {
    if (!open) return;
    index.value = 0;
    await refresh();
  },
);

watch(index, async () => {
  if (!props.open) return;
  await refresh();
});

onMounted(() => {
  window.addEventListener("resize", refresh);
  window.addEventListener("scroll", refresh, true);
});

onUnmounted(() => {
  window.removeEventListener("resize", refresh);
  window.removeEventListener("scroll", refresh, true);
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open && step"
      class="fixed inset-0 z-[80]"
      role="dialog"
      aria-modal="true"
      aria-label="工作台引导"
    >
      <!-- dim + spotlight -->
      <svg class="pointer-events-none absolute inset-0 h-full w-full">
        <defs>
          <mask id="biubiu-guide-mask">
            <rect width="100%" height="100%" fill="white" />
            <rect
              v-if="hole.ready"
              :x="hole.left"
              :y="hole.top"
              :width="hole.width"
              :height="hole.height"
              rx="16"
              ry="16"
              fill="black"
            />
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(28, 25, 23, 0.58)"
          mask="url(#biubiu-guide-mask)"
        />
      </svg>

      <button
        type="button"
        class="absolute inset-0 cursor-default"
        aria-label="跳过蒙层"
        @click="skip"
      />

      <div
        v-if="hole.ready"
        class="pointer-events-none absolute rounded-2xl ring-2 ring-teal-400/80 ring-offset-2 ring-offset-transparent transition-all duration-300"
        :style="{
          top: `${hole.top}px`,
          left: `${hole.left}px`,
          width: `${hole.width}px`,
          height: `${hole.height}px`,
          boxShadow: '0 0 0 1px rgba(45,212,191,0.35), 0 18px 50px rgba(13,115,119,0.25)',
        }"
      />

      <div
        ref="tipEl"
        class="absolute z-[81] w-[min(340px,calc(100vw-24px))] animate-fade-up rounded-2xl border border-stone-200/90 bg-white p-4 shadow-[0_24px_60px_rgba(20,17,15,0.22)]"
        :style="tipStyle"
        @click.stop
      >
        <div class="mb-2 flex items-center justify-between gap-2">
          <span class="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-teal-800">
            工作台引导 · {{ progress }}
          </span>
          <button type="button" class="text-xs text-stone-400 hover:text-stone-600" @click="skip">
            跳过
          </button>
        </div>
        <h3 class="font-display text-lg font-semibold tracking-tight text-stone-900">
          {{ step.title }}
        </h3>
        <p class="mt-2 text-sm leading-relaxed text-stone-600">
          {{ step.body }}
        </p>
        <div class="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            class="btn-ghost !px-3 !py-1.5 !text-xs"
            :disabled="index === 0"
            @click="prev"
          >
            上一步
          </button>
          <button type="button" class="btn-primary !px-4 !py-2 !text-xs" @click="next">
            {{ isLast ? "开始使用" : "下一步" }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
