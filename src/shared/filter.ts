/**
 * 服务器列表的筛选条件. 这里是唯一的数据源: 界面直接绑定 filter, 请求参数和地址栏都由它换算出来
 */
import { reactive } from "vue";
import type { ListQueryParams, RegexValue, StringArray } from "@/api/types";

/** 三态开关: null 不限, true 是, false 否 */
export type TriState = boolean | null;

/** "其他" 选项的值: 表示已知选项以外的值 */
export const OTHER = "other";

export const seasonOptions = ["spring", "summer", "autumn", "winter"] as const;
export const platformOptions = ["Steam", "WeGame", "Xbox", "Switch", "PlayStation", "PS4Official"] as const;
export const modeOptions = ["survival", "endless", "lavaarena", "oceanfishing"] as const;
export const intentOptions = ["relaxed", "endless", "survival", "wilderness", "lightsout", "cooperative"] as const;

export const toggleKeys = [
  "pvp",
  "isMods",
  "dedicated",
  "latestVersion",
  "paused",
  "friendsOnly",
  "allowNewPlayers",
  "password",
  "publicNetwork",
] as const;
export type ToggleKey = (typeof toggleKeys)[number];

export interface ServerFilter extends Record<ToggleKey, TriState> {
  keyword: string;
  searchPlayer: boolean;
  season: string[];
  platform: string[];
  mode: string[];
  intent: string[];
  tags: string[];
  prefab: string[];
  mods: string;
  description: string;
  daysMin: number | null;
  daysMax: number | null;
}

export function emptyFilter(): ServerFilter {
  return {
    keyword: "",
    searchPlayer: false,
    season: [],
    platform: [],
    mode: [],
    intent: [],
    tags: [],
    prefab: [],
    mods: "",
    description: "",
    daysMin: null,
    daysMax: null,
    pvp: null,
    isMods: null,
    dedicated: null,
    latestVersion: null,
    paused: null,
    friendsOnly: null,
    allowNewPlayers: null,
    password: null,
    publicNetwork: null,
  };
}

export const filter = reactive<ServerFilter>(emptyFilter());

/** 清除筛选条件, 保留搜索框 */
export function resetFilter() {
  const { keyword, searchPlayer } = filter;
  Object.assign(filter, emptyFilter(), { keyword, searchPlayer });
}

/** 已生效的筛选条件个数 (不含搜索框) */
export function activeFilterCount(f: ServerFilter = filter) {
  const lists = [f.season, f.platform, f.mode, f.intent, f.tags, f.prefab].filter(v => v.length > 0).length;
  const texts = [f.mods, f.description].filter(v => v.trim() !== "").length;
  const days = f.daysMin != null || f.daysMax != null ? 1 : 0;
  const toggles = toggleKeys.filter(k => f[k] != null).length;
  return lists + texts + days + toggles;
}

/**
 * 多选换算成 StringArray. 选了 "其他" 时改为排除: 排除未选中的已知值,
 * 这样 "春 + 其他" 也能表达 (不是夏, 秋, 冬)
 */
export function toStringArray(selected: readonly string[], known: readonly string[]): StringArray | undefined {
  if (selected.length === 0) return undefined;
  if (!selected.includes(OTHER)) return { Value: [...selected], IsExclude: false };
  const excluded = known.filter(v => !selected.includes(v));
  return excluded.length === 0 ? undefined : { Value: excluded, IsExclude: true };
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function regexValue(value: string | null, isRegex: boolean): RegexValue | undefined {
  if (value == null || value.trim() === "") return undefined;
  return { Value: value, IsRegex: isRegex, IsExclude: false };
}

/** 天数区间, 对应后端 Days 参数: 10-100, 10-, -100 */
export function daysRange(min: number | null, max: number | null): string | undefined {
  if (min == null && max == null) return undefined;
  if (min != null && max != null && min > max) [min, max] = [max, min];
  return `${min ?? ""}-${max ?? ""}`;
}

export function toQuery(f: ServerFilter = filter): ListQueryParams {
  const q: ListQueryParams = {
    Season: toStringArray(f.season, seasonOptions),
    Platform: toStringArray(f.platform, platformOptions),
    GameMode: toStringArray(f.mode, modeOptions),
    Intent: toStringArray(f.intent, intentOptions),
    Tags: f.tags.length ? { Value: [...f.tags], IsExclude: false } : undefined,
    // 角色是精确匹配, 用正则把多个角色或起来
    PlayerPrefab: f.prefab.length ? regexValue(`^(${f.prefab.map(escapeRegex).join("|")})$`, true) : undefined,
    ModsName: regexValue(f.mods, false),
    Description: regexValue(f.description, false),
    Days: daysRange(f.daysMin, f.daysMax),
    IsPvp: f.pvp ?? undefined,
    IsMods: f.isMods ?? undefined,
    IsDedicated: f.dedicated ?? undefined,
    Version: f.latestVersion == null ? undefined : f.latestVersion ? "latest" : "<latest",
    IsServerPaused: f.paused ?? undefined,
    IsFriendsOnly: f.friendsOnly ?? undefined,
    IsAllowNewPlayers: f.allowNewPlayers ?? undefined,
    IsPassword: f.password ?? undefined,
    Nat: f.publicNetwork == null ? undefined : f.publicNetwork ? 5 : 7,
  };
  const keyword = regexValue(f.keyword, false);
  if (f.searchPlayer) q.PlayerName = keyword;
  else q.ServerName = keyword;
  return q;
}
