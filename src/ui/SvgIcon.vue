<script setup lang="ts">
/**
 * 轻量图标: 普通的内联 SVG, 没有 Shadow DOM, 也不是自定义元素.
 * 用在表格行, 卡片这种一页重复几百次的地方 (m3e-icon 每个实例都要建 Shadow Root 和解析 SVG, 翻页时内存涨得多).
 * 名字写死在 name="x" 里, 运行 pnpm icons 会把 path 数据写进 svgPaths.ts
 */
import { computed } from "vue";
import { svgPaths } from "./svgPaths";

const props = withDefaults(defineProps<{ name: string; size?: number; filled?: boolean }>(), { size: 20 });
const d = computed(() => svgPaths[props.name]?.[props.filled ? 1 : 0]);
</script>

<template>
  <svg class="svg-icon" viewBox="0 -960 960 960" :width="size" :height="size" aria-hidden="true">
    <path v-if="d" :d="d" />
  </svg>
</template>

<style scoped>
.svg-icon {
  flex: none;
  fill: currentColor;
  vertical-align: middle;
}
</style>
