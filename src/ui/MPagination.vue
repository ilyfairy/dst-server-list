<script setup lang="ts">
/** 分页. v-model:page 从 1 开始. 给 itemCount 和 pageSize 算页数, 或者直接给 pageCount. pageSizes 非空时可以切换每页条数 */
import { computed } from "vue";
import MDropdown from "./MDropdown.vue";
import MIcon from "./MIcon.vue";
import SvgIcon from "./SvgIcon.vue";
import { t } from "@/i18n";

const props = defineProps<{
  pageCount?: number;
  itemCount?: number;
  pageSizes?: readonly number[];
  disabled?: boolean;
}>();
const page = defineModel<number>("page", { default: 1 });
const size = defineModel<number>("pageSize");
const emit = defineEmits<{ change: [page: number] }>();

const count = computed(() => Math.max(1, props.pageCount ?? Math.ceil((props.itemCount ?? 0) / (size.value ?? 10))));
const sizeOptions = computed(() =>
  (props.pageSizes ?? []).map(n => ({
    key: n,
    label: t("ui.perPage", n),
    icon: n === size.value ? "check" : undefined,
  })),
);

// 页码按钮: 首尾两页, 当前页前后各一页, 中间用省略号
const items = computed(() => {
  const n = count.value,
    p = page.value;
  const set = new Set([1, n, p - 1, p, p + 1].filter(x => x >= 1 && x <= n));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((x, i) => {
    if (i > 0 && x - sorted[i - 1]! > 1) out.push("gap");
    out.push(x);
  });
  return out;
});
function go(p: number) {
  const next = Math.min(count.value, Math.max(1, p));
  if (next === page.value) return;
  page.value = next;
  emit("change", next);
}
function onSize(n: number | null) {
  if (n == null) return;
  size.value = n;
  page.value = 1;
}
</script>

<template>
  <nav class="m-pagination" :aria-label="t('ui.pagination')">
    <span v-if="itemCount != null" class="total">{{ t("ui.total", itemCount) }}</span>
    <MDropdown v-if="sizeOptions.length" :options="sizeOptions" :disabled="disabled" @select="k => onSize(Number(k))">
      <button type="button" class="size" :disabled="disabled">
        {{ t("ui.perPage", size ?? 10) }}<MIcon name="arrow_drop_down" :size="18" />
      </button>
    </MDropdown>
    <!-- 上一页/下一页和页码一样用普通按钮: m3e 图标按钮每次点击都要建水波纹, 状态层等, 翻页多了内存涨得明显 -->
    <button
      type="button"
      class="num"
      :aria-label="t('ui.prevPage')"
      :data-tip="t('ui.prevPage')"
      :disabled="disabled || page <= 1"
      @click="go(page - 1)"
    >
      <SvgIcon name="chevron_left" />
    </button>
    <template v-for="(x, i) in items" :key="i">
      <span v-if="x === 'gap'" class="gap">…</span>
      <button
        v-else
        type="button"
        class="num"
        :class="{ current: x === page }"
        :disabled="disabled"
        :aria-current="x === page ? 'page' : undefined"
        @click="go(x)"
      >
        {{ x }}
      </button>
    </template>
    <button
      type="button"
      class="num"
      :aria-label="t('ui.nextPage')"
      :data-tip="t('ui.nextPage')"
      :disabled="disabled || page >= count"
      @click="go(page + 1)"
    >
      <SvgIcon name="chevron_right" />
    </button>
  </nav>
</template>

<style scoped>
.m-pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 4px;
  font-variant-numeric: tabular-nums;
}
.total {
  margin-inline-end: 8px;
  color: var(--md-sys-color-on-surface-variant);
}
.size {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 32px;
  margin-inline-end: 8px;
  padding: 0 6px 0 12px;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-small);
  background: none;
  color: var(--md-sys-color-on-surface-variant);
  font: 500 var(--md-sys-typescale-label-large-font-size) / 1 var(--md-ref-typeface-plain);
  cursor: pointer;
}
.size:hover:not(:disabled) {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
}
.gap {
  width: 24px;
  text-align: center;
  color: var(--md-sys-color-on-surface-variant);
}
.num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 32px;
  height: 32px;
  padding: 0 8px;
  border: 0;
  border-radius: var(--md-sys-shape-corner-full);
  background: transparent;
  color: var(--md-sys-color-on-surface-variant);
  font: 500 var(--md-sys-typescale-label-large-font-size) / 1 var(--md-ref-typeface-plain);
  cursor: pointer;
  transition:
    background-color var(--md-sys-motion-spring-fast-effects),
    border-radius var(--md-sys-motion-spring-fast-spatial);
}
.num:hover:not(:disabled) {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
}
.num.current {
  border-radius: var(--md-sys-shape-corner-medium);
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}
.num:disabled {
  cursor: default;
  opacity: 0.38;
}
</style>
