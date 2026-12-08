// 服务器信息的显示格式和外部链接
import { locale, t, tGame } from "@/i18n";
import type { DstDaysInfo, DstModInfo, DstPlayer, DstServer, Platform } from "@/api/types";

/** 季节进度: 前 1/4 是早, 后 1/4 是晚 */
export function seasonStage(days?: DstDaysInfo | null): "early" | "late" | "" {
  if (days == null || days.TotalDaysSeason <= 0) return "";
  const p = days.DaysElapsedInSeason / days.TotalDaysSeason;
  return p <= 0.25 ? "early" : p >= 0.75 ? "late" : "";
}

/** 例如 "晚冬", 没有天数信息时只显示季节 */
export function seasonLabel(season: string | null | undefined, days?: DstDaysInfo | null): string {
  const name = tGame("season", season);
  if (season == null || season === "") return name;
  const stage = seasonStage(days);
  return stage ? t(`game.season.${stage}`, name) : name;
}

/** 季节已过去的比例 0~1 */
export function seasonProgress(days?: DstDaysInfo | null): number {
  if (days == null || days.TotalDaysSeason <= 0) return 0;
  return Math.min(1, (days.DaysElapsedInSeason + 1) / days.TotalDaysSeason);
}

export function countryFlagUrl(server: DstServer): string | undefined {
  const code = server.Address.IsoCode;
  // 60x40 的小图 (页面上显示 20px 宽, 3 倍清晰度), 每张约 600 字节
  if (code) return `/flags/${code}.webp`;
  // WeGame 服务器经过腾讯转发, 地址是 127.0.0.1
  if (server.Address.IP === "127.0.0.1" && server.Platform === "WeGame") return "/flags/CN.webp";
  return undefined;
}

/** 游戏控制台里的直连命令 */
export function connectCode(server: DstServer): string {
  return `c_connect("${server.Address.IP}",${server.Port})`;
}

export function isLegacyVersion(version: string | null | undefined, latest: number | null | undefined): boolean {
  if (version == null || latest == null) return false;
  const v = Number.parseInt(version);
  return Number.isFinite(v) && v < latest;
}

export function playerProfileUrl(platform: Platform | null, player: DstPlayer): string | undefined {
  if (!player.NetId) return undefined;
  switch (platform) {
    case "Steam":
      return `https://steamcommunity.com/profiles/${player.NetId}`;
    case "PlayStation":
      return `https://my.playstation.com/profile/${player.NetId}`;
    case "Xbox":
      return player.Name ? `https://account.xbox.com/Profile?gamerTag=${encodeURIComponent(player.Name)}` : undefined;
    default:
      return undefined;
  }
}

export function workshopUrl(mod: DstModInfo): string {
  return `https://steamcommunity.com/sharedfiles/filedetails/?id=${mod.Id}`;
}

export function steamGroupUrl(clanId: string): string {
  return `https://steamcommunity.com/gid/${clanId}`;
}

const intlLocales = { cn: "zh-CN", en: "en", jp: "ja" } as const;
const intlLocale = () => intlLocales[locale.value];

export const formatNumber = (n: number) => new Intl.NumberFormat(intlLocale()).format(n);
/** 紧凑写法: 2,861,693 -> 286万 / 2.9M */
export const compactNumber = (n: number) =>
  new Intl.NumberFormat(intlLocale(), { notation: "compact", maximumFractionDigits: 1 }).format(n);

export function formatBytes(bytes: number) {
  const units = ["B", "KB", "MB", "GB"];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 100 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat(intlLocale(), { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

/** 例如 "3 天前", "2 个月前" */
export function relativeTime(iso: string) {
  const seconds = (Date.parse(iso) - Date.now()) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000],
    ["month", 2592000],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  const rtf = new Intl.RelativeTimeFormat(intlLocale(), { numeric: "auto" });
  for (const [unit, size] of units) if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  return rtf.format(Math.round(seconds), "second");
}

export function timeAgo(seconds: number): string {
  if (seconds < 60) return t("common.secondsAgo", Math.max(0, Math.round(seconds)));
  return t("common.minutesAgo", Math.round(seconds / 60));
}
