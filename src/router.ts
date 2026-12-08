import { createRouter, createWebHistory } from "vue-router";
import ServersPage from "./pages/ServersPage.vue";
import { isLegacyHash, legacyHashToRoute } from "./shared/urlState";

const ModsPage = () => import("./pages/ModsPage.vue");

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    // 详情和列表是同一个页面, 打开详情时列表不重新加载
    { path: "/", name: "servers", component: ServersPage },
    { path: "/server/:rowId", name: "server", component: ServersPage },
    // 列表和详情是同一个页面
    { path: "/mods", name: "mods", component: ModsPage },
    { path: "/mods/:id(\\d+)", name: "mod", component: ModsPage },
    { path: "/api", name: "api", component: () => import("./pages/ApiPage.vue") },
    { path: "/:pathMatch(.*)*", name: "not-found", component: () => import("./pages/NotFoundPage.vue") },
  ],
});

// 旧版链接把筛选条件放在 hash 里 (#Season[winter]PvP[true]...), 打开时换成新地址
router.beforeEach(to => {
  if (to.hash && isLegacyHash(to.hash)) return legacyHashToRoute(to.hash);
});
