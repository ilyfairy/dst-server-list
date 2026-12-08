<script setup lang="ts" generic="T extends string | number | boolean | null">
/**
 * 下拉选择 (M3 outlined select). options 的格式和以前一样: { label, value, disabled? }.
 * multiple 时 v-model 是数组; clearable 时列表第一项是 "不选"; filterable 时可以输入文字筛选 (只支持单选)
 */
import { computed, nextTick, ref, useId, watch } from "vue";
import type { MSelectOption } from "./types";
import { t } from "@/i18n";

const props = withDefaults(
  defineProps<{
    options: readonly MSelectOption<T>[];
    multiple?: boolean;
    clearable?: boolean;
    filterable?: boolean;
    label?: string;
    placeholder?: string;
    disabled?: boolean;
    hint?: string;
    error?: string | boolean;
    /** 清空选项显示的文字 */
    clearText?: string;
    /** 没有可见标题时的无障碍名称 */
    ariaLabel?: string;
    density?: 0 | -1 | -2 | -3;
  }>(),
  { density: -3 },
);

const model = defineModel<T | T[] | null | undefined>();
const emit = defineEmits<{ change: [value: T | T[] | null] }>();

const id = useId();
const indexOf = (value: unknown) => props.options.findIndex(o => Object.is(o.value, value) || o.value === value);
// 模板里 :multi 要写在 :value 前面: 先设 value 再切换成多选时, m3e-select 只保留最后一项
const selectValue = computed<string | string[]>(() => {
  if (props.multiple)
    return (Array.isArray(model.value) ? model.value : [])
      .map(indexOf)
      .filter(i => i >= 0)
      .map(String);
  const i = indexOf(model.value);
  return i >= 0 ? String(i) : "";
});
const empty = computed(() =>
  Array.isArray(selectValue.value) ? selectValue.value.length === 0 : selectValue.value === "",
);
// 选中值只显示名称. m3e 默认用选项的全部文字, 带说明的选项会把说明也连在一起
const valueText = computed(() =>
  (Array.isArray(selectValue.value) ? selectValue.value : [selectValue.value])
    .filter(v => v !== "")
    .map(v => props.options[Number(v)]?.label ?? "")
    .join(", "),
);

// 使用方可能不接受这次修改 (例如有未保存的内容, 确认框里选了取消), 值没变时 Vue 不会重新设置元素,
// 元素上会留着用户刚点的那项. 每次选择后都按实际的值同步回去
const selectEl = ref<HTMLElement & { value: string | readonly string[] | null }>();
async function resync() {
  await nextTick();
  const el = selectEl.value;
  if (el && JSON.stringify(el.value ?? "") !== JSON.stringify(selectValue.value)) el.value = selectValue.value;
  const index = indexOf(model.value);
  for (const [i, option] of (
    autocomplete.value?.querySelectorAll<HTMLElement & { selected: boolean }>("m3e-option") ?? []
  ).entries()) {
    const selected = clearableOffset(i) === index;
    if (option.selected !== selected) option.selected = selected;
  }
  query.value = selectedLabel.value;
}
// 可清空时第一个选项是 "不选", 后面的选项下标要减一
const clearableOffset = (i: number) => (props.clearable ? i - 1 : i);

function onChange(e: Event) {
  const raw = (e.target as HTMLElement & { value: string | readonly string[] | null }).value;
  let next: T | T[] | null;
  // 多选只选了一项时 m3e-select 返回的是字符串
  if (props.multiple)
    next = (Array.isArray(raw) ? raw : raw == null || raw === "" ? [] : [raw]).map(
      i => props.options[Number(i)]!.value,
    );
  else next = raw === "" || raw == null ? null : props.options[Number(raw)]!.value;
  model.value = next;
  emit("change", next);
  void resync();
}

// 可筛选: 输入框显示选中项的文字, 输入文字筛选选项
const query = ref("");
const selectedLabel = computed(() => props.options[indexOf(model.value)]?.label ?? "");
watch(selectedLabel, label => (query.value = label), { immediate: true });

// 会话列表这类选项可能有上千个, 每个 m3e-option 都是带 shadow DOM 的组件, 全部渲染会让页面卡住.
// 所以第一次点开或聚焦前不渲染选项; 打开后在这里按文字筛选, 最多渲染 optionLimit 个, 其余的提示继续输入
const optionLimit = 100;
const activated = ref(false);
function activate() {
  activated.value = true;
}
const matches = computed(() => {
  if (!activated.value) return [];
  const term = query.value.trim().toLowerCase();
  const all = props.options.map((option, index) => ({ option, index }));
  // 输入框里正好是当前选中项的名字时 (刚点开) 不筛选, 显示全部选项
  if (!term || query.value === selectedLabel.value) return all;
  return all.filter(({ option }) => `${option.label} ${option.description ?? ""}`.toLowerCase().includes(term));
});
const shownOptions = computed(() => {
  const shown = matches.value.slice(0, optionLimit);
  // 当前选中的选项排在后面时也显示出来, 放在最前面
  const selected = indexOf(model.value);
  if (selected >= 0 && !shown.some(x => x.index === selected) && matches.value.some(x => x.index === selected)) {
    shown.unshift({ option: props.options[selected]!, index: selected });
  }
  return shown;
});
const hiddenCount = computed(() => Math.max(0, matches.value.length - optionLimit));
function onAutocompleteChange(e: Event) {
  const option = (e.target as HTMLElement & { selected?: { value?: string } | null }).selected;
  const i = option?.value == null || option.value === "" ? -1 : Number(option.value);
  // "还有 N 项" 那一行不是选项
  if (Number.isNaN(i)) return;
  const next = i >= 0 ? props.options[i]!.value : null;
  model.value = next;
  emit("change", next);
  void resync();
}
// 选项已经在上面筛选过, m3e-autocomplete 不再自己筛选 (它默认拿选项的 value 和输入比较, 这里 value 是下标)
const autocomplete = ref<HTMLElement & { filter: (option: HTMLElement, term: string) => boolean }>();
watch(autocomplete, el => {
  if (el) el.filter = () => true;
});
function onFilterBlur() {
  // 没有选中新的选项时恢复显示当前值
  window.setTimeout(() => (query.value = selectedLabel.value), 150);
}
const errorText = computed(() => (typeof props.error === "string" ? props.error : ""));
// 有选项带说明时, 选项要两行高
const panelClass = computed(
  () => `m-select-panel density${props.density}${props.options.some(o => o.description) ? " has-description" : ""}`,
);
</script>

<template>
  <m3e-form-field
    class="m-select"
    :class="`m-select--density${density}`"
    :error="!!error"
    :hide-subscript="hint || errorText ? 'never' : 'always'"
    :float-label="placeholder && !filterable ? 'always' : 'auto'"
  >
    <label v-if="label" slot="label" :for="id">{{ label }}</label>
    <template v-if="filterable">
      <input
        :id="id"
        v-model="query"
        autocomplete="off"
        :placeholder="placeholder"
        :disabled="disabled"
        :aria-label="ariaLabel"
        @pointerdown="activate"
        @focus="activate"
        @blur="onFilterBlur"
      />
    </template>
    <m3e-select
      v-else
      :id="id"
      ref="selectEl"
      :multi="multiple"
      :value="selectValue"
      :disabled="disabled"
      :aria-label="ariaLabel"
      :panel-class="panelClass"
      @change="onChange"
    >
      <span v-if="empty" slot="value" class="placeholder">{{ placeholder }}</span>
      <span v-else slot="value">{{ valueText }}</span>
      <m3e-option v-if="clearable && !multiple" value="">{{ clearText ?? t("ui.none") }}</m3e-option>
      <m3e-option v-for="(o, i) in options" :key="i" :value="String(i)" :disabled="o.disabled">
        <span class="option">
          <span>{{ o.label }}</span>
          <span v-if="o.description" class="description">{{ o.description }}</span>
        </span>
      </m3e-option>
    </m3e-select>
    <span v-if="hint" slot="hint">{{ hint }}</span>
    <span v-if="errorText" slot="error">{{ errorText }}</span>
    <!-- 补全面板不占位置, 放在表单框里面, 组件只有一个根元素 -->
    <m3e-autocomplete
      v-if="filterable"
      ref="autocomplete"
      slot="suffix"
      :for="id"
      auto-activate
      :panel-class="panelClass"
      :no-data-label="activated ? t('ui.noMatch') : ''"
      @query="activate"
      @change="onAutocompleteChange"
    >
      <m3e-option v-if="clearable && activated" value="">{{ clearText ?? t("ui.none") }}</m3e-option>
      <!-- 选中状态跟随当前值: 值被外部改掉后, 再点之前选过的那项也要能触发 change -->
      <m3e-option
        v-for="{ option: o, index: i } in shownOptions"
        :key="i"
        :value="String(i)"
        :disabled="o.disabled"
        :selected="i === indexOf(model)"
      >
        <span class="option">
          <span>{{ o.label }}</span>
          <span v-if="o.description" class="description">{{ o.description }}</span>
        </span>
      </m3e-option>
      <m3e-option v-if="hiddenCount" value="more" disabled class="more">{{
        t("ui.moreOptions", hiddenCount)
      }}</m3e-option>
    </m3e-autocomplete>
  </m3e-form-field>
</template>

<style scoped>
.m-select {
  width: 220px;
  min-width: 0;
  vertical-align: middle;
}
.m-select--density-1 {
  --md-sys-density-scale: -1;
}
.m-select--density-2 {
  --md-sys-density-scale: -2;
}
.m-select--density-3 {
  --md-sys-density-scale: -3;
}
input {
  font: inherit;
  min-width: 0;
}
.placeholder {
  color: var(--md-sys-color-on-surface-variant);
}
.option {
  display: flex;
  flex-direction: column;
  padding-block: 4px;
  white-space: normal;
}
.more {
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-small-font-size);
}
.description {
  overflow-wrap: anywhere;
  font-size: var(--md-sys-typescale-body-small-font-size);
  line-height: var(--md-sys-typescale-body-small-line-height);
  color: var(--md-sys-color-on-surface-variant);
}
</style>

<style>
/* 选项面板挂在 m3e 的浮层里, 不受 scoped 样式影响 */
.m-select-panel.density-1 {
  --md-sys-density-scale: -1;
}
.m-select-panel.density-2 {
  --md-sys-density-scale: -2;
}
.m-select-panel.density-3 {
  --md-sys-density-scale: -3;
}
.m-select-panel.has-description {
  --m3e-option-container-height: 68px;
}
</style>
