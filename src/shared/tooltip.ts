/**
 * 全站共用的气泡提示: 元素加 data-tip="文字", 鼠标移上去立即显示 (没有延迟).
 * 只有一个气泡元素, 用事件委托监听, 列表里几百个图标也不用各挂一个提示组件
 */
let bubble: HTMLDivElement | null = null;
let current: Element | null = null;

function ensureBubble() {
  if (bubble) return bubble;
  bubble = document.createElement("div");
  bubble.className = "app-tip";
  bubble.setAttribute("role", "tooltip");
  document.body.append(bubble);
  return bubble;
}

function show(target: Element) {
  const text = target.getAttribute("data-tip");
  if (!text) return;
  const el = ensureBubble();
  el.textContent = text;
  el.dataset.show = "";
  const r = target.getBoundingClientRect();
  const b = el.getBoundingClientRect();
  const gap = 8;
  // 默认在上方, 上面放不下时放到下方; 左右不超出窗口
  const below = r.top - b.height - gap < 4;
  const top = below ? r.bottom + gap : r.top - b.height - gap;
  const center = r.left + r.width / 2;
  const left = Math.min(Math.max(4, center - b.width / 2), innerWidth - b.width - 4);
  el.style.top = `${top}px`;
  el.style.left = `${left}px`;
  el.style.setProperty("--arrow-x", `${center - left}px`);
  el.dataset.side = below ? "below" : "above";
  current = target;
}

function hide() {
  if (bubble) delete bubble.dataset.show;
  current = null;
}

export function installTooltip() {
  document.addEventListener("pointerover", e => {
    const target = (e.target as Element | null)?.closest?.("[data-tip]");
    if (target === current) return;
    if (target) show(target);
    else hide();
  });
  // 滚动, 点击, 离开窗口时都收起, 不会停在错误的位置
  document.addEventListener("scroll", hide, true);
  document.addEventListener("pointerdown", hide);
  document.addEventListener("pointerleave", hide);
}
