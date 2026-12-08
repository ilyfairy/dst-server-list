<script setup lang="ts">
/** MSegmented 里的一个选项. 取消按钮的 beforeinput, 不让它自己切换选中状态, 选中状态只由 v-model 决定 */
import { computed, inject } from "vue";
import { segmentedKey } from "./keys";
import MIcon from "./MIcon.vue";

const props = defineProps<{ value: unknown; disabled?: boolean; icon?: string }>();
const group = inject(segmentedKey)!;
const selected = computed(() => group.selected(props.value));
</script>

<template>
  <m3e-button
    class="m-segment"
    variant="tonal"
    toggle
    :size="group.size.value"
    :selected="selected"
    :disabled="disabled || group.disabled.value"
    role="radio"
    :aria-checked="selected"
    @beforeinput.prevent
    @click="group.select(value)"
  >
    <MIcon v-if="icon" slot="icon" :name="icon" />
    <slot />
  </m3e-button>
</template>

<style scoped>
.m-segment {
  white-space: nowrap;
}
</style>
