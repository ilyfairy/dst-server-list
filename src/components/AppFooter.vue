<script setup lang="ts">
/** 页脚: 版权和 ICP 备案号 (国内网站首页必须展示备案号) */
import { locale, t } from "@/i18n";
</script>

<template>
  <footer class="app-footer">
    <span>© 2021 – 2026 ilyfairy & SlimeNull · {{ t("about.meow") }}</span>
    <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener">
      粤ICP备2021174687号-2<template v-if="locale !== 'cn'"> (Guangdong ICP)</template>
    </a>
  </footer>
</template>

<style scoped>
.app-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 16px;
  margin-top: 24px;
  padding-top: 12px;
  border-top: 1px solid var(--md-sys-color-outline-variant);
  color: var(--md-sys-color-outline);
  font-size: var(--md-sys-typescale-body-small-font-size);
}
.app-footer a {
  color: inherit;
  text-decoration: none;
}
.app-footer a:hover {
  text-decoration: underline;
}
</style>
