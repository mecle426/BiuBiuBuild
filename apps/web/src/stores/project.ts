import { defineStore } from "pinia";
import { ref } from "vue";
import * as projectsApi from "../api/projects";

export const useProjectStore = defineStore("project", () => {
  const list = ref<projectsApi.ProjectSummary[]>([]);
  const current = ref<projectsApi.ProjectDetail | null>(null);
  const loading = ref(false);

  async function fetchList() {
    loading.value = true;
    try {
      const res = await projectsApi.listProjects();
      list.value = res.items;
    } finally {
      loading.value = false;
    }
  }

  async function create(templateId?: string | null) {
    const project = await projectsApi.createProject({
      templateId: templateId || null,
    });
    await fetchList();
    return project;
  }

  async function open(id: string) {
    loading.value = true;
    try {
      current.value = await projectsApi.getProject(id);
      return current.value;
    } finally {
      loading.value = false;
    }
  }

  async function rename(title: string) {
    if (!current.value) return;
    const updated = await projectsApi.renameProject(current.value.id, title);
    current.value = { ...current.value, title: updated.title };
  }

  return { list, current, loading, fetchList, create, open, rename };
});
