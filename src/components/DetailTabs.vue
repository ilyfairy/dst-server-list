<script setup lang="ts">
/**
 * 详情弹窗里的子标签 (M3 二级标签): 下划线滑到选中的标签下, 内容往切换的方向滑入.
 * 每个面板第一次打开时才渲染, 之后只是显示和隐藏 (面板里有几十个下拉框或长列表时, 切换不卡).
 * 面板写在同名插槽里: <template #players>...</template>
 */
import { nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";

export interface DetailTab {
  key: string;
  label: string;
  count?: number;
  disabled?: boolean;
}

const props = defineProps<{ tabs: readonly DetailTab[] }>();
const active = defineModel<string>({ required: true });

const visited = reactive(new Set<string>([active.value]));
const transition = ref("tab-next");
const indexOf = (key: string) => props.tabs.findIndex(t => t.key === key);
watch(active, (now, before) => {
  visited.add(now);
  transition.value = indexOf(now) >= indexOf(before) ? "tab-next" : "tab-prev";
});

const buttons = ref<HTMLElement[]>([]);
const indicator = ref<Record<string, string>>({});
function place() {
  const el = buttons.value[indexOf(active.value)];
  if (el) indicator.value = { left: `${el.offsetLeft + 8}px`, width: `${el.offsetWidth - 16}px` };
}
watch([active, () => props.tabs.map(t => `${t.label}${t.count ?? ""}`).join()], () => nextTick(place));
// 组件挂载时弹窗可能还没打开 (量出来宽度是 0), 所以标签栏尺寸变了就重新放下划线
const bar = ref<HTMLElement>();
const observer = new ResizeObserver(() => place());
onMounted(() => bar.value && observer.observe(bar.value));
onBeforeUnmount(() => observer.disconnect());

/** 换了内容 (另一个服务器或模组) 时调用: 已渲染的面板全部丢掉 */
defineExpose({
  reset() {
    visited.clear();
    visited.add(active.value);
  },
});
</script>

<template>
  <div class="detail-tabs">
    <div ref="bar" class="bar" role="tablist">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        ref="buttons"
        type="button"
        role="tab"
        class="tab"
        :class="{ on: active === tab.key }"
        :aria-selected="active === tab.key"
        :disabled="tab.disabled"
        @click="active = tab.key"
      >
        {{ tab.label }}<span v-if="tab.count != null" class="count tabular">{{ tab.count }}</span>
      </button>
      <span class="indicator" :style="indicator" />
    </div>
    <div class="panels">
      <template v-for="tab in tabs" :key="tab.key">
        <Transition :name="transition">
          <div v-if="visited.has(tab.key)" v-show="active === tab.key" role="tabpanel" class="panel">
            <slot :name="tab.key" />
          </div>
        </Transition>
      </template>
    </div>
  </div>
</template>

<style scoped>
.bar {
  position: relative;
  display: flex;
  gap: 4px;
  margin: 16px 0 10px;
  overflow-x: auto;
  scrollbar-width: none;
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
}
.tab {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--md-sys-shape-corner-small) var(--md-sys-shape-corner-small) 0 0;
  background: none;
  color: var(--md-sys-color-on-surface-variant);
  font: 500 var(--md-sys-typescale-title-small-font-size) / 1 var(--md-ref-typeface-plain);
  cursor: pointer;
  transition: color var(--md-sys-motion-spring-fast-effects);
}
.tab:hover:not(:disabled) {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 6%, transparent);
}
.tab:disabled {
  cursor: default;
  opacity: 0.45;
}
/* 选中的标签文字加深加粗: 主色接近灰色的主题 (比如白色) 只换颜色看不出来 */
.tab.on {
  color: var(--md-sys-color-on-surface);
  font-weight: 700;
}
.count {
  color: var(--md-sys-color-outline);
  font-weight: 400;
}
.indicator {
  position: absolute;
  bottom: 0;
  height: 3px;
  border-radius: 3px 3px 0 0;
  background: var(--md-sys-color-primary);
  transition:
    left var(--md-sys-motion-spring-fast-spatial),
    width var(--md-sys-motion-spring-fast-spatial);
}

/* 切换时面板左右滑动 20px, 裁掉超出的部分, 不然弹窗会闪出水平滚动条 */
.panels {
  position: relative;
  overflow-x: clip;
}
/* 离开的面板浮在上面淡出, 不占位置; 进来的面板在原位置滑入 */
.tab-next-leave-active,
.tab-prev-leave-active {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
}
.tab-next-enter-active,
.tab-next-leave-active,
.tab-prev-enter-active,
.tab-prev-leave-active {
  transition:
    opacity 120ms linear,
    transform 180ms var(--m3-ease-emphasized);
}
.tab-next-enter-from,
.tab-prev-leave-to {
  opacity: 0;
  transform: translateX(20px);
}
.tab-next-leave-to,
.tab-prev-enter-from {
  opacity: 0;
  transform: translateX(-20px);
}
</style>
