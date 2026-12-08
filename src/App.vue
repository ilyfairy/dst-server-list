<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { RouterView, useRoute, useRouter } from "vue-router";
import { MDropdown, MIcon, MIconButton } from "@/ui";
import MFeedbackHost from "@/ui/MFeedbackHost.vue";
import ThemePicker from "@/components/ThemePicker.vue";
import RecentServers from "@/components/RecentServers.vue";
import AboutPanel from "@/components/AboutPanel.vue";
import { locale, locales, setLocale, t, type Locale } from "@/i18n";
import { layout } from "@/shared/layout";

const route = useRoute();
const router = useRouter();

const menu = computed(() => [
  { key: "servers", path: "/", label: t("nav.servers"), icon: "dns" },
  { key: "mods", path: "/mods", label: t("nav.mods"), icon: "extension" },
  { key: "api", path: "/api", label: t("nav.api"), icon: "api" },
]);
// 详情页 (/server/:id, /mods/:id) 归到所属的列表页
const parents: Record<string, string> = { server: "servers", mod: "mods" };
const active = computed(() => {
  const name = String(route.name ?? "");
  return parents[name] ?? name;
});
const activeLabel = computed(() => menu.value.find(m => m.key === active.value)?.label ?? t("app.shortTitle"));

// 导航轨默认收起成只有图标, 用户展开或收起后记住选择
const storedCompact = localStorage.getItem("dst-nav-compact");
const userCompact = ref<boolean | null>(storedCompact == null ? null : storedCompact === "1");
const compact = computed(() => !layout.mobile && (userCompact.value ?? true));
function toggleCompact() {
  userCompact.value = !compact.value;
  localStorage.setItem("dst-nav-compact", userCompact.value ? "1" : "0");
}

const drawer = ref(false);
watch(
  () => route.path,
  () => (drawer.value = false),
);
watch(
  () => layout.mobile,
  value => {
    if (!value) drawer.value = false;
  },
);

function go(path: string) {
  if (route.path !== path) void router.push(path);
  drawer.value = false;
}

const languageOptions = computed(() =>
  locales.map(l => ({ key: l.key, label: l.name, icon: l.key === locale.value ? "check" : undefined })),
);
const languageName = computed(() => locales.find(l => l.key === locale.value)?.name ?? "");
</script>

<template>
  <div class="shell" :class="{ compact, mobile: layout.mobile }">
    <aside class="sidebar" :class="{ open: drawer }" :aria-label="t('app.title')">
      <div class="brand">
        <MIconButton
          v-if="!layout.mobile"
          class="rail-toggle"
          :icon="compact ? 'menu' : 'menu_open'"
          :label="compact ? t('nav.expand') : t('nav.collapse')"
          @click="toggleCompact"
        />
        <MIconButton v-else class="rail-toggle" icon="close" :label="t('nav.close')" @click="drawer = false" />
        <template v-if="!compact">
          <span class="logo" aria-hidden="true">
            <m3e-shape name="soft-burst" class="logo-shape" />
            <MIcon class="logo-icon" name="local_fire_department" filled :size="20" />
          </span>
          <div class="brand-text">
            <div class="brand-name">DST Server List</div>
            <div class="brand-sub">{{ t("app.title") }}</div>
          </div>
        </template>
      </div>
      <m3e-nav-rail class="rail" :mode="compact ? 'compact' : 'expanded'">
        <m3e-nav-item v-for="item in menu" :key="item.key" :selected="active === item.key" @click="go(item.path)">
          <MIcon slot="icon" :name="item.icon" />
          <MIcon slot="selected-icon" :name="item.icon" filled />
          {{ item.label }}
        </m3e-nav-item>
      </m3e-nav-rail>
      <div class="foot">
        <RecentServers :compact="compact" />
        <MDropdown :options="languageOptions" @select="key => setLocale(key as Locale)">
          <MIconButton v-if="compact" icon="translate" :label="t('nav.language')" />
          <button v-else type="button" class="row-button">
            <MIcon name="translate" :size="20" />
            <span>{{ t("nav.language") }}</span>
            <span class="row-value">{{ languageName }}</span>
          </button>
        </MDropdown>
        <ThemePicker :compact="compact" />
        <AboutPanel :compact="compact" />
      </div>
    </aside>
    <Transition name="scrim">
      <div v-if="layout.mobile && drawer" class="nav-scrim" @click="drawer = false" />
    </Transition>
    <header v-if="layout.mobile" class="topbar">
      <MIconButton icon="menu" :label="t('nav.open')" no-tooltip @click="drawer = true" />
      <span class="topbar-title">{{ activeLabel }}</span>
    </header>
    <main class="main">
      <RouterView />
    </main>
  </div>
  <MFeedbackHost />
</template>

<style scoped>
.shell {
  --app-nav-width: 232px;
  display: flex;
  min-height: 100dvh;
  /* 整个网页滚动, 滚动条在窗口最右边, 鼠标甩到最右边就能拖. 横向裁掉面板进出动画超出的部分 */
  overflow-x: clip;
  background: var(--md-sys-color-surface-container);
  color: var(--md-sys-color-on-surface);
}
.shell.compact {
  --app-nav-width: 88px;
}
.shell.mobile {
  --app-nav-width: 0px;
  flex-direction: column;
}

/* ===== 导航 ===== */
/* 网页滚动时导航不动 */
.sidebar {
  position: sticky;
  top: 0;
  align-self: flex-start;
  height: 100dvh;
  flex: none;
  display: flex;
  flex-direction: column;
  width: var(--app-nav-width);
  box-sizing: border-box;
  overflow: hidden;
  transition: width var(--md-sys-motion-spring-default-spatial);
}
.brand {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 64px;
  padding: 8px 12px 0 16px;
  box-sizing: border-box;
}
.compact .brand {
  justify-content: center;
  padding: 8px 0 0;
}
.logo {
  position: relative;
  flex: none;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
}
.logo-shape {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  --m3e-shape-container-color: var(--md-sys-color-primary-container);
  transition: transform var(--md-sys-motion-spring-default-spatial);
}
.logo:hover .logo-shape {
  transform: rotate(60deg);
}
.logo-icon {
  position: relative;
  color: var(--md-sys-color-on-primary-container);
}
.brand-text {
  min-width: 0;
  white-space: nowrap;
}
.brand-name {
  font: 500 var(--md-sys-typescale-title-small-font-size) / var(--md-sys-typescale-title-small-line-height)
    var(--md-ref-typeface-brand);
}
.brand-sub {
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--md-sys-color-on-surface-variant);
  font: 400 var(--md-sys-typescale-body-small-font-size) / var(--md-sys-typescale-body-small-line-height)
    var(--md-ref-typeface-plain);
}
.rail {
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  --m3e-nav-rail-top-space: 12px;
  --m3e-nav-rail-bottom-space: 12px;
  --m3e-nav-rail-expanded-width: 100%;
  --m3e-nav-rail-compact-width: 88px;
  --m3e-nav-rail-expanded-item-height: 44px;
  --m3e-nav-item-label-text-font-size: var(--md-sys-typescale-label-large-font-size);
  --m3e-nav-item-label-text-line-height: var(--md-sys-typescale-label-large-line-height);
}
.shell:not(.compact) .rail > m3e-nav-item {
  margin-block: 2px;
}
.compact .rail {
  --m3e-nav-item-label-text-font-size: var(--md-sys-typescale-label-medium-font-size);
  --m3e-nav-item-label-text-line-height: var(--md-sys-typescale-label-medium-line-height);
}
.foot {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 12px 16px;
}
.compact .foot {
  align-items: center;
}
.foot :deep(.row-button) {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  height: 40px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--md-sys-shape-corner-full);
  background: none;
  color: var(--md-sys-color-on-surface-variant);
  font: 500 var(--md-sys-typescale-label-large-font-size) / 1 var(--md-ref-typeface-plain);
  cursor: pointer;
  white-space: nowrap;
}
.foot :deep(.row-button:hover) {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
  color: var(--md-sys-color-on-surface);
}
.foot :deep(.m-dropdown-trigger) {
  display: block;
}
.row-value {
  margin-inline-start: auto;
  color: var(--md-sys-color-outline);
  font-weight: 400;
}

/* ===== 手机: 顶栏和抽屉 ===== */
.topbar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 4px;
  height: 56px;
  padding: 0 16px 0 4px;
}
.topbar-title {
  flex: 1;
  min-width: 0;
  font: 400 var(--md-sys-typescale-title-large-font-size) / var(--md-sys-typescale-title-large-line-height)
    var(--md-ref-typeface-brand);
}
.mobile .sidebar {
  position: fixed;
  z-index: 200;
  inset: 0 auto 0 0;
  width: min(300px, 86vw);
  border-radius: 0 var(--md-sys-shape-corner-large) var(--md-sys-shape-corner-large) 0;
  background: var(--md-sys-color-surface-container-low);
  box-shadow: var(--md-sys-elevation-level1);
  transform: translateX(-105%);
  transition: transform var(--md-sys-motion-spring-default-spatial);
}
.mobile .sidebar.open {
  transform: none;
}
.nav-scrim {
  position: fixed;
  inset: 0;
  z-index: 199;
  background: color-mix(in srgb, var(--md-sys-color-scrim) 32%, transparent);
}
.scrim-enter-active,
.scrim-leave-active {
  transition: opacity var(--md-sys-motion-spring-default-effects);
}
.scrim-enter-from,
.scrim-leave-to {
  opacity: 0;
}

.main {
  position: relative;
  flex: 1;
  display: flex;
  align-items: flex-start;
  min-width: 0;
  gap: 12px;
  padding: 12px 12px 12px 0;
  box-sizing: border-box;
}
.mobile .main {
  padding: 0;
}
</style>

<style>
/* 内容面板: 页面自己决定放几个 (服务器页是列表 + 详情两个) */
/* 面板随网页一起滚动, 至少占满一屏 */
.pane {
  flex: 1;
  min-width: 0;
  min-height: calc(100dvh - 24px);
  box-sizing: border-box;
  border-radius: var(--md-sys-shape-corner-extra-large);
  background: var(--md-sys-color-surface-container-low);
}
.shell.mobile .pane {
  min-height: calc(100dvh - 56px);
  border-radius: var(--md-sys-shape-corner-extra-large) var(--md-sys-shape-corner-extra-large) 0 0;
}
.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 24px;
}
.page-head h1 {
  margin: 0;
  font: 400 var(--md-sys-typescale-headline-small-font-size) / var(--md-sys-typescale-headline-small-line-height)
    var(--md-ref-typeface-brand);
}
.page-head p {
  margin: 2px 0 0;
  color: var(--md-sys-color-on-surface-variant);
}
.shell.mobile .page-head h1 {
  display: none;
}
</style>
