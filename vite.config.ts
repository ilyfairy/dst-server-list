import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, URL } from "node:url";
import { brotliCompressSync, constants, gzipSync, zstdCompressSync } from "node:zlib";
import { defineConfig, type Plugin } from "vite";
import vue from "@vitejs/plugin-vue";

/**
 * 构建完给文本文件生成 .zst .br .gz 预压缩版本 (最高压缩率), 静态服务器可以直接发送, 不用每次请求再压缩.
 * 小于 1KB 或压缩后省不到 10% 的不生成
 */
function precompress(): Plugin {
  const compressors: Record<string, (data: Buffer) => Buffer> = {
    zst: data => zstdCompressSync(data, { params: { [constants.ZSTD_c_compressionLevel]: 19 } }),
    br: data => brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }),
    gz: data => gzipSync(data, { level: 9 }),
  };
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap(e =>
      e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
    );
  let outDir = "";
  return {
    name: "precompress",
    apply: "build",
    configResolved: config => void (outDir = resolve(config.root, config.build.outDir)),
    // closeBundle 时 public 目录也已经复制进去了
    closeBundle() {
      for (const file of walk(outDir)) {
        if (!/.(js|css|html|svg|json|ico)$/.test(file)) continue;
        const data = readFileSync(file);
        if (data.length < 1024) continue;
        for (const [ext, compress] of Object.entries(compressors)) {
          const out = compress(data);
          if (out.length < data.length * 0.9) writeFileSync(`${file}.${ext}`, out);
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [
    // m3e-* 是 Web Components, 不当成 Vue 组件解析
    vue({ template: { compilerOptions: { isCustomElement: tag => tag.startsWith("m3e-") } } }),
    precompress(),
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
