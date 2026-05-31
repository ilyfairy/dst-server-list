import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import vuetify from "vite-plugin-vuetify";
import VitePluginVueDevTools from "vite-plugin-vue-devtools";
import vueJsx from "@vitejs/plugin-vue-jsx";

// https://vite.dev/config/
export default defineConfig({
  css: {
    preprocessorOptions: {
      scss: {
        quietDeps: true,
      },
    },
  },
  build: {
    outDir: "dist",
    target: "baseline-widely-available",
    minify: "oxc",
    cssMinify: "lightningcss",
    modulePreload: {
      polyfill: true,
    },
    license: {
      fileName: ".vite/licenses.md",
    },
    rolldownOptions: {
      output: {
        entryFileNames: "assets/[name].js",
        assetFileNames: "assets/[name].[ext]",
        chunkFileNames: "assets/[name].js",
      },
    },
    chunkSizeWarningLimit: 1536,
  },
  server: {
    host: "127.0.0.1",
    port: 4000,
  },
  plugins: [
    vueJsx(),
    vue(),
    vuetify({
      autoImport: true,
      styles: {
        configFile: "src/styles/settings.scss",
      },
    }),
    VitePluginVueDevTools(),
  ],
  resolve: {
    tsconfigPaths: true,
    alias: {
      // 得设置@别名才能使用'@/store'这种路径
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  envPrefix: [
    "BASE", // 这样才能访问BASE前缀的环境变量
    "API",
    "WEB",
  ],
});
