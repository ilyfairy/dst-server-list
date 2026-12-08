<script setup lang="ts">
/**
 * 数字输入框. v-model 绑定数字, 输入时只接受合法数字, 失去焦点时按 min, max 和 precision 修正.
 * 右侧有加减按钮 (showButtons=false 可关), 也可以用上下方向键调整
 */
import { t } from "@/i18n";
import { computed, ref, useId, watch } from "vue";
import MIconButton from "./MIconButton.vue";

const props = withDefaults(
  defineProps<{
    min?: number;
    max?: number;
    step?: number;
    precision?: number;
    label?: string;
    placeholder?: string;
    prefix?: string;
    /** 单位, 显示在数字后面 */
    suffix?: string;
    hint?: string;
    error?: string | boolean;
    /** 允许清空为 null */
    clearable?: boolean;
    disabled?: boolean;
    showButtons?: boolean;
    density?: 0 | -1 | -2 | -3;
    /** 没有可见标题时的无障碍名称 */
    ariaLabel?: string;
  }>(),
  { step: 1, showButtons: true, density: -3 },
);

const model = defineModel<number | null | undefined>();
const emit = defineEmits<{ blur: [e: FocusEvent]; enter: [e: KeyboardEvent] }>();

const id = useId();
const text = ref(format(model.value));
const focused = ref(false);
watch(model, value => {
  // 正在输入时不改写输入框, 避免把 "1." 这样的中间状态吞掉
  if (!focused.value || parse(text.value) !== value) text.value = format(value);
});

function format(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return "";
  return props.precision != null ? value.toFixed(props.precision) : String(value);
}
function parse(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(trimmed)) return Number.NaN;
  return Number(trimmed);
}
function fix(value: number) {
  let v = value;
  if (props.min != null) v = Math.max(props.min, v);
  if (props.max != null) v = Math.min(props.max, v);
  if (props.precision != null) v = Number(v.toFixed(props.precision));
  return v;
}

function onInput(e: Event) {
  text.value = (e.target as HTMLInputElement).value;
  const value = parse(text.value);
  if (value === null) {
    if (props.clearable) model.value = null;
  } else if (
    !Number.isNaN(value) &&
    (props.min == null || value >= props.min) &&
    (props.max == null || value <= props.max)
  ) {
    model.value = props.precision != null ? Number(value.toFixed(props.precision)) : value;
  }
}
function onBlur(e: FocusEvent) {
  focused.value = false;
  const value = parse(text.value);
  if (value === null) {
    if (props.clearable) model.value = null;
  } else if (!Number.isNaN(value)) {
    model.value = fix(value);
  }
  text.value = format(model.value);
  emit("blur", e);
}
function stepBy(direction: 1 | -1) {
  if (props.disabled) return;
  const base = model.value ?? props.min ?? 0;
  // 按步长对齐, 避免 0.1 + 0.2 这样的浮点误差
  const decimals = Math.max(props.precision ?? 0, (String(props.step).split(".")[1] ?? "").length);
  model.value = fix(Number((base + direction * props.step).toFixed(decimals)));
  text.value = format(model.value);
}
function onKeydown(e: KeyboardEvent) {
  if (e.key === "Enter" && !e.isComposing) emit("enter", e);
  if (e.key === "ArrowUp" || e.key === "ArrowDown") {
    e.preventDefault();
    stepBy(e.key === "ArrowUp" ? 1 : -1);
  }
}
const atMin = computed(() => props.min != null && model.value != null && model.value <= props.min);
const atMax = computed(() => props.max != null && model.value != null && model.value >= props.max);
const errorText = computed(() => (typeof props.error === "string" ? props.error : ""));
</script>

<template>
  <m3e-form-field
    class="m-number-field"
    :class="`m-number-field--density${density}`"
    :error="!!error"
    :hide-subscript="hint || errorText ? 'never' : 'always'"
    :float-label="placeholder ? 'always' : 'auto'"
  >
    <label v-if="label" slot="label" :for="id">{{ label }}</label>
    <span v-if="prefix" slot="prefix-text">{{ prefix }}</span>
    <input
      :id="id"
      type="text"
      inputmode="decimal"
      autocomplete="off"
      :aria-label="ariaLabel"
      :value="text"
      :placeholder="placeholder"
      :disabled="disabled"
      @input="onInput"
      @focus="focused = true"
      @blur="onBlur"
      @keydown="onKeydown"
    />
    <span v-if="suffix" slot="suffix-text" class="unit">{{ suffix }}</span>
    <span v-if="showButtons" slot="suffix" class="steppers">
      <MIconButton
        icon="remove"
        :label="t('ui.decrease')"
        size="xs"
        no-tooltip
        :disabled="disabled || atMin"
        tabindex="-1"
        @click="stepBy(-1)"
      />
      <MIconButton
        icon="add"
        :label="t('ui.increase')"
        size="xs"
        no-tooltip
        :disabled="disabled || atMax"
        tabindex="-1"
        @click="stepBy(1)"
      />
    </span>
    <span v-if="hint" slot="hint">{{ hint }}</span>
    <span v-if="errorText" slot="error">{{ errorText }}</span>
  </m3e-form-field>
</template>

<style scoped>
.m-number-field {
  width: 168px;
  min-width: 0;
  vertical-align: middle;
}
.m-number-field--density-1 {
  --md-sys-density-scale: -1;
}
.m-number-field--density-2 {
  --md-sys-density-scale: -2;
}
.m-number-field--density-3 {
  --md-sys-density-scale: -3;
}
input {
  font: inherit;
  font-variant-numeric: tabular-nums;
  min-width: 0;
}
.unit {
  white-space: nowrap;
}
.steppers {
  display: inline-flex;
  align-items: center;
  gap: 0;
  margin-inline-end: -6px;
  --md-sys-density-scale: -1;
}
</style>
