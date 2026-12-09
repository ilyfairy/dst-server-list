<script setup lang="ts">
/**
 * 服务器详情. 宽屏时是列表右侧的面板, 窄屏时盖在列表上面, 手机上占满全屏.
 * 以前藏在右键菜单里的操作 (筛选角色, 标签, 模组等) 都放在每行的 ⋮ 菜单里
 */
import { computed, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { MButton, MDropdown, MEmpty, MIcon, MIconButton, MProgress, MSkeleton, MTag, message } from "@/ui";
import type { MDropdownOption } from "@/ui";
import CountryFlag from "@/components/CountryFlag.vue";
import PlatformIcon from "@/components/PlatformIcon.vue";
import HistoryChart from "./HistoryChart.vue";
import WorldSettings from "./WorldSettings.vue";
import DetailTabs, { type DetailTab } from "@/components/DetailTabs.vue";
import type { DstModInfo, DstPlayer, DstServerDetailed } from "@/api/types";
import { t, tGame } from "@/i18n";
import { useStickyColumns } from "@/shared/stickyColumns";
import {
  connectCode,
  isLegacyVersion,
  playerProfileUrl,
  seasonLabel,
  seasonProgress,
  steamGroupUrl,
  workshopUrl,
} from "@/shared/format";

const props = defineProps<{
  server: DstServerDetailed | null;
  /** 正在请求完整详情. 这时 server 可能只有列表里的基础信息 */
  loading?: boolean;
  notFound?: boolean;
  /** 没有列表数据时请求失败 */
  error?: boolean;
  latestVersion?: number | null;
  history?: { time: number; count: number }[] | null;
  historyLoading?: boolean;
  /** 搜索玩家时的关键字: 匹配的玩家排在前面并高亮 */
  playerKeyword?: string;
}>();
const emit = defineEmits<{
  close: [];
  refresh: [];
  filterTag: [tag: string];
  filterPrefab: [prefab: string];
  filterMod: [name: string];
}>();

const router = useRouter();
const s = computed(() => props.server);
const isMatch = (p: DstPlayer) => {
  const k = props.playerKeyword?.trim().toLowerCase();
  return !!k && !!p.Name?.toLowerCase().includes(k);
};
// 子标签: 玩家, 模组, 世界层级, 世界设置, 人数变化. 换了服务器回到玩家
const tab = ref("players");
const tabsRef = ref<InstanceType<typeof DetailTabs>>();

// 两栏宽屏时, 滚动时较短的一栏停住
const headRef = ref<HTMLElement>();
const sideRef = ref<HTMLElement>();
const mainRef = ref<HTMLElement>();
useStickyColumns(headRef, [sideRef, mainRef]);
watch(
  () => s.value?.RowId,
  (id, before) => {
    if (id === before) return;
    tab.value = "players";
    tabsRef.value?.reset();
  },
);
const tabs = computed<DetailTab[]>(() => [
  { key: "players", label: t("detail.players"), count: s.value?.Players?.length ?? s.value?.Connected ?? 0 },
  { key: "mods", label: t("detail.mods"), count: s.value?.ModsInfo?.length ?? (s.value?.IsMods ? undefined : 0) },
  { key: "shards", label: t("detail.shards"), count: worlds.value.length },
  { key: "worldSettings", label: t("detail.worldSettings") },
  { key: "history", label: t("detail.history") },
]);

const players = computed(() => {
  const list = s.value?.Players ?? [];
  return [...list.filter(isMatch), ...list.filter(p => !isMatch(p))];
});

/** 这一项还没从详情接口拿到 (列表里没有) */
const pending = (value: unknown) => props.loading && value === undefined;
/** 玩家骨架行数: 按在线人数, 最多 4 行 */
const playerSkeletons = computed(() => Math.min(4, Math.max(1, s.value?.Connected ?? 1)));
const legacy = computed(() => isLegacyVersion(s.value?.Version, props.latestVersion));

interface Badge {
  icon: string;
  text: string;
  tone?: "primary" | "error" | "warning";
}
const badges = computed<Badge[]>(() => {
  const v = s.value;
  if (!v) return [];
  const list: Badge[] = [];
  if (v.IsKleiOfficial) list.push({ icon: "verified", text: t("detail.official"), tone: "primary" });
  else
    list.push({
      icon: v.IsDedicated ? "dns" : "person",
      text: t(v.IsDedicated ? "detail.dedicated" : "detail.clientHosted"),
    });
  if (v.IsPvp) list.push({ icon: "swords", text: t("detail.pvp"), tone: "error" });
  if (v.IsPassword) list.push({ icon: "lock", text: t("detail.password") });
  if (v.Nat === 7) list.push({ icon: "lan", text: t("detail.privateNetwork") });
  if (v.IsServerPaused) list.push({ icon: "pause_circle", text: t("detail.paused") });
  if (v.IsFriendsOnly) list.push({ icon: "group", text: t("detail.friendsOnly"), tone: "warning" });
  if (v.IsAllowNewPlayers === false) list.push({ icon: "person_off", text: t("detail.noNewPlayers"), tone: "warning" });
  return list;
});

const worlds = computed(() => {
  const v = s.value;
  if (!v) return [];
  return [
    { id: "1", master: true, address: v.Address.IP, port: v.Port, steamId: v.SteamId ?? null },
    ...(v.Secondaries ?? []).map(w => ({
      id: w.Id,
      master: false,
      address: w.Address ?? v.Address.IP,
      port: w.Port,
      steamId: w.SteamId,
    })),
  ];
});

async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    message.success(done);
  } catch {
    message.error(text);
  }
}
function copyConnect() {
  if (s.value) void copy(connectCode(s.value), t("detail.connectCopied"));
}

function playerMenu(p: DstPlayer): MDropdownOption[] {
  const list: MDropdownOption[] = [];
  if (s.value && playerProfileUrl(s.value.Platform, p))
    list.push({ key: "profile", label: t("detail.playerProfile"), icon: "open_in_new" });
  if (p.Prefab) list.push({ key: "prefab", label: t("detail.filterPrefab"), icon: "filter_alt" });
  return list;
}
function onPlayerMenu(p: DstPlayer, key: string | number) {
  if (key === "profile" && s.value) window.open(playerProfileUrl(s.value.Platform, p), "_blank", "noopener");
  if (key === "prefab" && p.Prefab) emit("filterPrefab", p.Prefab);
}
const modMenu = computed<MDropdownOption[]>(() => [
  { key: "detail", label: t("detail.modDetail"), icon: "info" },
  { key: "workshop", label: t("detail.workshop"), icon: "open_in_new" },
  { key: "filter", label: t("detail.filterMod"), icon: "filter_alt" },
]);
function onModMenu(mod: DstModInfo, key: string | number) {
  if (key === "detail") void router.push({ name: "mod", params: { id: mod.Id } });
  if (key === "workshop") window.open(workshopUrl(mod), "_blank", "noopener");
  if (key === "filter") emit("filterMod", mod.Name);
}

/** 玩家颜色做头像底色; 名字首字 (按字素切, emoji 和中文不会被切坏) */
const initial = (name?: string) => (name ? ([...new Intl.Segmenter().segment(name)][0]?.segment ?? "?") : "?");
</script>

<template>
  <div class="detail">
    <header ref="headRef" class="head">
      <!-- 左上角是国旗和服务器名, 右边是刷新和关闭 -->
      <div class="head-bar">
        <template v-if="s">
          <CountryFlag :server="s" :size="24" class="head-flag" />
          <h2 class="title">{{ s.Name }}</h2>
        </template>
        <span v-else class="spacer" />
        <MIconButton icon="refresh" :label="t('common.refresh')" :disabled="loading" @click="emit('refresh')" />
        <MIconButton icon="close" :label="t('common.close')" @click="emit('close')" />
      </div>
      <template v-if="s">
        <div class="badges">
          <PlatformIcon :platform="s.Platform" label class="platform" />
          <MTag v-for="b in badges" :key="b.text" :icon="b.icon" :tone="b.tone ?? 'neutral'">{{ b.text }}</MTag>
          <a
            v-if="s.SteamClanId"
            class="group-link"
            :href="steamGroupUrl(s.SteamClanId)"
            target="_blank"
            rel="noopener"
          >
            <MTag icon="groups" tone="info">{{ t("detail.steamGroup") }}</MTag>
          </a>
        </div>
      </template>
      <MSkeleton v-else-if="!notFound && !error" text :repeat="2" class="head-skeleton" />
      <MProgress v-if="loading" indeterminate :height="3" class="head-progress" />
    </header>

    <!-- 左栏: 直连, 统计, 描述, 标签; 右栏子标签: 玩家, 模组, 世界层级, 世界设置, 人数变化. 窄时上下排列 -->
    <div v-if="s" class="body">
      <div ref="sideRef" class="side">
        <button type="button" class="connect" @click="copyConnect">
          <MIcon name="content_copy" :size="20" />
          <span class="address tabular">{{ s.Address.IP }}:{{ s.Port }}</span>
          <span class="connect-hint">{{ t("detail.copyConnect") }}</span>
        </button>

        <div class="stats">
          <div class="stat">
            <div class="stat-label"><MIcon name="group" :size="18" />{{ t("detail.players") }}</div>
            <div class="stat-value tabular" :class="{ full: (s.Connected ?? 0) >= (s.MaxConnections ?? Infinity) }">
              {{ s.Connected ?? 0 }}<span class="stat-of">/{{ s.MaxConnections ?? "?" }}</span>
            </div>
          </div>
          <div class="stat">
            <div class="stat-label">
              <MIcon name="calendar_month" :size="18" />{{ seasonLabel(s.Season, s.DaysInfo) }}
            </div>
            <div class="stat-value tabular">
              {{ s.DaysInfo ? t("detail.day", s.DaysInfo.Day) : t("common.unknown") }}
            </div>
            <template v-if="s.DaysInfo">
              <MProgress :percentage="seasonProgress(s.DaysInfo) * 100" :height="4" class="season-bar" />
              <div class="stat-sub tabular">
                {{
                  t(
                    "detail.seasonProgress",
                    tGame("season", s.Season),
                    s.DaysInfo.DaysElapsedInSeason + 1,
                    s.DaysInfo.TotalDaysSeason,
                  )
                }}
              </div>
            </template>
          </div>
          <div class="stat">
            <div class="stat-label"><MIcon name="sports_esports" :size="18" />{{ t("detail.mode") }}</div>
            <div class="stat-value small">{{ tGame("mode", s.Mode) }}</div>
            <div class="stat-sub">{{ tGame("intent", s.Intent) }}</div>
          </div>
          <div class="stat">
            <div class="stat-label"><MIcon name="deployed_code" :size="18" />{{ t("detail.version") }}</div>
            <div class="stat-value small tabular">{{ s.Version ?? t("common.unknown") }}</div>
            <div class="stat-sub">
              <MTag v-if="legacy" tone="error" size="s">{{ t("detail.legacy") }}</MTag>
              <MTag v-else-if="s.Version" tone="success" size="s">{{ t("detail.latest") }}</MTag>
            </div>
          </div>
        </div>

        <h3 class="section-title">{{ t("detail.description") }}</h3>
        <div class="m3-group">
          <div v-if="pending(s.Description)"><MSkeleton text :repeat="2" /></div>
          <p v-else class="description" :class="{ empty: !s.Description }">
            {{ s.Description || t("detail.noDescription") }}
          </p>
        </div>

        <template v-if="s.Tags?.length">
          <h3 class="section-title">
            {{ t("detail.tags") }}<span class="count tabular">{{ s.Tags.length }}</span>
          </h3>
          <div class="tags">
            <button
              v-for="tag in s.Tags"
              :key="tag"
              type="button"
              class="tag"
              :data-tip="t('detail.filterTag')"
              @click="emit('filterTag', tag)"
            >
              {{ tag }}
            </button>
          </div>
        </template>
      </div>

      <div ref="mainRef" class="main">
        <DetailTabs ref="tabsRef" v-model="tab" :tabs="tabs">
          <template #players>
            <div v-if="pending(s.Players)" class="cards">
              <div v-for="i in playerSkeletons" :key="i" class="row">
                <MSkeleton circle width="32px" height="32px" />
                <div class="row-text"><MSkeleton text :repeat="2" /></div>
              </div>
            </div>
            <div v-else-if="s.Players?.length" class="cards">
              <div v-for="p in players" :key="p.NetId" class="row" :class="{ matched: isMatch(p) }">
                <span class="avatar" :style="{ background: p.Color ? `#${p.Color}` : undefined }">{{
                  initial(p.Name)
                }}</span>
                <div class="row-text">
                  <div class="row-title ellipsis">{{ p.Name }}</div>
                  <div class="row-sub">{{ p.Prefab ? tGame("prefab", p.Prefab) : t("detail.notSelected") }}</div>
                </div>
                <MDropdown v-if="playerMenu(p).length" :options="playerMenu(p)" @select="key => onPlayerMenu(p, key)">
                  <MIconButton icon="more_vert" size="xs" :label="t('common.more')" no-tooltip />
                </MDropdown>
              </div>
            </div>

            <MEmpty
              v-if="!pending(s.Players) && !s.Players?.length"
              icon="person_off"
              :description="t('detail.noPlayers')"
            />
          </template>
          <template #mods>
            <div v-if="pending(s.ModsInfo)" class="cards">
              <div v-for="i in 3" :key="i" class="row">
                <MSkeleton width="20px" height="20px" />
                <div class="row-text"><MSkeleton text :repeat="2" /></div>
              </div>
            </div>
            <div v-else-if="s.ModsInfo?.length" class="cards">
              <div v-for="mod in s.ModsInfo" :key="mod.Id" class="row">
                <MIcon :name="mod.IsClientDownload ? 'download' : 'dns'" :size="20" class="row-icon" />
                <div class="row-text">
                  <div class="row-title ellipsis">{{ mod.Name }}</div>
                  <div class="row-sub tabular">{{ mod.CurrentVersion }}</div>
                </div>
                <MDropdown :options="modMenu" @select="key => onModMenu(mod, key)">
                  <MIconButton icon="more_vert" size="xs" :label="t('common.more')" no-tooltip />
                </MDropdown>
              </div>
            </div>
            <MEmpty v-else icon="extension_off" :description="t('detail.noMods')" />
          </template>
          <template #shards>
            <div class="cards">
              <div v-for="w in worlds" :key="w.id" class="row">
                <MIcon :name="w.master ? 'public' : 'landscape'" :size="20" class="row-icon" />
                <div class="row-text">
                  <div class="row-title">#{{ w.id }} · {{ t(w.master ? "detail.master" : "detail.secondary") }}</div>
                  <div class="row-sub tabular ellipsis">{{ w.address }}:{{ w.port }}</div>
                  <div v-if="w.steamId" class="row-sub tabular ellipsis">{{ w.steamId }}</div>
                </div>
              </div>
            </div>
          </template>
          <template #worldSettings>
            <WorldSettings :worlds="s.WorldGen" :loading="loading" />
          </template>
          <template #history>
            <div class="m3-group">
              <div class="chart-box m3-flush">
                <MSkeleton v-if="historyLoading" height="160px" />
                <HistoryChart v-else-if="history?.length" :points="history" :max="s.MaxConnections" :height="180" />
                <MEmpty v-else icon="monitoring" :description="t('detail.noHistory')" />
              </div>
            </div>
            <p class="history-hint">{{ t("detail.historyRange") }}</p>
          </template>
        </DetailTabs>
      </div>
    </div>

    <!-- 直接打开链接时列表里没有这个服务器, 等详情回来前整块显示骨架 -->
    <div v-else-if="loading" class="skeleton-body">
      <MSkeleton height="52px" class="sk-connect" />
      <div class="stats">
        <MSkeleton v-for="i in 4" :key="i" height="92px" class="sk-stat" />
      </div>
      <MSkeleton text :repeat="1" width="30%" class="sk-title" />
      <MSkeleton height="64px" class="sk-block" />
      <MSkeleton text :repeat="1" width="30%" class="sk-title" />
      <MSkeleton height="160px" class="sk-block" />
    </div>
    <MEmpty v-else-if="notFound" icon="search_off" :description="t('common.notFound')" size="l" class="not-found" />
    <MEmpty v-else-if="error" icon="cloud_off" :description="t('common.loadFailed')" size="l" class="not-found">
      <MButton icon="refresh" @click="emit('refresh')">{{ t("common.retry") }}</MButton>
    </MEmpty>
  </div>
</template>

<style scoped>
/* 上边距放在头部里面: 外层有上边距时, 粘性头部要先随内容滚动这段距离才贴住顶部 */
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
    grid-template-columns: 380px minmax(0, 1fr);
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
.head-skeleton {
  margin: 8px 0 4px;
}
.head-bar {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  min-height: 48px;
}
.head-flag {
  margin: 14px 8px 0 0;
}
.platform {
  color: var(--md-sys-color-on-surface-variant);
  font: 500 var(--md-sys-typescale-label-large-font-size) / 1 var(--md-ref-typeface-plain);
}
.spacer {
  flex: 1;
}
.title {
  flex: 1;
  min-width: 0;
  margin: 8px 8px 8px 0;
  font: 400 var(--md-sys-typescale-title-large-font-size) / var(--md-sys-typescale-title-large-line-height)
    var(--md-ref-typeface-brand);
  overflow-wrap: anywhere;
}
.badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.group-link {
  text-decoration: none;
}

.connect {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  height: 52px;
  margin-top: 8px;
  padding: 0 18px;
  border: 0;
  border-radius: var(--md-sys-shape-corner-large);
  background: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
  font: inherit;
  cursor: pointer;
  transition: border-radius var(--md-sys-motion-spring-fast-spatial);
}
.connect:hover {
  border-radius: var(--md-sys-shape-corner-extra-large);
  background: color-mix(in srgb, var(--md-sys-color-on-primary-container) 8%, var(--md-sys-color-primary-container));
}
.connect:active {
  border-radius: var(--md-sys-shape-corner-medium);
}
.address {
  font: 500 var(--md-sys-typescale-title-medium-font-size) / 1 var(--md-ref-typeface-mono);
}
.connect-hint {
  margin-inline-start: auto;
  font: 500 var(--md-sys-typescale-label-large-font-size) / 1 var(--md-ref-typeface-plain);
  opacity: 0.8;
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
  min-width: 0;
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
.stat-value.small {
  font-size: var(--md-sys-typescale-title-large-font-size);
  line-height: var(--md-sys-typescale-title-large-line-height);
}
.stat-of {
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-title-medium-font-size);
}
.stat-sub {
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-small-font-size);
}
.season-bar {
  margin: 6px 0 2px;
}

.description {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.description.empty {
  color: var(--md-sys-color-on-surface-variant);
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.tag {
  height: 28px;
  padding: 0 12px;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-small);
  background: none;
  color: var(--md-sys-color-on-surface-variant);
  font: 500 var(--md-sys-typescale-label-medium-font-size) / 1 var(--md-ref-typeface-plain);
  cursor: pointer;
}
.tag:hover {
  border-color: transparent;
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}

/* 玩家, 模组, 世界: 宽时多列卡片, 右栏不会只有窄窄一列 */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 6px;
}
.cards > .row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  min-height: 52px;
  padding: 6px 6px 6px 14px;
  border-radius: var(--md-sys-shape-corner-large);
  background: var(--m3-segment-bg);
}
.full {
  color: var(--md-sys-color-error);
}
/* 搜索命中的玩家: 底色带一点主色, 名字用主色 */
.cards > .row.matched {
  background: color-mix(in srgb, var(--md-sys-color-primary) 12%, var(--m3-segment-bg));
}
.row.matched .row-title {
  color: color-mix(in srgb, var(--md-sys-color-primary) 60%, var(--md-sys-color-on-surface));
}
.avatar {
  flex: none;
  /* 浅色的玩家颜色 (例如白色) 在浅色背景上也能看到边界 */
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.12);
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--md-sys-color-tertiary-container);
  color: rgb(0 0 0 / 0.72);
  font: 600 14px / 1 var(--md-ref-typeface-plain);
}
.row-icon {
  color: var(--md-sys-color-on-surface-variant);
}
.row-text {
  flex: 1;
  min-width: 0;
}
.row-title {
  font-weight: 500;
}
.row-sub {
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-small-font-size);
  line-height: var(--md-sys-typescale-body-small-line-height);
}
.history-hint {
  margin: 8px 4px 0;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-small-font-size);
}
.chart-box {
  padding: 12px 14px 8px;
}
.skeleton-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 8px;
}
.skeleton-body .stats {
  margin-top: 0;
}
.sk-connect,
.sk-stat,
.sk-block {
  border-radius: var(--md-sys-shape-corner-large);
}
.sk-title {
  margin: 14px 4px 2px;
}
.not-found {
  margin-top: 64px;
}
</style>
