<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import type { SelectionMeta } from "../api/projects";
import ChatPanel from "../components/ChatPanel.vue";
import ExportButton from "../components/ExportButton.vue";
import PreviewFrame from "../components/PreviewFrame.vue";
import RaceCompare from "../components/RaceCompare.vue";
import ShareDialog from "../components/ShareDialog.vue";
import VersionHistory from "../components/VersionHistory.vue";
import WorkspaceGuide, { type GuideStep } from "../components/WorkspaceGuide.vue";
import { useChatStore } from "../stores/chat";
import { usePreviewStore } from "../stores/preview";
import { useProjectStore } from "../stores/project";

const SPLIT_KEY = "biubiu_workspace_split";
const GUIDE_KEY = "biubiu_workspace_guide_v1";
const MIN_PCT = 28;
const MAX_PCT = 72;

const route = useRoute();
const router = useRouter();
const projectStore = useProjectStore();
const chatStore = useChatStore();
const previewStore = usePreviewStore();

const titleDraft = ref("");
const lastPrompt = ref("");
const showRace = ref(false);
const showGuide = ref(false);

const guideSteps: GuideStep[] = [
  {
    title: "欢迎来到工作台",
    body: "左边和 Agent 对话描述需求，右边实时预览生成结果。接下来用几步带你熟悉核心操作。",
    placement: "center",
  },
  {
    title: "和 Agent 协作",
    body: "在这里发送需求。Guide 会识别意图，Planner 规划，Builder 生成页面；过程以流式消息展示。",
    target: "[data-guide='chat']",
    placement: "right",
  },
  {
    title: "描述并生成",
    body: "输入框写下想法即可生成。可开 Race 一次出两版对比；有预览后可用点选，精确改某个元素。",
    target: "[data-guide='composer']",
    placement: "top",
  },
  {
    title: "实时预览",
    body: "生成与修改会反映在这里。首次生成可看到页面长出来；再次修改会尽量保留当前画面再更新。",
    target: "[data-guide='preview']",
    placement: "left",
  },
  {
    title: "版本 · 导出 · 分享",
    body: "顶部可回滚历史版本，导出 HTML，或生成分享链接。改乱了也能一键回到之前的版本。",
    target: "[data-guide='toolbar']",
    placement: "bottom",
  },
];

const splitRoot = ref<HTMLElement | null>(null);
const leftPct = ref(50);
const dragging = ref(false);
const isDesktop = ref(false);

const projectId = computed(() => String(route.params.id));

const leftPaneStyle = computed(() =>
  isDesktop.value ? { width: `${leftPct.value}%` } : undefined,
);

let splitMq: MediaQueryList | null = null;
function syncDesktop() {
  isDesktop.value = Boolean(splitMq?.matches);
}

function statusClass(status: string) {
  switch (status) {
    case "ready":
      return "bg-emerald-100 text-emerald-800";
    case "generating":
      return "bg-amber-100 text-amber-900";
    case "error":
      return "bg-rose-100 text-rose-800";
    default:
      return "bg-stone-100 text-stone-600";
  }
}

function loadSplit() {
  const raw = localStorage.getItem(SPLIT_KEY);
  const n = raw ? Number(raw) : 50;
  if (Number.isFinite(n)) {
    leftPct.value = Math.min(MAX_PCT, Math.max(MIN_PCT, n));
  }
}

function saveSplit() {
  localStorage.setItem(SPLIT_KEY, String(Math.round(leftPct.value * 10) / 10));
}

function onSplitPointerDown(e: PointerEvent) {
  dragging.value = true;
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  e.preventDefault();
}

function onSplitPointerMove(e: PointerEvent) {
  if (!dragging.value || !splitRoot.value) return;
  const rect = splitRoot.value.getBoundingClientRect();
  if (rect.width <= 0) return;
  const pct = ((e.clientX - rect.left) / rect.width) * 100;
  leftPct.value = Math.min(MAX_PCT, Math.max(MIN_PCT, pct));
}

function onSplitPointerUp(e: PointerEvent) {
  if (!dragging.value) return;
  dragging.value = false;
  try {
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
  } catch {
    /* ignore */
  }
  saveSplit();
}

function resetProjectLocalState() {
  chatStore.clearSelections();
  chatStore.raceMode = false;
  previewStore.setPickMode(false);
  lastPrompt.value = "";
  lastSendSelections.value = [];
  showRace.value = false;
}

async function reload() {
  const detail = await projectStore.open(projectId.value);
  titleDraft.value = detail.title;
  chatStore.hydrate(detail.messages, detail.status);
  previewStore.hydrate(detail.artifacts, detail.selectedArtifactId);
  showRace.value = Boolean(previewStore.racePair);
}

function maybeOpenGuide() {
  try {
    if (!localStorage.getItem(GUIDE_KEY)) showGuide.value = true;
  } catch {
    showGuide.value = true;
  }
}

function dismissGuide() {
  showGuide.value = false;
  try {
    localStorage.setItem(GUIDE_KEY, "1");
  } catch {
    /* ignore */
  }
}

function replayGuide() {
  showGuide.value = true;
}

onMounted(async () => {
  loadSplit();
  splitMq = window.matchMedia("(min-width: 1024px)");
  syncDesktop();
  splitMq.addEventListener("change", syncDesktop);
  resetProjectLocalState();
  await reload();
  window.addEventListener("message", onPickerMessage);
  // 等布局稳定后再开引导，便于高亮定位
  window.setTimeout(maybeOpenGuide, 280);
});

onUnmounted(() => {
  window.removeEventListener("message", onPickerMessage);
  splitMq?.removeEventListener("change", syncDesktop);
  resetProjectLocalState();
});

watch(projectId, async () => {
  resetProjectLocalState();
  await reload();
});

function onPickerMessage(ev: MessageEvent) {
  if (ev.data?.source !== "biubiu-picker") return;
  const list = Array.isArray(ev.data.selections) ? ev.data.selections : [];
  const normalized = list.map(
    (item: { tagName: string; cssPath: string; outerHTML: string; label?: string }) => ({
      tagName: item.tagName,
      cssPath: item.cssPath,
      outerHTML: item.outerHTML,
      label: item.label,
    }),
  );
  // 仅同步到输入区 chips；不重挂载 iframe，避免点选闪烁
  chatStore.setSelections(normalized);
}

function onTogglePickMode(on: boolean) {
  previewStore.setPickMode(on);
  if (!on) chatStore.clearSelections();
}

function onClearSelections() {
  chatStore.clearSelections();
  if (previewStore.pickMode) previewStore.remountWithSelections([]);
}

function onRemoveSelection(index: number) {
  chatStore.removeSelection(index);
  if (previewStore.pickMode) {
    previewStore.remountWithSelections([...chatStore.pendingSelections]);
  }
}

const lastSendSelections = ref<SelectionMeta[]>([]);

async function onSend(payload: { prompt: string; selections: SelectionMeta[] }) {
  lastPrompt.value = payload.prompt;
  lastSendSelections.value = [...payload.selections];
  // 先退出点选，避免生成开始时 iframe 因注入脚本卸载而闪一下
  previewStore.setPickMode(false);
  await chatStore.send(projectId.value, payload.prompt, reload, payload.selections);
  showRace.value = Boolean(previewStore.racePair);
}

async function onRetry() {
  if (!lastPrompt.value) return;
  await onSend({
    prompt: lastPrompt.value,
    selections: [...lastSendSelections.value],
  });
}

async function saveTitle() {
  const next = titleDraft.value.trim();
  if (!next || next === projectStore.current?.title) return;
  await projectStore.rename(next);
}

async function chooseVariant(id: string) {
  await previewStore.selectVariant(projectId.value, id);
  showRace.value = false;
}

async function onRestore(artifactId: string) {
  await previewStore.restore(projectId.value, artifactId);
  showRace.value = false;
  await reload();
}
</script>

<template>
  <div class="flex h-dvh max-h-dvh flex-col overflow-hidden" :class="{ 'select-none': dragging }">
    <header
      class="z-20 flex shrink-0 flex-wrap items-center gap-3 border-b border-white/50 bg-white/70 px-4 py-3 shadow-[0_8px_30px_rgba(20,17,15,0.04)] backdrop-blur-xl"
    >
      <button type="button" class="btn-ghost !rounded-full" @click="router.push('/')">
        ← 项目
      </button>

      <div class="flex min-w-[180px] flex-1 items-center gap-2">
        <div class="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-teal-700 to-stone-900 text-xs font-bold text-white">
          B
        </div>
        <input
          v-model="titleDraft"
          class="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 font-display text-lg font-semibold outline-none transition hover:border-stone-200 focus:border-teal-700/30 focus:bg-white/80"
          @blur="saveTitle"
          @keydown.enter.prevent="saveTitle"
        />
      </div>

      <span class="status-pill" :class="statusClass(chatStore.status)">
        <span
          v-if="chatStore.status === 'generating'"
          class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-600"
        />
        {{ chatStore.status }}
      </span>

      <div data-guide="toolbar" class="flex flex-wrap items-center gap-2">
        <button
          v-if="previewStore.racePair"
          type="button"
          class="btn-ghost"
          @click="showRace = !showRace"
        >
          {{ showRace ? "主预览" : "对比 A/B" }}
        </button>

        <VersionHistory
          :versions="previewStore.versionList"
          :selected-id="previewStore.selectedArtifactId"
          :disabled="chatStore.status === 'generating'"
          @restore="onRestore"
        />

        <ExportButton :project-id="projectId" :disabled="!previewStore.html" />
        <ShareDialog :project-id="projectId" :disabled="!previewStore.html" />

        <button
          type="button"
          class="btn-ghost !rounded-full !px-2.5"
          title="重新查看引导"
          @click="replayGuide"
        >
          ?
        </button>
      </div>
    </header>

    <div
      ref="splitRoot"
      class="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-4 lg:flex-row lg:gap-0"
      :class="{ 'is-resizing': dragging }"
    >
      <section
        data-guide="chat"
        class="panel-glass flex min-h-0 w-full flex-1 flex-col overflow-hidden p-4 lg:w-auto lg:flex-none"
        :style="leftPaneStyle"
      >
        <div class="mb-3 flex shrink-0 items-center justify-between">
          <h2 class="font-display text-sm font-semibold tracking-wide text-stone-500">
            Agent 协作
          </h2>
          <div class="flex -space-x-1.5">
            <span class="h-5 w-5 rounded-full bg-gradient-to-br from-sky-500 to-teal-600 ring-2 ring-white" title="Planner" />
            <span class="h-5 w-5 rounded-full bg-gradient-to-br from-emerald-500 to-teal-800 ring-2 ring-white" title="Builder" />
          </div>
        </div>
        <ChatPanel
          class="min-h-0 flex-1"
          :messages="chatStore.messages"
          :disabled="chatStore.status === 'generating'"
          :race-mode="chatStore.raceMode"
          :pick-mode="previewStore.pickMode"
          :pick-disabled="!previewStore.html"
          :selections="chatStore.pendingSelections"
          :error-message="chatStore.errorMessage"
          @send="onSend"
          @update:race-mode="chatStore.raceMode = $event"
          @update:pick-mode="onTogglePickMode"
          @clear-selections="onClearSelections"
          @remove-selection="onRemoveSelection"
          @retry="onRetry"
        />
      </section>

      <!-- desktop resize handle -->
      <div
        class="group relative hidden w-3 shrink-0 cursor-col-resize items-stretch justify-center lg:flex"
        title="拖动调整左右宽度"
        @pointerdown="onSplitPointerDown"
        @pointermove="onSplitPointerMove"
        @pointerup="onSplitPointerUp"
        @pointercancel="onSplitPointerUp"
      >
        <div
          class="my-2 w-1 rounded-full bg-stone-300/80 transition group-hover:bg-teal-600/70"
          :class="dragging ? '!bg-teal-700 w-1.5' : ''"
        />
        <div
          class="pointer-events-none absolute left-1/2 top-1/2 flex h-10 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md border border-stone-200 bg-white/90 shadow-sm opacity-0 transition group-hover:opacity-100"
          :class="dragging ? '!opacity-100' : ''"
        >
          <span class="text-[10px] leading-none text-stone-400">⋮⋮</span>
        </div>
      </div>

      <section
        data-guide="preview"
        class="flex min-h-0 w-full flex-1 flex-col overflow-hidden"
      >
        <RaceCompare
          v-if="showRace && previewStore.racePair"
          class="h-full min-h-0"
          :a="previewStore.racePair.a"
          :b="previewStore.racePair.b"
          :selected-id="previewStore.selectedArtifactId"
          @choose="chooseVariant"
        />
        <PreviewFrame
          v-else
          class="h-full min-h-0"
          :html="previewStore.displayHtml"
          :loading="chatStore.status === 'generating'"
          :streaming="previewStore.streaming"
        />
      </section>
    </div>

    <WorkspaceGuide
      :open="showGuide"
      :steps="guideSteps"
      @close="dismissGuide"
      @finish="dismissGuide"
    />
  </div>
</template>

<style scoped>
.is-resizing :deep(iframe) {
  pointer-events: none;
}
</style>
