<script setup lang="ts">
/**
 * 单选按钮组 (M3E connected button group), 取代以前的 NRadioGroup + NRadioButton.
 * v-model 是选中项的 value. 选项多时可以用 options 传入, 也可以在插槽里放 MSegment
 */
import { computed, provide } from "vue";
import { segmentedKey } from "./keys";
import MSegment from "./MSegment.vue";

const props = withDefaults(
  defineProps<{
    options?: readonly { label: string; value: string | number | boolean | null; disabled?: boolean; icon?: string }[];
    disabled?: boolean;
    size?: "xs" | "s";
  }>(),
  { size: "xs" },
);
const model = defineModel<unknown>();
const emit = defineEmits<{ change: [value: unknown] }>();

const sizes = { xs: "extra-small", s: "small" } as const;
provide(segmentedKey, {
  selected: value => Object.is(model.value, value) || model.value === value,
  select(value) {
    if (model.value === value) return;
    model.value = value;
    emit("change", value);
  },
  disabled: computed(() => !!props.disabled),
  size: computed(() => sizes[props.size]),
});
</script>

<template>
  <m3e-button-group class="m-segmented" variant="connected" :size="sizes[size]" role="radiogroup">
    <template v-if="options">
      <MSegment v-for="o in options" :key="String(o.value)" :value="o.value" :disabled="o.disabled" :icon="o.icon">{{
        o.label
      }}</MSegment>
    </template>
    <slot v-else />
  </m3e-button-group>
</template>

<style scoped>
.m-segmented {
  flex-shrink: 0;
  max-width: 100%;
  vertical-align: middle;
}
</style>
