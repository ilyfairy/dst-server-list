<script setup lang="ts">
/** 空状态: 饼干形状底板上的图标加一句说明, 下面可以放操作按钮 (默认插槽) */
import { t } from "@/i18n";
import MIcon from "./MIcon.vue";

withDefaults(defineProps<{ description?: string; icon?: string; size?: "s" | "m" | "l" }>(), {
  icon: "inbox",
  size: "m",
});
</script>

<template>
  <div class="m-empty" :class="`m-empty--${size}`">
    <span class="art">
      <m3e-shape name="9-sided-cookie" class="shape" />
      <MIcon :name="icon" class="icon" />
    </span>
    <p class="text">{{ description ?? t("common.noData") }}</p>
    <div v-if="$slots.default" class="extra"><slot /></div>
  </div>
</template>

<style scoped>
.m-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 24px 16px;
  text-align: center;
}
.art {
  position: relative;
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
}
.m-empty.m-empty--s .art {
  width: 48px;
  height: 48px;
}
.m-empty.m-empty--l .art {
  width: 88px;
  height: 88px;
}
.shape {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  --m3e-shape-container-color: var(--md-sys-color-secondary-container);
}
.icon {
  position: relative;
  color: var(--md-sys-color-on-secondary-container);
  --m3e-icon-size: 28px;
}
.m-empty.m-empty--s .icon {
  --m3e-icon-size: 22px;
}
.m-empty.m-empty--l .icon {
  --m3e-icon-size: 40px;
}
.text {
  margin: 0;
  max-width: 420px;
  color: var(--md-sys-color-on-surface-variant);
}
.m-empty.m-empty--s .text {
  font-size: var(--md-sys-typescale-body-small-font-size);
}
.extra {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}
</style>
