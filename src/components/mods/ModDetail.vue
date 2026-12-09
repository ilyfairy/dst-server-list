<script setup lang="ts">
/**
 * 模组详情. 从列表打开时先显示列表里的信息 (名字, 简介, 标签), 完整信息 (订阅数, 预览图, 配置项) 回来后补上
 */
import { computed, ref, watch } from "vue";
import { MButton, MEmpty, MIcon, MIconButton, MProgress, MSkeleton, MTag, message } from "@/ui";
import { openImageViewer } from "@/ui/viewer";
import ModConfig from "./ModConfig.vue";
import DetailTabs, { type DetailTab } from "@/components/DetailTabs.vue";
import type { WebModInfo, WebModInfoLite } from "@/api/types";
import { t } from "@/i18n";
import { useStickyColumns } from "@/shared/stickyColumns";
import { bbcodeToHtml } from "@/shared/bbcode";
import { compactNumber, formatBytes, formatDate, relativeTime } from "@/shared/format";
import { steamThumb } from "@/shared/mods";

const props = defineProps<{
  mod: WebModInfoLite | WebModInfo | null;
  loading?: boolean;
  notFound?: boolean;
  error?: boolean;
}>();
const emit = defineEmits<{ close: []; retry: [] }>();

const m = computed(() => props.mod);
/** 完整信息已经回来 (列表里的简版没有这些字段) */
const full = computed(() => (m.value && "View" in m.value ? (m.value as WebModInfo) : null));
const workshopUrl = computed(() =>
  m.value ? `https://steamcommunity.com/sharedfiles/filedetails/?id=${m.value.WorkshopId}` : "",
);
const authorUrl = computed(() =>
  m.value?.AuthorSteamId ? `https://steamcommunity.com/profiles/${m.value.AuthorSteamId}` : undefined,
);

/** 预览图: 封面 + 创意工坊里的预览, 去重 (只要图片, 视频没有地址) */
const images = computed(() => {
  const list: string[] = [];
  if (m.value?.PreviewImageUrl) list.push(m.value.PreviewImageUrl);
  for (const p of [...(full.value?.Previews ?? [])].sort((a, b) => a.SortOrder - b.SortOrder))
    if (p.Url && !list.includes(p.Url)) list.push(p.Url);
  return list;
});
function openImage(index: number) {
  openImageViewer(
    images.value.map(src => ({ src })),
    index,
  );
}

/** 标签: version:xxx 这种是版本信息, 单独显示 */
const tags = computed(() => (m.value?.Tags ?? []).filter(tag => !tag.includes(":")));

const description = computed(() => bbcodeToHtml(m.value?.Description));

const configCount = computed(() => full.value?.ConfigurationOptions?.filter(o => o.Type === "Option").length ?? 0);

// 子标签: 描述, 配置项. 换了模组回到描述
const tab = ref("description");
const tabsRef = ref<InstanceType<typeof DetailTabs>>();

// 两栏宽屏时, 滚动时较短的一栏停住
const headRef = ref<HTMLElement>();
const sideRef = ref<HTMLElement>();
const mainRef = ref<HTMLElement>();
useStickyColumns(headRef, [sideRef, mainRef]);
watch(
  () => m.value?.WorkshopId,
  (id, before) => {
    if (id === before) return;
    tab.value = "description";
    tabsRef.value?.reset();
  },
);
const tabs = computed<DetailTab[]>(() => [
  { key: "description", label: t("detail.description") },
  { key: "config", label: t("mods.config"), count: full.value ? configCount.value : undefined },
]);

function openWorkshop() {
  window.open(workshopUrl.value, "_blank", "noopener");
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    message.success(t("common.copied"));
  } catch {
    message.error(text);
  }
}

/** 描述里的图片加载完 (或失败) 后去掉占位高度 */
const markLoaded = (e: Event) => (e.target as HTMLElement).classList.add("loaded");
</script>

<template>
  <div class="detail">
    <header ref="headRef" class="head">
      <!-- 左上角直接是模组名, 右边是打开创意工坊和关闭 -->
      <div class="head-bar">
        <h2 v-if="m" class="title">{{ m.Name }}</h2>
        <span v-else class="spacer" />
        <MIconButton v-if="m" icon="open_in_new" :label="t('detail.workshop')" @click="openWorkshop" />
        <MIconButton icon="close" :label="t('common.close')" @click="emit('close')" />
      </div>
      <template v-if="m">
        <div class="byline">
          <span v-if="m.ModType" class="type">{{
            t(m.ModType === "Server" ? "mods.serverMod" : "mods.clientMod")
          }}</span>
          <a v-if="m.Author && authorUrl" :href="authorUrl" target="_blank" rel="noopener">{{ m.Author }}</a>
          <span v-else-if="m.Author">{{ m.Author }}</span>
          <span v-if="m.Version" class="version tabular">v{{ m.Version }}</span>
        </div>
      </template>
      <MSkeleton v-else-if="loading" text :repeat="2" class="head-skeleton" />
      <MProgress v-if="loading" indeterminate :height="3" class="head-progress" />
    </header>

    <div v-if="m" class="body">
      <!-- 左栏: 预览图, 统计, 信息, 标签; 右栏子标签: 描述, 配置项. 窄时上下排列 -->
      <div ref="sideRef" class="side">
        <!-- 预览图 -->
        <div v-if="images.length" class="gallery">
          <button type="button" class="cover" @click="openImage(0)">
            <img :src="steamThumb(images[0], 640)" alt="" decoding="async" />
          </button>
          <div v-if="images.length > 1" class="strip">
            <button v-for="(src, i) in images.slice(1)" :key="src" type="button" class="shot" @click="openImage(i + 1)">
              <img :src="steamThumb(src, 160)" alt="" loading="lazy" decoding="async" />
            </button>
          </div>
        </div>
        <MSkeleton v-else-if="loading" height="200px" class="gallery-skeleton" />

        <!-- 统计 -->
        <div class="stats">
          <template v-if="full?.View">
            <div class="stat">
              <div class="stat-label"><MIcon name="download" :size="18" />{{ t("mods.subscriptions") }}</div>
              <div class="stat-value tabular">{{ compactNumber(full.View.Subscriptions) }}</div>
            </div>
            <div class="stat">
              <div class="stat-label"><MIcon name="star" :size="18" />{{ t("mods.favorited") }}</div>
              <div class="stat-value tabular">{{ compactNumber(full.View.Favorited) }}</div>
            </div>
            <div class="stat">
              <div class="stat-label"><MIcon name="visibility" :size="18" />{{ t("mods.views") }}</div>
              <div class="stat-value tabular">{{ compactNumber(full.View.Views) }}</div>
            </div>
            <div class="stat">
              <div class="stat-label"><MIcon name="hard_drive" :size="18" />{{ t("mods.size") }}</div>
              <div class="stat-value tabular">{{ formatBytes(full.Size) }}</div>
            </div>
          </template>
          <template v-else-if="loading">
            <MSkeleton v-for="i in 4" :key="i" height="76px" class="stat-skeleton" />
          </template>
        </div>

        <div class="m3-group info">
          <div class="info-row m3-flush">
            <span class="info-label">{{ t("mods.updated") }}</span>
            <span class="tabular">{{ formatDate(m.UpdateTime) }} · {{ relativeTime(m.UpdateTime) }}</span>
          </div>
          <div class="info-row m3-flush">
            <span class="info-label">{{ t("mods.created") }}</span>
            <span class="tabular">{{ formatDate(m.CreatedTime) }}</span>
          </div>
          <div class="info-row m3-flush">
            <span class="info-label">{{ t("mods.workshopId") }}</span>
            <button
              type="button"
              class="copy-id tabular"
              :data-tip="t('common.copy')"
              @click="copy(String(m.WorkshopId))"
            >
              {{ m.WorkshopId }}<MIcon name="content_copy" :size="16" />
            </button>
          </div>
        </div>

        <template v-if="tags.length">
          <h3 class="section-title">{{ t("detail.tags") }}</h3>
          <div class="tags">
            <MTag v-for="tag in tags" :key="tag">{{ tag }}</MTag>
          </div>
        </template>
      </div>
      <div ref="mainRef" class="main">
        <DetailTabs ref="tabsRef" v-model="tab" :tabs="tabs">
          <template #description>
            <div class="m3-group">
              <div>
                <!-- bbcodeToHtml 先转义全部文字, 只生成固定的标签, 可以放心用 v-html -->
                <!-- 图片的 load/error 事件不冒泡, 用捕获阶段在这里统一标记 (加载失败的也不再占高度) -->
                <div
                  v-if="m.Description"
                  class="description"
                  @load.capture="markLoaded"
                  @error.capture="markLoaded"
                  v-html="description"
                />
                <div v-else class="description empty">{{ t("detail.noDescription") }}</div>
              </div>
            </div>
          </template>
          <template #config>
            <ModConfig v-if="full?.ConfigurationOptions?.length" :options="full.ConfigurationOptions" />
            <MSkeleton v-else-if="loading" height="160px" class="config-skeleton" />
            <MEmpty v-else icon="tune" :description="t('mods.noConfig')" />
          </template>
        </DetailTabs>
      </div>
    </div>

    <div v-else-if="loading" class="skeleton-body">
      <MSkeleton height="200px" class="gallery-skeleton" />
      <MSkeleton text :repeat="4" />
    </div>
    <MEmpty v-else-if="notFound" icon="search_off" :description="t('common.notFound')" size="l" class="empty" />
    <MEmpty v-else-if="error" icon="cloud_off" :description="t('common.loadFailed')" size="l" class="empty">
      <MButton icon="refresh" @click="emit('retry')">{{ t("common.retry") }}</MButton>
    </MEmpty>
  </div>
</template>

<style scoped>
.detail {
  container-type: inline-size;
  padding: 0 20px 28px;
}
.body {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  column-gap: 24px;
}
/* 对话框够宽时分两栏 */
@container (min-width: 820px) {
  .detail {
    padding: 0 28px 32px;
  }
  .head {
    margin: 0 -28px;
    padding-inline: 28px;
  }
  .body {
    grid-template-columns: 360px minmax(0, 1fr);
  }
  /* 两栏都粘性定位, top 由 useStickyColumns 按栏高计算 */
  .side,
  .main {
    position: sticky;
    top: var(--sticky-top, 0);
    align-self: start;
  }
  .main > .detail-tabs > :deep(.bar) {
    margin-top: 8px;
  }
}
.head {
  position: sticky;
  top: 0;
  z-index: 2;
  margin: 0 -20px;
  padding: 12px 20px 12px;
  background: var(--md-sys-color-surface-container-low);
}
.head-progress {
  position: absolute;
  right: 20px;
  bottom: 0;
  left: 20px;
}
.head-bar {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  min-height: 48px;
}
.head-bar > :deep(m3e-icon-button),
.head-bar > .m-icon-button {
  flex: none;
}
.type {
  padding: 2px 8px;
  border-radius: var(--md-sys-shape-corner-small);
  background: var(--md-sys-color-surface-container-highest);
  font: 500 var(--md-sys-typescale-label-medium-font-size) / 1.4 var(--md-ref-typeface-plain);
}
.spacer {
  flex: 1;
}
.title {
  flex: 1;
  min-width: 0;
  margin: 8px 8px 4px 0;
  font: 400 var(--md-sys-typescale-title-large-font-size) / var(--md-sys-typescale-title-large-line-height)
    var(--md-ref-typeface-brand);
  overflow-wrap: anywhere;
}
.byline {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  color: var(--md-sys-color-on-surface-variant);
}
.byline a {
  color: inherit;
}
.head-skeleton {
  margin: 8px 0 4px;
}

.gallery {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 8px;
}
.cover,
.shot {
  padding: 0;
  border: 0;
  overflow: hidden;
  background: var(--md-sys-color-surface-container-highest);
  cursor: zoom-in;
}
.cover {
  border-radius: var(--md-sys-shape-corner-large);
}
.cover img {
  display: block;
  width: 100%;
  max-height: 260px;
  object-fit: contain;
}
.strip {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: thin;
}
.shot {
  flex: none;
  width: 80px;
  height: 80px;
  border-radius: var(--md-sys-shape-corner-medium);
}
.shot img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.gallery-skeleton {
  margin-top: 8px;
  border-radius: var(--md-sys-shape-corner-large);
}
.config-skeleton {
  border-radius: var(--md-sys-shape-corner-large);
}

.stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 8px;
}
.stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 12px 14px;
  border-radius: var(--md-sys-shape-corner-large);
  background: var(--m3-segment-bg);
}
.stat-label {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--md-sys-color-on-surface-variant);
  font: 500 var(--md-sys-typescale-label-medium-font-size) / var(--md-sys-typescale-label-medium-line-height)
    var(--md-ref-typeface-plain);
}
.stat-value {
  font: 400 var(--md-sys-typescale-headline-small-font-size) / var(--md-sys-typescale-headline-small-line-height)
    var(--md-ref-typeface-brand);
}
.stat-skeleton {
  border-radius: var(--md-sys-shape-corner-large);
}

.info {
  margin-top: 8px;
}
.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 44px;
  padding: 4px 14px;
}
.info-label {
  color: var(--md-sys-color-on-surface-variant);
}
.copy-id {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  margin-right: -8px;
  border: 0;
  border-radius: var(--md-sys-shape-corner-small);
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.copy-id:hover {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.description.empty {
  color: var(--md-sys-color-on-surface-variant);
}
.description {
  overflow-wrap: anywhere;
  line-height: 1.6;
}
.description :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: var(--md-sys-shape-corner-small);
}
/* 没加载的懒加载图片是 0×0, 几十张全挤在首屏一起下载 (关掉弹窗后浏览器也不释放);
   先占一点高度, 就只加载看得到的几张. 加载完按图片原本的大小显示 */
.description :deep(img:not(.loaded)) {
  min-height: 200px;
}
.description :deep(h3),
.description :deep(h4),
.description :deep(h5) {
  margin: 12px 0 4px;
  font-weight: 500;
}
.description :deep(ul),
.description :deep(ol) {
  margin: 4px 0;
  padding-inline-start: 20px;
}
.description :deep(blockquote) {
  margin: 6px 0;
  padding: 6px 12px;
  border-inline-start: 3px solid var(--md-sys-color-outline-variant);
  color: var(--md-sys-color-on-surface-variant);
}
.description :deep(blockquote cite) {
  display: block;
  font-style: normal;
  font-weight: 500;
}
.description :deep(pre) {
  margin: 6px 0;
  padding: 8px 10px;
  overflow-x: auto;
  border-radius: var(--md-sys-shape-corner-small);
  background: var(--md-sys-color-surface-container-highest);
  font-family: var(--md-ref-typeface-mono);
}
.description :deep(.spoiler) {
  border-radius: 3px;
  background: var(--md-sys-color-on-surface);
  transition: background-color 150ms;
}
.description :deep(.spoiler:hover) {
  background: transparent;
}
.description :deep(table) {
  border-collapse: collapse;
}
.description :deep(td),
.description :deep(th) {
  padding: 4px 8px;
  border: 1px solid var(--md-sys-color-outline-variant);
}

.skeleton-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.sk-title {
  margin: 14px 4px 2px;
}
.empty {
  margin-top: 64px;
}
</style>
