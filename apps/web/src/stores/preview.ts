import { defineStore } from "pinia";
import { computed, ref } from "vue";
import type { Artifact, SelectionMeta } from "../api/projects";
import {
  restoreArtifact as apiRestoreArtifact,
  selectVariant as apiSelectVariant,
} from "../api/projects";
import { injectPicker } from "../lib/injectPicker";

export const usePreviewStore = defineStore("preview", () => {
  const selectedArtifactId = ref<string | null>(null);
  const artifacts = ref<Artifact[]>([]);
  const pickMode = ref(false);
  /** 仅在芯片删除/清空时用于重挂载预览并恢复剩余选中 */
  const remountSelections = ref<SelectionMeta[]>([]);
  const pickSyncKey = ref(0);
  /** 生成过程中的实时 HTML */
  const liveHtml = ref("");
  const streaming = ref(false);
  /** 修改前的页面：有内容时流式过程中先继续展示，避免白屏 */
  const baselineHtml = ref("");

  const selected = computed(
    () => artifacts.value.find((a) => a.id === selectedArtifactId.value) || null,
  );

  const html = computed(() => {
    if (streaming.value && liveHtml.value) return liveHtml.value;
    if (streaming.value && baselineHtml.value) return baselineHtml.value;
    return selected.value?.content || "";
  });

  const displayHtml = computed(() => {
    if (!html.value) return "";
    if (streaming.value || !pickMode.value) return html.value;
    void pickSyncKey.value;
    return injectPicker(html.value, remountSelections.value);
  });

  const versionList = computed(() => {
    const seen = new Set<string>();
    const list: Artifact[] = [];
    for (const a of artifacts.value) {
      if (a.variant === "B") continue;
      if (seen.has(a.id)) continue;
      seen.add(a.id);
      list.push(a);
    }
    return list.sort((a, b) => {
      if (b.version !== a.version) return b.version - a.version;
      return +new Date(b.createdAt) - +new Date(a.createdAt);
    });
  });

  const racePair = computed(() => {
    const a = artifacts.value.find((x) => x.variant === "A");
    const b = artifacts.value.find((x) => x.variant === "B");
    if (a && b && a.version === b.version) return { a, b };
    return null;
  });

  /** 有可渲染 body 才进入实时预览；纯 head / 占位页继续留着旧画面 */
  function hasRenderableBody(nextHtml: string) {
    if (!nextHtml.trim() || nextHtml.includes("正在绘制页面")) return false;
    const m = nextHtml.match(/<body[^>]*>([\s\S]*)/i);
    if (!m) return false;
    const inner = m[1]
      .replace(/<\/body>[\s\S]*$/i, "")
      .replace(/<\/html>[\s\S]*$/i, "")
      .replace(/<script\b[\s\S]*?<\/script>/gi, "")
      .replace(/<script\b[\s\S]*$/i, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\s+/g, " ")
      .trim();
    return inner.length >= 12;
  }

  function hydrate(list: Artifact[], selectedId: string | null) {
    artifacts.value = list;
    selectedArtifactId.value = selectedId;
    liveHtml.value = "";
    baselineHtml.value = "";
    streaming.value = false;
  }

  function beginStream() {
    streaming.value = true;
    liveHtml.value = "";
    baselineHtml.value = selected.value?.content || "";
  }

  function setLivePreview(nextHtml: string) {
    streaming.value = true;
    // head 阶段或空 body：保留当前页；一旦 body 有内容就开始实时刷新
    if (!hasRenderableBody(nextHtml)) return;
    liveHtml.value = nextHtml;
  }

  function endStream() {
    streaming.value = false;
    liveHtml.value = "";
    baselineHtml.value = "";
  }

  function setPickMode(on: boolean) {
    pickMode.value = on;
    remountSelections.value = [];
    pickSyncKey.value += 1;
  }

  function remountWithSelections(list: SelectionMeta[]) {
    remountSelections.value = list;
    pickSyncKey.value += 1;
  }

  async function selectVariant(projectId: string, artifactId: string) {
    await apiSelectVariant(projectId, artifactId);
    selectedArtifactId.value = artifactId;
  }

  async function restore(projectId: string, artifactId: string) {
    const res = await apiRestoreArtifact(projectId, artifactId);
    selectedArtifactId.value = res.selectedArtifactId;
    streaming.value = false;
    liveHtml.value = "";
    baselineHtml.value = "";
    return res;
  }

  return {
    selectedArtifactId,
    artifacts,
    pickMode,
    liveHtml,
    streaming,
    baselineHtml,
    selected,
    html,
    displayHtml,
    versionList,
    racePair,
    hydrate,
    beginStream,
    setLivePreview,
    endStream,
    setPickMode,
    remountWithSelections,
    selectVariant,
    restore,
  };
});
