<script setup lang="ts">
/** 多选列表, 选项多时显示搜索框. v-model 是选中值的数组 */
import { computed, ref } from "vue";
import { MIcon } from "@/ui";
import { t } from "@/i18n";

export interface Option {
  value: string;
  label: string;
  /** 右侧的小字, 例如使用次数 */
  extra?: string;
}

const props = withDefaults(defineProps<{ options: readonly Option[]; searchable?: boolean; maxHeight?: number }>(), {
  maxHeight: 320,
});
const model = defineModel<string[]>({ required: true });
const keyword = ref("");

/** 最多显示这么多项, 选项上千时 (标签) 打开也不卡; 其余的靠搜索找 */
const maxShown = 200;
const matched = computed(() => {
  const k = keyword.value.trim().toLowerCase();
  return k
    ? props.options.filter(o => o.label.toLowerCase().includes(k) || o.value.toLowerCase().includes(k))
    : props.options;
});
// 保持原来的顺序 (点选时列表不跳); 超出数量的已选项补在后面, 不会被藏起来
const shown = computed(() => [
  ...matched.value.slice(0, maxShown),
  ...matched.value.slice(maxShown).filter(o => model.value.includes(o.value)),
]);

function toggle(value: string) {
  model.value = model.value.includes(value) ? model.value.filter(v => v !== value) : [...model.value, value];
}
</script>

<template>
  <div class="option-list">
    <label v-if="searchable" class="search">
      <MIcon name="search" :size="18" />
      <input v-model="keyword" type="search" :placeholder="t('filter.searchOptions')" />
    </label>
    <ul class="items" role="listbox" aria-multiselectable="true" :style="{ maxHeight: `${maxHeight}px` }">
      <li
        v-for="o in shown"
        :key="o.value"
        class="item"
        role="option"
        :aria-selected="model.includes(o.value)"
        tabindex="0"
        @click="toggle(o.value)"
        @keydown.enter.prevent="toggle(o.value)"
        @keydown.space.prevent="toggle(o.value)"
      >
        <span class="box" :class="{ on: model.includes(o.value) }">
          <MIcon v-if="model.includes(o.value)" name="check" :size="16" />
        </span>
        <span class="label ellipsis">{{ o.label }}</span>
        <span v-if="o.extra" class="extra tabular">{{ o.extra }}</span>
      </li>
      <li v-if="shown.length === 0" class="empty">{{ t("common.noData") }}</li>
      <li v-else-if="matched.length > shown.length" class="empty">
        {{ t("filter.moreOptions", matched.length - shown.length) }}
      </li>
    </ul>
  </div>
</template>

<style scoped>
.option-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: -4px -8px;
}
.search {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  margin: 0 4px;
  padding: 0 12px;
  border-radius: var(--md-sys-shape-corner-full);
  background: var(--md-sys-color-surface-container-highest);
  color: var(--md-sys-color-on-surface-variant);
}
.search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: none;
  color: var(--md-sys-color-on-surface);
  font: inherit;
}
.items {
  margin: 0;
  padding: 0;
  overflow: auto;
  list-style: none;
}
.item {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 36px;
  padding: 0 12px;
  border-radius: var(--md-sys-shape-corner-medium);
  cursor: pointer;
  outline-offset: -2px;
}
.item:hover {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
}
.box {
  flex: none;
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  box-sizing: border-box;
  border: 2px solid var(--md-sys-color-on-surface-variant);
  border-radius: 3px;
  transition: border-radius var(--md-sys-motion-spring-fast-spatial);
}
.box.on {
  border-color: var(--md-sys-color-primary);
  border-radius: 6px;
  background: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
}
.label {
  flex: 1;
  min-width: 0;
}
.extra {
  color: var(--md-sys-color-outline);
  font-size: var(--md-sys-typescale-body-small-font-size);
}
.empty {
  padding: 12px;
  color: var(--md-sys-color-on-surface-variant);
  text-align: center;
}
</style>
