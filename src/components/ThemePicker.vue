<script setup lang="ts">
/** 外观设置: 主题色, 配色风格, 深浅色, 对比度. 只保存在当前浏览器 */
import { computed, ref } from "vue";
import { MButton, MIcon, MIconButton, MPopover, MSegmented, MSelect } from "@/ui";
import { defaultTheme, resetTheme, theme, type ColorVariant, type ThemePrefs } from "@/ui/theme";
import { t } from "@/i18n";

defineProps<{ compact?: boolean }>();
const show = ref(false);

const presets = [
  { key: "white", color: "#FFFFFF" },
  { key: "campfire", color: "#8B5A2B" },
  { key: "oak", color: "#A0703C" },
  { key: "cocoa", color: "#6D4C41" },
  { key: "amber", color: "#C77D1E" },
  { key: "pumpkin", color: "#E07B24" },
  { key: "moss", color: "#6B8E23" },
  { key: "lake", color: "#0F9AA8" },
  { key: "moon", color: "#4F6D9A" },
  { key: "shadow", color: "#6E4E8F" },
  { key: "rose", color: "#C2506E" },
];
const variantKeys: ColorVariant[] = [
  "fidelity",
  "tonal-spot",
  "vibrant",
  "expressive",
  "neutral",
  "monochrome",
  "rainbow",
  "fruit-salad",
];
const variants = computed(() => variantKeys.map(v => ({ label: t(`theme.variants.${v}`), value: v })));
const schemes = computed(() => [
  { label: t("theme.auto"), value: "auto", icon: "brightness_auto" },
  { label: t("theme.light"), value: "light", icon: "light_mode" },
  { label: t("theme.dark"), value: "dark", icon: "dark_mode" },
]);
const contrasts = computed(() => [
  { label: t("theme.standard"), value: "standard" },
  { label: t("theme.medium"), value: "medium" },
  { label: t("theme.high"), value: "high" },
]);

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
/** 浅色色块上的勾用深色, 否则白底白勾看不见 */
function checkColor(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  const lum = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum > 186 ? "rgb(0 0 0 / 0.72)" : "#fff";
}
const custom = computed(() => !presets.some(p => same(p.color, theme.color)));
const isDefault = computed(() =>
  (Object.keys(defaultTheme) as (keyof ThemePrefs)[]).every(key => theme[key] === defaultTheme[key]),
);
</script>

<template>
  <MPopover v-model:show="show" trigger="click" :placement="compact ? 'right-end' : 'top-start'" class="theme-picker">
    <template #trigger>
      <MIconButton v-if="compact" icon="palette" :label="t('theme.title')" />
      <button v-else type="button" class="row-button" :aria-expanded="show">
        <MIcon name="palette" :size="20" /><span>{{ t("theme.title") }}</span>
      </button>
    </template>
    <div class="panel" role="dialog" :aria-label="t('theme.title')">
      <header class="head">
        <span class="title">{{ t("theme.title") }}</span>
        <MButton v-if="!isDefault" variant="text" size="xs" icon="restart_alt" @click="resetTheme">{{
          t("theme.reset")
        }}</MButton>
      </header>

      <section>
        <div class="label">{{ t("theme.color") }}</div>
        <div class="swatches" role="radiogroup" :aria-label="t('theme.color')">
          <button
            v-for="p in presets"
            :key="p.color"
            type="button"
            class="swatch"
            :class="{ selected: same(p.color, theme.color) }"
            role="radio"
            :aria-checked="same(p.color, theme.color)"
            :aria-label="t(`theme.presets.${p.key}`)"
            :title="`${t(`theme.presets.${p.key}`)} ${p.color}`"
            @click="theme.color = p.color"
          >
            <span class="dot" :style="{ background: p.color, color: checkColor(p.color) }"
              ><MIcon v-if="same(p.color, theme.color)" name="check" :size="20"
            /></span>
          </button>
          <label
            class="swatch custom"
            :class="{ selected: custom }"
            :title="custom ? `${t('theme.custom')} ${theme.color}` : t('theme.custom')"
          >
            <span class="dot custom-fill" :style="custom ? { background: theme.color } : undefined">
              <MIcon :name="custom ? 'check' : 'colorize'" :size="custom ? 20 : 18" />
            </span>
            <input
              type="color"
              :value="theme.color"
              :aria-label="t('theme.custom')"
              @input="theme.color = ($event.target as HTMLInputElement).value"
            />
          </label>
        </div>
      </section>

      <section>
        <div class="label">{{ t("theme.variant") }}</div>
        <MSelect v-model="theme.variant" :options="variants" :aria-label="t('theme.variant')" class="variant" />
      </section>

      <section>
        <div class="label">{{ t("theme.scheme") }}</div>
        <MSegmented v-model="theme.scheme" :options="schemes" />
      </section>

      <section>
        <div class="label">{{ t("theme.contrast") }}</div>
        <MSegmented v-model="theme.contrast" :options="contrasts" />
      </section>
    </div>
  </MPopover>
</template>

<style scoped>
.row-button {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  height: 40px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--md-sys-shape-corner-full);
  background: none;
  color: var(--md-sys-color-on-surface-variant);
  font: 500 var(--md-sys-typescale-label-large-font-size) / 1 var(--md-ref-typeface-plain);
  cursor: pointer;
  white-space: nowrap;
}
.row-button:hover {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
  color: var(--md-sys-color-on-surface);
}
.panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 300px;
  max-width: calc(100vw - 48px);
  padding: 4px 0;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 32px;
}
.title {
  font: 400 var(--md-sys-typescale-title-large-font-size) / var(--md-sys-typescale-title-large-line-height)
    var(--md-ref-typeface-brand);
}
.label {
  margin-bottom: 8px;
  color: var(--md-sys-color-on-surface-variant);
  font: 500 var(--md-sys-typescale-label-large-font-size) / var(--md-sys-typescale-label-large-line-height)
    var(--md-ref-typeface-plain);
}
.swatches {
  display: grid;
  grid-template-columns: repeat(6, 40px);
  justify-content: space-between;
  gap: 8px;
}
.swatch {
  position: relative;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
  cursor: pointer;
  transition: transform var(--md-sys-motion-spring-fast-spatial);
}
.dot {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  color: #fff;
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.08);
  transition: border-radius var(--md-sys-motion-spring-fast-spatial);
}
/* 选中的色块变成圆角方形 (M3E 的形状变化) */
.swatch.selected .dot {
  border-radius: var(--md-sys-shape-corner-medium);
}
.swatch:hover {
  transform: scale(1.08);
}
/* 选中的色块外面一圈主色描边 */
.swatch.selected::after {
  content: "";
  position: absolute;
  inset: -1px;
  border-radius: var(--md-sys-shape-corner-large);
  box-shadow: 0 0 0 2px var(--md-sys-color-primary);
}
.custom-fill {
  background: conic-gradient(#e35d4f, #e0b526, #3ba776, #0f9aa8, #3b82f6, #8b6ff0, #e86a92, #e35d4f);
}
.custom input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}
.variant {
  width: 100%;
}
</style>
