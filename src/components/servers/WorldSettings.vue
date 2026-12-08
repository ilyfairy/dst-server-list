<script setup lang="ts">
/**
 * 服务器的世界设置: 每个世界的预设, 和按游戏里的分组列出的自定义选项.
 * 放在详情的 "世界" 标签里, 数据随详情接口一起返回; 第一次打开标签时才挂载, 这时才加载翻译表.
 * 和游戏默认值不同的选项用主色强调, 鼠标移上去显示默认值
 */
import { computed, shallowRef, watch } from "vue";
import { MEmpty, MIcon, MSkeleton } from "@/ui";
import type { WorldGen } from "@/api/types";
import { locale, t } from "@/i18n";
import { loadWorldGenTable, type WorldGenTable } from "@/i18n/worldgen";

/** worlds: 详情接口返回的世界设置, undefined 表示详情还没回来 */
const props = defineProps<{ worlds?: WorldGen[] | null; loading?: boolean }>();

const table = shallowRef<WorldGenTable | null>(null);
const pending = computed(() => props.loading && props.worlds === undefined);

// 翻译表跟着界面语言; 加载失败时用空表, 选项显示原始 key
watch(
  locale,
  async value => {
    table.value = await loadWorldGenTable(value).catch(() => ({
      categories: {},
      groups: [],
      locations: {},
      values: {},
    }));
  },
  { immediate: true },
);

interface Row {
  key: string;
  label: string;
  value: string;
  /** 和默认值不同时是默认值的显示名 */
  changedFrom?: string;
}

/** 一个世界的选项按翻译表的分组排列, 表里没有的 (模组加的选项) 放在最后的 "其他" */
function sectionsOf(world: WorldGen, tb: WorldGenTable) {
  const rest = new Map(Object.entries(world.Overrides));
  const locationDefaults = tb.locations[world.Location ?? ""] ?? {};
  const sections: { label: string; rows: Row[] }[] = [];
  for (const group of tb.groups) {
    const rows: Row[] = [];
    for (const option of group.options) {
      const value = rest.get(option.key);
      if (value === undefined) continue;
      rest.delete(option.key);
      const names = option.values ? tb.values[option.values] : undefined;
      const name = (v: string) => names?.[v] ?? v;
      const defaultValue = locationDefaults[option.key] ?? option.default;
      rows.push({
        key: option.key,
        label: option.label,
        value: name(value),
        changedFrom: value === defaultValue ? undefined : name(defaultValue),
      });
    }
    // 世界设置和世界生成都有 "全局" "资源" 等同名分组, 标题带上大类
    if (rows.length)
      sections.push({ label: `${tb.categories[group.category] ?? group.category} · ${group.label}`, rows });
  }
  if (rest.size)
    sections.push({ label: t("common.other"), rows: [...rest].map(([key, value]) => ({ key, label: key, value })) });
  return sections;
}

/** 设置完全相同的世界合成一组 (多层世界的服务器常有几十个一样的世界), 标题后面显示数量 */
function groupSame(list: WorldGen[]) {
  const groups = new Map<string, { world: WorldGen; count: number }>();
  for (const world of list) {
    const overrides = Object.entries(world.Overrides).sort(([a], [b]) => a.localeCompare(b));
    const key = JSON.stringify([world.Location, world.SettingsName, world.WorldgenName, world.SettingsDesc, overrides]);
    const group = groups.get(key);
    if (group) group.count++;
    else groups.set(key, { world, count: 1 });
  }
  return [...groups.values()];
}

const view = computed(() => {
  const tb = table.value;
  if (!props.worlds?.length || !tb) return null;
  return groupSame(props.worlds).map(({ world, count }) => ({
    world,
    count,
    title: [
      world.Location === "forest" || world.Location === "cave" ? t(`detail.${world.Location}`) : world.Location,
      world.SettingsName,
      // 世界生成预设和世界设置预设不同时都显示
      world.WorldgenName !== world.SettingsName ? world.WorldgenName : null,
    ]
      .filter(Boolean)
      .join(" · "),
    sections: sectionsOf(world, tb),
  }));
});
</script>

<template>
  <h3 class="section-title">{{ t("detail.worldSettings") }}</h3>
  <div v-if="pending || (worlds?.length && !view)" class="groups">
    <MSkeleton v-for="i in 3" :key="i" height="120px" class="sk-group" />
  </div>
  <MEmpty v-else-if="!view" icon="public_off" :description="t('detail.noWorldSettings')" />
  <template v-else>
    <section v-for="(w, i) in view" :key="i" class="world">
      <div class="world-head">
        <MIcon :name="w.world.Location === 'cave' ? 'landscape' : 'public'" :size="20" class="world-icon" />
        <span class="world-title">{{ w.title }}</span>
        <span v-if="w.count > 1" class="world-count tabular">×{{ w.count }}</span>
      </div>
      <p v-if="w.world.SettingsDesc" class="world-desc">{{ w.world.SettingsDesc }}</p>
      <div class="groups">
        <div v-for="sec in w.sections" :key="sec.label" class="group">
          <div class="group-title">{{ sec.label }}</div>
          <div
            v-for="row in sec.rows"
            :key="row.key"
            class="opt"
            :class="{ changed: row.changedFrom != null }"
            :data-tip="row.changedFrom != null ? t('detail.defaultValue', row.changedFrom) : undefined"
          >
            <span class="opt-label ellipsis">{{ row.label }}</span>
            <span class="opt-value">{{ row.value }}</span>
          </div>
        </div>
      </div>
    </section>
  </template>
</template>

<style scoped>
.world + .world {
  margin-top: 16px;
}
.world-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 4px;
}
.world-icon {
  color: var(--md-sys-color-on-surface-variant);
}
.world-title {
  font-weight: 500;
}
.world-count {
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-small-font-size);
}
.world-desc {
  margin: 4px 4px 0;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-small-font-size);
  line-height: var(--md-sys-typescale-body-small-line-height);
  white-space: pre-line;
}
/* 和玩家/模组卡片一样: 宽时多列, 每个分组一张卡片 */
.groups {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  align-items: start;
  gap: 6px;
  margin-top: 8px;
}
.sk-group {
  border-radius: var(--md-sys-shape-corner-large);
}
.group {
  min-width: 0;
  padding: 10px 14px;
  border-radius: var(--md-sys-shape-corner-large);
  background: var(--m3-segment-bg);
}
.group-title {
  margin-bottom: 4px;
  color: var(--md-sys-color-on-surface-variant);
  font: 500 var(--md-sys-typescale-label-medium-font-size) / var(--md-sys-typescale-label-medium-line-height)
    var(--md-ref-typeface-plain);
}
.opt {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 2px 0;
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
}
.opt-label {
  flex: 1;
  min-width: 0;
}
.opt-value {
  flex: none;
  max-width: 50%;
  color: var(--md-sys-color-outline);
  text-align: end;
  overflow-wrap: anywhere;
}
/* 不只靠颜色区分: 有的主题主色接近灰色 */
.opt.changed .opt-value {
  color: color-mix(in srgb, var(--md-sys-color-primary) 70%, var(--md-sys-color-on-surface));
  font-weight: 600;
}
</style>
