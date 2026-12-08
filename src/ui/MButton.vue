<script setup lang="ts">
/**
 * 按钮. variant: filled 主要操作, tonal 次要操作 (默认), outlined 和 text 更弱.
 * size: xs 32px (行内和表格里), s 40px (默认), m 56px. danger 用错误色, 用于删除等不可撤销的操作
 */
import MIcon from "./MIcon.vue";

withDefaults(
  defineProps<{
    variant?: "filled" | "tonal" | "outlined" | "text" | "elevated";
    size?: "xs" | "s" | "m" | "l";
    icon?: string;
    trailingIcon?: string;
    loading?: boolean;
    disabled?: boolean;
    danger?: boolean;
    type?: "button" | "submit";
    square?: boolean;
  }>(),
  { variant: "tonal", size: "s", type: "button" },
);

const sizes = { xs: "extra-small", s: "small", m: "medium", l: "large" } as const;
</script>

<template>
  <m3e-button
    class="m-button"
    :class="{ 'm-button--danger': danger, 'm-button--loading': loading }"
    :variant="variant"
    :size="sizes[size]"
    :shape="square ? 'square' : 'rounded'"
    :type="type"
    :disabled="disabled"
    :aria-busy="loading || undefined"
    @click.capture="loading && $event.stopImmediatePropagation()"
  >
    <m3e-circular-progress-indicator v-if="loading" slot="icon" class="spinner" indeterminate />
    <MIcon v-else-if="icon" slot="icon" :name="icon" />
    <slot />
    <MIcon v-if="trailingIcon" slot="trailing-icon" :name="trailingIcon" />
  </m3e-button>
</template>

<style scoped>
.m-button {
  flex-shrink: 0;
  white-space: nowrap;
  vertical-align: middle;
}
/* 加载时保持原来的颜色, 只是不能再点 */
.m-button--loading {
  pointer-events: none;
}
.spinner {
  --m3e-circular-flat-progress-indicator-diameter: 18px;
  --m3e-circular-progress-indicator-thickness: 2px;
  --m3e-progress-indicator-color: currentColor;
  --m3e-progress-indicator-track-color: transparent;
}
.m-button--danger {
  --m3e-filled-button-container-color: var(--md-sys-color-error);
  --m3e-filled-button-label-text-color: var(--md-sys-color-on-error);
  --m3e-filled-button-icon-color: var(--md-sys-color-on-error);
  --m3e-tonal-button-container-color: var(--md-sys-color-error-container);
  --m3e-tonal-button-label-text-color: var(--md-sys-color-on-error-container);
  --m3e-tonal-button-icon-color: var(--md-sys-color-on-error-container);
  --m3e-outlined-button-label-text-color: var(--md-sys-color-error);
  --m3e-outlined-button-icon-color: var(--md-sys-color-error);
  --m3e-outlined-button-outline-color: color-mix(in srgb, var(--md-sys-color-error) 50%, transparent);
  --m3e-text-button-label-text-color: var(--md-sys-color-error);
  --m3e-text-button-icon-color: var(--md-sys-color-error);
  --m3e-elevated-button-label-text-color: var(--md-sys-color-error);
  --m3e-elevated-button-icon-color: var(--md-sys-color-error);
}
</style>
