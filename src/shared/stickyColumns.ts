/**
 * 详情弹窗的左右两栏: 滚动时较短的一栏停住, 不会滚出一片空白.
 * 两栏都是 position: sticky, 这里按高度算出每栏的 top (写到 CSS 变量 --sticky-top):
 * - 栏比可视区域矮: 停在粘性头部下面, 不跟着滚
 * - 栏比可视区域高: 先跟着滚, 滚到底部对齐可视区域底部后停住
 * 最高的那栏撑开整个网格, 本来就是正常滚动
 */
import { onBeforeUnmount, watch, type Ref } from "vue";

/** 栏停在底部时和可视区域底边的距离 */
const BOTTOM_GAP = 24;

/** 往上找滚动容器, 可以穿过 Shadow DOM (对话框的滚动区域在组件内部) */
function scrollParent(el: Element): HTMLElement | null {
  let node: Element | null = el;
  while (node) {
    const next: Element | null =
      node.assignedSlot ?? node.parentElement ?? ((node.getRootNode() as ShadowRoot).host || null);
    if (next instanceof HTMLElement && /(auto|scroll)/.test(getComputedStyle(next).overflowY)) return next;
    node = next;
  }
  return null;
}

export function useStickyColumns(head: Ref<HTMLElement | undefined>, columns: Ref<HTMLElement | undefined>[]) {
  let scroller: HTMLElement | null = null;
  const observer = new ResizeObserver(update);

  function update() {
    if (!scroller || !head.value) return;
    const view = scroller.clientHeight;
    const top = head.value.offsetHeight;
    for (const col of columns) {
      const el = col.value;
      if (!el) continue;
      const height = el.offsetHeight;
      const value = height <= view - top ? top : view - height - BOTTOM_GAP;
      el.style.setProperty("--sticky-top", `${value}px`);
    }
  }

  // 栏在 v-if 里, 出现和消失时重新观察
  watch(
    [head, ...columns],
    elements => {
      observer.disconnect();
      scroller = head.value ? scrollParent(head.value) : null;
      if (scroller) observer.observe(scroller);
      for (const el of elements) if (el) observer.observe(el);
    },
    { flush: "post" },
  );
  onBeforeUnmount(() => observer.disconnect());
}
