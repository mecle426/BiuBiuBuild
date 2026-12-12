<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import ProjectList from "../components/ProjectList.vue";
import TemplatePicker from "../components/TemplatePicker.vue";
import { useProjectStore } from "../stores/project";

const router = useRouter();
const projectStore = useProjectStore();
const creating = ref(false);
const stageStep = ref(0);

const stageLines = [
  { who: "你", tone: "you", text: "做一个带筛选的待办～" },
  { who: "Planner", tone: "planner", text: "好，拆成列表 + 完成态 + 筛选" },
  { who: "Builder", tone: "builder", text: "正在码 HTML，马上预览…" },
  { who: "预览", tone: "preview", text: "好了！可以点选继续改" },
];

const stickers = [
  { id: "zap", label: "秒出预览", x: "8%", y: "18%", rot: -8 },
  { id: "cursor", label: "点哪改哪", x: "78%", y: "22%", rot: 6 },
  { id: "spark", label: "Race 双开", x: "86%", y: "58%", rot: -4 },
  { id: "bubble", label: "说人话就行", x: "4%", y: "62%", rot: 5 },
];

let stageTimer: number | undefined;

onMounted(() => {
  void projectStore.fetchList();
  stageTimer = window.setInterval(() => {
    stageStep.value = (stageStep.value + 1) % stageLines.length;
  }, 2300);
});

onUnmounted(() => {
  if (stageTimer) window.clearInterval(stageTimer);
});

async function createBlank() {
  if (creating.value) return;
  creating.value = true;
  try {
    const p = await projectStore.create(null);
    await router.push(`/p/${p.id}`);
  } finally {
    creating.value = false;
  }
}

async function createFromTemplate(templateId: string) {
  if (creating.value) return;
  creating.value = true;
  try {
    const p = await projectStore.create(templateId);
    await router.push(`/p/${p.id}`);
  } finally {
    creating.value = false;
  }
}

function open(id: string) {
  void router.push(`/p/${id}`);
}
</script>

<template>
  <div class="home relative overflow-hidden">
    <div class="pointer-events-none absolute inset-0" aria-hidden="true">
      <div class="orb orb-a animate-float" />
      <div class="orb orb-b animate-float" style="animation-delay: -2.8s" />
      <div class="orb orb-c animate-float" style="animation-delay: -4.6s" />
      <div class="mesh" />

      <!-- decorative SVG constellation -->
      <svg class="deco-svg" viewBox="0 0 1200 800" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          class="squiggle"
          d="M80 140 C160 80, 240 200, 320 140 S480 60, 560 130"
          stroke="#0d7377"
          stroke-width="2"
          stroke-linecap="round"
          opacity="0.18"
        />
        <path
          class="squiggle delay"
          d="M760 620 C840 560, 920 700, 1020 640 S1140 560, 1180 600"
          stroke="#e85d04"
          stroke-width="2"
          stroke-linecap="round"
          opacity="0.16"
        />
        <g class="spin-slow" transform="translate(980 120)">
          <circle r="46" stroke="#0d7377" stroke-width="1.2" stroke-dasharray="4 8" opacity="0.25" />
          <circle r="4" cx="46" fill="#e85d04" opacity="0.55" />
        </g>
        <g class="spin-slow reverse" transform="translate(160 520)">
          <circle r="34" stroke="#e85d04" stroke-width="1.2" stroke-dasharray="3 7" opacity="0.22" />
          <circle r="3.5" cy="-34" fill="#0d7377" opacity="0.5" />
        </g>
        <!-- stars -->
        <path class="twinkle-svg" d="M210 90 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 z" fill="#0d7377" opacity="0.35" />
        <path class="twinkle-svg d2" d="M1080 260 l2.5 7 7 2.5 -7 2.5 -2.5 7 -2.5 -7 -7 -2.5 7 -2.5 z" fill="#e85d04" opacity="0.4" />
        <path class="twinkle-svg d3" d="M640 70 l2 5.5 5.5 2 -5.5 2 -2 5.5 -2 -5.5 -5.5 -2 5.5 -2 z" fill="#0d7377" opacity="0.28" />
      </svg>
    </div>

    <div class="relative mx-auto max-w-6xl px-6 pb-20 pt-7">
      <div class="animate-fade-up mb-8 flex items-center justify-between gap-4">
        <div class="flex items-center gap-2.5">
          <div class="logo-mark">
            <svg width="22" height="22" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path d="M8 22 V10 l8 7 8 -7 v12" stroke="white" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
              <circle cx="16" cy="8" r="2.2" fill="#fb923c" />
            </svg>
          </div>
          <div class="leading-tight">
            <div class="font-display text-sm font-bold tracking-tight">BiuBiu Build</div>
            <div class="text-[11px] text-stone-500">想法进，网页出</div>
          </div>
        </div>
        <a href="#projects" class="btn-ghost !rounded-full !px-3.5 !py-1.5 text-[11px]">
          我的项目
          <span class="rounded-full bg-stone-900/5 px-1.5 py-0.5 font-semibold text-stone-600">
            {{ projectStore.list.length }}
          </span>
        </a>
      </div>

      <header class="animate-fade-up relative mb-14 grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10">
        <div class="relative min-w-0">
          <div class="hero-chip">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6L12 3z" fill="#0d7377" />
            </svg>
            年轻人的搭站搭子
          </div>

          <h1 class="font-display mt-4 text-[clamp(3rem,7.2vw,4.8rem)] font-extrabold leading-[0.94] tracking-tight text-ink">
            <span class="relative inline-block">
              BiuBiu
              <svg class="title-underline" viewBox="0 0 200 18" fill="none" aria-hidden="true">
                <path
                  class="draw-path"
                  d="M4 12 C40 4, 80 16, 120 8 S170 4, 196 11"
                  stroke="#e85d04"
                  stroke-width="3.5"
                  stroke-linecap="round"
                />
              </svg>
            </span>
            <br />
            <span class="ml-[18%] inline-block bg-gradient-to-r from-teal-700 via-teal-600 to-orange-500 bg-clip-text text-transparent sm:ml-[28%]">
              Build
            </span>
          </h1>

          <p class="mt-5 max-w-md text-[1.05rem] leading-relaxed text-stone-600">
            想做什么页，直接说。Agent 边聊边搭，右侧立刻预览，改起来像发消息一样顺手。
          </p>

          <div class="mt-7 flex flex-wrap items-center gap-3">
            <button type="button" class="btn-primary cta-pop !px-6 !py-3" :disabled="creating" @click="createBlank">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              {{ creating ? "新建中…" : "新建项目" }}
            </button>
            <a href="#templates" class="btn-ghost !rounded-xl !px-4 !py-3 !text-sm">
              用模版开始
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              </svg>
            </a>
          </div>

          <!-- agent duo -->
          <div class="duo mt-9">
            <div class="duo-card">
              <svg class="duo-face" viewBox="0 0 64 64" aria-hidden="true">
                <circle cx="32" cy="32" r="28" fill="#e0f2fe" />
                <circle cx="32" cy="32" r="28" fill="url(#pGrad)" opacity="0.85" />
                <circle cx="24" cy="28" r="3.2" fill="#0f172a" />
                <circle cx="40" cy="28" r="3.2" fill="#0f172a" />
                <path d="M24 40c3.5 4 12.5 4 16 0" stroke="#0f172a" stroke-width="2.4" stroke-linecap="round" fill="none" />
                <path class="blink" d="M18 20c2-4 6-6 9-4" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" />
                <defs>
                  <linearGradient id="pGrad" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#38bdf8" />
                    <stop offset="1" stop-color="#0d9488" />
                  </linearGradient>
                </defs>
              </svg>
              <div>
                <div class="text-sm font-bold text-stone-800">Planner</div>
                <div class="text-[11px] text-stone-500">负责想清楚再动手</div>
              </div>
            </div>
            <svg class="duo-link" viewBox="0 0 48 24" fill="none" aria-hidden="true">
              <path class="flow-path" d="M2 12 H46" stroke="#0d7377" stroke-width="2" stroke-dasharray="4 4" opacity="0.45" />
              <circle class="bead" cx="8" cy="12" r="3" fill="#e85d04" />
            </svg>
            <div class="duo-card">
              <svg class="duo-face" viewBox="0 0 64 64" aria-hidden="true">
                <circle cx="32" cy="32" r="28" fill="#ecfdf5" />
                <circle cx="32" cy="32" r="28" fill="url(#bGrad)" opacity="0.9" />
                <rect x="22" y="24" width="7" height="7" rx="2" fill="#042f2e" />
                <rect x="35" y="24" width="7" height="7" rx="2" fill="#042f2e" />
                <path d="M24 41h16" stroke="#042f2e" stroke-width="2.6" stroke-linecap="round" />
                <path d="M44 18l4-6M48 20l6-2" stroke="#fb923c" stroke-width="2" stroke-linecap="round" />
                <defs>
                  <linearGradient id="bGrad" x1="14" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#34d399" />
                    <stop offset="1" stop-color="#0f766e" />
                  </linearGradient>
                </defs>
              </svg>
              <div>
                <div class="text-sm font-bold text-stone-800">Builder</div>
                <div class="text-[11px] text-stone-500">负责把想法码成页</div>
              </div>
            </div>
          </div>
        </div>

        <!-- stage with floating stickers -->
        <div class="relative mx-auto w-full max-w-lg animate-fade-up" style="animation-delay: 0.08s">
          <div
            v-for="s in stickers"
            :key="s.id"
            class="sticker"
            :style="{ left: s.x, top: s.y, '--rot': `${s.rot}deg` }"
          >
            <svg v-if="s.id === 'zap'" width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M13 2L4 14h7l-1 8 10-14h-7l1-6z" fill="#e85d04" />
            </svg>
            <svg v-else-if="s.id === 'cursor'" width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M5 3l14 8.5-6.2 1.8L11 21 5 3z" fill="#0d7377" />
            </svg>
            <svg v-else-if="s.id === 'spark'" width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M12 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6z" fill="#0d7377" />
            </svg>
            <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M5 8c0-2.5 2-4.5 4.5-4.5 1.5 0 2.8.7 3.5 1.8.7-1.1 2-1.8 3.5-1.8C19 3.5 21 5.5 21 8c0 6-9 12-9 12S5 14 5 8z" fill="#fb7185" />
            </svg>
            {{ s.label }}
          </div>

          <div class="stage-glow" aria-hidden="true" />

          <!-- orbit ring SVG -->
          <svg class="orbit-ring" viewBox="0 0 360 360" aria-hidden="true">
            <circle cx="180" cy="180" r="168" stroke="rgba(13,115,119,0.18)" stroke-width="1.5" stroke-dasharray="6 10" fill="none" />
            <g class="orbit-spin">
              <circle cx="180" cy="12" r="5" fill="#e85d04" />
              <circle cx="348" cy="180" r="4" fill="#0d7377" />
              <circle cx="180" cy="348" r="3.5" fill="#fb923c" />
            </g>
          </svg>

          <div class="panel-glass relative z-[1] overflow-hidden p-3 sm:p-4">
            <div class="mb-3 flex items-center justify-between gap-2 px-1">
              <div class="flex items-center gap-1.5">
                <span class="h-2.5 w-2.5 rounded-full bg-rose-400" />
                <span class="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span class="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span class="ml-2 text-[11px] font-medium text-stone-400">正在直播搭站</span>
              </div>
              <span class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                live
              </span>
            </div>

            <div class="grid gap-3 sm:grid-cols-[0.92fr_1.08fr]">
              <div class="rounded-xl border border-stone-200/80 bg-stone-50/80 p-3">
                <div class="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                  <svg width="28" height="14" viewBox="0 0 28 14" aria-hidden="true">
                    <circle cx="7" cy="7" r="6" fill="url(#a1)" />
                    <circle cx="21" cy="7" r="6" fill="url(#a2)" />
                    <defs>
                      <linearGradient id="a1" x1="2" y1="2" x2="12" y2="12"><stop stop-color="#38bdf8"/><stop offset="1" stop-color="#0d9488"/></linearGradient>
                      <linearGradient id="a2" x1="16" y1="2" x2="26" y2="12"><stop stop-color="#34d399"/><stop offset="1" stop-color="#0f766e"/></linearGradient>
                    </defs>
                  </svg>
                  Agent 对话
                </div>
                <div class="space-y-2">
                  <div
                    v-for="(line, idx) in stageLines"
                    :key="line.who"
                    class="stage-line"
                    :class="[line.tone, idx === stageStep ? 'active' : 'idle']"
                  >
                    <div class="text-[10px] font-bold tracking-wide opacity-70">{{ line.who }}</div>
                    <div class="text-[11px] leading-snug">{{ line.text }}</div>
                  </div>
                </div>
              </div>

              <div class="relative overflow-hidden rounded-xl bg-gradient-to-br from-stone-900 via-teal-950 to-stone-800 p-3 text-white">
                <div class="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-orange-400/25 blur-2xl" />
                <div class="absolute -bottom-8 left-4 h-20 w-20 rounded-full bg-teal-400/20 blur-2xl" />
                <div class="relative">
                  <div class="mb-3 flex items-center justify-between">
                    <span class="text-[10px] tracking-[0.14em] text-teal-200/75">PREVIEW</span>
                    <svg width="40" height="14" viewBox="0 0 40 14" aria-hidden="true">
                      <rect x="1" y="3" width="38" height="8" rx="4" fill="rgba(45,212,191,0.2)" />
                      <rect class="bar-grow" x="1" y="3" width="22" height="8" rx="4" fill="#2dd4bf" />
                    </svg>
                  </div>
                  <div class="space-y-2 rounded-lg border border-white/10 bg-white/5 p-2.5">
                    <div class="flex items-center justify-between">
                      <div class="h-2 w-2/5 rounded bg-white/35" />
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="8" stroke="#5eead4" stroke-width="1.5" opacity="0.6" />
                        <path d="M12 8v4l2.5 2.5" stroke="#fb923c" stroke-width="1.6" stroke-linecap="round" />
                      </svg>
                    </div>
                    <div class="mt-2 flex gap-1.5">
                      <div class="h-8 flex-1 rounded-md bg-teal-400/25 ring-1 ring-teal-200/20" />
                      <div class="h-8 flex-1 rounded-md bg-white/10" />
                      <div class="h-8 w-8 rounded-md bg-orange-400/25" />
                    </div>
                    <div class="mt-1 space-y-1.5">
                      <div class="h-2 rounded bg-white/20" />
                      <div class="h-2 w-5/6 rounded bg-white/12" />
                      <div class="h-2 w-3/5 rounded bg-white/10" />
                    </div>
                  </div>
                  <svg class="relative mt-3 h-9 w-full" viewBox="0 0 220 36" fill="none">
                    <path
                      class="flow-path"
                      d="M0 22 C40 6, 70 6, 110 20 S180 34, 220 12"
                      stroke="url(#homeFlow)"
                      stroke-width="2.2"
                      stroke-dasharray="5 5"
                    />
                    <circle class="bead2" r="3.5" fill="#fb923c">
                      <animateMotion dur="2.4s" repeatCount="indefinite" path="M0 22 C40 6, 70 6, 110 20 S180 34, 220 12" />
                    </circle>
                    <defs>
                      <linearGradient id="homeFlow" x1="0" y1="0" x2="220" y2="0" gradientUnits="userSpaceOnUse">
                        <stop stop-color="#5eead4" />
                        <stop offset="1" stop-color="#fb923c" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <!-- wavy divider -->
      <svg class="wave-div mb-12 w-full" viewBox="0 0 1200 48" fill="none" aria-hidden="true" preserveAspectRatio="none">
        <path
          d="M0 24 C150 8, 300 40, 450 24 S750 8, 900 28 1050 40, 1200 20"
          stroke="rgba(13,115,119,0.25)"
          stroke-width="2"
          stroke-dasharray="6 8"
          class="flow-path"
        />
        <circle cx="200" cy="18" r="3" fill="#e85d04" opacity="0.7" />
        <circle cx="640" cy="30" r="2.5" fill="#0d7377" opacity="0.6" />
        <circle cx="1000" cy="22" r="3" fill="#fb923c" opacity="0.65" />
      </svg>

      <section id="templates" class="animate-fade-up relative mb-14" style="animation-delay: 0.14s">
        <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-teal-800/80">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 7h16v12H4zM8 7V5h8v2" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
              不想从零开始？
            </div>
            <h2 class="font-display mt-1 text-2xl font-bold tracking-tight sm:text-3xl">先抄个模板再说</h2>
            <p class="mt-1.5 text-sm text-stone-500">选个顺眼的，进去接着聊着改。</p>
          </div>
        </div>
        <TemplatePicker @pick="createFromTemplate" />
      </section>

      <section id="projects" class="animate-fade-up relative" style="animation-delay: 0.2s">
        <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-orange-700/80">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 6h7l2 2h7v10H4z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
              接着肝
            </div>
            <h2 class="font-display mt-1 text-2xl font-bold tracking-tight sm:text-3xl">我的项目</h2>
            <p class="mt-1.5 text-sm text-stone-500">匿名存本地身份，刷新不丢进度。</p>
          </div>
          <span class="status-pill bg-white/80 text-stone-500">{{ projectStore.list.length }} 个</span>
        </div>
        <ProjectList :items="projectStore.list" :loading="projectStore.loading" @open="open" />
      </section>

      <footer class="mt-16 flex flex-col items-center gap-2 border-t border-stone-200/70 pt-6 text-[11px] text-stone-400">
        <svg width="36" height="16" viewBox="0 0 36 16" aria-hidden="true">
          <path d="M2 12 C10 2, 18 14, 26 6 S34 4, 34 8" stroke="#0d7377" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.45" />
        </svg>
        BiuBiu Build · 说人话，出网页
      </footer>
    </div>
  </div>
</template>

<style scoped>
.home {
  min-height: 100vh;
}

.orb {
  position: absolute;
  border-radius: 999px;
  filter: blur(48px);
  opacity: 0.55;
}
.orb-a {
  width: 22rem;
  height: 22rem;
  left: -6rem;
  top: 4rem;
  background: rgba(13, 115, 119, 0.28);
}
.orb-b {
  width: 18rem;
  height: 18rem;
  right: -4rem;
  top: 8rem;
  background: rgba(232, 93, 4, 0.18);
}
.orb-c {
  width: 16rem;
  height: 16rem;
  left: 40%;
  bottom: 8%;
  background: rgba(13, 115, 119, 0.12);
}

.mesh {
  position: absolute;
  inset: 0;
  opacity: 0.35;
  background-image:
    radial-gradient(circle at 18% 12%, rgba(255, 255, 255, 0.6), transparent 30%),
    linear-gradient(rgba(20, 17, 15, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(20, 17, 15, 0.03) 1px, transparent 1px);
  background-size: auto, 40px 40px, 40px 40px;
  mask-image: radial-gradient(ellipse at 50% 15%, black 18%, transparent 72%);
}

.deco-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.squiggle {
  stroke-dasharray: 280;
  stroke-dashoffset: 280;
  animation: draw 4.5s ease-in-out infinite alternate;
}
.squiggle.delay {
  animation-delay: -1.8s;
}
@keyframes draw {
  to {
    stroke-dashoffset: 0;
  }
}

.spin-slow {
  transform-box: fill-box;
  transform-origin: center;
  animation: spin 18s linear infinite;
}
.spin-slow.reverse {
  animation-direction: reverse;
  animation-duration: 22s;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.twinkle-svg {
  animation: twinkle 2.8s ease-in-out infinite;
  transform-origin: center;
  transform-box: fill-box;
}
.twinkle-svg.d2 {
  animation-delay: -0.8s;
}
.twinkle-svg.d3 {
  animation-delay: -1.5s;
}
@keyframes twinkle {
  0%,
  100% {
    opacity: 0.15;
    transform: scale(0.75);
  }
  50% {
    opacity: 0.7;
    transform: scale(1.15);
  }
}

.logo-mark {
  display: grid;
  place-items: center;
  width: 2.35rem;
  height: 2.35rem;
  border-radius: 0.85rem;
  background: linear-gradient(145deg, #0f766e, #1c1917);
  box-shadow: 0 10px 24px rgba(13, 115, 119, 0.28);
}

.hero-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border-radius: 999px;
  border: 1px solid rgba(13, 115, 119, 0.15);
  background: rgba(255, 255, 255, 0.78);
  padding: 0.3rem 0.75rem;
  font-size: 11px;
  font-weight: 700;
  color: #115e59;
  box-shadow: 0 6px 18px rgba(20, 17, 15, 0.04);
  backdrop-filter: blur(8px);
}

.title-underline {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -0.15em;
  width: 100%;
  height: 0.35em;
  overflow: visible;
}
.draw-path {
  stroke-dasharray: 220;
  stroke-dashoffset: 220;
  animation: draw 2.2s ease forwards 0.35s;
}

.cta-pop:hover:not(:disabled) {
  animation: pop 0.35s ease;
}
@keyframes pop {
  0% {
    transform: translateY(-2px) scale(1);
  }
  50% {
    transform: translateY(-3px) scale(1.03);
  }
  100% {
    transform: translateY(-2px) scale(1);
  }
}

.duo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem;
}
.duo-card {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  border-radius: 1.1rem;
  border: 1px solid rgba(255, 255, 255, 0.75);
  background: rgba(255, 255, 255, 0.62);
  padding: 0.55rem 0.8rem 0.55rem 0.55rem;
  box-shadow: 0 12px 28px rgba(20, 17, 15, 0.05);
  backdrop-filter: blur(10px);
  transition: transform 0.2s ease;
}
.duo-card:hover {
  transform: translateY(-2px);
}
.duo-face {
  width: 2.6rem;
  height: 2.6rem;
  flex-shrink: 0;
}
.duo-link {
  width: 2.4rem;
  height: 1.2rem;
}
.bead {
  animation: slide 1.6s ease-in-out infinite alternate;
}
@keyframes slide {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(28px);
  }
}
.blink {
  animation: wink 3.2s ease-in-out infinite;
}
@keyframes wink {
  0%,
  92%,
  100% {
    opacity: 1;
  }
  96% {
    opacity: 0.15;
  }
}

.sticker {
  position: absolute;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  border-radius: 999px;
  border: 1.5px solid rgba(28, 25, 23, 0.08);
  background: rgba(255, 255, 255, 0.92);
  padding: 0.28rem 0.55rem;
  font-size: 10px;
  font-weight: 800;
  color: #1c1917;
  box-shadow: 0 10px 24px rgba(20, 17, 15, 0.1);
  transform: rotate(var(--rot)) translateY(0);
  animation: sticker-float 4.2s ease-in-out infinite;
}
.sticker:nth-child(2) {
  animation-delay: -1s;
}
.sticker:nth-child(3) {
  animation-delay: -2.1s;
}
.sticker:nth-child(4) {
  animation-delay: -3s;
}
@keyframes sticker-float {
  0%,
  100% {
    transform: rotate(var(--rot)) translateY(0);
  }
  50% {
    transform: rotate(calc(var(--rot) + 3deg)) translateY(-7px);
  }
}

.orbit-ring {
  pointer-events: none;
  position: absolute;
  inset: -8% -6%;
  width: 112%;
  height: auto;
  opacity: 0.9;
}
.orbit-spin {
  transform-origin: 180px 180px;
  animation: spin 14s linear infinite;
}

.stage-glow {
  position: absolute;
  inset: 16% 10% auto;
  height: 60%;
  border-radius: 40%;
  background: radial-gradient(circle, rgba(13, 115, 119, 0.22), transparent 70%);
  filter: blur(28px);
  animation: float-soft 8s ease-in-out infinite;
}

.stage-line {
  border-radius: 0.7rem;
  border: 1px solid rgba(28, 25, 23, 0.08);
  background: white;
  padding: 0.45rem 0.6rem;
  transition: opacity 0.35s ease, transform 0.35s ease, box-shadow 0.35s ease;
}
.stage-line.idle {
  opacity: 0.4;
  transform: scale(0.98);
}
.stage-line.active {
  opacity: 1;
  transform: scale(1);
  box-shadow: 0 8px 20px rgba(20, 17, 15, 0.08);
}
.stage-line.you {
  background: linear-gradient(135deg, #134e4a, #1c1917);
  color: #ecfdf5;
  border-color: transparent;
}
.stage-line.planner {
  border-color: rgba(14, 165, 233, 0.22);
}
.stage-line.builder {
  border-color: rgba(16, 185, 129, 0.24);
}
.stage-line.preview {
  border-color: rgba(245, 158, 11, 0.28);
  background: linear-gradient(180deg, #fffbeb, #fff);
}

.flow-path {
  animation: dash-flow 1.15s linear infinite;
}

.bar-grow {
  animation: grow 2.4s ease-in-out infinite alternate;
}
@keyframes grow {
  from {
    width: 12px;
  }
  to {
    width: 32px;
  }
}

.wave-div {
  height: 36px;
  opacity: 0.9;
}

@media (max-width: 640px) {
  .sticker {
    display: none;
  }
  .orbit-ring {
    display: none;
  }
}
</style>
