export interface MSelectOption<V = string | number | boolean | null> {
  label: string;
  value: V;
  disabled?: boolean;
  /** 选项下方的小字说明 */
  description?: string;
}

export type MDropdownOption =
  | { label: string; key: string | number; icon?: string; disabled?: boolean; danger?: boolean; type?: undefined }
  | { type: "divider"; key?: string | number };

export interface ViewerItem {
  src: string;
  alt?: string;
  el?: HTMLElement;
}
