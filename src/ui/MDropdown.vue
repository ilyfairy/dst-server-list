<script setup lang="ts">
/**
 * 下拉菜单 (M3 menu). options: { label, key, icon?, disabled?, danger? }, { type: 'divider' } 是分隔线.
 * 默认插槽是触发元素, 点击打开, 选中后触发 select(key)
 */
import { nextTick, ref } from "vue";
import MIcon from "./MIcon.vue";
import type { MDropdownOption } from "./types";

defineProps<{ options: readonly MDropdownOption[]; disabled?: boolean }>();
const emit = defineEmits<{ select: [key: string | number] }>();
const anchor = ref<HTMLElement>();
const menu = ref<
  HTMLElement & { toggle(trigger: HTMLElement): Promise<void>; hide(): void; updateComplete?: Promise<unknown> }
>();

// 菜单第一次打开时才创建: 消息列表里每条消息都有操作菜单, 提前创建几百个菜单项会让页面卡住
const rendered = ref(false);
async function open() {
  if (!rendered.value) {
    rendered.value = true;
    await nextTick();
    await menu.value?.updateComplete;
  }
  if (anchor.value && menu.value) void menu.value.toggle(anchor.value);
}
function choose(key: string | number) {
  menu.value?.hide();
  emit("select", key);
}
</script>

<template>
  <span ref="anchor" class="m-dropdown-trigger" @click="!disabled && open()">
    <slot />
    <m3e-menu v-if="rendered" ref="menu" class="m-dropdown" @click.stop>
      <template v-for="(o, i) in options" :key="o.key ?? `divider-${i}`">
        <m3e-divider v-if="o.type === 'divider'" />
        <m3e-menu-item v-else :disabled="o.disabled" :class="{ danger: o.danger }" @click="choose(o.key)">
          <MIcon v-if="o.icon" slot="icon" :name="o.icon" />
          {{ o.label }}
        </m3e-menu-item>
      </template>
    </m3e-menu>
  </span>
</template>

<style scoped>
.m-dropdown-trigger {
  display: inline-flex;
  vertical-align: middle;
}
.danger {
  --m3e-menu-item-color: var(--md-sys-color-error);
  --m3e-menu-item-ripple-color: var(--md-sys-color-error);
  --m3e-menu-item-container-hover-color: var(--md-sys-color-error);
  color: var(--md-sys-color-error);
}
</style>
