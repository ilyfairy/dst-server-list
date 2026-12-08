//过滤选项, 主页的下拉框的选项
import { reactive, computed, watch, ref } from "vue";
import { ListQueryParams } from "@/scripts/models";
import webHash from "@/scripts/WebAttribute";
import * as Names from "@/scripts/AttributeNames";

type DefinedQueryField<TKey extends keyof ListQueryParams> = NonNullable<ListQueryParams[TKey]>;

const query = ref<ListQueryParams>({}).value; // 列表查询参数

//筛选的选项
const filter = reactive({
  isPvp: null as boolean | null,
  isMods: null as boolean | null,
  isDedicated: null as boolean | null,
  isLatestVersion: null as boolean | null,
  natType: null as boolean | null,
  isFriendsOnly: null as boolean | null, // 是否仅限好友加入
  isServerPaused: null as boolean | null, // 服务器是否已暂停
  isAllowNewPlayers: null as boolean | null, // 是否允许新玩家加入
  isPassword: null as boolean | null,

  daysMin: null as number | null, // 最小天数(包含)
  daysMax: null as number | null, // 最大天数(包含)

  seasonRaw: "",
  season: {
    Value: [],
    IsExclude: false,
  } as DefinedQueryField<"Season">,

  platformRaw: "",
  platform: {
    Value: [],
    IsExclude: false,
  } as DefinedQueryField<"Platform">,

  prefabRaw: "",
  prefab: {
    Value: null,
    IsExclude: false,
    IsRegex: true,
  } as DefinedQueryField<"PlayerPrefab">,

  modeRaw: "",
  mode: {
    Value: [],
    IsExclude: false,
  } as DefinedQueryField<"GameMode">,

  intentRaw: "",
  intent: {
    Value: [],
    IsExclude: false,
  } as DefinedQueryField<"Intent">,

  tagsRaw: "",
  tags: {
    Value: [],
    IsExclude: false,
  } as DefinedQueryField<"Tags">,

  modsNameRaw: "",
  modsName: {
    Value: null,
    IsExclude: false,
    IsRegex: true,
  } as DefinedQueryField<"ModsName">,

  descriptionRaw: "",
  description: {
    Value: null,
    IsExclude: false,
    IsRegex: true,
  } as DefinedQueryField<"Description">,
});

//监听
watch(
  () => filter.isPvp,
  newValue => {
    query.IsPvp = newValue;
    webHash.SetBoolean(Names.IsPvp, newValue);
  },
);

watch(
  () => filter.isMods,
  newValue => {
    query.IsMods = newValue;
    webHash.SetBoolean(Names.IsMods, newValue);
  },
);

watch(
  () => filter.isDedicated,
  newValue => {
    query.IsDedicated = newValue;
    webHash.SetBoolean(Names.IsDedicated, newValue);
  },
);

watch(
  () => filter.isLatestVersion,
  newValue => {
    if (newValue == true) {
      webHash.SetBoolean(Names.IsLatestVersion, true);
      query.Version = "latest";
    } else if (newValue == false) {
      webHash.SetBoolean(Names.IsLatestVersion, false);
      query.Version = "<latest";
    } else {
      webHash.SetString(Names.IsLatestVersion, null);
      query.Version = null;
    }
  },
);

watch(
  () => filter.natType,
  newValue => {
    if (newValue == true) {
      webHash.SetBoolean(Names.Nat, true);
      query.Nat = 5;
    } else if (newValue == false) {
      webHash.SetBoolean(Names.Nat, false);
      query.Nat = 7;
    } else {
      webHash.SetString(Names.Nat, null);
      query.Nat = null;
    }
  },
);

watch(
  () => filter.isServerPaused,
  newValue => {
    query.IsServerPaused = newValue;
    webHash.SetBoolean(Names.IsServerPaused, newValue);
  },
);

watch(
  () => filter.isFriendsOnly,
  newValue => {
    query.IsFriendsOnly = newValue;
    webHash.SetBoolean(Names.IsFriendsOnly, newValue);
  },
);

watch(
  () => filter.isAllowNewPlayers,
  newValue => {
    query.IsAllowNewPlayers = newValue;
    webHash.SetBoolean(Names.IsAllowNewPlayers, newValue);
  },
);

watch(
  () => filter.isPassword,
  newValue => {
    query.IsPassword = newValue;
    webHash.SetBoolean(Names.IsPassword, newValue);
  },
);

watch(
  () => [filter.daysMin, filter.daysMax] as const,
  ([min, max]) => {
    const days = BuildDaysRange(min, max);
    query.Days = days;
    webHash.SetString(Names.Days, days);
  },
);

/** 构建天数区间查询字符串, 如 "10-100", "10-", "-100" */
export function BuildDaysRange(min: number | null, max: number | null): string | null {
  if (min == null && max == null) return null;
  if (min != null && max != null && min > max) [min, max] = [max, min];
  return `${min ?? ""}-${max ?? ""}`;
}

/** 解析天数区间查询字符串 */
export function ParseDaysRange(value: string | null): { min: number | null; max: number | null } {
  const match = value?.match(/^\s*(\d+)?\s*-\s*(\d+)?\s*$/);
  if (match == null) return { min: null, max: null };
  return {
    min: match[1] != null ? Number(match[1]) : null,
    max: match[2] != null ? Number(match[2]) : null,
  };
}

/** 将输入框的值转换为非负整数, 无效则为null */
export function ToDaysValue(value: string | number | null | undefined): number | null {
  if (value == null || value === "") return null;
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

// =================

export { filter, query };
