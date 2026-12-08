import { createApp } from "vue";
import "./ui/m3e";
import "./ui/styles.css";
import "./styles/app.css";
import { installTheme } from "./ui/theme";
import { initLocale } from "./i18n";
import { installTooltip } from "./shared/tooltip";
import { router } from "./router";
import App from "./App.vue";

installTheme();
installTooltip();

// 非中文用户先等语言包下载完, 避免界面先显示中文再切换
await initLocale();

createApp(App).use(router).mount("#app");
