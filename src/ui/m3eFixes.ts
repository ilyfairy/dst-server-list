/**
 * 补到 m3e 组件内部 (shadow DOM) 的样式. 外面的 CSS 改不到组件内部, 在第一个实例创建前追加到组件的样式表里.
 * m3e 版本固定, 升级时要重新核对这里用到的内部结构
 */
import { unsafeCSS } from "lit";
import { M3eFormFieldElement } from "@m3e/web/form-field";

// 描边输入框:
// 1. m3e 的描边分三段画, 左段只有 12px 宽, 圆角大于 12px 时左边两个角会被压小, 和右边的角不一样.
//    左段至少和圆角一样宽; 浮动标签相应右移 4px, 和描边缺口两边仍各留 4px (有前缀图标时左段本来就够宽, 不动)
// 2. 描边里的浅色底画在描边同一个框里 (外面给 --app-form-field-fill), 圆角和描边完全重合, 也不会盖到下面的提示文字
const outlined = ":is(:state(--outlined), :--outlined)";
const noPrefix = ":not(:is(:state(--with-prefix), :--with-prefix))";
const unfloated =
  ":is(:state(--float-label-auto), :--float-label-auto):not(:is(:state(--float-label), :--float-label))";
const formFieldFix = unsafeCSS(`
  :host(${outlined}${noPrefix}) .outline-start {
    min-width: max(12px, var(--m3e-outlined-form-field-container-shape, 4px));
  }
  :host(${outlined}${noPrefix}) .label {
    padding-inline-start: max(0px, calc(var(--m3e-outlined-form-field-container-shape, 4px) - 12px));
    transition: top var(--md-sys-motion-duration-short-4, 200ms), transform var(--md-sys-motion-duration-short-4, 200ms),
      padding-inline-start var(--md-sys-motion-duration-short-4, 200ms);
  }
  :host(${outlined}${unfloated}) .label {
    padding-inline-start: 0;
  }
  :host(${outlined}) .base::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: var(--m3e-outlined-form-field-container-shape, 4px);
    background: var(--app-form-field-fill, transparent);
    pointer-events: none;
  }
  @media (prefers-reduced-motion) {
    :host(${outlined}) .label { transition: none; }
  }
`);

M3eFormFieldElement.elementStyles.push(formFieldFix);
