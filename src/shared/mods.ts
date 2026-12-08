/** 模组页的搜索条件, 结果和请求. 地址栏: /mods?q=&type=&sort=&page= , 详情 /mods/:id */
import { reactive } from "vue";
import type { LocationQuery, LocationQueryRaw } from "vue-router";
import { ApiError, getModInfo, isAbort, queryMods } from "@/api";
import type { ModType, ModsLanguage, ModsSortKey, WebModInfoLite } from "@/api/types";
import { locale } from "@/i18n";

export const modSorts: { key: ModsSortKey; desc: boolean }[] = [
  { key: "Subscriptions", desc: true },
  { key: "UpdateTime", desc: true },
  { key: "CreatedTime", desc: true },
  { key: "Favorited", desc: true },
  { key: "Views", desc: true },
  { key: "Size", desc: true },
  { key: "Name", desc: false },
];
export const defaultModSort: ModsSortKey = "Subscriptions";
export const modsPageSize = 30;

export const mods = reactive({
  text: "",
  type: null as ModType | null,
  sort: defaultModSort as ModsSortKey,
  page: 1,
  rows: [] as WebModInfoLite[],
  total: 0,
  loading: false,
  error: null as string | null,
  /** 至少请求过一次 (区分 "还没加载" 和 "没有结果") */
  loaded: false,
});

/** 描述和名字的语言跟随网站语言 */
export const modsLanguage = (): ModsLanguage => (locale.value === "cn" ? "Chinese" : "English");

let controller: AbortController | null = null;
let timer = 0;

export async function fetchMods() {
  window.clearTimeout(timer);
  controller?.abort();
  const c = (controller = new AbortController());
  mods.loading = true;
  try {
    const sort = modSorts.find(s => s.key === mods.sort) ?? modSorts[0]!;
    // 有搜索文字时先按相关性, 同样相关再按选的排序
    const sortText = `${sort.desc ? "-" : ""}${sort.key}`;
    const result = await queryMods(
      {
        Text: mods.text.trim(),
        PageIndex: mods.page - 1,
        PageSize: modsPageSize,
        Sort: mods.text.trim() ? `Relevance,${sortText}` : sortText,
        Type: mods.type ?? undefined,
        Language: modsLanguage(),
      },
      c.signal,
    );
    mods.rows = result.Mods ?? [];
    mods.total = result.TotalCount;
    if (result.PageIndex + 1 !== mods.page && result.TotalCount > 0) mods.page = result.PageIndex + 1;
    mods.error = null;
    mods.loaded = true;
  } catch (e) {
    if (isAbort(e)) return;
    mods.error = e instanceof ApiError ? e.message : String(e);
  } finally {
    if (controller === c) mods.loading = false;
  }
}

export function fetchModsDebounced(wait = 300) {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void fetchMods(), wait);
}

export async function fetchModInfo(id: number, signal?: AbortSignal) {
  try {
    return (await getModInfo(id, modsLanguage(), signal)).Mod;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export function modsToQuery(): LocationQueryRaw {
  const q: LocationQueryRaw = {};
  if (mods.text.trim()) q.q = mods.text.trim();
  if (mods.type) q.type = mods.type.toLowerCase();
  if (mods.sort !== defaultModSort) q.sort = mods.sort;
  if (mods.page > 1) q.page = String(mods.page);
  return q;
}

export function queryToMods(q: LocationQuery) {
  const first = (v: LocationQuery[string]) => (Array.isArray(v) ? v[0] : v) ?? "";
  mods.text = first(q.q);
  const type = first(q.type);
  mods.type = type === "server" ? "Server" : type === "client" ? "Client" : null;
  const sort = first(q.sort) as ModsSortKey;
  mods.sort = modSorts.some(s => s.key === sort) ? sort : defaultModSort;
  mods.page = Math.max(1, Number.parseInt(first(q.page)) || 1);
}

/** Steam 图片服务器按尺寸缩小, 列表缩略图只下载小图 (128px 约 8KB, 原图约 30KB) */
export function steamThumb(url: string | null | undefined, size: number) {
  if (!url) return undefined;
  if (!/^https:\/\/images\.steamusercontent\.com\//.test(url)) return url;
  return `${url}?imw=${size}&imh=${size}&ima=fit&impolicy=Letterbox&imcolor=%23000000&letterbox=false`;
}
