import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [
    // m3e-* 是 Web Components, 不当成 Vue 组件解析
    vue({ template: { compilerOptions: { isCustomElement: tag => tag.startsWith("m3e-") } } }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
    // 开发时也用 Lit 的生产版: m3e-form-field 会在控件实例上拦截 value 属性, Lit 开发版把这种自有属性当错误抛出.
    // 生产版不做这个检查, 这样开发时和线上行为一致
    conditions: ["module", "browser", "production"],
  },
  // 图标模块不预打包, 否则 @m3e/web/icon 会被复制成两份, 图标注册到另一份里显示不出来
  optimizeDeps: { exclude: ["@m3e/icons"] },
  build: {
    outDir: "dist",
    target: "baseline-widely-available",
    rolldownOptions: {
      output: {
        entryFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash].[ext]",
        chunkFileNames: "assets/[name]-[hash].js",
      },
    },
    chunkSizeWarningLimit: 1536,
  },
  server: {
    host: "127.0.0.1",
    port: 4000,
  },
  envPrefix: ["BASE", "API"],
});
