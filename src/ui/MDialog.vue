<script setup lang="ts">
/**
 * 对话框. v-model:show 控制显示. width: s 400px, m 560px (默认), l 760px, xl 960px, 也可以直接写 CSS 宽度.
 * 底部按钮放在 actions 插槽 (右对齐). 点遮罩和按 Esc 默认会关闭, persistent 时都不会
 */
import { t } from "@/i18n";
import { computed } from "vue";
import MIcon from "./MIcon.vue";

const props = withDefaults(
  defineProps<{
    title?: string;
    /** 标题上方居中的图标 (确认类对话框) */
    icon?: string;
    width?: "s" | "m" | "l" | "xl" | string;
    /** 右上角显示关闭按钮 */
    closable?: boolean;
    /** 不能通过点遮罩或 Esc 关闭 */
    persistent?: boolean;
    /** 内容不加内边距 (内容自己处理, 例如整块列表) */
    flush?: boolean;
  }>(),
  { width: "m", closable: true },
);
const show = defineModel<boolean>("show", { default: false });
const emit = defineEmits<{ opened: []; closed: [] }>();

const widths: Record<string, string> = { s: "400px", m: "560px", l: "760px", xl: "960px" };
const style = computed(() => {
  const w = widths[props.width] ?? props.width;
  return {
    "--m3e-dialog-min-width": `min(${w}, calc(100vw - 32px))`,
    "--m3e-dialog-max-width": `min(${w}, calc(100vw - 32px))`,
  };
});

function onClosing() {
  show.value = false;
}
</script>

<template>
  <m3e-dialog
    class="m-dialog"
    :class="{ 'm-dialog--flush': flush, 'm-dialog--has-icon': icon }"
    :open="show"
    :dismissible="closable && !icon"
    :disableClose="persistent"
    :close-label="t('ui.close')"
    :style="style"
    @closing="onClosing"
    @opened="emit('opened')"
    @closed="emit('closed')"
  >
    <div v-if="title || icon || $slots.header" slot="header" class="header">
      <MIcon v-if="icon" :name="icon" :size="24" class="hero" />
      <slot name="header">{{ title }}</slot>
    </div>
    <div class="content"><slot /></div>
    <div v-if="$slots.actions" slot="actions" class="actions"><slot name="actions" /></div>
  </m3e-dialog>
</template>

<style scoped>
.m-dialog {
  --m3e-dialog-max-height: min(86vh, 900px);
  --m3e-dialog-shape: var(--md-sys-shape-corner-extra-large);
}
.header {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.m-dialog.m-dialog--has-icon .header {
  flex-direction: column;
  text-align: center;
  gap: 16px;
}
.hero {
  color: var(--md-sys-color-secondary);
}
.content {
  min-width: 0;
  color: var(--md-sys-color-on-surface-variant);
  overflow-wrap: anywhere;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
</style>
