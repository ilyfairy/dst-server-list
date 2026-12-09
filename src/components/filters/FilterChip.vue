<script setup lang="ts">
/**
 * 筛选条件的 chip. 点击弹出选择面板; 生效时显示选中的值, 尾部的 × 清除.
 * 不用 m3e-filter-chip: 它点击时自己切换选中, 这里点击是打开面板
 */
import { ref } from "vue";
import { MButton, MIcon, MPopover } from "@/ui";
import { t } from "@/i18n";

defineProps<{ label: string; icon?: string; value?: string; active?: boolean; width?: number }>();
const emit = defineEmits<{ clear: [] }>();
const show = ref(false);

function clear() {
  emit("clear");
}
defineExpose({ close: () => (show.value = false) });
</script>

<template>
  <MPopover v-model:show="show" trigger="click" placement="bottom-start" scrollable class="filter-chip-wrap">
    <template #trigger>
      <button type="button" class="chip" :class="{ selected: active, open: show }" :aria-expanded="show">
        <MIcon v-if="active" name="check" :size="18" class="lead" />
        <MIcon v-else-if="icon" :name="icon" :size="18" class="lead" />
        <span class="text">
          {{ label
          }}<template v-if="active && value"
            ><span class="sep">:</span><span class="value">{{ value }}</span></template
          >
        </span>
        <span
          v-if="active"
          class="trail clear"
          role="button"
          tabindex="0"
          :aria-label="t('common.clear')"
          @click.stop="clear"
          @keydown.enter.stop="clear"
        >
          <MIcon name="close" :size="16" />
        </span>
        <MIcon v-else name="arrow_drop_down" :size="18" class="trail" />
      </button>
    </template>
    <div class="panel" :style="width ? { width: `${width}px` } : undefined">
      <slot :close="() => (show = false)" />
      <footer v-if="active" class="panel-foot">
        <MButton variant="text" size="xs" icon="filter_alt_off" @click="clear">{{ t("common.clear") }}</MButton>
      </footer>
    </div>
  </MPopover>
</template>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  max-width: 280px;
  padding: 0 8px 0 10px;
  box-sizing: border-box;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-small);
  background: transparent;
  color: var(--md-sys-color-on-surface);
  font: 500 var(--md-sys-typescale-label-large-font-size) / var(--md-sys-typescale-label-large-line-height)
    var(--md-ref-typeface-plain);
  cursor: pointer;
  white-space: nowrap;
  transition:
    background-color var(--md-sys-motion-spring-fast-effects),
    border-radius var(--md-sys-motion-spring-fast-spatial);
}
.chip:hover {
  background: color-mix(in srgb, var(--md-sys-color-on-surface-variant) 8%, transparent);
}
.chip.open {
  border-radius: var(--md-sys-shape-corner-medium);
  background: color-mix(in srgb, var(--md-sys-color-on-surface-variant) 10%, transparent);
}
.chip.selected {
  border-color: transparent;
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}
.chip.selected:hover {
  background: color-mix(
    in srgb,
    var(--md-sys-color-on-secondary-container) 8%,
    var(--md-sys-color-secondary-container)
  );
}
.lead {
  margin-inline-start: -2px;
}
.text {
  overflow: hidden;
  text-overflow: ellipsis;
}
.sep {
  margin-inline-end: 4px;
}
.value {
  font-weight: 400;
}
.trail {
  margin-inline-start: -2px;
}
.clear {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  margin-inline-end: -4px;
  border-radius: 50%;
}
.clear:hover {
  background: color-mix(in srgb, var(--md-sys-color-on-secondary-container) 12%, transparent);
}
.panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 220px;
  max-width: calc(100vw - 48px);
}
/* 下边距不能再小: 按钮有看不见的 48px 触控区域, 超出面板的内边距会让面板出现滚动条 */
.panel-foot {
  display: flex;
  justify-content: flex-end;
  margin: -4px -8px -4px;
}
</style>
