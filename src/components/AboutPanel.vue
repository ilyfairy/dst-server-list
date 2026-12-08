<script setup lang="ts">
/** 导航栏底部的 "关于": 网站说明, QQ 群, GitHub */
import { ref } from "vue";
import { MIcon, MIconButton, MPopover } from "@/ui";
import { t } from "@/i18n";

defineProps<{ compact?: boolean }>();
const show = ref(false);

const qqGroup = "https://jq.qq.com/?_wv=1027&k=TZHJaCBO";
const github = "https://github.com/ilyfairy/DstServerQuery";
</script>

<template>
  <MPopover v-model:show="show" trigger="click" :placement="compact ? 'right-end' : 'top-start'">
    <template #trigger>
      <MIconButton v-if="compact" icon="info" :label="t('about.title')" />
      <button v-else type="button" class="row-button" :aria-expanded="show">
        <MIcon name="info" :size="20" /><span>{{ t("about.title") }}</span>
      </button>
    </template>
    <div class="panel">
      <div class="title">{{ t("app.title") }}</div>
      <p class="desc">{{ t("about.description") }}</p>
      <div class="links">
        <a :href="qqGroup" target="_blank" rel="noopener" class="link">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <!-- QQ 图标 (Material Design Icons, Apache-2.0) -->
            <path
              d="M3.18,13.54C3.76,12.16 4.57,11.14 5.17,10.92C5.16,10.12 5.31,9.62 5.56,9.22C5.56,9.19 5.5,8.86 5.72,8.45C5.87,4.85 8.21,2 12,2C15.79,2 18.13,4.85 18.28,8.45C18.5,8.86 18.44,9.19 18.44,9.22C18.69,9.62 18.84,10.12 18.83,10.92C19.43,11.14 20.24,12.16 20.82,13.55C21.57,15.31 21.69,17 21.09,17.3C20.68,17.5 20.03,17 19.42,16.12C19.18,17.1 18.58,18 17.73,18.71C18.63,19.04 19.21,19.58 19.21,20.19C19.21,21.19 17.63,22 15.69,22C13.93,22 12.5,21.34 12.21,20.5H11.79C11.5,21.34 10.07,22 8.31,22C6.37,22 4.79,21.19 4.79,20.19C4.79,19.58 5.37,19.04 6.27,18.71C5.42,18 4.82,17.1 4.58,16.12C3.97,17 3.32,17.5 2.91,17.3C2.31,17 2.43,15.31 3.18,13.54Z"
            />
          </svg>
          <span>{{ t("about.qqGroup") }}</span>
        </a>
        <a :href="github" target="_blank" rel="noopener" class="link">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <!-- GitHub 图标 (Material Design Icons, Apache-2.0) -->
            <path
              d="M12,2A10,10 0 0,0 2,12C2,16.42 4.87,20.17 8.84,21.5C9.34,21.58 9.5,21.27 9.5,21C9.5,20.77 9.5,20.14 9.5,19.31C6.73,19.91 6.14,17.97 6.14,17.97C5.68,16.81 5.03,16.5 5.03,16.5C4.12,15.88 5.1,15.9 5.1,15.9C6.1,15.97 6.63,16.93 6.63,16.93C7.5,18.45 8.97,18 9.54,17.76C9.63,17.11 9.89,16.67 10.17,16.42C7.95,16.17 5.62,15.31 5.62,11.5C5.62,10.39 6,9.5 6.65,8.79C6.55,8.54 6.2,7.5 6.75,6.15C6.75,6.15 7.59,5.88 9.5,7.17C10.29,6.95 11.15,6.84 12,6.84C12.85,6.84 13.71,6.95 14.5,7.17C16.41,5.88 17.25,6.15 17.25,6.15C17.8,7.5 17.45,8.54 17.35,8.79C18,9.5 18.38,10.39 18.38,11.5C18.38,15.32 16.04,16.16 13.81,16.41C14.17,16.72 14.5,17.33 14.5,18.26C14.5,19.6 14.5,20.68 14.5,21C14.5,21.27 14.66,21.59 15.17,21.5C19.14,20.16 22,16.42 22,12A10,10 0 0,0 12,2Z"
            />
          </svg>
          <span>GitHub</span>
        </a>
      </div>
      <p class="credit">© 2021 – 2026 ilyfairy & SlimeNull</p>
    </div>
  </MPopover>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 300px;
  max-width: calc(100vw - 48px);
}
.title {
  font: 400 var(--md-sys-typescale-title-large-font-size) / var(--md-sys-typescale-title-large-line-height)
    var(--md-ref-typeface-brand);
}
.desc {
  margin: 0;
  color: var(--md-sys-color-on-surface-variant);
}
.links {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0 -8px;
}
.link {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 40px;
  padding: 0 10px;
  border-radius: var(--md-sys-shape-corner-medium);
  color: var(--md-sys-color-on-surface);
  text-decoration: none;
}
.link:hover {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
}
.link svg {
  fill: currentColor;
}
.credit {
  margin: 0;
  color: var(--md-sys-color-outline);
  font-size: var(--md-sys-typescale-body-small-font-size);
}
</style>
