<script setup lang="ts">
/**
 * 模组的配置项. 每项可以切换选项看说明, 默认值有标记; 只是预览, 不保存.
 * 类型是 Title 的项是分组标题
 */
import { computed, ref, watch } from "vue";
import { MButton, MSelect } from "@/ui";
import type { ModConfigurationOption } from "@/api/types";
import { t } from "@/i18n";

const props = defineProps<{ options: readonly ModConfigurationOption[] }>();

/** 选项的值可能是数字, 布尔, 字符串, 统一用 JSON 文本当作下拉框的值 */
const key = (v: unknown) => JSON.stringify(v ?? null);

interface Row {
  kind: "title" | "option";
  name: string;
  label: string;
  hover: string | null;
  defaultKey: string;
  choices: { label: string; value: string; description?: string }[];
}

const rows = computed<Row[]>(() =>
  props.options
    .filter(o => o.Type === "Title" || (o.Type === "Option" && o.Options?.length))
    .map(o => {
      const label = o.Label || o.Title || o.Name;
      if (o.Type === "Title") return { kind: "title", name: o.Name, label, hover: null, defaultKey: "", choices: [] };
      const defaultKey = key(o.Default);
      return {
        kind: "option",
        name: o.Name,
        label,
        hover: o.Hover || null,
        defaultKey,
        choices: (o.Options ?? []).map(c => ({
          label: `${c.Description ?? key(c.Data)}${key(c.Data) === defaultKey ? ` (${t("mods.default")})` : ""}`,
          value: key(c.Data),
          description: c.Hover || undefined,
        })),
      };
    }),
);

const values = ref<Record<string, string>>({});
function reset() {
  values.value = Object.fromEntries(rows.value.filter(r => r.kind === "option").map(r => [r.name, r.defaultKey]));
}
watch(rows, reset, { immediate: true });
const changed = computed(() => rows.value.some(r => r.kind === "option" && values.value[r.name] !== r.defaultKey));
/** 当前选中项的说明 */
const choiceHover = (r: Row) => r.choices.find(c => c.value === values.value[r.name])?.description;
</script>

<template>
  <div class="config">
    <div class="config-head">
      <span class="hint">{{ t("mods.configHint") }}</span>
      <MButton v-if="changed" variant="text" size="xs" icon="restart_alt" @click="reset">{{
        t("mods.resetConfig")
      }}</MButton>
    </div>
    <div class="m3-group">
      <template v-for="r in rows" :key="r.name + r.kind">
        <div v-if="r.kind === 'title'" class="title m3-bare">{{ r.label }}</div>
        <div v-else class="row m3-flush" :class="{ modified: values[r.name] !== r.defaultKey }">
          <div class="text">
            <div class="label">{{ r.label }}</div>
            <div v-if="choiceHover(r) || r.hover" class="hover">{{ choiceHover(r) || r.hover }}</div>
          </div>
          <MSelect v-model="values[r.name]" :options="r.choices" :aria-label="r.label" class="select" />
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.config-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 32px;
  margin: -4px 4px 6px;
}
.hint {
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-small-font-size);
}
.title {
  padding: 14px 6px 4px;
  color: var(--md-sys-color-primary);
  font: 500 var(--md-sys-typescale-label-large-font-size) / var(--md-sys-typescale-label-large-line-height)
    var(--md-ref-typeface-plain);
}
.row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  padding: 8px 10px 8px 14px;
}
.row.modified .label::after {
  content: " •";
  color: var(--md-sys-color-primary);
}
.text {
  flex: 1;
  min-width: 0;
}
.label {
  font-weight: 500;
  overflow-wrap: anywhere;
}
.hover {
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-small-font-size);
  line-height: var(--md-sys-typescale-body-small-line-height);
  overflow-wrap: anywhere;
}
.select {
  flex: none;
  width: 176px;
}
</style>
