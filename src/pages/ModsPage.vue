<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { MButton, MDropdown, MEmpty, MIcon, MPagination, MProgress, MSegmented, MSkeleton } from "@/ui";
import LargeDialog from "@/components/LargeDialog.vue";
import SearchField from "@/components/SearchField.vue";
import AppFooter from "@/components/AppFooter.vue";
import ModCard from "@/components/mods/ModCard.vue";
import ModDetail from "@/components/mods/ModDetail.vue";
import type { ModType, ModsSortKey, WebModInfo, WebModInfoLite } from "@/api/types";
import { isAbort } from "@/api";
import { locale, t } from "@/i18n";
import { formatNumber } from "@/shared/format";
import {
  fetchModInfo,
  fetchMods,
  fetchModsDebounced,
  modSorts,
  mods,
  modsPageSize,
  modsToQuery,
  queryToMods,
} from "@/shared/mods";
import { sameQuery } from "@/shared/urlState";

const route = useRoute();
const router = useRouter();

// ===== 列表: 地址栏有条件就用地址栏的, 没有就保留上次的 (从别的页面切回来) =====
if (Object.keys(route.query).length) queryToMods(route.query);
const requestKey = computed(() => JSON.stringify([mods.text.trim(), mods.type, mods.sort, mods.page, locale.value]));
let lastKey = "";
function load() {
  if (requestKey.value === lastKey && mods.loaded && !mods.error) return;
  lastKey = requestKey.value;
  void fetchMods();
}
load();

let lastText = mods.text;
watch([() => mods.type, () => mods.sort, () => mods.text], () => {
  if (mods.page !== 1) mods.page = 1;
});
watch(requestKey, () => {
  lastKey = requestKey.value;
  // 打字时等一下再请求
  const typing = mods.text !== lastText;
  lastText = mods.text;
  fetchModsDebounced(typing ? 300 : 0);
});
watch(
  () => mods.page,
  () => window.scrollTo({ top: 0 }),
);

const urlQuery = computed(() => modsToQuery());
watch(urlQuery, q => {
  if (!sameQuery(q, route.query)) void router.replace({ query: q });
});
if (!sameQuery(urlQuery.value, route.query)) void router.replace({ query: urlQuery.value });
watch(
  () => route.query,
  q => {
    if ((route.name === "mods" || route.name === "mod") && !sameQuery(q, urlQuery.value)) queryToMods(q);
  },
);

const typeOptions = computed(() => [
  { label: t("mods.allTypes"), value: null },
  { label: t("mods.serverMod"), value: "Server" },
  { label: t("mods.clientMod"), value: "Client" },
]);
const sortOptions = computed(() =>
  modSorts.map(s => ({ key: s.key, label: t(`mods.sort.${s.key}`), icon: s.key === mods.sort ? "check" : undefined })),
);
const sortLabel = computed(() => t(`mods.sort.${mods.sort}`));
const summary = computed(() => t("mods.summary", formatNumber(mods.total)));

// ===== 详情: /mods/:id =====
const selectedId = computed(() => (route.name === "mod" ? Number(route.params.id) : null));
const detail = ref<WebModInfoLite | WebModInfo | null>(null);
const detailLoading = ref(false);
const notFound = ref(false);
const detailError = ref(false);
let controller: AbortController | null = null;

async function loadDetail(id: number) {
  controller?.abort();
  const c = (controller = new AbortController());
  detailLoading.value = true;
  notFound.value = false;
  detailError.value = false;
  // 先显示列表里的简版
  const row = mods.rows.find(m => m.WorkshopId === id);
  if (row) detail.value = row;
  else if (detail.value?.WorkshopId !== id) detail.value = null;
  try {
    const info = await fetchModInfo(id, c.signal);
    detail.value = info;
    notFound.value = info == null;
  } catch (e) {
    if (isAbort(e)) return;
    if (!detail.value) detailError.value = true;
  } finally {
    if (controller === c) detailLoading.value = false;
  }
}
watch(
  [selectedId, locale],
  ([id]) => {
    if (id != null && Number.isFinite(id)) void loadDetail(id);
    else {
      controller?.abort();
      detail.value = null;
    }
  },
  { immediate: true },
);

function select(mod: WebModInfoLite) {
  void router.push({ name: "mod", params: { id: mod.WorkshopId }, query: route.query });
}
function closeDetail() {
  void router.push({ name: "mods", query: route.query });
}
</script>

<template>
  <section class="pane list-pane">
    <div class="list-inner">
      <header class="page-head">
        <div>
          <h1>{{ t("mods.title") }}</h1>
          <p v-if="mods.loaded" class="tabular">{{ summary }}</p>
          <div v-else class="summary-skeleton"><MSkeleton text width="160px" /></div>
        </div>
        <div class="search-row">
          <SearchField v-model="mods.text" :placeholder="t('mods.searchPlaceholder')" />
        </div>
      </header>

      <div class="controls">
        <MSegmented
          :model-value="mods.type"
          :options="typeOptions"
          size="xs"
          @update:model-value="v => (mods.type = v as ModType | null)"
        />
        <MDropdown :options="sortOptions" @select="key => (mods.sort = key as ModsSortKey)">
          <button type="button" class="sort-button">
            <MIcon name="sort" :size="18" />{{ sortLabel }}<MIcon name="arrow_drop_down" :size="18" />
          </button>
        </MDropdown>
      </div>

      <div class="progress-slot">
        <MProgress v-if="mods.loading" indeterminate :height="3" />
      </div>

      <div v-if="!mods.loaded && mods.loading" class="grid">
        <MSkeleton v-for="i in 12" :key="i" height="112px" class="card-skeleton" />
      </div>
      <div v-else-if="mods.rows.length" class="grid" :class="{ busy: mods.loading }">
        <!-- 按位置复用卡片, 翻页只改内容 (缩略图在 ModCard 里按模组重建) -->
        <ModCard
          v-for="(m, i) in mods.rows"
          :key="i"
          :mod="m"
          :selected="m.WorkshopId === selectedId"
          @click="select(m)"
        />
      </div>
      <MEmpty v-else-if="mods.error" icon="cloud_off" :description="t('mods.loadError')">
        <MButton icon="refresh" @click="fetchMods()">{{ t("common.retry") }}</MButton>
      </MEmpty>
      <MEmpty v-else-if="mods.loaded" icon="extension_off" :description="t('mods.empty')" />

      <div v-if="mods.error && mods.rows.length" class="list-error">
        <MIcon name="cloud_off" :size="18" />{{ t("mods.loadError") }}
        <MButton variant="text" size="xs" icon="refresh" @click="fetchMods()">{{ t("common.retry") }}</MButton>
      </div>

      <footer v-if="mods.total > modsPageSize" class="pager">
        <MPagination v-model:page="mods.page" :item-count="mods.total" :page-size="modsPageSize" />
      </footer>
      <AppFooter />
    </div>
  </section>

  <LargeDialog :open="selectedId != null" :label="detail?.Name" @close="closeDetail">
    <ModDetail
      :mod="detail"
      :loading="detailLoading"
      :not-found="notFound"
      :error="detailError"
      @close="closeDetail"
      @retry="selectedId != null && loadDetail(selectedId)"
    />
  </LargeDialog>
</template>

<style scoped>
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  margin-bottom: 9px;
}
.sort-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 6px 0 10px;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-small);
  background: none;
  color: var(--md-sys-color-on-surface);
  font: 500 var(--md-sys-typescale-label-large-font-size) / 1 var(--md-ref-typeface-plain);
  cursor: pointer;
}
.sort-button:hover {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 8px;
}
.card-skeleton {
  border-radius: var(--md-sys-shape-corner-large);
}
@container (max-width: 640px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
