/**
 * 轻量多语言: 中文随主包加载, 其他语言切换时才下载.
 * 文案用点分路径取值, {0} {1} 是位置参数. 缺的文案回退到中文, 再回退到路径本身
 */
import { ref, shallowRef } from "vue";
import cn from "./cn.json";

export type Locale = "cn" | "en" | "jp";
type Messages = Record<string, unknown>;

export const locales: { key: Locale; name: string }[] = [
  { key: "cn", name: "简体中文" },
  { key: "en", name: "English" },
  { key: "jp", name: "日本語" },
];

const loaders: Record<Exclude<Locale, "cn">, () => Promise<{ default: Messages }>> = {
  en: () => import("./en.json"),
  jp: () => import("./jp.json"),
};

const storageKey = "lang"; // 和旧版相同, 保留用户以前的选择
const loaded = shallowRef<Partial<Record<Locale, Messages>>>({ cn });
export const locale = ref<Locale>("cn");

function detect(): Locale {
  const saved = localStorage.getItem(storageKey);
  if (saved === "cn" || saved === "en" || saved === "jp") return saved;
  const lang = navigator.language.toLowerCase();
  if (lang.startsWith("zh")) return "cn";
  if (lang.startsWith("ja")) return "jp";
  return "en";
}

export async function setLocale(value: Locale, save = true) {
  if (!loaded.value[value] && value !== "cn") {
    const messages = (await loaders[value]()).default;
    loaded.value = { ...loaded.value, [value]: messages };
  }
  locale.value = value;
  document.documentElement.lang = value === "cn" ? "zh-CN" : value === "jp" ? "ja" : "en";
  if (save) localStorage.setItem(storageKey, value);
}

/** 启动时调用, 非中文时等语言包下载完再挂载, 避免闪一下中文 */
export function initLocale() {
  return setLocale(detect(), false);
}

function lookup(messages: Messages | undefined, key: string): string | undefined {
  let node: unknown = messages;
  for (const part of key.split(".")) {
    if (node == null || typeof node !== "object") return undefined;
    node = (node as Messages)[part];
  }
  return typeof node === "string" ? node : undefined;
}

export function t(key: string, ...args: (string | number)[]): string {
  const text = lookup(loaded.value[locale.value], key) ?? lookup(cn, key) ?? key;
  return args.length === 0 ? text : text.replace(/\{(\d+)\}/g, (m, i) => String(args[Number(i)] ?? m));
}

/** 有翻译就翻译, 没有就返回原值 (游戏里的季节, 模式, 角色名等) */
export function tGame(group: "season" | "mode" | "intent" | "prefab", value: string | null | undefined): string {
  if (value == null || value === "") return t("common.unknown");
  const key = `game.${group}.${value.toLowerCase()}`;
  const text = t(key);
  return text === key ? value : text;
}
