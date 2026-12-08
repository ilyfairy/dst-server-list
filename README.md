# dst-server-list

[DstServerQuery](../DstServerQuery) 的网页前端: 饥荒联机版服务器列表, 模组, API 文档.

Vue 3 + [m3e](https://matraic.github.io/m3e) (Material 3 Expressive Web Components) + Vite.

## 开发

```sh
pnpm install
pnpm dev        # http://127.0.0.1:4000
pnpm build      # 类型检查 + 打包到 dist
pnpm lint
pnpm format
pnpm icons      # 用到新图标后重新生成 src/ui/icons.ts
```

接口地址在 `.env.development` / `.env.production` 里 (`BASE_API`, `API_DOC`).

## 目录

| 目录                    | 内容                                                                              |
| ----------------------- | --------------------------------------------------------------------------------- |
| `src/api`               | 接口请求和数据类型                                                                |
| `src/pages`             | 页面: 服务器, 模组, API 文档, 404                                                 |
| `src/components`        | 页面用到的组件 (筛选条, 服务器表格, 详情弹窗等)                                   |
| `src/shared`            | 状态和工具: 筛选条件, 地址栏同步, 旧版 hash 链接兼容, 显示格式, BBCode 转 HTML 等 |
| `src/ui`                | Material 3 组件 (基于 m3e 的封装), 主题, 图标注册                                 |
| `src/i18n`              | 中文, 英文, 日文; 中文随主包加载, 其他语言用到时才下载                            |
| `public/flags`          | 国旗 (60x40 webp)                                                                 |
| `public/fonts`          | Torus (英文和数字) 和饥荒表情字体, 都限定了字符范围                               |
| `scripts/gen-icons.mjs` | 扫描代码里用到的图标, 生成 `src/ui/icons.ts`                                      |

## 约定

- 筛选条件只有一份 (`src/shared/filter.ts`), 界面直接绑定; 请求参数和地址栏都由它换算.
- 地址栏格式: `/?season=winter,spring&days=10-100&pvp=1&sort=-Connected&page=2`, 详情 `/server/:rowId`, `/mods/:id`.
  旧版的 `#Season[...]PvP[...]` 链接打开时自动换成新格式.
- 写死的文案都放在 `src/i18n/*.json`, 三种语言的键要一致.
