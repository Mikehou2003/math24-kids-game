/* 词库体检：node scripts/validate-data.mjs
 * -------------------------------------------------------------------------
 * 针对 2,000+ 词库：检查字段完整、分类/难度/来源合法、例句确实「字面包含」
 * 目标词（词组、标点、重音字符都兼容，不能用 \b 正则）、句子填空一定能挖出空、
 * 句末标点、词条不会破坏页面属性、无重复，并打印完整词库构成统计。
 * 词库由 scripts/build-words.mjs 生成；改词请改生成脚本，不要手改 words.js。
 * ------------------------------------------------------------------------- */
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const code = fs.readFileSync(path.join(root, "data/words.js"), "utf8");

const ctx = vm.createContext({ module: { exports: {} }, console });
vm.runInContext(code + "\n;this.__DATA__ = { KET_CATEGORIES, KET_WORDS };", ctx);
const { KET_CATEGORIES: cats, KET_WORDS: words } = ctx.__DATA__;

const errors = [];
const warns = [];
const catIds = new Set(cats.map(c => c.id));
const LEVELS = new Set(["A1", "A2", "A2+"]);
const SRCS = new Set(["2000", "official", "both", "core"]);
const seen = new Set();
const seenNorm = new Set();
const norm = s => String(s).toLowerCase().trim().replace(/\s+/g, " ");
const bump = (o, k) => { o[k] = (o[k] || 0) + 1; };

const stat = {
  level: {}, src: {}, ipa: 0, col: 0, ex: 0, topic: 0, core: 0,
  phrase: 0, special: 0, lenSum: 0, lenMax: 0, lenMaxW: "",
  longSentence: 0, usSpell: 0
};

if (cats.length < 11) errors.push(`分类只有 ${cats.length} 个，当前应为 11 个主题岛`);
if (words.length < 2000) errors.push(`词库只有 ${words.length} 词，用户要求达到 2000+`);

console.log("分类分布：");
for (const c of cats) {
  for (const k of ["id", "name", "en", "emoji", "color"]) {
    if (!c[k]) errors.push(`分类缺字段 ${k}: ${JSON.stringify(c)}`);
  }
  const n = words.filter(w => w.cat === c.id).length;
  if (n < 10) errors.push(`分类 ${c.id} 只有 ${n} 词，至少 10 词（分类游戏每岛需凑 2 词）`);
  console.log(`  ${c.emoji} ${String(c.name).padEnd(8, "　")} ${String(n).padStart(4)} 词`);
}

for (const w of words) {
  const tag = w.w || "(空词条)";
  for (const k of ["w", "zh", "cat", "emoji", "s", "szh", "level"]) {
    if (!w[k]) errors.push(`${tag}: 缺字段 ${k}`);
  }
  if (!w.w) continue;

  // 词条本身：允许短语、连字符、斜杠、重音、缩写点；禁止会破坏页面/数据的字符
  if (/[\r\n\\]/.test(w.w)) errors.push(`${tag}: 词条含换行或反斜杠`);
  if (/[\u0000-\u001f\u007f]/.test(w.w)) errors.push(`${tag}: 词条含控制字符`);
  if (/\s{2,}/.test(w.w)) warns.push(`${tag}: 词条含连续空格`);

  if (seen.has(w.w)) errors.push(`${tag}: 词条重复`);
  seen.add(w.w);
  const nk = norm(w.w);
  if (seenNorm.has(nk)) warns.push(`${tag}: 归一化后与别的词条重复（${nk}）`);
  seenNorm.add(nk);

  if (!catIds.has(w.cat)) errors.push(`${tag}: 分类 ${w.cat} 不存在`);
  if (!LEVELS.has(w.level)) errors.push(`${tag}: 难度 ${w.level} 非法（应为 A1 / A2 / A2+）`);
  if (w.src && !SRCS.has(w.src)) errors.push(`${tag}: 来源 ${w.src} 非法`);
  bump(stat.level, w.level);
  bump(stat.src, w.src || "(空)");

  if (/\s/.test(w.w)) stat.phrase++;
  if (/[^a-z\s'-]/i.test(w.w)) stat.special++;
  if (w.ipa) stat.ipa++;
  if (w.col) stat.col++;
  if (w.ex) stat.ex++;
  if (w.topic) stat.topic++;
  if (w.core) stat.core++;
  if (/\b(color|favorite|meter|neighbor|math|cookies)\b/i.test(w.w)) stat.usSpell++;

  if (w.s) {
    const s = w.s.trim();
    if (!/[.!?"'…]$/.test(s)) errors.push(`${tag}: 例句缺少句末标点 → ${w.s}`);
    const len = s.split(/\s+/).length;
    stat.lenSum += len;
    if (len > stat.lenMax) { stat.lenMax = len; stat.lenMaxW = w.w; }
    if (len > 12) stat.longSentence++;

    // 关键：用字面查找，与 Games.gap / Games.highlight 完全一致。
    // \b 正则对 "look after" / "a.m." / "café" 这类词条会失效，故禁用。
    const i = s.toLowerCase().indexOf(w.w.toLowerCase());
    if (i < 0) {
      errors.push(`${tag}: 例句没有原样包含目标词，句子填空会挖不出空 → ${w.s}`);
    } else {
      const gapped = s.slice(0, i) + "______" + s.slice(i + w.w.length);
      if (gapped === s) errors.push(`${tag}: 挖空前后相同，句子填空异常`);
    }
  }
}

const p = n => `${n} (${(n / words.length * 100).toFixed(1)}%)`;
console.log(`\n词库：${cats.length} 个分类 / ${words.length} 个词条 / ${seen.size} 个不重复词`);
console.log(`难度：A1 ${stat.level.A1 || 0} · A2 ${stat.level.A2 || 0} · A2+ ${stat.level["A2+"] || 0}`);
console.log(`来源：2000 ${stat.src["2000"] || 0} · official ${stat.src.official || 0} · both ${stat.src.both || 0} · core ${stat.src.core || 0}`);
console.log(`元信息：英式音标 ${stat.ipa} · 常见搭配 ${stat.col} · 官方示例 ${stat.ex} · 官方主题 ${stat.topic} · 手写精讲 ${stat.core}`);
console.log(`词条形态：多词短语/固定搭配 ${p(stat.phrase)} · 含标点或重音字符 ${stat.special}`);
console.log(`例句：平均 ${(stat.lenSum / words.length).toFixed(1)} 词 · 最长 ${stat.lenMax} 词（${stat.lenMaxW}）· 超过 12 词 ${stat.longSentence} 条`);
console.log(`拼写提示：词条含疑似美式拼写 ${stat.usSpell} 个（词表来自官方/教辅原文，不判错，仅供老师核对）`);

if (stat.longSentence) warns.push(`共 ${stat.longSentence} 条例句超过 12 词，已记入统计（KET 以短句为宜）`);
if (warns.length) {
  console.log(`\n⚠️ 提醒 ${warns.length} 条：`);
  warns.slice(0, 12).forEach(x => console.log("  - " + x));
  if (warns.length > 12) console.log(`  … 另有 ${warns.length - 12} 条`);
}
if (errors.length) {
  console.error(`\n❌ 校验失败，共 ${errors.length} 个问题：`);
  errors.slice(0, 30).forEach(x => console.error("  - " + x));
  if (errors.length > 30) console.error(`  … 另有 ${errors.length - 30} 个问题`);
  process.exit(1);
}
console.log("\n✅ 全部通过：字段、分类、难度、来源、例句包含关系与挖空、句末标点、词条安全、无重复。");
