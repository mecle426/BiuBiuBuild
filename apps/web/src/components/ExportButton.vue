<script setup lang="ts">
import { ref } from "vue";
import { downloadExport } from "../api/projects";

const props = defineProps<{ projectId: string; disabled?: boolean }>();
const busy = ref(false);

async function onClick() {
  if (props.disabled || busy.value) return;
  busy.value = true;
  try {
    await downloadExport(props.projectId);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <button type="button" class="btn-ghost" :disabled="disabled || busy" @click="onClick">
    {{ busy ? "导出中…" : "导出 HTML" }}
  </button>
</template>
