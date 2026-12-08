/** 标签和角色的可选项, 从后端统计里取, 整个会话只请求一次 */
import { reactive } from "vue";
import { getPrefabs, getTags } from "@/api";

export const filterOptions = reactive({
  tags: [] as { name: string; count: number }[],
  prefabs: [] as { name: string; count: number }[],
});

let started = false;
/** 在空闲时加载, 不和列表抢带宽; 失败了下次打开页面再试 */
export function loadFilterOptions() {
  if (started) return;
  started = true;
  const run = async () => {
    const [tags, prefabs] = await Promise.allSettled([getTags(20), getPrefabs()]);
    if (tags.status === "fulfilled") filterOptions.tags = tags.value.Tags.map(v => ({ name: v.Tag, count: v.Count }));
    if (prefabs.status === "fulfilled")
      filterOptions.prefabs = prefabs.value.Prefabs.map(v => ({ name: v.Prefab, count: v.Count }));
    if (tags.status === "rejected" || prefabs.status === "rejected") started = false;
  };
  if ("requestIdleCallback" in window) requestIdleCallback(() => void run(), { timeout: 3000 });
  else setTimeout(() => void run(), 1000);
}
