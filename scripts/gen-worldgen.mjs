// 从游戏脚本生成世界设置 (worldgen overrides) 的翻译表: src/i18n/worldgen/{cn,en,jp}.json
// 服务器详情的 "世界" 标签用它把 spiders=often 这样的选项显示成 "蜘蛛巢: 较多"
//
// 用法: node scripts/gen-worldgen.mjs <scripts.zip>
//   scripts.zip 在饥荒客户端或专用服务器 (Steam app 343050, 可匿名下载) 的 data/databundles/ 里,
//   例如 "C:/Program Files (x86)/Steam/steamapps/common/Don't Starve Together Dedicated Server/data/databundles/scripts.zip"
//   游戏文件不要放进仓库. 游戏更新了选项后重新运行一次即可
//
// 读取的文件:
//   scripts/map/customize.lua      选项分组, 每个选项的默认值和取值列表 (文案是 STRINGS.xxx 路径)
//   scripts/map/tasksets/*.lua     task_set (世界类型) 的取值
//   scripts/map/startlocations.lua start_location (出生点) 的取值
//   scripts/map/locations.lua      洞穴自己的默认值 (和地上不同的那几个)
//   scripts/languages/*.po         STRINGS 路径 → 英文 (msgid) 和中文/日文 (msgstr)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const zipPath = process.argv[2];
if (!zipPath) {
  console.error("用法: node scripts/gen-worldgen.mjs <data/databundles/scripts.zip>");
  process.exit(1);
}

/** 读取 zip 里名字符合条件的文件 (只支持 store 和 deflate, 游戏的 scripts.zip 够用) */
function readZip(file, filter) {
  const buf = readFileSync(file);
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const files = {};
  let p = buf.readUInt32LE(eocd + 16); // 中央目录
  for (let i = buf.readUInt16LE(eocd + 10); i > 0; i--) {
    const nameLen = buf.readUInt16LE(p + 28);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    if (filter(name)) {
      const local = buf.readUInt32LE(p + 42);
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const data = buf.subarray(start, start + buf.readUInt32LE(p + 20));
      files[name] = (buf.readUInt16LE(p + 10) === 8 ? inflateRawSync(data) : data).toString("utf8");
    }
    p += 46 + nameLen + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  return files;
}

const files = readZip(
  zipPath,
  name =>
    /^scripts\/map\/(customize|startlocations|locations)\.lua$/.test(name) ||
    /^scripts\/map\/tasksets\/\w+\.lua$/.test(name) ||
    /^scripts\/languages\/(chinese_s|japanese)\.po$/.test(name),
);
const file = name => files[name] ?? (console.error(`scripts.zip 里没有 ${name}`), process.exit(1));

/** .po: msgctxt 是 STRINGS 路径, msgid 是英文, msgstr 是译文 */
function parsePo(text) {
  const map = new Map();
  let entry = null;
  let field = null;
  // 不能用 JSON.parse: 译文里有未转义的制表符等
  const unquote = s => s.slice(1, -1).replace(/\\(.)/g, (_, c) => ({ n: "\n", t: "\t", r: "\r" })[c] ?? c);
  for (const line of text.split(/\r?\n/)) {
    let m;
    if ((m = /^msgctxt (".*")$/.exec(line))) map.set(unquote(m[1]), (entry = { id: "", str: "" }));
    else if ((m = /^(msgid|msgstr) (".*")$/.exec(line)) && entry)
      entry[(field = m[1] === "msgid" ? "id" : "str")] = unquote(m[2]);
    else if (/^".*"$/.test(line) && entry && field) entry[field] += unquote(line);
    else if (line === "") entry = field = null;
  }
  return map;
}
const cnPo = parsePo(file("scripts/languages/chinese_s.po"));
const jpPo = parsePo(file("scripts/languages/japanese.po"));
const languages = {
  en: path => cnPo.get(path)?.id,
  cn: path => cnPo.get(path)?.str || cnPo.get(path)?.id,
  jp: path => jpPo.get(path)?.str || cnPo.get(path)?.id,
};

// lua 里的文案表达式: STRINGS.A.B .. " " .. STRINGS.C, 拆成路径和字符串常量
const parseText = expr =>
  expr.split("..").map(part => {
    part = part.trim();
    return part.startsWith('"') ? { literal: JSON.parse(part) } : { path: part };
  });

// customize.lua: 去掉注释, 主机/PS4 的分支只保留 PC 用的那一边
const customize = file("scripts/map/customize.lua")
  .replace(/--\[\[[\s\S]*?\]\]/g, "")
  .replace(/--.*$/gm, "")
  .replace(/if IsNotConsole\(\) then([\s\S]*?)\nelse[\s\S]*?\nend/g, "$1")
  .replace(/if IsPS4\(\) then[\s\S]*?\nelse([\s\S]*?)\nend/g, "$1");

/** 取值表: 名字 → [{ data, text }] */
const valueTables = {};
for (const m of customize.matchAll(/(\w+)\s*=\s*\{\s*\n((?:\s*\{\s*text\s*=.*\},?\s*\n)+)\s*\}/g)) {
  valueTables[m[1]] = [...m[2].matchAll(/\{\s*text\s*=\s*(.+?),\s*data\s*=\s*"([^"]*)"\s*\}/g)].map(v => ({
    data: v[2],
    text: parseText(v[1]),
  }));
}
// 海洋的取值表是循环生成的: 和世界生成的频率一样, 值加 ocean_ 前缀
valueTables.ocean_worldgen_frequency_descriptions = valueTables.worldgen_frequency_descriptions.map(v => ({
  ...v,
  data: `ocean_${v.data}`,
}));
// task_set 和 start_location 的取值来自另外的文件
valueTables.task_set = Object.entries(files)
  .filter(([name]) => name.startsWith("scripts/map/tasksets/"))
  .flatMap(([, text]) => {
    const names = [...text.matchAll(/name\s*=\s*(STRINGS[\w.]+)/g)].map(m => m[1]);
    return [...text.matchAll(/AddTaskSet\("(\w+)"/g)].map((m, i) => ({ data: m[1], text: parseText(names[i]) }));
  });
valueTables.start_location = [
  ...file("scripts/map/startlocations.lua").matchAll(/AddStartLocation\("(\w+)",\s*\{\s*name\s*=\s*(STRINGS[\w.]+)/g),
].map(m => ({ data: m[1], text: parseText(m[2]) }));
const descAlias = { "tasksets.GetGenTaskLists": "task_set", "startlocations.GetGenStartLocations": "start_location" };

/** 分组: WORLDGEN_GROUP 和 WORLDSETTINGS_GROUP, 每行一个选项 */
function parseGroups(name, category) {
  const block = new RegExp(`local ${name} = \\{([\\s\\S]*?)\\n\\}`).exec(customize)[1];
  const groups = [];
  let group = null;
  for (const line of block.split("\n")) {
    let m;
    if ((m = /^\s*\["(\w+)"\]\s*=\s*\{\s*value\s*=\s*"([^"]*)"(.*)$/.exec(line))) {
      const desc = /\bdesc\s*=\s*([\w.]+)/.exec(m[3])?.[1];
      const order = /\border\s*=\s*(\d+)/.exec(m[3])?.[1];
      group.items.push({ key: m[1], default: m[2], desc: descAlias[desc] ?? desc, order: order ? +order : undefined });
    } else if ((m = /^\s*\["(\w+)"\]\s*=\s*\{\s*$/.exec(line))) {
      groups.push((group = { category, name: m[1], items: [] }));
    } else if (group && !group.items.length) {
      if ((m = /^\s*order\s*=\s*(\d+)/.exec(line))) group.order = +m[1];
      else if ((m = /^\s*text\s*=\s*(.+?),?\s*$/.exec(line))) group.text = parseText(m[1]);
      else if ((m = /^\s*desc\s*=\s*(\w+)/.exec(line))) group.desc = m[1] === "nil" ? undefined : m[1];
    }
  }
  return groups.sort((a, b) => a.order - b.order);
}
// 游戏里 "世界设置" 和 "世界生成" 是两个标签页, 玩法相关的世界设置放前面
const groups = [...parseGroups("WORLDSETTINGS_GROUP", "settings"), ...parseGroups("WORLDGEN_GROUP", "worldgen")];
for (const g of groups)
  for (const v of g.items)
    if (!valueTables[v.desc ?? g.desc]) throw new Error(`${v.key} 的取值表没解析到, customize.lua 的格式可能变了`);

// 世界类型自己的默认值 (例如洞穴的 task_set 默认是 cave_default), 只保留和选项默认值不同的
const optionDefaults = Object.fromEntries(groups.flatMap(g => g.items.map(v => [v.key, v.default])));
const locations = {};
for (const m of file("scripts/map/locations.lua").matchAll(
  /location\s*=\s*"(\w+)"[\s\S]*?overrides\s*=\s*\{([\s\S]*?)\}/g,
)) {
  const changed = [...m[2].matchAll(/(\w+)\s*=\s*"([^"]*)"/g)].filter(v => (optionDefaults[v[1]] ?? v[2]) !== v[2]);
  if (changed.length) locations[m[1]] = Object.fromEntries(changed.map(v => [v[1], v[2]]));
}

const missing = new Set();
for (const [lang, lookup] of Object.entries(languages)) {
  const tr = (text, fallback) =>
    text.map(p => p.literal ?? lookup(p.path) ?? (missing.add(`${lang} ${p.path}`), fallback ?? p.path)).join("");
  const usedTables = new Set();
  const out = {
    categories: {
      settings: tr([{ path: "STRINGS.UI.CUSTOMIZATIONSCREEN.TAB_TITLE_WORLDSETTINGS" }]),
      worldgen: tr([{ path: "STRINGS.UI.CUSTOMIZATIONSCREEN.TAB_TITLE_WORLDGENERATION" }]),
    },
    groups: groups.map(g => {
      const items = g.items.map(item => {
        const values = (item.desc ?? g.desc).replace(/_descriptions$/, "");
        usedTables.add(item.desc ?? g.desc);
        const label = tr([{ path: `STRINGS.UI.CUSTOMIZATIONSCREEN.${item.key.toUpperCase()}` }], item.key);
        return { ...item, label, values };
      });
      // 和游戏一样: 先按 order, 没有 order 的按名字
      items.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.label.localeCompare(b.label, lang));
      return {
        category: g.category,
        label: tr(g.text),
        options: items.map(v => ({ key: v.key, label: v.label, default: v.default, values: v.values })),
      };
    }),
    /** 世界类型 → { 选项: 这个世界的默认值 } */
    locations,
    /** 取值表名 → { 值: 显示名 } */
    values: Object.fromEntries(
      [...usedTables].map(name => [
        name.replace(/_descriptions$/, ""),
        Object.fromEntries(valueTables[name].map(v => [v.data, tr(v.text)])),
      ]),
    ),
  };
  const outFile = join(root, "src/i18n/worldgen", `${lang}.json`);
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, JSON.stringify(out) + "\n");
  console.log(`${outFile}: ${groups.reduce((n, g) => n + g.items.length, 0)} 个选项`);
}
if (missing.size) console.warn(`没有翻译的文案 (用 key 代替):\n  ${[...missing].join("\n  ")}`);
