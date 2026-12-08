/** 服务器列表的状态和请求 */
import { reactive } from "vue";
import { ApiError, getServerDetails, getServerHistory, getServerList, getTotal, isAbort } from "@/api";
import type { DstServerDetailed } from "@/api/types";
import type { SortState } from "@/components/servers/ServerTable.vue";
import { defaultPageSize } from "./urlState";
import { filter, toQuery } from "./filter";

export const list = reactive({
  rows: [] as DstServerDetailed[],
  total: 0,
  page: 1,
  pageSize: defaultPageSize,
  sort: null as SortState | null,
  loading: false,
  /** 请求失败时的原因 (network, timeout, 或后端返回的错误), 成功后清空 */
  error: null as string | null,
  serverCount: 0,
  playerCount: 0,
  latestVersion: null as number | null,
  /** 后端最后一次从大厅拉取列表的时间 */
  updatedAt: 0,
});

let listController: AbortController | null = null;
let timer = 0;

/** 请求当前页. 新请求会取消还没回来的旧请求, 旧响应不会覆盖新结果 */
export async function fetchList() {
  window.clearTimeout(timer);
  listController?.abort();
  const controller = (listController = new AbortController());
  list.loading = true;
  try {
    const params = {
      ...toQuery(filter),
      PageIndex: list.page - 1,
      PageCount: list.pageSize,
      Sort: list.sort ? [`${list.sort.desc ? "-" : "+"}${list.sort.key}`] : undefined,
    };
    // 统计信息和列表同时请求, 都是后端缓存过的, 很快
    const [result, total] = await Promise.all([
      getServerList(params, controller.signal),
      getTotal(controller.signal).catch(() => null),
    ]);
    list.rows = result.List;
    list.total = result.TotalCount;
    // 页码超出时后端返回最后一页
    if (result.PageIndex + 1 !== list.page && result.TotalCount > 0) list.page = result.PageIndex + 1;
    list.updatedAt = Date.parse(result.LastUpdate) || Date.now();
    if (total) {
      list.serverCount = total.Servers;
      list.playerCount = total.Connections;
      list.latestVersion = total.Version;
    }
    list.error = null;
  } catch (e) {
    if (isAbort(e)) return;
    list.error = e instanceof ApiError ? e.message : String(e);
  } finally {
    if (listController === controller) list.loading = false;
  }
}

/** 稍等一下再请求: 连续输入时只请求一次. wait 为 0 时下一轮立即请求 (同一轮里的多次改动合成一次) */
export function fetchListDebounced(wait = 300) {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void fetchList(), wait);
}

/** 服务器的最新详情; 服务器已经不在了返回 null */
export async function fetchDetail(rowId: string, forceUpdate: boolean, signal?: AbortSignal) {
  try {
    return (await getServerDetails(rowId, forceUpdate, signal)).Server;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

/** 最近 24 小时的人数, 按时间排好 */
export async function fetchHistory(rowId: string, signal?: AbortSignal) {
  try {
    const result = await getServerHistory(rowId, signal);
    return result.Items.map(v => ({ time: Date.parse(v.DateTime), count: v.PlayerCount })).sort(
      (a, b) => a.time - b.time,
    );
  } catch (e) {
    // 刚出现的服务器还没有历史记录
    if (e instanceof ApiError && e.status === 404) return [];
    throw e;
  }
}

export { isAbort };
