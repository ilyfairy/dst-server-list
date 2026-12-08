<script setup lang="ts">
import { computed } from "vue";
import type { DstServer } from "@/api/types";
import { countryFlagUrl } from "@/shared/format";
import { locale } from "@/i18n";

const props = withDefaults(defineProps<{ server: DstServer; size?: number }>(), { size: 20 });
const url = computed(() => countryFlagUrl(props.server));
const code = computed(() => props.server.Address.IsoCode ?? (url.value ? "CN" : ""));
const intlLocale = { cn: "zh-CN", en: "en", jp: "ja" } as const;
/** 提示里显示国家名 (按网站语言), 例如 "中国" */
const regionName = computed(() => {
  if (!code.value) return undefined;
  try {
    return new Intl.DisplayNames([intlLocale[locale.value]], { type: "region" }).of(code.value) ?? code.value;
  } catch {
    return code.value;
  }
});
</script>

<template>
  <img
    v-if="url"
    class="flag"
    :src="url"
    :alt="code"
    :data-tip="regionName"
    :width="size"
    :height="Math.round(size * 0.7)"
    loading="lazy"
    decoding="async"
  />
  <span v-else class="flag none" :style="{ width: `${size}px`, height: `${Math.round(size * 0.7)}px` }" />
</template>

<style scoped>
.flag {
  flex: none;
  display: inline-block;
  object-fit: cover;
  border-radius: 3px;
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--md-sys-color-on-surface) 10%, transparent);
  vertical-align: middle;
}
.none {
  background: var(--md-sys-color-surface-container-highest);
  box-shadow: none;
}
</style>
