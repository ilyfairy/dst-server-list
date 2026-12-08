<script setup lang="ts">
/** 圆角搜索框, 带清除按钮 (服务器页, 模组页共用) */
import { MIcon, MIconButton } from "@/ui";
import { t } from "@/i18n";

defineProps<{ placeholder?: string }>();
const model = defineModel<string>({ required: true });
const emit = defineEmits<{ enter: [] }>();
</script>

<template>
  <label class="search">
    <MIcon name="search" :size="20" />
    <input
      v-model="model"
      type="search"
      :placeholder="placeholder"
      enterkeyhint="search"
      @keydown.enter="e => !e.isComposing && emit('enter')"
    />
    <MIconButton v-if="model" icon="close" size="xs" :label="t('common.clear')" no-tooltip @click="model = ''" />
  </label>
</template>

<style scoped>
.search {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 44px;
  min-width: 0;
  padding: 0 6px 0 16px;
  border-radius: var(--md-sys-shape-corner-full);
  background: var(--md-sys-color-surface-container-highest);
  color: var(--md-sys-color-on-surface-variant);
  transition: box-shadow var(--md-sys-motion-spring-fast-effects);
}
.search:focus-within {
  box-shadow: inset 0 0 0 2px var(--md-sys-color-primary);
}
/* 用自己的清除按钮, 不要浏览器自带的 (颜色和主题不搭) */
.search input::-webkit-search-cancel-button {
  appearance: none;
}
.search input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: 0;
  outline: none;
  background: none;
  color: var(--md-sys-color-on-surface);
  font: 400 var(--md-sys-typescale-body-large-font-size) / 1 var(--md-ref-typeface-plain);
}
</style>
