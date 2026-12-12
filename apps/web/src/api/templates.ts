import { api } from "./client";

export type TemplateItem = {
  id: string;
  slug: string;
  title: string;
  description: string;
  sortOrder: number;
};

export function listTemplates() {
  return api<{ items: TemplateItem[] }>("/api/templates", {}, { anon: false });
}
