<script setup lang="ts">
/** Material Symbols 圆角图标. 名称写法同 Google Fonts (例如 arrow_back), 新图标要先在 icons.ts 注册, 没注册的图标会显示成文字 */
import { computed } from "vue";

const props = defineProps<{ name: string; size?: number | string; filled?: boolean }>();
const style = computed(() =>
  props.size == null
    ? undefined
    : { "--m3e-icon-size": typeof props.size === "number" ? `${props.size}px` : props.size },
);
</script>

<template>
  <m3e-icon class="m-icon" variant="rounded" :name="name" :filled="!!filled" :style="style" aria-hidden="true" />
</template>

<style scoped>
.m-icon {
  flex-shrink: 0;
  vertical-align: middle;
}
</style>
