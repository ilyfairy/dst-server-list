<script setup lang="ts">
/**
 * 弹出层 (M3 菜单样式的浮动面板). trigger: hover 悬停 (默认), click 点击, manual 由 v-model:show 控制.
 * 面板放在浏览器顶层 (popover API), 在对话框里也不会被挡住
 */
import { autoUpdate, computePosition, flip, offset, shift, size, type Placement } from "@floating-ui/dom";
import { nextTick, onBeforeUnmount, ref, watch } from "vue";

const props = withDefaults(
  defineProps<{
    trigger?: "hover" | "click" | "manual";
    placement?: Placement;
    disabled?: boolean;
    /** 不加内边距和背景, 内容自己画 */
    raw?: boolean;
    /** 内容超高时在面板里滚动 */
    scrollable?: boolean;
    /** 面板宽度和触发元素一样 */
    matchWidth?: boolean;
    delay?: number;
  }>(),
  { trigger: "hover", placement: "top", delay: 120 },
);
const show = defineModel<boolean>("show", { default: false });

const anchor = ref<HTMLElement>();
const panel = ref<HTMLElement>();
let cleanup: (() => void) | undefined;
let timer: number | undefined;

watch(show, async open => {
  if (open && props.disabled) return (show.value = false);
  await nextTick();
  if (open) place();
  else stop();
});
watch(
  () => props.disabled,
  disabled => {
    if (disabled) show.value = false;
  },
);

function place() {
  const a = anchor.value,
    p = panel.value;
  if (!a || !p) return;
  try {
    p.showPopover();
  } catch {
    /* 已经打开 */
  }
  cleanup?.();
  cleanup = autoUpdate(a, p, async () => {
    const { x, y } = await computePosition(a, p, {
      strategy: "fixed",
      placement: props.placement,
      middleware: [
        offset(8),
        flip(),
        shift({ padding: 8 }),
        size({
          padding: 8,
          apply({ availableHeight, rects }) {
            p.style.maxHeight = `${Math.max(120, availableHeight)}px`;
            if (props.matchWidth) p.style.width = `${rects.reference.width}px`;
          },
        }),
      ],
    });
    Object.assign(p.style, { left: `${x}px`, top: `${y}px` });
  });
  document.addEventListener("pointerdown", onOutside, true);
  document.addEventListener("keydown", onKey, true);
}
function stop() {
  cleanup?.();
  cleanup = undefined;
  document.removeEventListener("pointerdown", onOutside, true);
  document.removeEventListener("keydown", onKey, true);
}
onBeforeUnmount(stop);

function onOutside(e: PointerEvent) {
  const path = e.composedPath();
  if (panel.value && !path.includes(panel.value) && anchor.value && !path.includes(anchor.value)) show.value = false;
}
function onKey(e: KeyboardEvent) {
  if (e.key === "Escape") {
    e.stopPropagation();
    const hadFocus = !!panel.value?.contains(document.activeElement);
    show.value = false;
    // 焦点在面板里时, 面板移除后焦点会掉到页面上, 还给触发元素
    if (hadFocus)
      anchor.value
        ?.querySelector<HTMLElement>(
          'm3e-button, m3e-icon-button, button, a[href], input, [tabindex]:not([tabindex="-1"])',
        )
        ?.focus();
  }
}
function onClick() {
  if (props.trigger === "click" && !props.disabled) show.value = !show.value;
}
function enter() {
  if (props.trigger !== "hover" || props.disabled) return;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => (show.value = true), props.delay);
}
function leave() {
  if (props.trigger !== "hover") return;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => (show.value = false), 150);
}
defineExpose({ close: () => (show.value = false) });
</script>

<template>
  <span
    ref="anchor"
    class="m-popover-trigger"
    @click="onClick"
    @mouseenter="enter"
    @mouseleave="leave"
    @focusin="enter"
    @focusout="leave"
  >
    <slot name="trigger" />
    <!-- 面板在顶层显示, 放在触发元素里面只是为了组件只有一个根元素; 面板里的点击不冒泡到触发元素 -->
    <div v-if="show" ref="panel" popover="manual" class="m-popover" :class="{ raw, scrollable }" @click.stop>
      <slot />
    </div>
  </span>
</template>

<style scoped>
.m-popover-trigger {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  vertical-align: middle;
}
.m-popover {
  position: fixed;
  inset: auto;
  margin: 0;
  box-sizing: border-box;
  max-width: min(480px, calc(100vw - 16px));
  padding: 12px 16px;
  border: 0;
  border-radius: var(--md-sys-shape-corner-large);
  background: var(--md-sys-color-surface-container);
  color: var(--md-sys-color-on-surface);
  box-shadow: var(--md-sys-elevation-level2);
  font: inherit;
  overflow: visible;
  animation: m-popover-in var(--md-sys-motion-spring-fast-spatial);
  transform-origin: top center;
}
.m-popover.scrollable {
  overflow: auto;
}
.m-popover.raw {
  padding: 0;
}
@keyframes m-popover-in {
  from {
    opacity: 0;
    transform: scale(0.92);
  }
}
</style>
