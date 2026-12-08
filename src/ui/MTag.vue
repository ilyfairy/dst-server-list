<script setup lang="ts">
/**
 * 小标签, 用来显示状态和分类 (不可点). tone 决定颜色: neutral 中性, primary 主色, success 成功, warning 警告,
 * error 错误, info 第三色. closable 时右侧有关闭按钮
 */
import { t } from "@/i18n";
import MIcon from "./MIcon.vue";

withDefaults(
  defineProps<{
    tone?: "neutral" | "primary" | "success" | "warning" | "error" | "info";
    size?: "s" | "m";
    icon?: string;
    closable?: boolean;
    /** 只描边, 不填色 */
    outlined?: boolean;
  }>(),
  { tone: "neutral", size: "s" },
);
defineEmits<{ close: [] }>();
</script>

<template>
  <span class="m-tag" :class="[`m-tag--${tone}`, `m-tag--${size}`, { 'm-tag--outlined': outlined }]">
    <MIcon v-if="icon" :name="icon" :size="size === 's' ? 14 : 16" />
    <span class="text"><slot /></span>
    <button v-if="closable" type="button" class="close" :aria-label="t('ui.remove')" @click.stop="$emit('close')">
      <MIcon name="close" :size="14" />
    </button>
  </span>
</template>

<style scoped>
.m-tag {
  --tag-bg: var(--md-sys-color-surface-container-highest);
  --tag-fg: var(--md-sys-color-on-surface-variant);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  box-sizing: border-box;
  border-radius: var(--md-sys-shape-corner-small);
  background: var(--tag-bg);
  color: var(--tag-fg);
  font: 500 var(--md-sys-typescale-label-medium-font-size) / var(--md-sys-typescale-label-medium-line-height)
    var(--md-ref-typeface-plain);
  letter-spacing: 0.02rem;
  white-space: nowrap;
  vertical-align: middle;
}
.m-tag--s {
  height: 22px;
  padding: 0 8px;
}
.m-tag--m {
  height: 28px;
  padding: 0 10px;
  font-size: var(--md-sys-typescale-label-large-font-size);
}
.m-tag:has(.m-icon:first-child) {
  padding-inline-start: 6px;
}
.text {
  overflow: hidden;
  text-overflow: ellipsis;
}
.m-tag--primary {
  --tag-bg: var(--md-sys-color-primary-container);
  --tag-fg: var(--md-sys-color-on-primary-container);
}
.m-tag--info {
  --tag-bg: var(--md-sys-color-tertiary-container);
  --tag-fg: var(--md-sys-color-on-tertiary-container);
}
.m-tag--success {
  --tag-bg: var(--app-success-container);
  --tag-fg: var(--app-on-success-container);
}
.m-tag--warning {
  --tag-bg: var(--app-warning-container);
  --tag-fg: var(--app-on-warning-container);
}
.m-tag--error {
  --tag-bg: var(--md-sys-color-error-container);
  --tag-fg: var(--md-sys-color-on-error-container);
}
.m-tag--outlined {
  background: transparent;
  box-shadow: inset 0 0 0 1px var(--md-sys-color-outline-variant);
}
.close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  margin-inline-end: -4px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
  color: inherit;
  cursor: pointer;
}
.close:hover {
  background: color-mix(in srgb, currentColor 12%, transparent);
}
</style>
