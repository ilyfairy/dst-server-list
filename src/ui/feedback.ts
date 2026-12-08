import { t } from "@/i18n";
/**
 * 全局提示和确认框. 接口沿用以前的 useMessage / useDialog, 调用处只需换 import:
 * message.success('已保存'), dialog.warning({ title, content, positiveText, negativeText, onPositiveClick })
 */
import { reactive, type VNodeChild } from "vue";

type Tone = "success" | "error" | "warning" | "info";
const icons: Record<Tone, string> = { success: "check_circle", error: "error", warning: "warning", info: "info" };

function toast(tone: Tone, text: string, duration?: number) {
  const snackbar = document.createElement("m3e-snackbar") as HTMLElement & {
    duration: number;
    dismissible: boolean;
    open: boolean;
    closeLabel: string;
  };
  snackbar.className = `m-snackbar ${tone}`;
  const icon = document.createElement("m3e-icon");
  icon.setAttribute("variant", "rounded");
  icon.setAttribute("name", icons[tone]);
  icon.setAttribute("filled", "");
  const span = document.createElement("span");
  span.textContent = text;
  snackbar.append(icon, span);
  snackbar.duration = duration ?? (tone === "error" ? 8000 : 4000);
  snackbar.dismissible = tone === "error" || tone === "warning";
  snackbar.closeLabel = t("ui.close");
  snackbar.addEventListener("toggle", e => {
    if ((e as ToggleEvent).newState === "closed") window.setTimeout(() => snackbar.remove(), 400);
  });
  document.body.append(snackbar);
  snackbar.open = true;
}

export const message = {
  success: (text: string, options?: { duration?: number }) => toast("success", text, options?.duration),
  error: (text: string, options?: { duration?: number }) => toast("error", text, options?.duration),
  warning: (text: string, options?: { duration?: number }) => toast("warning", text, options?.duration),
  info: (text: string, options?: { duration?: number }) => toast("info", text, options?.duration),
};
export function useMessage() {
  return message;
}

export interface DialogOptions {
  title?: string;
  content?: string | (() => VNodeChild);
  positiveText?: string;
  negativeText?: string;
  /** 返回 false (或 resolve 为 false) 时不关闭 */
  onPositiveClick?: () => unknown;
  onNegativeClick?: () => unknown;
  /** 确认按钮用错误色, 用于删除等不可撤销的操作 */
  danger?: boolean;
}
export interface DialogEntry extends DialogOptions {
  id: number;
  tone: Tone | "default";
  show: boolean;
  busy: boolean;
}

export const dialogs = reactive<DialogEntry[]>([]);
let nextId = 1;

function open(tone: DialogEntry["tone"], options: DialogOptions) {
  const entry: DialogEntry = { ...options, id: nextId++, tone, show: true, busy: false };
  dialogs.push(entry);
  return { destroy: () => close(entry.id) };
}
export function close(id: number) {
  const entry = dialogs.find(d => d.id === id);
  if (entry) entry.show = false;
}
export function remove(id: number) {
  const i = dialogs.findIndex(d => d.id === id);
  if (i >= 0) dialogs.splice(i, 1);
}

export const dialog = {
  create: (options: DialogOptions) => open("default", options),
  warning: (options: DialogOptions) => open("warning", options),
  error: (options: DialogOptions) => open("error", options),
  info: (options: DialogOptions) => open("info", options),
  success: (options: DialogOptions) => open("success", options),
  /** 确认框, 返回用户是否确认 */
  confirm: (options: Omit<DialogOptions, "onPositiveClick" | "onNegativeClick">) =>
    new Promise<boolean>(resolve => {
      open("warning", { ...options, onPositiveClick: () => resolve(true), onNegativeClick: () => resolve(false) });
    }),
};
export function useDialog() {
  return dialog;
}
