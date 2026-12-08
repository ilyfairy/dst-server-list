<script setup lang="ts">
/** 占位骨架. text 时按行显示 (repeat 行, 最后一行短一些); 否则是一个 width x height 的块 */
withDefaults(defineProps<{ text?: boolean; repeat?: number; width?: string; height?: string; circle?: boolean }>(), {
  repeat: 1,
});
</script>

<template>
  <div v-if="text" class="m-skeleton-lines" aria-hidden="true">
    <span
      v-for="i in repeat"
      :key="i"
      class="m-skeleton line"
      :style="{ width: i === repeat && repeat > 1 ? '62%' : width }"
    />
  </div>
  <span
    v-else
    class="m-skeleton m-skeleton--block"
    :class="{ 'm-skeleton--circle': circle }"
    :style="{ width, height }"
    aria-hidden="true"
  />
</template>

<style scoped>
.m-skeleton-lines {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.m-skeleton {
  display: block;
  border-radius: var(--md-sys-shape-corner-small);
  background: linear-gradient(
    90deg,
    var(--md-sys-color-surface-container-high) 25%,
    var(--md-sys-color-surface-container-highest) 50%,
    var(--md-sys-color-surface-container-high) 75%
  );
  background-size: 300% 100%;
  animation: m-skeleton-wave 1.6s ease-in-out infinite;
}
.line {
  height: 16px;
}
.m-skeleton--block {
  width: 100%;
  height: 48px;
}
.m-skeleton--circle {
  border-radius: 50%;
}
@keyframes m-skeleton-wave {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: 0 0;
  }
}
</style>
