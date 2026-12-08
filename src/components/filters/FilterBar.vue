<script setup lang="ts">
/** 服务器列表的筛选条: 每个条件一个 chip, 直接读写 shared/filter 里的 filter */
import { computed } from "vue";
import { MButton, MNumberField, MSegmented, MTextField } from "@/ui";
import FilterChip from "./FilterChip.vue";
import OptionList, { type Option } from "./OptionList.vue";
import { t, tGame } from "@/i18n";
import {
  OTHER,
  activeFilterCount,
  filter,
  intentOptions,
  modeOptions,
  platformOptions,
  resetFilter,
  seasonOptions,
  toggleKeys,
  type ToggleKey,
  type TriState,
} from "@/shared/filter";

const props = defineProps<{ tags: Option[]; prefabs: Option[] }>();

const withOther = (list: Option[]) => [...list, { value: OTHER, label: t("common.other") }];
const seasons = computed(() => withOther(seasonOptions.map(v => ({ value: v, label: tGame("season", v) }))));
const platforms = computed(() => withOther(platformOptions.map(v => ({ value: v, label: v }))));
const modes = computed(() => withOther(modeOptions.map(v => ({ value: v, label: tGame("mode", v) }))));
const intents = computed(() => withOther(intentOptions.map(v => ({ value: v, label: tGame("intent", v) }))));

/** 选中值的显示文字, 太多时只显示前两个 */
function listText(values: readonly string[], options: readonly Option[]) {
  // 按选项的顺序显示, 不按点选的先后
  const known = options.filter(o => values.includes(o.value)).map(o => o.label);
  const labels = [...known, ...values.filter(v => !options.some(o => o.value === v))];
  return labels.length <= 2 ? labels.join(", ") : `${labels.slice(0, 2).join(", ")} +${labels.length - 2}`;
}

const daysText = computed(() => {
  const { daysMin: min, daysMax: max } = filter;
  if (min != null && max != null) return t("filter.daysRange", Math.min(min, max), Math.max(min, max));
  if (min != null) return t("filter.daysMin", min);
  if (max != null) return t("filter.daysMax", max);
  return "";
});
const dayPresets: { label: string; min: number | null; max: number | null }[] = [
  { label: "≤ 10", min: null, max: 10 },
  { label: "10 - 50", min: 10, max: 50 },
  { label: "50 - 100", min: 50, max: 100 },
  { label: "100 - 500", min: 100, max: 500 },
  { label: "≥ 500", min: 500, max: null },
];

const toggleCount = computed(() => toggleKeys.filter(k => filter[k] != null).length);
const triOptions = computed(() => [
  { label: t("common.any"), value: null },
  { label: t("common.yes"), value: true },
  { label: t("common.no"), value: false },
]);
const toggles = computed(() => toggleKeys.map(key => ({ key, label: t(`filter.${key}`) })));
function setToggle(key: ToggleKey, value: unknown) {
  filter[key] = value as TriState;
}
function clearToggles() {
  for (const k of toggleKeys) filter[k] = null;
}

const anyActive = computed(() => activeFilterCount(filter) > 0);
</script>

<template>
  <div class="filter-bar">
    <FilterChip
      :label="t('filter.season')"
      :active="filter.season.length > 0"
      :value="listText(filter.season, seasons)"
      @clear="filter.season = []"
    >
      <OptionList v-model="filter.season" :options="seasons" />
    </FilterChip>

    <FilterChip
      :label="t('filter.days')"
      :active="daysText !== ''"
      :value="daysText"
      :width="280"
      @clear="filter.daysMin = filter.daysMax = null"
    >
      <div class="days">
        <MNumberField v-model="filter.daysMin" :label="t('filter.minDays')" :min="0" :show-buttons="false" clearable />
        <span class="dash">–</span>
        <MNumberField v-model="filter.daysMax" :label="t('filter.maxDays')" :min="0" :show-buttons="false" clearable />
      </div>
      <div class="presets">
        <button
          v-for="p in dayPresets"
          :key="p.label"
          type="button"
          class="preset"
          :class="{ on: filter.daysMin === p.min && filter.daysMax === p.max }"
          @click="((filter.daysMin = p.min), (filter.daysMax = p.max))"
        >
          {{ p.label }}
        </button>
      </div>
    </FilterChip>

    <FilterChip
      :label="t('filter.mode')"
      :active="filter.mode.length > 0"
      :value="listText(filter.mode, modes)"
      @clear="filter.mode = []"
    >
      <OptionList v-model="filter.mode" :options="modes" />
    </FilterChip>

    <FilterChip
      :label="t('filter.intent')"
      :active="filter.intent.length > 0"
      :value="listText(filter.intent, intents)"
      @clear="filter.intent = []"
    >
      <OptionList v-model="filter.intent" :options="intents" />
    </FilterChip>

    <FilterChip
      :label="t('filter.platform')"
      :active="filter.platform.length > 0"
      :value="listText(filter.platform, platforms)"
      @clear="filter.platform = []"
    >
      <OptionList v-model="filter.platform" :options="platforms" />
    </FilterChip>

    <FilterChip
      :label="t('filter.tags')"
      :active="filter.tags.length > 0"
      :value="listText(filter.tags, props.tags)"
      :width="260"
      @clear="filter.tags = []"
    >
      <OptionList v-model="filter.tags" :options="props.tags" searchable />
    </FilterChip>

    <FilterChip
      :label="t('filter.prefab')"
      :active="filter.prefab.length > 0"
      :value="listText(filter.prefab, props.prefabs)"
      :width="260"
      @clear="filter.prefab = []"
    >
      <OptionList v-model="filter.prefab" :options="props.prefabs" searchable />
    </FilterChip>

    <FilterChip
      :label="t('filter.mods')"
      :active="filter.mods.trim() !== ''"
      :value="filter.mods"
      :width="280"
      @clear="filter.mods = ''"
    >
      <MTextField
        v-model="filter.mods"
        :placeholder="t('filter.modsPlaceholder')"
        icon="extension"
        clearable
        autofocus
      />
    </FilterChip>

    <FilterChip
      :label="t('filter.description')"
      :active="filter.description.trim() !== ''"
      :value="filter.description"
      :width="280"
      @clear="filter.description = ''"
    >
      <MTextField
        v-model="filter.description"
        :placeholder="t('filter.descriptionPlaceholder')"
        icon="notes"
        clearable
        autofocus
      />
    </FilterChip>

    <FilterChip
      :label="t('filter.more')"
      icon="tune"
      :active="toggleCount > 0"
      :value="String(toggleCount)"
      :width="340"
      @clear="clearToggles"
    >
      <div class="toggles">
        <div v-for="item in toggles" :key="item.key" class="toggle-row">
          <span class="toggle-label">{{ item.label }}</span>
          <MSegmented
            :model-value="filter[item.key]"
            :options="triOptions"
            size="xs"
            @update:model-value="v => setToggle(item.key, v)"
          />
        </div>
      </div>
    </FilterChip>

    <MButton v-if="anyActive" variant="text" size="xs" icon="filter_alt_off" class="clear-all" @click="resetFilter">
      {{ t("common.clearAll") }}
    </MButton>
  </div>
</template>

<style scoped>
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
/* 手机上筛选条横向滚动, chip 不能被压窄 */
.filter-bar > * {
  flex: none;
}
.days {
  display: flex;
  align-items: center;
  gap: 8px;
}
.days > :not(.dash) {
  flex: 1;
  min-width: 0;
}
.dash {
  color: var(--md-sys-color-on-surface-variant);
}
.presets {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.preset {
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-full);
  background: none;
  color: var(--md-sys-color-on-surface-variant);
  font: 500 var(--md-sys-typescale-label-medium-font-size) / 1 var(--md-ref-typeface-plain);
  cursor: pointer;
}
.preset:hover {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
}
.preset.on {
  border-color: transparent;
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}
.toggles {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 36px;
}
.toggle-label {
  min-width: 0;
}
.clear-all {
  margin-inline-start: 4px;
}
</style>
