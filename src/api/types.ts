// 后端 api/v2 的数据结构

export type Platform = "Steam" | "PlayStation" | "WeGame" | "QQGame" | "Xbox" | "Switch" | "PS4Official";
export type Season = "spring" | "summer" | "autumn" | "winter";

export interface IPAddressInfo {
  IP: string;
  /** ISO 两位国家代码 */
  IsoCode?: string | null;
}

export interface WorldLevel {
  Address: string | null;
  Port: number;
  Id: string;
  SteamId: string | null;
}

export interface DstPlayer {
  Name?: string;
  /** 十六进制颜色, 不带 # */
  Color?: string;
  EventLevel?: number;
  NetId?: string;
  /** 角色名, 空字符串表示还没选 */
  Prefab?: string;
}

export interface DstModInfo {
  Id: number;
  Name: string;
  CurrentVersion: string;
  NewVersion: string;
  IsClientDownload: boolean;
}

export interface DstDaysInfo {
  Day: number;
  DaysElapsedInSeason: number;
  DaysLeftInSeason: number;
  TotalDaysSeason: number;
}

export interface DstServer {
  Name: string;
  Address: IPAddressInfo;
  Port: number;
  RowId: string;
  Connected?: number;
  IsDedicated?: boolean;
  Host?: string;
  Intent?: string | null;
  MaxConnections?: number;
  Mode?: string | null;
  IsMods?: boolean;
  IsPassword?: boolean;
  Platform: Platform | null;
  Season: string | null;
  IsPvp: boolean | null;
  Version: string | null;
  Session?: string | null;
  IsClanOnly?: boolean;
  IsFriendsOnly?: boolean;
  Secondaries?: WorldLevel[] | null;
  IsAllowNewPlayers?: boolean;
  IsServerPaused?: boolean;
  SteamId?: string;
  Tags?: string[];
  IsClientHosted?: boolean;
  OwnerNetId?: string;
  SteamClanId?: string;
  IsLanOnly?: boolean;
}

export interface DstServerDetailed extends DstServer {
  /** 世界设置, 只有详情接口返回 (列表里没有); 没有或解析失败时为 null */
  WorldGen?: WorldGen[] | null;
  Players?: DstPlayer[] | null;
  LastPing?: number | null;
  Description?: string | null;
  Tick?: number | null;
  /** 公网 5, 内网 7 */
  Nat?: number | null;
  IsKleiOfficial?: boolean | null;
  DaysInfo?: DstDaysInfo | null;
  ModsInfo?: DstModInfo[] | null;
}

// ===== 请求参数 =====

export interface RegexValue {
  Value: string | null;
  IsRegex: boolean;
  IsExclude: boolean;
}

export interface StringArray {
  Value: string[];
  IsExclude: boolean;
}

export interface ListQueryParams {
  PageCount?: number;
  PageIndex?: number;
  IgnoreCase?: boolean;
  IsDetailed?: boolean;
  Sort?: string[];
  ServerName?: RegexValue;
  PlayerName?: RegexValue;
  Season?: StringArray;
  Version?: string;
  GameMode?: StringArray;
  Intent?: StringArray;
  Platform?: StringArray;
  ModsName?: RegexValue;
  Days?: string;
  Description?: RegexValue;
  IsPassword?: boolean;
  Tags?: StringArray;
  IsPvp?: boolean;
  PlayerPrefab?: RegexValue;
  IsMods?: boolean;
  IsDedicated?: boolean;
  IsServerPaused?: boolean;
  IsAllowNewPlayers?: boolean;
  Nat?: number;
  IsFriendsOnly?: boolean;
}

// ===== 响应 =====

export interface ResponseBase {
  Code?: number;
  Error?: string;
}

export interface ListResponse<T extends DstServer> extends ResponseBase {
  PageIndex: number;
  MaxPageIndex: number;
  Count: number;
  TotalCount: number;
  LastUpdate: string;
  DateTime: string;
  List: T[];
}

export interface ServerDetailsResponse extends ResponseBase {
  Server: DstServerDetailed | null;
  LastUpdate: string | null;
}

/** 一个世界 (地上或洞穴) 的世界设置 */
export interface WorldGen {
  /** forest, cave, 模组的世界可能是别的值 */
  Location: string | null;
  Id: string | null;
  SettingsId: string | null;
  SettingsName: string | null;
  SettingsDesc: string | null;
  WorldgenId: string | null;
  WorldgenName: string | null;
  WorldgenDesc: string | null;
  Playstyle: string | null;
  /** 选项 → 值, 例如 spiders → often. 一般只有和默认不同的选项 */
  Overrides: Record<string, string>;
}

export interface TotalResponse extends ResponseBase {
  Version: number | null;
  Connections: number;
  Servers: number;
}

export interface ServerHistoryItem {
  Season: string | null;
  PlayerCount: number;
  DateTime: string;
  DaysInfo?: DstDaysInfo | null;
}

export interface ServerHistoryResponse extends ResponseBase {
  Items: ServerHistoryItem[];
}

export interface TagsResponse extends ResponseBase {
  Tags: { Tag: string; Count: number }[];
}

export interface PrefabsResponse extends ResponseBase {
  Prefabs: { Prefab: string; Count: number }[];
}

// ===== 模组 =====

export type ModsLanguage = "Chinese" | "English";
export type ModType = "Client" | "Server";
export type ModsSortKey =
  "Relevance" | "UpdateTime" | "CreatedTime" | "Name" | "Size" | "Views" | "Subscriptions" | "Favorited";

export interface QueryModsParams {
  /** 搜索文字, 写成 /xxx/ 时按正则搜索 */
  Text?: string;
  PageIndex?: number;
  PageSize?: number;
  IsQueryName?: boolean;
  IsQueryDescription?: boolean;
  IsQueryAuthor?: boolean;
  IsQueryTag?: boolean;
  IsQueryWorkshopId?: boolean;
  IgnoreCase?: boolean;
  /** 例如 "-Subscriptions", 多个用逗号分隔 */
  Sort?: string;
  Type?: ModType;
  Language?: ModsLanguage;
}

export interface WebModInfoLite {
  WorkshopId: number;
  Name: string;
  Description: string | null;
  UpdateTime: string;
  CreatedTime: string;
  Author: string | null;
  AuthorSteamId: number;
  Tags: string[];
  ModType: ModType | null;
  IsUGC: boolean;
  Version: string | null;
  PreviewImageUrl: string | null;
  PreviewImageType: string | null;
  Language: ModsLanguage;
}

export interface ModConfigurationOption {
  Name: string;
  Label: string | null;
  Default: unknown;
  Hover: string | null;
  Type: "Invalid" | "Option" | "Title" | "Empty";
  Title?: string | null;
  Options: { Description: string | null; Data: unknown; Hover: string | null }[] | null;
}

export interface WebModInfo extends WebModInfoLite {
  Size: number;
  View: { Views: number; Subscriptions: number; Favorited: number; CommentsPublic: number } | null;
  ConfigurationOptions: ModConfigurationOption[] | null;
  Previews:
    | { PreviewId?: number; SortOrder: number; Url: string; Size: number; FileName: string; PreviewType: number }[]
    | null;
  VoteData: { Score: number; VotesUp: number; VotesDown: number } | null;
}

export interface QueryModsResponse extends ResponseBase {
  Mods: WebModInfoLite[] | null;
  PageIndex: number;
  Count: number;
  MaxPageIndex: number;
  TotalCount: number;
}

export interface ModInfoResponse extends ResponseBase {
  Mod: WebModInfo;
}
