import type { ComputedRef, InjectionKey, Ref, Slots } from "vue";

export interface CheckboxGroupContext {
  has(value: string | number): boolean;
  toggle(value: string | number, checked: boolean): void;
  disabled: ComputedRef<boolean>;
}
export const checkboxGroupKey: InjectionKey<CheckboxGroupContext> = Symbol("checkbox-group");

export interface SegmentedContext {
  selected(value: unknown): boolean;
  select(value: unknown): void;
  disabled: ComputedRef<boolean>;
  size: ComputedRef<string>;
}
export const segmentedKey: InjectionKey<SegmentedContext> = Symbol("segmented");

export interface RadioGroupContext {
  name: string;
  value: Ref<unknown>;
  select(value: unknown): void;
  disabled: ComputedRef<boolean>;
}
export const radioGroupKey: InjectionKey<RadioGroupContext> = Symbol("radio-group");

export interface TabPaneInfo {
  name: string;
  tab?: string;
  disabled?: boolean;
  slots: Slots;
}
export interface TabsContext {
  active: Ref<string | undefined>;
  register(pane: TabPaneInfo): void;
  unregister(name: string): void;
  /** 刚切换过标签时返回新标签相对旧标签的方向 (1 右, -1 左, 0 不确定), 只返回一次; 没有切换 (第一次显示) 时返回 null */
  takeSwitch(): number | null;
}
export const tabsKey: InjectionKey<TabsContext> = Symbol("tabs");

export interface CollapseContext {
  isOpen(name: string): boolean;
  toggle(name: string, open: boolean): void;
}
export const collapseKey: InjectionKey<CollapseContext> = Symbol("collapse");

export interface FormContext {
  labelWidth: ComputedRef<string | undefined>;
  disabled: ComputedRef<boolean>;
}
export const formKey: InjectionKey<FormContext> = Symbol("form");
