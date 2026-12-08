/**
 * 筛选条件和地址栏互相转换, 以及旧版 hash 链接的兼容.
 *
 * 新格式是普通的查询参数, 例如 /?season=winter,spring&days=10-100&pvp=1&sort=-Connected
 * 旧格式是 hash: /#Name[xx]Season[spring, winter]PvP[true]Server[KU_xxx]
 */
import type { LocationQuery, LocationQueryRaw, RouteLocationRaw } from "vue-router";
import type { SortKey, SortState } from "@/components/servers/ServerTable.vue";
import { OTHER, emptyFilter, toggleKeys, type ServerFilter, type ToggleKey, type TriState } from "./filter";

/** 开关条件在地址栏里的名字 */
const toggleParams: Record<ToggleKey, string> = {
  pvp: "pvp",
  isMods: "modded",
  dedicated: "dedicated",
  latestVersion: "latest",
  paused: "paused",
  friendsOnly: "friends",
  allowNewPlayers: "newplayers",
  password: "password",
  publicNetwork: "public",
};
const sortKeys: SortKey[] = ["ServerName", "Connected", "Days", "Mode"];
export const defaultPageSize = 50;

export interface ListUrlState {
  page: number;
  pageSize: number;
  sort: SortState | null;
}

const first = (v: LocationQuery[string]) => (Array.isArray(v) ? v[0] : v) ?? null;
const all = (v: LocationQuery[string]) => (Array.isArray(v) ? v : v == null ? [] : [v]).filter((s): s is string => !!s);
const splitList = (v: LocationQuery[string]) =>
  all(v)
    .flatMap(s => s.split(","))
    .map(s => s.trim())
    .filter(Boolean);
const tri = (v: string | null): TriState => (v === "1" ? true : v === "0" ? false : null);
const int = (v: string | null) => {
  const n = v == null ? NaN : Number.parseInt(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

export function filterToQuery(f: ServerFilter, list: ListUrlState): LocationQueryRaw {
  const q: LocationQueryRaw = {};
  if (f.keyword.trim()) q.q = f.keyword.trim();
  if (f.searchPlayer) q.player = "1";
  if (f.season.length) q.season = f.season.join(",");
  if (f.platform.length) q.platform = f.platform.join(",");
  if (f.mode.length) q.mode = f.mode.join(",");
  if (f.intent.length) q.intent = f.intent.join(",");
  if (f.prefab.length) q.prefab = f.prefab.join(",");
  // 标签里可能有逗号, 用重复的参数 tags=a&tags=b
  if (f.tags.length) q.tags = [...f.tags];
  if (f.mods.trim()) q.mods = f.mods.trim();
  if (f.description.trim()) q.desc = f.description.trim();
  if (f.daysMin != null || f.daysMax != null) q.days = `${f.daysMin ?? ""}-${f.daysMax ?? ""}`;
  for (const key of toggleKeys) if (f[key] != null) q[toggleParams[key]] = f[key] ? "1" : "0";
  if (list.sort) q.sort = `${list.sort.desc ? "-" : ""}${list.sort.key}`;
  if (list.page > 1) q.page = String(list.page);
  if (list.pageSize !== defaultPageSize) q.size = String(list.pageSize);
  return q;
}

export function queryToFilter(q: LocationQuery): { filter: ServerFilter; list: ListUrlState } {
  const f = emptyFilter();
  f.keyword = first(q.q) ?? "";
  f.searchPlayer = first(q.player) === "1";
  f.season = splitList(q.season);
  f.platform = splitList(q.platform);
  f.mode = splitList(q.mode);
  f.intent = splitList(q.intent);
  f.prefab = splitList(q.prefab);
  f.tags = all(q.tags);
  f.mods = first(q.mods) ?? "";
  f.description = first(q.desc) ?? "";
  const days = /^(\d*)-(\d*)$/.exec(first(q.days) ?? "");
  if (days) {
    f.daysMin = int(days[1] || null);
    f.daysMax = int(days[2] || null);
  }
  for (const key of toggleKeys) f[key] = tri(first(q[toggleParams[key]]));

  const sortText = first(q.sort) ?? "";
  const sortKey = sortText.replace(/^-/, "") as SortKey;
  const sort = sortKeys.includes(sortKey) ? { key: sortKey, desc: sortText.startsWith("-") } : null;
  return {
    filter: f,
    list: { page: Math.max(1, int(first(q.page)) ?? 1), pageSize: int(first(q.size)) || defaultPageSize, sort },
  };
}

/** 两个查询对象是否相同 (值都当字符串比较, 数组按顺序) */
export function sameQuery(a: LocationQueryRaw, b: LocationQueryRaw) {
  const norm = (q: LocationQueryRaw) =>
    JSON.stringify(
      Object.keys(q)
        .filter(k => q[k] != null)
        .sort()
        .map(k => [k, Array.isArray(q[k]) ? (q[k] as unknown[]).map(String) : String(q[k])]),
    );
  return norm(a) === norm(b);
}

// ===== 旧版 hash =====

/** 旧版 hash 的样子: Key[value]Key[value] */
export const isLegacyHash = (hash: string) => /^#?[A-Za-z]+\[[^\]]*\]/.test(hash);

/** 旧版的值: 先把 []"' 换成 %5b 这样的写法, 再 encodeURI */
function decodeLegacyValue(raw: string) {
  let v = raw;
  try {
    v = decodeURI(raw);
  } catch {
    /* 编码坏了就按原样 */
  }
  for (const c of `[]"'`) v = v.replaceAll("%" + c.charCodeAt(0).toString(16), c);
  return v;
}

function parseLegacy(hash: string): Record<string, string> {
  const data: Record<string, string> = {};
  for (const item of hash.replace(/^#/, "").split("]")) {
    const [key, value, ...rest] = item.split("[");
    if (!key || value == null || rest.length) continue;
    data[key] = decodeLegacyValue(value);
  }
  return data;
}

/** 旧版多选: "spring, winter" (分隔符可以是 , ; |) */
const legacyList = (v?: string) =>
  (v ?? "")
    .split(/[,;|]/)
    .map(s => s.trim())
    .filter(Boolean);

/** 旧版模组名和标签是转义过的正则, 还原成普通文字 (旧版把 . 转义成了 \.) 也一起处理) */
const unescapeLegacyRegex = (v: string) => v.replaceAll("\\.)", ".").replace(/\\(.)/g, "$1");

const legacyBool = (v?: string): TriState =>
  v == null ? null : v === "true" || v === "1" || v === "on" ? true : v === "false" ? false : null;

/** 把旧版 hash 换成新地址. 带 Server[...] 时直接打开那个服务器的详情 */
export function legacyHashToRoute(hash: string): RouteLocationRaw {
  const d = parseLegacy(hash);
  const f = emptyFilter();
  f.keyword = d.Name ?? "";
  f.searchPlayer = legacyBool(d.IsPlayer) === true;
  f.season = legacyList(d.Season).map(v => (v.toLowerCase() === OTHER ? OTHER : v.toLowerCase()));
  f.platform = legacyList(d.Platform);
  f.mode = legacyList(d.GameMode).map(v => v.toLowerCase());
  f.intent = legacyList(d.Playstyle).map(v => v.toLowerCase());
  f.tags = legacyList(d.Tags).map(unescapeLegacyRegex);
  // 旧版角色是正则, 只认 "wilson" 或 "wilson|wendy" 这种简单写法
  f.prefab = /^[\w|^$()]+$/.test(d.Prefab ?? "")
    ? (d.Prefab ?? "")
        .replace(/[\^$()]/g, "")
        .split("|")
        .filter(Boolean)
    : [];
  f.mods = unescapeLegacyRegex(d.ModsName ?? "");
  f.description = d.Description ?? "";
  const days = /^(\d*)-(\d*)$/.exec(d.Days ?? "");
  if (days) {
    f.daysMin = int(days[1] || null);
    f.daysMax = int(days[2] || null);
  }
  f.pvp = legacyBool(d.PvP);
  f.isMods = legacyBool(d.IsMods);
  f.dedicated = legacyBool(d.Dedicated);
  f.latestVersion = legacyBool(d.LatestVersion);
  f.paused = legacyBool(d.ServerPaused);
  f.friendsOnly = legacyBool(d.FriendsOnly);
  f.allowNewPlayers = legacyBool(d.AllowNewPlayers);
  f.password = legacyBool(d.IsPassword);
  f.publicNetwork = legacyBool(d.Nat); // 旧版 Nat[true] 是公网

  const query = filterToQuery(f, { page: 1, pageSize: defaultPageSize, sort: null });
  return d.Server
    ? { name: "server", params: { rowId: d.Server }, query, hash: "" }
    : { name: "servers", query, hash: "" };
}
