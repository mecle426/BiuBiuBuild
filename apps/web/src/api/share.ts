import { api } from "./client";

export function getShare(shareId: string) {
  return api<{
    id: string;
    title: string;
    artifact: { id: string; content: string };
    createdAt: string;
  }>(`/api/share/${shareId}`, {}, { anon: false });
}
