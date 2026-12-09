<script setup lang="ts">
/**
 * 服务器的世界设置: 每个世界的预设, 和按游戏里的分组列出的自定义选项.
 * 放在详情的 "世界设置" 标签里, 数据随详情接口一起返回; 第一次打开标签时才挂载, 这时才加载翻译表.
 * 有多个世界 (地上, 洞穴) 时依次全部列出.
 * 和游戏默认值不同的选项加粗强调, 鼠标移上去显示默认值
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
interface Group {
  label: string;
  rows: Row[];
}

/**
 * 一个世界的选项按翻译表分成两大类 (世界规则, 世界生成), 每类里再按游戏的分组排列.
 * 表里没有的 (模组加的选项) 放在最后的 "其他"
 */
function categoriesOf(world: WorldGen, tb: WorldGenTable) {
  const rest = new Map(Object.entries(world.Overrides));
  const locationDefaults = tb.locations[world.Location ?? ""] ?? {};
  const categories = new Map<string, { label: string; groups: Group[] }>();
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
    if (!rows.length) continue;
    let category = categories.get(group.category);
    if (!category) {
      category = { label: tb.categories[group.category] ?? group.category, groups: [] };
      categories.set(group.category, category);
    }
    category.groups.push({ label: group.label, rows });
  }
  const list = [...categories.values()];
  if (rest.size)
    list.push({
      label: t("common.other"),
      groups: [{ label: "", rows: [...rest].map(([key, value]) => ({ key, label: key, value })) }],
    });
  return list;
}

// 大厅数据里有几个世界就显示几个, 按原来的顺序. 第一个是主世界, 后面的从世界顺序不固定 (游戏用 pairs 遍历),
// 也不带分片编号, 所以只按顺序编号, 和 "世界层级" 里的 #编号 对不上
const view = computed(() => {
  const tb = table.value;
  if (!props.worlds?.length || !tb) return null;
  return props.worlds.map(world => ({
    world,
    title: [
      world.Location === "forest" || world.Location === "cave" ? t(`detail.${world.Location}`) : world.Location,
      world.SettingsName,
      // 世界生成预设和世界设置预设不同时都显示
      world.WorldgenName !== world.SettingsName ? world.WorldgenName : null,
    ]
      .filter(Boolean)
      .join(" · "),
    categories: categoriesOf(world, tb),
  }));
});
</script>

<template>
  <div v-if="pending || (worlds?.length && !view)" class="skeleton">
    <MSkeleton text :repeat="2" width="40%" />
    <MSkeleton v-for="i in 2" :key="i" height="160px" class="sk-group" />
  </div>
  <MEmpty v-else-if="!view" icon="public_off" :description="t('detail.noWorldSettings')" />
  <!-- 所有世界依次列出; 多个世界时标题前面加序号 -->
  <section v-for="(w, i) in view" v-else :key="i" class="world">
    <div class="world-head">
      <MIcon :name="w.world.Location === 'cave' ? 'landscape' : 'public'" :size="20" class="world-icon" />
      <span class="world-title">{{ view.length > 1 ? `${i + 1}. ${w.title}` : w.title }}</span>
    </div>
    <p v-if="w.world.SettingsDesc" class="world-desc">{{ w.world.SettingsDesc }}</p>

    <!-- 每个大类一块面板, 每个分组占一整行, 分组里的选项按等宽的多列排, 不会一块大一块小 -->
    <template v-for="cat in w.categories" :key="cat.label">
      <h3 class="section-title">{{ cat.label }}</h3>
      <div class="m3-group">
        <div v-for="g in cat.groups" :key="g.label" class="group">
          <div v-if="g.label" class="group-title">{{ g.label }}</div>
          <div class="rows">
            <div
              v-for="row in g.rows"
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
      </div>
    </template>
  </section>
</template>

<style scoped>
.skeleton {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.sk-group {
  border-radius: var(--md-sys-shape-corner-large);
}
/* 世界之间留大一点的间距, 用分隔线隔开 */
.world + .world {
  margin-top: 28px;
  padding-top: 20px;
  border-top: 1px solid var(--md-sys-color-outline-variant);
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
  font: 500 var(--md-sys-typescale-title-medium-font-size) / var(--md-sys-typescale-title-medium-line-height)
    var(--md-ref-typeface-brand);
}
.world-desc {
  margin: 4px 4px 0;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  white-space: pre-line;
}

.group {
  padding: 12px 20px 10px;
}
.group-title {
  margin-bottom: 4px;
  color: var(--md-sys-color-on-surface-variant);
  font: 500 var(--md-sys-typescale-label-large-font-size) / var(--md-sys-typescale-label-large-line-height)
    var(--md-ref-typeface-plain);
}
/* 选项等宽多列, 每列至少 220px; 每行底部一条细线, 像设置表 */
.rows {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
  column-gap: 32px;
}
.opt {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  min-height: 36px;
  border-bottom: 1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 50%, transparent);
  font-size: var(--md-sys-typescale-body-medium-font-size);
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
