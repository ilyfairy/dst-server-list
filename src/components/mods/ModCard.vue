<script setup lang="ts">
/** 模组列表里的一项: 缩略图, 名字, 作者, 类型, 更新时间, 简介 */
import type { WebModInfoLite } from "@/api/types";
import { t } from "@/i18n";
import { bbcodeToText } from "@/shared/bbcode";
import { relativeTime } from "@/shared/format";
import { steamThumb } from "@/shared/mods";

defineProps<{ mod: WebModInfoLite; selected?: boolean }>();
</script>

<template>
  <button type="button" class="mod-card" :class="{ selected }">
    <!-- 卡片按位置复用, 图片按模组重建: 新图没加载完时不显示上一个模组的图 -->
    <img
      v-if="mod.PreviewImageUrl"
      :key="mod.WorkshopId"
      class="thumb"
      :src="steamThumb(mod.PreviewImageUrl, 144)"
      alt=""
      width="72"
      height="72"
      loading="lazy"
      decoding="async"
    />
    <span v-else class="thumb none" />
    <span class="text">
      <span class="name">{{ mod.Name }}</span>
      <span class="meta">
        <span v-if="mod.ModType" class="type" :class="mod.ModType.toLowerCase()">
          {{ t(mod.ModType === "Server" ? "mods.serverMod" : "mods.clientMod") }}
        </span>
        <span v-if="mod.Author" class="author ellipsis">{{ mod.Author }}</span>
      </span>
      <span class="summary">{{ bbcodeToText(mod.Description, 90) }}</span>
      <span class="updated">{{ t("mods.updatedAgo", relativeTime(mod.UpdateTime)) }}</span>
    </span>
  </button>
</template>

<style scoped>
.mod-card {
  display: flex;
  gap: 14px;
  min-width: 0;
  padding: 12px;
  border: 0;
  border-radius: var(--md-sys-shape-corner-large);
  background: var(--app-card-on-list);
  color: var(--md-sys-color-on-surface);
  font: inherit;
  text-align: start;
  cursor: pointer;
  transition:
    background-color var(--md-sys-motion-spring-fast-effects),
    border-radius var(--md-sys-motion-spring-fast-spatial);
}
.mod-card:hover {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 6%, var(--app-card-on-list));
}
.mod-card.selected {
  border-radius: var(--md-sys-shape-corner-extra-large);
  background: var(--md-sys-color-secondary-container);
}
.thumb {
  flex: none;
  width: 72px;
  height: 72px;
  border-radius: var(--md-sys-shape-corner-medium);
  object-fit: cover;
  background: var(--md-sys-color-surface-container-highest);
}
.text {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.name {
  display: -webkit-box;
  overflow: hidden;
  font: 500 var(--md-sys-typescale-title-small-font-size) / var(--md-sys-typescale-title-small-line-height)
    var(--md-ref-typeface-plain);
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow-wrap: anywhere;
}
.meta {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: var(--md-sys-typescale-body-small-font-size);
}
.type {
  flex: none;
  padding: 1px 6px;
  border-radius: var(--md-sys-shape-corner-extra-small);
  background: var(--md-sys-color-surface-container-highest);
  font-weight: 500;
}
.type.server {
  background: color-mix(in srgb, var(--md-sys-color-primary) 14%, transparent);
  color: color-mix(in srgb, var(--md-sys-color-primary) 70%, var(--md-sys-color-on-surface));
}
.author {
  color: var(--md-sys-color-on-surface-variant);
}
.summary {
  display: -webkit-box;
  overflow: hidden;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-small-font-size);
  line-height: var(--md-sys-typescale-body-small-line-height);
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow-wrap: anywhere;
}
.updated {
  margin-top: auto;
  color: var(--md-sys-color-outline);
  font-size: var(--md-sys-typescale-label-small-font-size);
}
</style>
