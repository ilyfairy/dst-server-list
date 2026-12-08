<script setup lang="ts">
/** 图标按钮. label 同时用作无障碍名称和悬停提示. toggle 时用 selected 表示按下状态 (由使用方控制), 选中时图标变实心 */
import { nextTick, ref, useId } from "vue";
import MIcon from "./MIcon.vue";

const props = withDefaults(
  defineProps<{
    icon: string;
    label?: string;
    variant?: "standard" | "filled" | "tonal" | "outlined";
    size?: "xs" | "s" | "m";
    selected?: boolean;
    toggle?: boolean;
    disabled?: boolean;
    loading?: boolean;
    danger?: boolean;
    /** 不显示悬停提示 (按钮旁边已经有同样的文字时) */
    noTooltip?: boolean;
  }>(),
  { variant: "standard", size: "s" },
);

const sizes = { xs: "extra-small", s: "small", m: "medium" } as const;
const id = useId();

// 悬停提示第一次指向或聚焦按钮时才创建: 消息列表里每条消息都有按钮, 提前创建几百个提示会让页面卡住.
// 提示创建时鼠标已经在按钮上, 收不到这次进入, 手动显示一次; 移开时提示自己会隐藏
const tooltipReady = ref(false);
const tooltip = ref<HTMLElement & { show(): Promise<void>; updateComplete?: Promise<unknown> }>();
async function prepareTooltip(e: PointerEvent | FocusEvent) {
  if (tooltipReady.value || !props.label || props.noTooltip) return;
  if ("pointerType" in e && e.pointerType === "touch") return;
  const button = e.currentTarget as HTMLElement;
  tooltipReady.value = true;
  await nextTick();
  await tooltip.value?.updateComplete;
  if (button.matches(":hover") || button.matches(":focus-visible")) void tooltip.value?.show();
}
</script>

<template>
  <m3e-icon-button
    :id="id"
    class="m-icon-button"
    :class="{ 'm-icon-button--danger': danger, 'm-icon-button--loading': loading }"
    :variant="variant"
    :size="sizes[size]"
    :toggle="toggle"
    :selected="!!selected"
    :disabled="disabled"
    :aria-label="label"
    :aria-busy="loading || undefined"
    @click.capture="loading && $event.stopImmediatePropagation()"
    @beforeinput="toggle && $event.preventDefault()"
    @pointerenter="prepareTooltip"
    @focusin="prepareTooltip"
  >
    <m3e-circular-progress-indicator v-if="loading" class="spinner" indeterminate />
    <MIcon v-else :name="icon" :filled="toggle && selected" />
    <m3e-tooltip v-if="tooltipReady && label && !noTooltip" ref="tooltip" :for="id">{{ label }}</m3e-tooltip>
  </m3e-icon-button>
</template>

<style scoped>
.m-icon-button {
  flex-shrink: 0;
  vertical-align: middle;
}
.m-icon-button--loading {
  pointer-events: none;
}
.spinner {
  --m3e-circular-flat-progress-indicator-diameter: 20px;
  --m3e-circular-progress-indicator-thickness: 2px;
  --m3e-progress-indicator-color: currentColor;
  --m3e-progress-indicator-track-color: transparent;
}
.m-icon-button--danger {
  --m3e-standard-icon-button-icon-color: var(--md-sys-color-error);
  --m3e-outlined-icon-button-icon-color: var(--md-sys-color-error);
  --m3e-tonal-icon-button-container-color: var(--md-sys-color-error-container);
  --m3e-tonal-icon-button-icon-color: var(--md-sys-color-on-error-container);
  --m3e-filled-icon-button-container-color: var(--md-sys-color-error);
  --m3e-filled-icon-button-icon-color: var(--md-sys-color-on-error);
}
</style>
