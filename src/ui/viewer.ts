/** 不在 MImageGroup 里的图片点开时用的看图窗口, 由 MFeedbackHost 渲染 */
import { reactive } from "vue";
import type { ViewerItem } from "./types";

export const viewer = reactive<{ show: boolean; index: number; items: ViewerItem[] }>({
  show: false,
  index: 0,
  items: [],
});

export function openImageViewer(items: ViewerItem[], index = 0) {
  viewer.items = items;
  viewer.index = index;
  viewer.show = true;
}
