<script setup lang="ts">
/**
 * 全屏看图. 支持滚轮和按钮缩放, 拖动, 旋转, 原始大小, 左右切换, 下载. toolbar 插槽可以加按钮.
 * 用模态 <dialog> 放在浏览器顶层: 在对话框里打开时盖在对话框上面, 点击和按键都先到这里.
 * 不能用 popover: 模态对话框打开时它外面的元素都不响应点击, 点击会穿透到对话框的遮罩上, 把对话框关掉
 */
import { t } from "@/i18n";
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from "vue";
import MIconButton from "./MIconButton.vue";
import type { ViewerItem } from "./types";

const props = defineProps<{ items: readonly ViewerItem[] }>();
const show = defineModel<boolean>("show", { default: false });
const index = defineModel<number>("index", { default: 0 });

const root = ref<HTMLDialogElement>();
const view = reactive({ scale: 1, rotate: 0, x: 0, y: 0, natural: false });
const current = computed(() => props.items[index.value]);
watch(index, reset);
watch(
  show,
  async open => {
    reset();
    await nextTick();
    if (open) {
      if (root.value && !root.value.open) root.value.showModal();
      document.addEventListener("keydown", onKey, true);
    } else document.removeEventListener("keydown", onKey, true);
  },
  { immediate: true },
);
onBeforeUnmount(() => document.removeEventListener("keydown", onKey, true));

function reset() {
  Object.assign(view, { scale: 1, rotate: 0, x: 0, y: 0, natural: false });
}
function zoom(factor: number) {
  view.scale = Math.min(16, Math.max(0.1, view.scale * factor));
}
function step(delta: number) {
  const n = props.items.length;
  if (n > 1) index.value = (index.value + delta + n) % n;
}
function onKey(e: KeyboardEvent) {
  if (e.key === "Escape") {
    // 阻止浏览器的关闭请求: 看图窗口这时已经移除, 关闭请求会落到下面的对话框上, 把它也关掉
    e.preventDefault();
    e.stopPropagation();
    show.value = false;
  } else if (e.key === "ArrowLeft") step(-1);
  else if (e.key === "ArrowRight") step(1);
  else if (e.key === "+" || e.key === "=") zoom(1.25);
  else if (e.key === "-") zoom(0.8);
}
function onWheel(e: WheelEvent) {
  e.preventDefault();
  zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15);
}
let drag: { x: number; y: number; ox: number; oy: number } | undefined;
function onPointerDown(e: PointerEvent) {
  if (e.button !== 0) return;
  drag = { x: e.clientX, y: e.clientY, ox: view.x, oy: view.y };
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
}
function onPointerMove(e: PointerEvent) {
  if (!drag) return;
  view.x = drag.ox + e.clientX - drag.x;
  view.y = drag.oy + e.clientY - drag.y;
}
function onPointerUp() {
  drag = undefined;
}
function download() {
  const item = current.value;
  if (!item) return;
  const a = document.createElement("a");
  a.href = item.src;
  a.download = item.alt || "image";
  a.click();
}
const transform = computed(() => `translate(${view.x}px, ${view.y}px) rotate(${view.rotate}deg) scale(${view.scale})`);
defineExpose({ close: () => (show.value = false) });
</script>

<template>
  <!-- Esc 由 onKey 处理, 不让浏览器自己关 -->
  <dialog
    v-if="show"
    ref="root"
    class="m-image-viewer"
    :aria-label="t('ui.viewImage')"
    @wheel="onWheel"
    @cancel.prevent
  >
    <div class="stage" @click.self="show = false">
      <img
        v-if="current"
        :key="current.src"
        :src="current.src"
        :alt="current.alt"
        class="image"
        :class="{ natural: view.natural }"
        :style="{ transform }"
        draggable="false"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
        @dblclick="view.natural = !view.natural"
      />
    </div>
    <div v-if="items.length > 1" class="counter">{{ index + 1 }} / {{ items.length }}</div>
    <div class="toolbar" role="toolbar" :aria-label="t('ui.imageActions')">
      <slot name="before" :item="current" :index="index" />
      <template v-if="items.length > 1">
        <MIconButton icon="chevron_left" :label="t('ui.prevImage')" @click="step(-1)" />
        <MIconButton icon="chevron_right" :label="t('ui.nextImage')" @click="step(1)" />
      </template>
      <MIconButton icon="rotate_right" :label="t('ui.rotate')" @click="view.rotate += 90" />
      <MIconButton
        icon="fit_screen"
        :label="view.natural ? t('ui.fitWindow') : t('ui.originalSize')"
        @click="
          view.natural = !view.natural;
          view.scale = 1;
        "
      />
      <MIconButton icon="zoom_out" :label="t('ui.zoomOut')" @click="zoom(0.8)" />
      <MIconButton icon="zoom_in" :label="t('ui.zoomIn')" @click="zoom(1.25)" />
      <slot name="toolbar" :item="current" :index="index" />
      <MIconButton icon="download" :label="t('ui.download')" @click="download" />
      <MIconButton icon="close" :label="t('ui.close')" @click="show = false" />
    </div>
  </dialog>
</template>

<style scoped>
.m-image-viewer {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100dvh;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: rgb(0 0 0 / 0.86);
  color: #fff;
  overflow: hidden;
  animation: m-viewer-in var(--md-sys-motion-spring-default-effects);
}
.m-image-viewer::backdrop {
  background: transparent;
}
.stage {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 24px 24px 96px;
  box-sizing: border-box;
}
.image {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  cursor: grab;
  user-select: none;
  touch-action: none;
  transition: transform var(--md-sys-motion-spring-fast-spatial);
}
.image:active {
  cursor: grabbing;
  transition: none;
}
.image.natural {
  max-width: none;
  max-height: none;
}
.counter {
  position: absolute;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  padding: 4px 12px;
  border-radius: var(--md-sys-shape-corner-full);
  background: rgb(0 0 0 / 0.5);
  font: 500 var(--md-sys-typescale-label-large-font-size) / var(--md-sys-typescale-label-large-line-height)
    var(--md-ref-typeface-plain);
  font-variant-numeric: tabular-nums;
}
.toolbar {
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 2px;
  max-width: calc(100vw - 16px);
  box-sizing: border-box;
  padding: 6px;
  border-radius: var(--md-sys-shape-corner-full);
  background: var(--md-sys-color-surface-container-high);
  color: var(--md-sys-color-on-surface);
  box-shadow: var(--md-sys-elevation-level3);
}
@keyframes m-viewer-in {
  from {
    opacity: 0;
  }
}
</style>
