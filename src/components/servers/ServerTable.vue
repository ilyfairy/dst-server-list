<script setup lang="ts">
/**
 * 服务器列表. 宽时是表格, 面板变窄时依次隐藏次要的列 (容器查询), 手机上是卡片列表.
 * 排序在服务端做, 这里只显示排序状态并发出 sort 事件
 */
import { MSkeleton } from "@/ui";
import SvgIcon from "@/ui/SvgIcon.vue";
import CountryFlag from "@/components/CountryFlag.vue";
import PlatformIcon from "@/components/PlatformIcon.vue";
import { computed } from "vue";
import type { DstPlayer, DstServerDetailed } from "@/api/types";
import { t, tGame } from "@/i18n";
import { seasonLabel } from "@/shared/format";
import { layout } from "@/shared/layout";

export type SortKey = "ServerName" | "Connected" | "Days" | "Mode";
export interface SortState {
  key: SortKey;
  desc: boolean;
}

const props = defineProps<{
  rows: readonly DstServerDetailed[];
  selected?: string | null;
  loading?: boolean;
  /** 请求失败时不显示 "没有符合条件的服务器" (由页面显示错误) */
  error?: boolean;
  /** 搜索玩家时的关键字: 每行显示匹配到的玩家 */
  playerKeyword?: string;
}>();
const sort = defineModel<SortState | null>("sort", { default: null });
const emit = defineEmits<{ select: [server: DstServerDetailed] }>();

/** 点表头: 降序, 升序, 不排序 */
function toggleSort(key: SortKey) {
  if (sort.value?.key !== key) sort.value = { key, desc: true };
  else if (sort.value.desc) sort.value = { key, desc: false };
  else sort.value = null;
}
// svg-icons: arrow_downward arrow_upward unfold_more
const sortIcon = (key: SortKey) =>
  sort.value?.key === key ? (sort.value.desc ? "arrow_downward" : "arrow_upward") : "unfold_more";

const columns: { key: SortKey | null; label: string; class: string }[] = [
  { key: "ServerName", label: "servers.columns.name", class: "c-name" },
  { key: "Connected", label: "servers.columns.players", class: "c-players" },
  { key: "Days", label: "servers.columns.days", class: "c-days" },
  { key: "Mode", label: "servers.columns.mode", class: "c-mode" },
  { key: null, label: "servers.columns.platform", class: "c-platform" },
  { key: null, label: "servers.columns.flags", class: "c-flags" },
];

/** 每行匹配到的玩家, 按 RowId 算一次, 模板里不重复过滤 */
const matched = computed(() => {
  const map = new Map<string, DstPlayer[]>();
  const k = props.playerKeyword?.trim().toLowerCase();
  if (!k) return map;
  for (const s of props.rows) {
    const list = s.Players?.filter(p => p.Name?.toLowerCase().includes(k)) ?? [];
    if (list.length) map.set(s.RowId, list);
  }
  return map;
});

const full = (s: DstServerDetailed) => s.MaxConnections != null && (s.Connected ?? 0) >= s.MaxConnections;
</script>

<template>
  <!-- 手机: 卡片 -->
  <div v-if="layout.mobile" class="cards">
    <template v-if="loading && rows.length === 0">
      <MSkeleton v-for="i in 6" :key="i" height="64px" />
    </template>
    <!-- 按位置复用卡片, 翻页只改内容, 不整页销毁重建 (省内存) -->
    <button
      v-for="(s, i) in rows"
      :key="i"
      type="button"
      class="card"
      :class="{ selected: s.RowId === selected }"
      @click="emit('select', s)"
    >
      <div class="card-title">
        <CountryFlag :server="s" :size="18" />
        <span class="name ellipsis">{{ s.Name }}</span>
        <SvgIcon v-if="s.IsPassword" name="lock" :size="16" class="muted-icon" :data-tip="t('detail.password')" />
      </div>
      <div v-if="matched.get(s.RowId)?.length" class="matches">
        <span v-for="p in matched.get(s.RowId)" :key="p.NetId" class="match"
          ><SvgIcon name="person" :size="14" />{{ p.Name }}</span
        >
      </div>
      <div class="card-meta">
        <span class="players tabular" :class="{ full: full(s) }">
          <SvgIcon name="group" :size="16" />{{ s.Connected ?? 0 }}/{{ s.MaxConnections ?? "?" }}
        </span>
        <span v-if="s.DaysInfo" class="tabular">{{ t("detail.day", s.DaysInfo.Day) }}</span>
        <span>{{ seasonLabel(s.Season, s.DaysInfo) }}</span>
        <span>{{ tGame("mode", s.Mode) }} · {{ tGame("intent", s.Intent) }}</span>
        <PlatformIcon :platform="s.Platform" :size="16" class="card-platform" />
      </div>
    </button>
  </div>

  <!-- 宽屏: 表格 -->
  <div v-else class="table-wrap">
    <table class="table">
      <thead>
        <tr>
          <th v-for="c in columns" :key="c.class" :class="c.class">
            <button
              v-if="c.key"
              type="button"
              class="sort"
              :class="{ on: sort?.key === c.key }"
              @click="toggleSort(c.key)"
            >
              {{ t(c.label) }}<SvgIcon :name="sortIcon(c.key)" :size="16" />
            </button>
            <span v-else>{{ t(c.label) }}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        <template v-if="loading && rows.length === 0">
          <tr v-for="i in 12" :key="i" class="skeleton-row">
            <td colspan="6"><MSkeleton height="16px" /></td>
          </tr>
        </template>
        <!-- 按位置复用行: 翻页时只改文字和属性, 不整页销毁重建 DOM, 内存和重绘都少很多 -->
        <tr
          v-for="(s, i) in rows"
          :key="i"
          :class="{ selected: s.RowId === selected }"
          tabindex="0"
          @click="emit('select', s)"
          @keydown.enter="emit('select', s)"
        >
          <td class="c-name">
            <div class="name-cell">
              <CountryFlag :server="s" />
              <span class="name ellipsis" :title="s.Name">{{ s.Name }}</span>
              <SvgIcon v-if="s.IsPassword" name="lock" :size="16" class="muted-icon" :data-tip="t('detail.password')" />
              <span v-if="matched.get(s.RowId)?.length" class="matches">
                <span v-for="p in matched.get(s.RowId)!.slice(0, 2)" :key="p.NetId" class="match">
                  <SvgIcon name="person" :size="14" />{{ p.Name }}
                </span>
                <span v-if="matched.get(s.RowId)!.length > 2" class="match"
                  >+{{ matched.get(s.RowId)!.length - 2 }}</span
                >
              </span>
            </div>
          </td>
          <td class="c-players tabular" :class="{ full: full(s) }">
            {{ s.Connected ?? 0 }}<span class="max">/{{ s.MaxConnections ?? "?" }}</span>
          </td>
          <td class="c-days">
            <span v-if="s.DaysInfo" class="tabular">{{ s.DaysInfo.Day }}</span>
            <span class="season">{{ seasonLabel(s.Season, s.DaysInfo) }}</span>
          </td>
          <td class="c-mode ellipsis">
            {{ tGame("mode", s.Mode) }}<span class="sub"> · {{ tGame("intent", s.Intent) }}</span>
          </td>
          <td class="c-platform"><PlatformIcon :platform="s.Platform" /></td>
          <td class="c-flags">
            <span class="flags">
              <SvgIcon
                v-if="s.IsDedicated"
                :name="s.IsKleiOfficial ? 'verified' : 'dns'"
                :size="18"
                :class="{ official: s.IsKleiOfficial }"
                :data-tip="s.IsKleiOfficial ? t('detail.official') : t('detail.dedicated')"
              />
              <SvgIcon v-if="s.IsPvp" name="swords" :size="18" class="pvp" :data-tip="t('detail.pvp')" />
              <SvgIcon v-if="s.IsMods" name="extension" :size="18" :data-tip="t('filter.isMods')" />
              <SvgIcon v-if="s.IsServerPaused" name="pause_circle" :size="18" :data-tip="t('detail.paused')" />
              <SvgIcon v-if="s.IsFriendsOnly" name="group" :size="18" :data-tip="t('detail.friendsOnly')" />
            </span>
          </td>
        </tr>
      </tbody>
    </table>
    <div v-if="!loading && !error && rows.length === 0" class="empty">{{ t("servers.empty") }}</div>
  </div>
</template>

<style scoped>
/* ===== 表格 ===== */
/*
 * 分隔线颜色只在表格上定义一次. 不在每一行上设 CSS 变量: 元素自己设了变量, 浏览器要给它单独复制一份
 * 继承来的全部变量 (主题有几百个), 每页 50 行, 翻页时内存涨得明显
 */
.table-wrap {
  --row-divider: color-mix(in srgb, var(--md-sys-color-outline-variant) 55%, transparent);
  container-type: inline-size;
}
.table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  table-layout: fixed;
}
th {
  position: sticky;
  top: 0;
  z-index: 1;
  height: 40px;
  padding: 0 8px;
  background: var(--app-list-bg);
  color: var(--md-sys-color-on-surface);
  font: 500 var(--md-sys-typescale-label-large-font-size) / var(--md-sys-typescale-label-large-line-height)
    var(--md-ref-typeface-plain);
  text-align: start;
  white-space: nowrap;
  box-shadow: inset 0 -1px 0 var(--md-sys-color-outline-variant);
}
.sort {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin: 0 -6px;
  padding: 4px 6px;
  border: 0;
  border-radius: var(--md-sys-shape-corner-small);
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.sort .svg-icon {
  opacity: 0.45;
}
.sort:hover {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
}
.sort.on {
  color: var(--md-sys-color-primary);
}
.sort.on .svg-icon {
  opacity: 1;
}
/* 表格正文比全站正文大一号 (15px), 和旧版一样清楚, 行高仍然紧凑 */
td {
  height: 42px;
  padding: 0 8px;
  color: var(--md-sys-color-on-surface);
  font-size: 15px;
  line-height: 20px;
  white-space: nowrap;
  /* 列宽固定, 放不下的文字 (例如英文的 "Early Winter") 显示省略号, 不挤到下一列 */
  overflow: hidden;
  text-overflow: ellipsis;
  /* 分隔线画在背景里而不是用下边框: 行两端一直有圆角, 下边框会跟着圆角弯起来 */
  background: linear-gradient(var(--row-divider), var(--row-divider)) left bottom / 100% 1px no-repeat;
}
/* 圆角一直都在 (不只是悬浮时) */
tbody td:first-child {
  border-radius: var(--md-sys-shape-corner-medium) 0 0 var(--md-sys-shape-corner-medium);
}
tbody td:last-child {
  border-radius: 0 var(--md-sys-shape-corner-medium) var(--md-sys-shape-corner-medium) 0;
}
/* 悬浮底色不加过渡: 整个列表在同一个绘制层, 过渡的每一帧都要重绘整个列表, 鼠标划过几行内存就涨好几 MB */
tbody tr {
  cursor: pointer;
  outline-offset: -2px;
}
tbody tr:hover {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 6%, transparent);
}
/* 只换底色, 文字保持正文颜色: 有的配色里 on-secondary-container 是中灰, 选中行反而看着发虚 */
tbody tr.selected {
  background: var(--md-sys-color-secondary-container);
}
/* 色块上下的分隔线收起 (高度过渡到 0, 和底色一起渐变), 不贴着色块 */
tbody tr:is(:hover, .selected) td,
tbody tr:has(+ tr:is(:hover, .selected)) td {
  background-size: 100% 0;
}
.c-name {
  width: auto;
  padding-inline-start: 12px;
}
.c-players {
  width: 64px;
}
.c-days {
  width: 128px;
}
.c-mode {
  width: 132px;
}
.c-platform {
  width: 56px;
}
/* 平台图标是实心的, 用正文色会比文字还重; 和旧版一样用浅灰 */
td.c-platform,
.card-platform {
  color: var(--md-sys-color-outline);
}
.c-flags {
  width: 96px;
}
.name-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.name {
  min-width: 0;
  font-weight: 500;
}
.matches {
  flex: none;
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
}
.match {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 22px;
  padding: 0 8px 0 6px;
  border-radius: var(--md-sys-shape-corner-full);
  /* 用主色和底色混出来: 白色主题下是浅灰底深字, 彩色主题下是浅色底主色字, 在白底上都看得清 */
  background: color-mix(in srgb, var(--md-sys-color-primary) 13%, var(--app-list-bg));
  color: color-mix(in srgb, var(--md-sys-color-primary) 60%, var(--md-sys-color-on-surface));
  font: 500 var(--md-sys-typescale-label-medium-font-size) / 1 var(--md-ref-typeface-plain);
}
.muted-icon {
  color: var(--md-sys-color-on-surface-variant);
}
.max,
.sub,
.season {
  color: inherit;
}
.c-days .tabular {
  display: inline-block;
  min-width: 34px;
  margin-inline-end: 6px;
}
.full {
  color: var(--md-sys-color-error);
}
.flags {
  display: inline-flex;
  gap: 4px;
  color: var(--md-sys-color-on-surface-variant);
}
.official {
  color: var(--md-sys-color-primary);
}
.pvp {
  color: var(--md-sys-color-error);
}
.skeleton-row td {
  padding: 6px 12px;
}
.empty {
  padding: 48px 0;
  color: var(--md-sys-color-on-surface-variant);
  text-align: center;
}
/* 面板变窄时依次隐藏: 标记, 平台, 模式 */
@container (max-width: 760px) {
  .c-flags {
    display: none;
  }
}
@container (max-width: 640px) {
  .c-platform {
    display: none;
  }
}
@container (max-width: 520px) {
  .c-mode {
    display: none;
  }
}

/* ===== 手机卡片 ===== */
.cards {
  display: flex;
  flex-direction: column;
  gap: 2px;
  border-radius: var(--md-sys-shape-corner-large);
  overflow: clip;
}
.card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  border: 0;
  border-radius: var(--md-sys-shape-corner-extra-small);
  background: var(--app-card-on-list);
  color: var(--md-sys-color-on-surface);
  font: inherit;
  text-align: start;
  cursor: pointer;
}
.card.selected {
  background: var(--md-sys-color-secondary-container);
}
.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.card-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  color: var(--md-sys-color-on-surface);
  font-size: var(--md-sys-typescale-body-small-font-size);
}
.players {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.card-platform {
  margin-inline-start: auto;
}
.card-skeleton {
  height: 64px;
}
</style>
