/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 后端接口地址, 以 / 结尾 */
  readonly BASE_API?: string;
  /** API 文档 (Swagger) 地址, API 页用 iframe 嵌入 */
  readonly API_DOC?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
