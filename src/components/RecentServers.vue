<script setup lang="ts">
/** 导航栏底部的最近浏览 */
import { ref } from "vue";
import { useRouter } from "vue-router";
import { MButton, MEmpty, MIcon, MIconButton, MPopover } from "@/ui";
import { clearRecent, recent, removeRecent } from "@/shared/recent";
import { t } from "@/i18n";

defineProps<{ compact?: boolean }>();
const show = ref(false);
const router = useRouter();

function open(rowId: string) {
  show.value = false;
  void router.push({ name: "server", params: { rowId } });
}
</script>

<template>
  <MPopover v-model:show="show" trigger="click" :placement="compact ? 'right-end' : 'top-start'" scrollable>
    <template #trigger>
      <MIconButton v-if="compact" icon="history" :label="t('nav.recent')" />
      <button v-else type="button" class="row-button" :aria-expanded="show">
        <MIcon name="history" :size="20" /><span>{{ t("nav.recent") }}</span>
      </button>
    </template>
    <div class="panel">
      <header class="head">
        <span class="title">{{ t("nav.recent") }}</span>
        <MButton v-if="recent.length" variant="text" size="xs" icon="delete_sweep" @click="clearRecent">
          {{ t("common.clearAll") }}
        </MButton>
      </header>
      <MEmpty v-if="recent.length === 0" :description="t('common.noData')" />
      <ul v-else class="list">
        <li v-for="item in recent" :key="item.RowId" class="item" @click="open(item.RowId)">
          <div class="text">
            <div class="name ellipsis">{{ item.Name }}</div>
            <div class="sub tabular">{{ item.Address }}:{{ item.Port }}</div>
          </div>
          <MIconButton
            icon="close"
            size="xs"
            :label="t('common.clear')"
            no-tooltip
            @click.stop="removeRecent(item.RowId)"
          />
        </li>
      </ul>
    </div>
  </MPopover>
</template>

<style scoped>
.panel {
  width: 320px;
  max-width: calc(100vw - 48px);
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 32px;
  margin-bottom: 8px;
}
.title {
  font: 400 var(--md-sys-typescale-title-large-font-size) / var(--md-sys-typescale-title-large-line-height)
    var(--md-ref-typeface-brand);
}
.list {
  margin: 0 -8px;
  padding: 0;
  list-style: none;
}
.item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 4px 6px 12px;
  border-radius: var(--md-sys-shape-corner-medium);
  cursor: pointer;
}
.item:hover {
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
}
.text {
  flex: 1;
  min-width: 0;
}
.name {
  font: 500 var(--md-sys-typescale-body-medium-font-size) / var(--md-sys-typescale-body-medium-line-height)
    var(--md-ref-typeface-plain);
}
.sub {
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-small-font-size);
}
</style>
