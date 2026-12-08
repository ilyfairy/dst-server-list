// 后端接口 (api/v2)
import { post } from "./client";
import type {
  DstServerDetailed,
  ListQueryParams,
  ListResponse,
  ModInfoResponse,
  ModsLanguage,
  PrefabsResponse,
  QueryModsParams,
  QueryModsResponse,
  ServerDetailsResponse,
  ServerHistoryResponse,
  TagsResponse,
  TotalResponse,
} from "./types";

export { ApiError, isAbort } from "./client";

/** 服务器列表. 和旧版一样带上详细信息 (主页要显示天数), 打开详情时再单独请求最新的 */
export function getServerList(params: ListQueryParams, signal?: AbortSignal) {
  return post<ListResponse<DstServerDetailed>>("api/v2/server/list", { body: { ...params, IsDetailed: true }, signal });
}

/** 单个服务器的最新详情. forceUpdate 时后端立即向大厅重新获取 */
export function getServerDetails(rowId: string, forceUpdate = false, signal?: AbortSignal) {
  return post<ServerDetailsResponse>("api/v2/server/details", { query: { id: rowId, forceUpdate }, signal });
}

/** 服务器最近 24 小时的人数记录 */
export function getServerHistory(rowId: string, signal?: AbortSignal) {
  const end = new Date();
  const start = new Date(end.getTime() - 24 * 3600_000);
  return post<ServerHistoryResponse>("api/v2/history/GetServerHistory", {
    query: { rowId, startDateTime: start.toISOString(), endDateTime: end.toISOString(), isDetails: false },
    signal,
  });
}

/** 最新版本号, 服务器总数, 在线玩家总数 */
export function getTotal(signal?: AbortSignal) {
  return post<TotalResponse>("api/v2/server/GetTotal", { signal });
}

/** 所有服务器用到的标签和次数 */
export function getTags(min = 10, signal?: AbortSignal) {
  return post<TagsResponse>("api/v2/server/GetTags", { query: { min }, signal });
}

/** 在线玩家选的角色和次数 */
export function getPrefabs(signal?: AbortSignal) {
  return post<PrefabsResponse>("api/v2/server/GetPrefabs", { signal });
}

/** 搜索模组 */
export function queryMods(params: QueryModsParams, signal?: AbortSignal) {
  return post<QueryModsResponse>("api/v2/mods/QueryMods", { body: params, signal });
}

/** 模组详情 (预览图, 配置项, 订阅数等) */
export function getModInfo(workshopId: number, language: ModsLanguage, signal?: AbortSignal) {
  return post<ModInfoResponse>("api/v2/mods/GetModsInfo", {
    body: { WorkshopId: workshopId, Language: language },
    signal,
  });
}
