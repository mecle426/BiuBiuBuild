<script setup lang="ts">
import { ref } from "vue";
import { createShare } from "../api/projects";

const props = defineProps<{ projectId: string; disabled?: boolean }>();
const open = ref(false);
const url = ref("");
const error = ref("");
const busy = ref(false);
const copied = ref(false);

async function share() {
  if (props.disabled || busy.value) return;
  busy.value = true;
  error.value = "";
  copied.value = false;
  try {
    const res = await createShare(props.projectId);
    url.value = `${window.location.origin}${res.urlPath}`;
    open.value = true;
  } catch (e) {
    error.value = e instanceof Error ? e.message : "分享失败";
    open.value = true;
  } finally {
    busy.value = false;
  }
}

async function copyText(text: string): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // HTTP / 旧环境：clipboard API 不可用时的兜底
  const el = document.createElement("textarea");
  el.value = text;
  el.setAttribute("readonly", "");
  el.style.position = "fixed";
  el.style.left = "-9999px";
  document.body.appendChild(el);
  el.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(el);
  if (!ok) throw new Error("复制失败，请手动选择链接");
}

async function copy() {
  if (!url.value) return;
  try {
    await copyText(url.value);
    copied.value = true;
  } catch (e) {
    error.value = e instanceof Error ? e.message : "复制失败";
  }
}
</script>

<template>
  <button type="button" class="btn-ghost" :disabled="disabled || busy" @click="share">
    分享
  </button>

  <div
    v-if="open"
    class="fixed inset-0 z-50 grid place-items-center bg-stone-900/45 p-4 backdrop-blur-sm"
    @click.self="open = false"
  >
    <div class="animate-fade-up w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
      <div class="bg-gradient-to-r from-teal-800 to-stone-900 px-5 py-4 text-white">
        <h3 class="font-display text-lg font-semibold">分享链接</h3>
        <p class="mt-1 text-xs text-teal-100/80">他人无需登录即可打开只读预览</p>
      </div>
      <div class="p-5">
        <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
        <template v-else>
          <input
            class="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm outline-none focus:border-teal-700/40"
            readonly
            :value="url"
          />
          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn-ghost !px-3 !py-2 !text-sm" @click="open = false">关闭</button>
            <button type="button" class="btn-primary !px-4 !py-2" @click="copy">
              {{ copied ? "已复制" : "复制链接" }}
            </button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
