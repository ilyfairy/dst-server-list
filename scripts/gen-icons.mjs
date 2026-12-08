// 扫描 src 里用到的图标名, 生成 src/ui/icons.ts (每个图标单独注册, 打包只带用到的).
// 识别的写法: name="x" icon="x" :name/:icon 表达式里的 'x' "x", 以及 icon: "x" / name: "x" 这类对象属性.
// 其他算出来的图标名在旁边写注释 // icons: a b c
// 另外: <SvgIcon name="x" /> 用的图标不注册到 m3e, 而是把 path 数据写进 src/ui/svgPaths.ts
// (表格行这种大量重复的地方用普通 SVG, 不用带 Shadow DOM 的 m3e-icon). 算出来的名字写注释 // svg-icons: a b
// 用法: pnpm icons
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const iconsDir = join(dirname(createRequire(import.meta.url).resolve("@m3e/icons/rounded")));
const exists = name => {
  try {
    return statSync(join(iconsDir, `${name}.js`)).isFile();
  } catch {
    return false;
  }
};

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (/\.(vue|ts)$/.test(entry.name) && !/[\\/]ui[\\/](icons|svgPaths)\.ts$/.test(path)) yield path;
  }
}

const patterns = [
  /\b(?:name|icon|trailing-icon|trailingIcon)="([a-z0-9_]+)"/g, // name="x"
  /:(?:name|icon)="([^"]+)"/g, // :name="cond ? 'a' : 'b'"
  /\b(?:icon|name|trailingIcon)\s*:\s*['"]([a-z0-9_]+)['"]/g, // icon: "x"
  /\bicons?\s*[=:][^;\n]*/g, // const icons = { a: 'x' } 等整行
];
const found = new Set();
const svgFound = new Set();
/** 写死在 name="x" / icon="x" 里的名字一定是图标, 不存在时要提醒 */
const explicit = new Set();
for (const file of walk(join(root, "src"))) {
  let text = readFileSync(file, "utf8");
  // <SvgIcon> 的图标单独收集, 并从文本里去掉, 不算进 m3e 注册
  for (const m of text.matchAll(/<SvgIcon\b[^>]*>/g))
    for (const n of m[0].matchAll(/(?:(?<![:\w-])name="([a-z0-9_]+)"|'([a-z0-9_]+)')/g)) svgFound.add(n[1] ?? n[2]);
  for (const m of text.matchAll(/\/\/ svg-icons: ([a-z0-9_ ]+)/g))
    for (const n of m[1].trim().split(/\s+/)) svgFound.add(n);
  text = text.replace(/<SvgIcon\b[^>]*>/g, "").replace(/\/\/ svg-icons: .*/g, "");
  for (const m of text.matchAll(/\/\/ icons: ([a-z0-9_ ]+)/g)) for (const n of m[1].trim().split(/\s+/)) found.add(n);
  // 只看静态属性: :icon="x" 这种绑定的是变量, 不是图标名
  for (const re of [
    /(?<![:\w-])(?:icon|trailing-icon)="([a-z0-9_]+)"/g,
    /<MIcon\b[^>]*?(?<![:\w-])name="([a-z0-9_]+)"/g,
  ])
    for (const m of text.matchAll(re)) explicit.add(m[1]);
  for (const re of patterns) {
    for (const m of text.matchAll(re)) {
      for (const s of (m[1] ?? m[0]).matchAll(/['"]?([a-z][a-z0-9_]*)['"]?/g)) {
        // 只认引号里的或者整段就是名称的; 其余是变量名等
        if ((m[1] && m[1] === s[1]) || /['"]/.test(s[0])) found.add(s[1]);
      }
    }
  }
}
const names = [...found].filter(exists).sort();
const out = [
  "// 由 scripts/gen-icons.mjs 生成, 不要手改. 新用到图标后运行 pnpm icons",
  "// Material Symbols Rounded 的 SVG 图标, 只注册用到的",
  ...names.map(n => `import "@m3e/icons/rounded/${n}";`),
  "",
].join("\n");
writeFileSync(join(root, "src", "ui", "icons.ts"), out);
console.log(`${names.length} icons: ${names.join(" ")}`);
// SvgIcon 用的 path 数据: 从图标模块里取出 outlined 和 filled 两种 path
const svgNames = [...svgFound].sort();
const paths = svgNames.map(n => {
  if (!exists(n)) return null;
  const code = readFileSync(join(iconsDir, `${n}.js`), "utf8");
  const m = /outlined:'([^']+)',filled:'([^']+)'/.exec(code);
  return m ? `  ${n}: ["${m[1]}", "${m[2]}"],` : null;
});
writeFileSync(
  join(root, "src", "ui", "svgPaths.ts"),
  [
    "// 由 scripts/gen-icons.mjs 生成, 不要手改. <SvgIcon> 用到的图标 path: [outlined, filled], viewBox 0 -960 960 960",
    "export const svgPaths: Record<string, [string, string]> = {",
    ...paths.filter(Boolean),
    "};",
    "",
  ].join("\n"),
);
console.log(`${svgNames.length} svg icons: ${svgNames.join(" ")}`);
for (const n of svgNames) if (!exists(n)) explicit.add(n);

const missing = [...explicit].filter(n => !exists(n));
if (missing.length) console.warn(`图标不存在 (换个名字, 见 https://fonts.google.com/icons): ${missing.join(" ")}`);
