/** 窗口宽度断点, 全站共用一份监听 */
import { reactive } from "vue";

const mobileQuery = window.matchMedia("(max-width: 720px)");

export const layout = reactive({
  mobile: mobileQuery.matches,
});

mobileQuery.addEventListener("change", () => (layout.mobile = mobileQuery.matches));
