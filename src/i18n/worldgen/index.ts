/**
 * 世界设置选项的翻译表, 由 scripts/gen-worldgen.mjs 从游戏文件生成.
 * 只有打开服务器详情的 "世界" 标签时才加载, 不进首屏包
 */
import type { Locale } from "@/i18n";

export interface WorldGenOption {
  key: string;
  label: string;
  /** 游戏里的默认值 */
  default: string;
  /** values 里的取值表名 */
  values: string;
}

export interface WorldGenTable {
  /** settings: 世界设置 (玩法), worldgen: 世界生成 (地图) */
  categories: Record<string, string>;
  /** 按游戏里的顺序 */
  groups: { category: string; label: string; options: WorldGenOption[] }[];
  /** 世界类型 → { 选项: 这个世界自己的默认值 }, 例如洞穴的 task_set 默认是 cave_default */
  locations: Record<string, Record<string, string>>;
  /** 取值表名 → { 值: 显示名 } */
  values: Record<string, Record<string, string>>;
}

const loaders: Record<Locale, () => Promise<{ default: WorldGenTable }>> = {
  cn: () => import("./cn.json"),
  en: () => import("./en.json"),
  jp: () => import("./jp.json"),
};

export async function loadWorldGenTable(locale: Locale) {
  return (await loaders[locale]()).default;
}
