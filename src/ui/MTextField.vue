<script setup lang="ts">
/**
 * 文本输入框 (M3 outlined text field). v-model 绑定字符串. type="textarea" 时是多行输入, autosize 自动调整行数.
 * 在设置行里一般不设 label (行标题已经说明), 单独使用时设 label 作为浮动标签
 */
import { t } from "@/i18n";
import { computed, ref, useId } from "vue";
import MIcon from "./MIcon.vue";
import MIconButton from "./MIconButton.vue";

const props = withDefaults(
  defineProps<{
    label?: string;
    placeholder?: string;
    type?: "text" | "password" | "textarea" | "search" | "email" | "url" | "tel";
    /** 多行输入的固定行数 */
    rows?: number;
    /** 多行输入自动调整高度, true 或者 { minRows, maxRows } */
    autosize?: boolean | { minRows?: number; maxRows?: number };
    maxlength?: number;
    showCount?: boolean;
    clearable?: boolean;
    disabled?: boolean;
    readonly?: boolean;
    /** 输入框前面的图标 */
    icon?: string;
    prefix?: string;
    suffix?: string;
    hint?: string;
    /** 错误提示. 为 true 时只标红, 不显示文字 */
    error?: string | boolean;
    variant?: "outlined" | "filled";
    /** 密度, 0 为 56px 高, 每级减 4px */
    density?: 0 | -1 | -2 | -3;
    /** 透传给原生 input 的属性 (autocomplete, name 等) */
    inputProps?: Record<string, unknown>;
    /** 没有可见标题时的无障碍名称 */
    ariaLabel?: string;
    autofocus?: boolean;
  }>(),
  { type: "text", variant: "outlined", density: -3 },
);

const model = defineModel<string | null | undefined>();
const emit = defineEmits<{ enter: [e: KeyboardEvent]; focus: [e: FocusEvent]; blur: [e: FocusEvent]; clear: [] }>();

const id = useId();
const input = ref<HTMLInputElement | HTMLTextAreaElement>();
/** 密码是否显示成明文, 可以用 v-model:reveal 从外面控制 (例如先从后端取原文再显示) */
const reveal = defineModel<boolean>("reveal", { default: false });
const multiline = computed(() => props.type === "textarea");
const inputType = computed(() => (props.type === "password" ? (reveal.value ? "text" : "password") : props.type));
const autosize = computed(() => (props.autosize === true ? {} : props.autosize || undefined));
const length = computed(() => model.value?.length ?? 0);
const hasError = computed(() => !!props.error);
const errorText = computed(() => (typeof props.error === "string" ? props.error : ""));

function onInput(e: Event) {
  model.value = (e.target as HTMLInputElement).value;
}
function onKeydown(e: KeyboardEvent) {
  // 输入法组字时的回车不算提交
  if (e.key === "Enter" && !e.isComposing && (!multiline.value || e.ctrlKey || e.metaKey)) emit("enter", e);
}
function clear() {
  model.value = "";
  emit("clear");
  input.value?.focus();
}

defineExpose({
  focus: () => input.value?.focus(),
  blur: () => input.value?.blur(),
  select: () => input.value?.select(),
  get el() {
    return input.value;
  },
});
</script>

<template>
  <m3e-form-field
    class="m-text-field"
    :class="[`m-text-field--density${density}`, { 'm-text-field--multiline': multiline }]"
    :variant="variant"
    :error="hasError"
    :hide-subscript="hint || errorText || showCount ? 'never' : 'always'"
    :float-label="placeholder ? 'always' : 'auto'"
  >
    <label v-if="label" slot="label" :for="id">{{ label }}</label>
    <MIcon v-if="icon" slot="prefix" :name="icon" />
    <span v-if="prefix" slot="prefix-text">{{ prefix }}</span>
    <textarea
      v-if="multiline"
      :id="id"
      ref="input"
      :aria-label="ariaLabel"
      :value="model ?? ''"
      :placeholder="placeholder"
      :maxlength="maxlength"
      :disabled="disabled"
      :readonly="readonly"
      :rows="rows ?? autosize?.minRows ?? 3"
      :autofocus="autofocus"
      v-bind="inputProps"
      @input="onInput"
      @keydown="onKeydown"
      @focus="emit('focus', $event)"
      @blur="emit('blur', $event)"
    />
    <input
      v-else
      :id="id"
      ref="input"
      :aria-label="ariaLabel"
      :type="inputType"
      :value="model ?? ''"
      :placeholder="placeholder"
      :maxlength="maxlength"
      :disabled="disabled"
      :readonly="readonly"
      :autofocus="autofocus"
      v-bind="inputProps"
      @input="onInput"
      @keydown="onKeydown"
      @focus="emit('focus', $event)"
      @blur="emit('blur', $event)"
    />
    <m3e-textarea-autosize
      v-if="multiline && autosize"
      :for="id"
      :min-rows="autosize.minRows ?? 2"
      :max-rows="autosize.maxRows ?? 0"
    />
    <span v-if="suffix" slot="suffix-text">{{ suffix }}</span>
    <span v-if="(clearable && length && !disabled && !readonly) || type === 'password'" slot="suffix" class="actions">
      <MIconButton
        v-if="clearable && length && !disabled && !readonly"
        icon="close"
        :label="t('ui.clear')"
        size="xs"
        no-tooltip
        @click="clear"
      />
      <MIconButton
        v-if="type === 'password'"
        :icon="reveal ? 'visibility_off' : 'visibility'"
        :label="reveal ? t('ui.hide') : t('ui.show')"
        size="xs"
        no-tooltip
        @click="reveal = !reveal"
      />
    </span>
    <span v-if="hint || showCount" slot="hint" class="hint">
      <span>{{ hint }}</span>
      <span v-if="showCount" class="count"
        >{{ length }}<template v-if="maxlength"> / {{ maxlength }}</template></span
      >
    </span>
    <span v-if="errorText" slot="error">{{ errorText }}</span>
  </m3e-form-field>
</template>

<style scoped>
.m-text-field {
  min-width: 0;
  vertical-align: middle;
}
.m-text-field.m-text-field--multiline {
  width: 100%;
}
.m-text-field--density-1 {
  --md-sys-density-scale: -1;
}
.m-text-field--density-2 {
  --md-sys-density-scale: -2;
}
.m-text-field--density-3 {
  --md-sys-density-scale: -3;
}
input,
textarea {
  font: inherit;
  min-width: 0;
}
textarea {
  resize: vertical;
}
/* 输入框的密度 (-3) 会传给里面的图标按钮, 把按钮压到 20px; 按钮单独用 -1 级 (28px), 和数字框的加减按钮一致 */
.actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  --md-sys-density-scale: -1;
}
.hint {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}
.count {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}
</style>
