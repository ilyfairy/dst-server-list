<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from "vue";
import { useRoute, useRouter, type LocationQuery } from "vue-router";
import { MButton, MEmpty, MIcon, MIconButton, MPagination, MProgress, MSegmented, MSkeleton, message } from "@/ui";
import FilterBar from "@/components/filters/FilterBar.vue";
import ServerTable from "@/components/servers/ServerTable.vue";
import ServerDetail from "@/components/servers/ServerDetail.vue";
import LargeDialog from "@/components/LargeDialog.vue";
import SearchField from "@/components/SearchField.vue";
import AppFooter from "@/components/AppFooter.vue";
import type { DstServerDetailed } from "@/api/types";
import { t, tGame } from "@/i18n";
import { filter, toQuery } from "@/shared/filter";
import { filterToQuery, queryToFilter, sameQuery } from "@/shared/urlState";
import { fetchDetail, fetchHistory, fetchList, fetchListDebounced, isAbort, list } from "@/shared/serverList";
import { formatNumber, timeAgo } from "@/shared/format";
import { addRecent } from "@/shared/recent";
import { filterOptions, loadFilterOptions } from "@/shared/filterOptions";

const route = useRoute();
const router = useRouter();

// ===== 列表 =====
// 筛选, 排序, 每页条数变了回到第一页 (从地址栏恢复的除外, 保留链接里的页码); 只有翻页不用
const filterKey = computed(() => JSON.stringify([toQuery(filter), list.sort, list.pageSize]));
const pageKey = computed(() => list.page);
// 输入框里的文字: 打字时等一下再请求, 其他改动立即请求
const textKey = computed(() => JSON.stringify([filter.keyword, filter.mods, filter.description]));
let lastText = textKey.value;
let fromUrl = false;

// ===== 地址栏: 筛选条件写进查询参数, 刷新和分享链接都能还原 =====
const urlQuery = computed(() => filterToQuery(filter, list));
function applyQuery(q: LocationQuery) {
  const state = queryToFilter(q);
  const before = filterKey.value;
  Object.assign(filter, state.filter);
  Object.assign(list, state.list);
  fromUrl = JSON.stringify([toQuery(filter), list.sort, list.pageSize]) !== before;
}
// 地址栏有条件就用地址栏的 (打开分享的链接); 没有时保留当前条件并写回地址栏 (从别的页面切回来)
if (Object.keys(route.query).length) applyQuery(route.query);
else if (!sameQuery(urlQuery.value, route.query)) void router.replace({ query: urlQuery.value });
void fetchList();
fromUrl = false;
lastText = textKey.value;
// 监听放在初始条件读完之后, 否则读地址栏本身会算一次变化, 多发一个请求
watch([filterKey, pageKey], ([f], [oldF]) => {
  const filterChanged = f !== oldF;
  if (filterChanged && !fromUrl && list.page !== 1) list.page = 1; // 页码变化会再触发一次, 两次合并成一个请求
  fromUrl = false;
  const typing = textKey.value !== lastText;
  lastText = textKey.value;
  fetchListDebounced(typing ? 300 : 0);
});
// 改筛选时只替换当前地址, 不产生一堆浏览器历史记录
watch(urlQuery, q => {
  if (!sameQuery(q, route.query)) void router.replace({ query: q });
});
// 浏览器前进后退
watch(
  () => route.query,
  q => {
    if (!sameQuery(q, urlQuery.value)) applyQuery(q);
  },
);
// 翻页后直接回到列表顶部 (不用平滑滚动: 内容已经换了, 滚动过程没意义, 还要重绘整页)
watch(
  () => list.page,
  () => window.scrollTo({ top: 0 }),
);

const playerKeyword = computed(() => (filter.searchPlayer ? filter.keyword.trim() : ""));
const searchModes = computed(() => [
  { label: t("servers.byServer"), value: false },
  { label: t("servers.byPlayer"), value: true },
]);
const summary = computed(() => t("servers.summary", formatNumber(list.serverCount), formatNumber(list.playerCount)));
// "x 秒前更新" 每 5 秒刷新一次
const now = ref(Date.now());
const clock = window.setInterval(() => (now.value = Date.now()), 5000);
onUnmounted(() => window.clearInterval(clock));
const updated = computed(() => t("servers.updated", timeAgo((now.value - list.updatedAt) / 1000)));

// 标签和角色的选项: 后台加载一次, 按使用次数排序
loadFilterOptions();
const tagOptions = computed(() =>
  filterOptions.tags.map(v => ({ value: v.name, label: v.name, extra: formatNumber(v.count) })),
);
const prefabOptions = computed(() =>
  filterOptions.prefabs.map(v => ({ value: v.name, label: tGame("prefab", v.name), extra: formatNumber(v.count) })),
);

// ===== 详情: 地址是 /server/:rowId, 可以直接分享 =====
const selectedId = computed(() => (route.name === "server" ? String(route.params.rowId) : null));

const detail = ref<DstServerDetailed | null>(null);
const detailLoading = ref(false);
const notFound = ref(false);
const detailError = ref(false);
const historyPoints = ref<{ time: number; count: number }[] | null>(null);
const historyLoading = ref(false);
let detailController: AbortController | null = null;
let historyController: AbortController | null = null;

/**
 * 打开详情: 先显示列表里的数据 (可能不是最新), 同时请求最新详情和人数记录.
 * 切到另一个服务器时取消还没回来的请求
 */
async function loadDetail(rowId: string, refresh = false) {
  detailController?.abort();
  const controller = (detailController = new AbortController());
  detailLoading.value = true;
  notFound.value = false;
  detailError.value = false;
  if (!refresh) {
    const row = list.rows.find(s => s.RowId === rowId);
    detail.value = row ? { ...row } : null;
    void loadHistory(rowId);
  }
  try {
    // 点刷新时让后端立即向大厅重新获取
    const server = await fetchDetail(rowId, refresh, controller.signal);
    detail.value = server;
    notFound.value = server == null;
    if (server) {
      addRecent(server);
      // 列表里同一行也换成最新数据
      const index = list.rows.findIndex(s => s.RowId === rowId);
      if (index >= 0) list.rows[index] = server;
    }
  } catch (e) {
    if (isAbort(e)) return;
    // 有列表里的数据时照样显示, 只提示刷新失败; 没有数据时详情里显示重试
    if (detail.value) message.error(t("common.loadFailed"));
    else detailError.value = true;
  } finally {
    if (detailController === controller) detailLoading.value = false;
  }
}

async function loadHistory(rowId: string) {
  historyController?.abort();
  const controller = (historyController = new AbortController());
  historyPoints.value = null;
  historyLoading.value = true;
  try {
    historyPoints.value = await fetchHistory(rowId, controller.signal);
  } catch (e) {
    if (!isAbort(e)) historyPoints.value = [];
  } finally {
    if (historyController === controller) historyLoading.value = false;
  }
}
/** 人数图最后补上现在的人数 (历史记录有间隔, 最新的一段还没记进去) */
const history = computed(() => {
  const points = historyPoints.value;
  if (!points || points.length === 0 || !detail.value) return points;
  return [...points, { time: Date.now(), count: detail.value.Connected ?? 0 }];
});
function closeAll() {
  detailController?.abort();
  historyController?.abort();
  detail.value = null;
  historyPoints.value = null;
}
watch(selectedId, id => (id ? void loadDetail(id) : closeAll()), { immediate: true });

function select(server: DstServerDetailed) {
  void router.push({ name: "server", params: { rowId: server.RowId }, query: route.query });
}
function closeDetail() {
  void router.push({ name: "servers", query: route.query });
}
/** 从详情里筛选 (标签, 角色, 模组): 关掉详情, 回到筛选后的列表 */
function applyFromDetail(fn: () => void) {
  fn();
  closeDetail();
}
</script>

<template>
  <section class="pane list-pane">
    <div class="list-inner">
      <header class="page-head">
        <div>
          <h1>{{ t("servers.title") }}</h1>
          <p v-if="list.serverCount" class="tabular">{{ summary }} · {{ updated }}</p>
          <div v-else class="summary-skeleton"><MSkeleton text width="260px" /></div>
        </div>
        <div class="search-row">
          <SearchField
            v-model="filter.keyword"
            :placeholder="filter.searchPlayer ? t('servers.searchPlayer') : t('servers.searchServer')"
          />
          <MSegmented v-model="filter.searchPlayer" :options="searchModes" size="xs" />
        </div>
      </header>

      <FilterBar :tags="tagOptions" :prefabs="prefabOptions" class="filters" />

      <!-- 请求时列表保留旧数据并变淡, 上方显示进度条; 占好高度, 出现时页面不跳动 -->
      <div class="progress-slot">
        <MProgress v-if="list.loading" indeterminate :height="3" />
      </div>
      <ServerTable
        v-model:sort="list.sort"
        :class="{ busy: list.loading && list.rows.length > 0 }"
        :player-keyword="playerKeyword"
        :rows="list.rows"
        :selected="selectedId"
        :loading="list.loading"
        :error="!!list.error"
        @select="select"
      />

      <!-- 列表请求失败: 没有旧数据时整块显示, 有旧数据时保留旧数据并在上面提示 -->
      <MEmpty v-if="list.error && list.rows.length === 0" icon="cloud_off" :description="t('servers.loadError')">
        <MButton icon="refresh" @click="fetchList()">{{ t("common.retry") }}</MButton>
      </MEmpty>
      <div v-else-if="list.error" class="list-error">
        <MIcon name="cloud_off" :size="18" />{{ t("servers.loadError") }}
        <MButton variant="text" size="xs" icon="refresh" @click="fetchList()">{{ t("common.retry") }}</MButton>
      </div>

      <footer v-if="list.total > 0" class="pager">
        <MPagination
          v-model:page="list.page"
          v-model:page-size="list.pageSize"
          :item-count="list.total"
          :page-sizes="[20, 50, 100]"
        />
      </footer>
      <AppFooter />
    </div>
  </section>

  <LargeDialog :open="!!selectedId" :label="detail?.Name" @close="closeDetail">
    <ServerDetail
      :server="detail"
      :loading="detailLoading"
      :not-found="notFound"
      :error="detailError"
      :latest-version="list.latestVersion"
      :history="history"
      :history-loading="historyLoading"
      :player-keyword="playerKeyword"
      @close="closeDetail"
      @refresh="selectedId && loadDetail(selectedId, true)"
      @filter-tag="tag => applyFromDetail(() => (filter.tags = [tag]))"
      @filter-prefab="prefab => applyFromDetail(() => (filter.prefab = [prefab]))"
      @filter-mod="name => applyFromDetail(() => (filter.mods = name))"
    />
  </LargeDialog>
</template>

<style scoped>
.filters {
  margin-bottom: 9px;
}
@container (max-width: 640px) {
  .filters {
    flex-wrap: nowrap;
    overflow-x: auto;
    margin-inline: -12px;
    padding-inline: 12px;
    scrollbar-width: none;
  }
}
</style>
