<script setup lang="ts">
/** 显示 useDialog() 打开的确认框和单张图片的看图窗口. 在 App 里放一个 */
import { t } from "@/i18n";
import { defineAsyncComponent, h, ref, watch } from "vue";
import MButton from "./MButton.vue";
import MDialog from "./MDialog.vue";
// 看图窗口只有点开图片时才用到: 第一次打开时才下载和挂载, 不放进首屏
const MImageViewer = defineAsyncComponent(() => import("./MImageViewer.vue"));
import { dialogs, remove, type DialogEntry } from "./feedback";
import { viewer } from "./viewer";

const icons = { warning: "warning", error: "error", info: "info", success: "check_circle", default: undefined };

async function positive(d: DialogEntry) {
  if (d.busy) return;
  d.busy = true;
  try {
    const result = await d.onPositiveClick?.();
    if (result !== false) d.show = false;
  } finally {
    d.busy = false;
  }
}
async function negative(d: DialogEntry) {
  if (d.busy) return;
  const result = await d.onNegativeClick?.();
  if (result !== false) d.show = false;
}
function onShow(d: DialogEntry, value: boolean) {
  // 点遮罩或按 Esc 关闭, 算作取消
  if (!value && d.show) void negative(d);
}
const Content = (props: { content: DialogEntry["content"] }) =>
  typeof props.content === "function" ? props.content() : h("span", props.content);
const viewerUsed = ref(false);
watch(
  () => viewer.show,
  show => {
    if (show) viewerUsed.value = true;
  },
);
</script>

<template>
  <MDialog
    v-for="d in dialogs"
    :key="d.id"
    :show="d.show"
    :title="d.title"
    :icon="icons[d.tone]"
    width="s"
    :persistent="d.busy"
    @update:show="onShow(d, $event)"
    @closed="remove(d.id)"
  >
    <Content v-if="d.content" :content="d.content" />
    <template #actions>
      <MButton v-if="d.negativeText !== ''" variant="text" :disabled="d.busy" @click="negative(d)">{{
        d.negativeText ?? t("ui.cancel")
      }}</MButton>
      <MButton
        :variant="d.negativeText === '' ? 'text' : 'filled'"
        :danger="d.danger || d.tone === 'error'"
        :loading="d.busy"
        @click="positive(d)"
      >
        {{ d.positiveText ?? t("ui.ok") }}
      </MButton>
    </template>
  </MDialog>
  <MImageViewer v-if="viewerUsed" v-model:show="viewer.show" v-model:index="viewer.index" :items="viewer.items" />
</template>
