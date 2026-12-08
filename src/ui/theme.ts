/**
 * 全站 Material 3 主题. 整套配色 (浅色和深色) 都由种子色算出来.
 * 默认值在这里, 用户在导航栏的调色板里改过的保存在当前浏览器, 优先使用
 */
import { reactive, watch } from "vue";

export type ColorVariant =
  | "tonal-spot"
  | "vibrant"
  | "expressive"
  | "fidelity"
  | "content"
  | "neutral"
  | "monochrome"
  | "rainbow"
  | "fruit-salad";
export type SchemeMode = "auto" | "light" | "dark";
export type ContrastLevel = "standard" | "medium" | "high";
export interface ThemePrefs {
  color: string;
  variant: ColorVariant;
  scheme: SchemeMode;
  contrast: ContrastLevel;
}

/** 没有在浏览器里改过时用的主题 */
export const defaultTheme: Readonly<ThemePrefs> = {
  color: "#FFFFFF",
  variant: "fidelity",
  scheme: "auto",
  contrast: "standard",
};

const storageKey = "dst-theme";
const hexColor = /^#[0-9a-f]{6}$/i;

function load(): ThemePrefs {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null") as Partial<ThemePrefs> | null;
    return {
      ...defaultTheme,
      ...saved,
      color: saved?.color && hexColor.test(saved.color) ? saved.color : defaultTheme.color,
    };
  } catch {
    return { ...defaultTheme };
  }
}

/** 当前主题, 直接改它的属性即可生效并保存 */
export const theme = reactive<ThemePrefs>(load());

export function resetTheme() {
  Object.assign(theme, defaultTheme);
}

/** 创建 body 下的 m3e-theme, 把应用挂载点放进去. 主题挂在 body 下时颜色 token 定义在 html 上, 弹窗和浮层也能用 */
export function installTheme() {
  const element = document.createElement("m3e-theme");
  element.setAttribute("motion", "expressive");
  const app = document.getElementById("app")!;
  document.body.insertBefore(element, app);
  element.appendChild(app);

  // 自己写的样式按 html[data-scheme] 区分深浅色, 跟随这里的设置而不是只看系统
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  const applyScheme = () => {
    const dark = theme.scheme === "dark" || (theme.scheme === "auto" && systemDark.matches);
    document.documentElement.dataset.scheme = dark ? "dark" : "light";
  };
  systemDark.addEventListener("change", applyScheme);

  watch(
    theme,
    value => {
      element.setAttribute("color", value.color);
      element.setAttribute("variant", value.variant);
      element.setAttribute("scheme", value.scheme);
      element.setAttribute("contrast", value.contrast);
      applyScheme();
      try {
        const changed = (Object.keys(defaultTheme) as (keyof ThemePrefs)[]).some(
          key => value[key] !== defaultTheme[key],
        );
        if (changed) localStorage.setItem(storageKey, JSON.stringify(value));
        else localStorage.removeItem(storageKey);
      } catch {
        /* 无痕模式等不能保存时只在本次生效 */
      }
    },
    { immediate: true, deep: true },
  );
}
