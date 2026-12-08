<script setup lang="ts">
/**
 * 进度条. percentage 0~100; indeterminate 时是不确定进度的动画. wavy 用 M3E 的波浪样式. showIndicator 在右侧显示百分比
 * 直线的不确定进度条不用 m3e: 它每帧改 CSS 变量, 主线程每帧都要重算样式, 内存涨得快;
 * 这里改成只动 translate / scale, 动画交给合成线程.
 */
withDefaults(
  defineProps<{
    percentage?: number;
    indeterminate?: boolean;
    type?: "line" | "circle";
    wavy?: boolean;
    showIndicator?: boolean;
    /** 线条粗细 */
    height?: number;
    tone?: "primary" | "success" | "warning" | "error";
  }>(),
  { percentage: 0, type: "line" },
);
</script>

<template>
  <div
    class="m-progress"
    :class="[`m-progress--${type}`, `m-progress--${tone}`]"
    :style="height ? { '--m3e-linear-progress-indicator-thickness': `${height}px` } : undefined"
  >
    <m3e-circular-progress-indicator
      v-if="type === 'circle'"
      :value="percentage"
      :indeterminate="indeterminate"
      :variant="wavy ? 'wavy' : 'flat'"
    />
    <div v-else-if="indeterminate && !wavy" class="bar indeterminate" role="progressbar">
      <i class="primary" />
      <i class="secondary" />
    </div>
    <m3e-linear-progress-indicator
      v-else
      class="bar"
      :value="percentage"
      :mode="indeterminate ? 'indeterminate' : 'determinate'"
      :variant="wavy ? 'wavy' : 'flat'"
    />
    <span v-if="showIndicator && !indeterminate" class="value">{{ Math.round(percentage) }}%</span>
  </div>
</template>

<style scoped>
.m-progress {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.m-progress--circle {
  display: inline-flex;
}
.bar {
  flex: 1;
  min-width: 0;
}
/* 动画曲线和 Material 的不确定进度条一致: 两段色条各自平移 + 伸缩 */
.indeterminate {
  position: relative;
  height: var(--m3e-linear-progress-indicator-thickness, 4px);
  overflow: hidden;
  border-radius: var(--md-sys-shape-corner-full);
  background: var(--m3e-progress-indicator-track-color, var(--md-sys-color-secondary-container));
}
.indeterminate i {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--m3e-progress-indicator-color, var(--md-sys-color-primary));
  transform-origin: left;
  animation: 2s linear infinite;
}
.indeterminate .primary {
  left: -145.17%;
  animation-name: primary-translate, primary-scale;
}
.indeterminate .secondary {
  left: -54.89%;
  animation-name: secondary-translate, secondary-scale;
}
@keyframes primary-translate {
  20% {
    translate: 0;
    animation-timing-function: cubic-bezier(0.5, 0, 0.7, 0.5);
  }
  59.15% {
    translate: 83.67%;
    animation-timing-function: cubic-bezier(0.3, 0.38, 0.55, 0.96);
  }
  to {
    translate: 200.61%;
  }
}
@keyframes primary-scale {
  0%,
  36.65% {
    scale: 0.08 1;
    animation-timing-function: cubic-bezier(0.33, 0.12, 0.79, 1);
  }
  69.15% {
    scale: 0.66 1;
    animation-timing-function: cubic-bezier(0.06, 0.11, 0.6, 1);
  }
  to {
    scale: 0.08 1;
  }
}
@keyframes secondary-translate {
  0% {
    translate: 0;
    animation-timing-function: cubic-bezier(0.15, 0, 0.52, 0.41);
  }
  25% {
    translate: 37.65%;
    animation-timing-function: cubic-bezier(0.31, 0.28, 0.8, 0.73);
  }
  48.35% {
    translate: 84.39%;
    animation-timing-function: cubic-bezier(0.4, 0.63, 0.6, 0.9);
  }
  to {
    translate: 160.28%;
  }
}
@keyframes secondary-scale {
  0% {
    scale: 0.08 1;
    animation-timing-function: cubic-bezier(0.21, 0.06, 0.58, 0.45);
  }
  19.15% {
    scale: 0.46 1;
    animation-timing-function: cubic-bezier(0.15, 0.2, 0.65, 1);
  }
  44.15% {
    scale: 0.73 1;
    animation-timing-function: cubic-bezier(0.26, 0, 0.21, 1.38);
  }
  to {
    scale: 0.08 1;
  }
}
.value {
  flex-shrink: 0;
  min-width: 36px;
  text-align: right;
  color: var(--md-sys-color-on-surface-variant);
  font: 500 var(--md-sys-typescale-label-medium-font-size) / 1 var(--md-ref-typeface-plain);
  font-variant-numeric: tabular-nums;
}
.m-progress--success {
  --m3e-progress-indicator-color: var(--app-success);
}
.m-progress--warning {
  --m3e-progress-indicator-color: var(--app-warning);
}
.m-progress--error {
  --m3e-progress-indicator-color: var(--md-sys-color-error);
}
</style>
