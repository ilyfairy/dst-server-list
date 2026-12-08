<script setup lang="ts">
/**
 * 大对话框 (模组详情). 用原生 <dialog>: 焦点限制在对话框里, Esc 关闭, 盖在所有内容上面.
 * 宽屏居中, 手机全屏; 点遮罩关闭
 */
import { nextTick, ref, watch } from "vue";

const props = defineProps<{ open: boolean; label?: string }>();
const emit = defineEmits<{ close: [] }>();
const dialog = ref<HTMLDialogElement>();

watch(
  () => props.open,
  async open => {
    await nextTick();
    const el = dialog.value;
    if (!el) return;
    if (open && !el.open) el.showModal();
    else if (!open && el.open) el.close();
  },
  { immediate: true },
);

/** 点在对话框外 (遮罩) 时关闭; 点内容不关 */
function onClick(e: MouseEvent) {
  if (e.target === dialog.value) emit("close");
}
</script>

<template>
  <dialog ref="dialog" class="large-dialog" :aria-label="label" @click="onClick" @cancel.prevent="emit('close')">
    <!-- 打开时焦点放在内容上 (不是第一个按钮), 不会一打开就显示关闭按钮的焦点框和提示 -->
    <div class="surface" tabindex="-1" autofocus>
      <slot />
    </div>
  </dialog>
</template>

<style scoped>
.large-dialog {
  width: min(1120px, calc(100vw - 48px));
  height: min(900px, calc(100dvh - 48px));
  max-width: none;
  max-height: none;
  padding: 0;
  border: 0;
  border-radius: var(--md-sys-shape-corner-extra-large);
  background: var(--md-sys-color-surface-container-low);
  color: var(--md-sys-color-on-surface);
  box-shadow: var(--md-sys-elevation-level3);
  overflow: hidden;
  /* 进出动画: 打开时放大淡入, 关闭时缩小淡出 (浏览器支持时) */
  opacity: 0;
  transform: scale(0.96) translateY(8px);
  transition:
    opacity 160ms linear,
    transform 220ms var(--m3-ease-emphasized),
    overlay 220ms allow-discrete,
    display 220ms allow-discrete;
}
.large-dialog[open] {
  opacity: 1;
  transform: none;
}
@starting-style {
  .large-dialog[open] {
    opacity: 0;
    transform: scale(0.96) translateY(8px);
  }
}
.large-dialog::backdrop {
  background: color-mix(in srgb, var(--md-sys-color-scrim) 0%, transparent);
  transition:
    background-color 200ms linear,
    overlay 220ms allow-discrete,
    display 220ms allow-discrete;
}
.large-dialog[open]::backdrop {
  background: color-mix(in srgb, var(--md-sys-color-scrim) 40%, transparent);
}
@starting-style {
  .large-dialog[open]::backdrop {
    background: color-mix(in srgb, var(--md-sys-color-scrim) 0%, transparent);
  }
}
.surface {
  outline: none;
  height: 100%;
  overflow: auto;
  overscroll-behavior: contain;
}
@media (max-width: 720px) {
  .large-dialog {
    width: 100vw;
    height: 100dvh;
    border-radius: 0;
  }
}
</style>

<style>
/* 对话框打开时后面的网页不滚动 */
html:has(dialog.large-dialog[open]) {
  overflow: hidden;
}
</style>
