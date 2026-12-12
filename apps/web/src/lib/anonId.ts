const KEY = "biubiu_anon_id";

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // HTTP / 旧环境：非安全上下文可能没有 randomUUID
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getAnonId(): string {
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = createId();
    localStorage.setItem(KEY, id);
  }
  return id;
}
