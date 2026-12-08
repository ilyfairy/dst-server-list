<script setup lang="ts">
/** 人数变化面积图. 用 SVG 自己画, 不引入图表库; 鼠标或手指移动时显示那个时间点的人数 */
import { computed, ref } from "vue";
import { locale } from "@/i18n";

const props = withDefaults(
  defineProps<{ points: { time: number; count: number }[]; max?: number; height?: number }>(),
  {
    height: 120,
  },
);

const W = 400; // viewBox 宽度, 实际按容器宽度缩放
const H = computed(() => props.height);
const pad = { top: 18, bottom: 20, left: 0, right: 0 }; // 顶部留出最大值标签的位置

const yMax = computed(() => Math.max(1, props.max ?? 0, ...props.points.map(p => p.count)));
const t0 = computed(() => props.points[0]?.time ?? 0);
const t1 = computed(() => props.points.at(-1)?.time ?? 1);
const x = (time: number) =>
  pad.left + ((time - t0.value) / Math.max(1, t1.value - t0.value)) * (W - pad.left - pad.right);
const y = (count: number) => pad.top + (1 - count / yMax.value) * (H.value - pad.top - pad.bottom);

// 阶梯线: 人数在两次记录之间保持不变
const line = computed(() =>
  props.points.map((p, i) => (i === 0 ? `M${x(p.time)},${y(p.count)}` : `H${x(p.time)}V${y(p.count)}`)).join(""),
);
const area = computed(() => {
  if (props.points.length === 0) return "";
  const base = H.value - pad.bottom;
  return `${line.value}V${base}H${x(t0.value)}Z`;
});
const grid = computed(() => [0.5, 1].map(f => ({ y: y(yMax.value * f), label: Math.round(yMax.value * f) })));
// 时间格式跟随网站语言, 不跟随系统; 统一 24 小时制, 标签不会因为 AM/PM 变长
const intlLocale = { cn: "zh-CN", en: "en-GB", jp: "ja-JP" } as const;
const timeFormat = computed(
  () => new Intl.DateTimeFormat(intlLocale[locale.value], { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
);
const ticks = computed(() => {
  const n = 4;
  return Array.from({ length: n + 1 }, (_, i) => {
    const time = t0.value + ((t1.value - t0.value) * i) / n;
    return { x: x(time), label: timeFormat.value.format(time), anchor: i === 0 ? "start" : i === n ? "end" : "middle" };
  });
});

const hover = ref<number | null>(null);
const svg = ref<SVGSVGElement>();
function onMove(e: PointerEvent) {
  const rect = svg.value?.getBoundingClientRect();
  if (!rect || props.points.length === 0) return;
  const time = t0.value + ((e.clientX - rect.left) / rect.width) * (t1.value - t0.value);
  // 阶梯图: 取不晚于该时间的最后一个点
  let index = 0;
  for (let i = 0; i < props.points.length; i++) if (props.points[i]!.time <= time) index = i;
  hover.value = index;
}
const hovered = computed(() => (hover.value == null ? null : props.points[hover.value]));

/** 提示框不超出图表: 靠近顶部时放到点的下方, 靠近左右两端时向内对齐 */
const tipStyle = computed(() => {
  const p = hovered.value;
  if (!p) return undefined;
  const pct = (x(p.time) / W) * 100;
  const top = y(p.count);
  const tx = pct < 15 ? "0%" : pct > 85 ? "-100%" : "-50%";
  const ty = top < 44 ? "10px" : "calc(-100% - 10px)";
  return { left: `${pct}%`, top: `${top}px`, transform: `translate(${tx}, ${ty})` };
});
</script>

<template>
  <div class="chart">
    <svg
      ref="svg"
      :viewBox="`0 0 ${W} ${H}`"
      preserveAspectRatio="none"
      :height="H"
      role="img"
      @pointermove="onMove"
      @pointerleave="hover = null"
    >
      <line v-for="g in grid" :key="g.label" class="grid" x1="0" :x2="W" :y1="g.y" :y2="g.y" />
      <path class="area" :d="area" />
      <path class="line" :d="line" vector-effect="non-scaling-stroke" />
      <line
        v-if="hovered"
        class="cursor"
        :x1="x(hovered.time)"
        :x2="x(hovered.time)"
        :y1="pad.top"
        :y2="H - pad.bottom"
        vector-effect="non-scaling-stroke"
      />
    </svg>
    <!-- 文字放在 SVG 外面, 不随 viewBox 横向拉伸 -->
    <span v-for="g in grid" :key="`l${g.label}`" class="y-label" :style="{ top: `${g.y}px` }">{{ g.label }}</span>
    <span
      v-for="tick in ticks"
      :key="tick.x"
      class="x-label"
      :class="tick.anchor"
      :style="{ left: `${(tick.x / W) * 100}%` }"
      >{{ tick.label }}</span
    >
    <div v-if="hovered" class="tip" :style="tipStyle">
      <b class="tabular">{{ hovered.count }}</b> · {{ timeFormat.format(hovered.time) }}
    </div>
  </div>
</template>

<style scoped>
.chart {
  position: relative;
  user-select: none;
}
svg {
  display: block;
  width: 100%;
  overflow: visible;
  touch-action: pan-y;
}
.grid {
  stroke: var(--md-sys-color-outline-variant);
  stroke-dasharray: 3 4;
  vector-effect: non-scaling-stroke;
}
.area {
  fill: color-mix(in srgb, var(--md-sys-color-primary) 18%, transparent);
}
.line {
  fill: none;
  stroke: var(--md-sys-color-primary);
  stroke-width: 2;
  stroke-linejoin: round;
}
.cursor {
  stroke: var(--md-sys-color-on-surface-variant);
  stroke-width: 1;
}
.y-label,
.x-label {
  position: absolute;
  color: var(--md-sys-color-on-surface-variant);
  font: 400 11px / 1 var(--md-ref-typeface-plain);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  pointer-events: none;
}
.y-label {
  right: 2px;
  transform: translateY(-120%);
}
.x-label {
  bottom: 2px;
  transform: translateX(-50%);
}
.x-label.start {
  transform: none;
}
.x-label.end {
  transform: translateX(-100%);
}
.tip {
  position: absolute;
  padding: 4px 8px;
  border-radius: var(--md-sys-shape-corner-small);
  background: var(--md-sys-color-inverse-surface);
  color: var(--md-sys-color-inverse-on-surface);
  font-size: var(--md-sys-typescale-body-small-font-size);
  white-space: nowrap;
  pointer-events: none;
}
</style>
