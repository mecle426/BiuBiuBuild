<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { getShare } from "../api/share";

const route = useRoute();
const html = ref("");
const error = ref("");
const loading = ref(true);

onMounted(async () => {
  try {
    const data = await getShare(String(route.params.shareId));
    html.value = data.artifact.content;
    document.title = data.title || "分享";
  } catch (e) {
    error.value = e instanceof Error ? e.message : "分享不存在";
    document.title = "分享不可用";
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="fixed inset-0 bg-white">
    <div v-if="loading" class="grid h-full place-items-center text-sm text-stone-400">加载中…</div>
    <div v-else-if="error" class="grid h-full place-items-center px-6 text-center text-stone-600">
      {{ error }}
    </div>
    <iframe
      v-else
      title="shared-app"
      class="h-full w-full border-0"
      sandbox="allow-scripts"
      :srcdoc="html"
    />
  </div>
</template>
