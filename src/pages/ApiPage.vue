<script setup lang="ts">
/** API 文档: 用 iframe 嵌入后端的 Swagger 页面, 文档只维护一份 */
import { ref } from "vue";
import { MButton, MSkeleton } from "@/ui";
import { t } from "@/i18n";

const docUrl = import.meta.env.API_DOC ?? "https://api.dstserverlist.top/doc";
const loaded = ref(false);
const openNew = () => window.open(docUrl, "_blank", "noopener");
</script>

<template>
  <section class="pane api-pane">
    <header class="page-head">
      <div>
        <h1>{{ t("apiPage.title") }}</h1>
        <p>{{ t("apiPage.subtitle") }}</p>
      </div>
      <MButton variant="text" icon="open_in_new" @click="openNew">{{ t("apiPage.openNew") }}</MButton>
    </header>
    <div class="frame-box">
      <MSkeleton v-if="!loaded" height="100%" class="frame-skeleton" />
      <iframe :src="docUrl" :title="t('apiPage.title')" :class="{ loaded }" @load="loaded = true" />
    </div>
  </section>
</template>

<style scoped>
.api-pane {
  display: flex;
  flex-direction: column;
  height: calc(100dvh - 24px);
  padding: 20px 24px 24px;
}
.page-head {
  margin-bottom: 14px;
}
.frame-box {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  border-radius: var(--md-sys-shape-corner-large);
  /* Swagger 页面是白底的, 深色主题下也保持白底, 不会在加载时闪 */
  background: #fff;
}
.frame-skeleton {
  position: absolute;
  inset: 0;
}
iframe {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  opacity: 0;
  transition: opacity var(--md-sys-motion-spring-default-effects);
}
iframe.loaded {
  opacity: 1;
}
:global(.shell.mobile) .api-pane {
  height: calc(100dvh - 56px);
  padding: 12px;
}
</style>
