/** 最近浏览的服务器, 保存在浏览器里. 存储键和格式与旧版相同, 升级后记录还在 */
import { reactive, watch } from "vue";
import type { DstServer } from "@/api/types";

export interface RecentItem {
  Name: string;
  Address: string;
  Port: number;
  RowId: string;
}

const storageKey = "history";
const limit = 10;

function load(): RecentItem[] {
  try {
    const list = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    return Array.isArray(list) ? list.filter(v => v && typeof v.RowId === "string").slice(0, limit) : [];
  } catch {
    return [];
  }
}

export const recent = reactive<RecentItem[]>(load());

watch(recent, list => {
  if (list.length === 0) localStorage.removeItem(storageKey);
  else localStorage.setItem(storageKey, JSON.stringify(list));
});

export function addRecent(server: DstServer) {
  const index = recent.findIndex(v => v.RowId === server.RowId);
  if (index >= 0) recent.splice(index, 1);
  recent.unshift({ Name: server.Name, Address: server.Address.IP, Port: server.Port, RowId: server.RowId });
  if (recent.length > limit) recent.splice(limit);
}

export function removeRecent(rowId: string) {
  const index = recent.findIndex(v => v.RowId === rowId);
  if (index >= 0) recent.splice(index, 1);
}

export function clearRecent() {
  recent.splice(0);
}
