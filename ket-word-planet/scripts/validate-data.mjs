/* 词库体检：node scripts/validate-data.mjs
 * 检查字段完整、分类合法、例句确实包含目标词、例句足够短（KET 难度）。
 * 扩词后跑一遍，避免「句子填空」出现挖不掉空的情况。
 */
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
const seen = new Set();

if (cats.length < 10) errors.push(`分类只有 ${cats.length} 个，建议至少 10 个`);
if (words.length < 100) errors.push(`词库只有 ${words.length} 词，建议至少 100 词`);

for (const c of cats) {
  if (!c.id || !c.name || !c.en || !c.emoji || !c.color) errors.push(`分类字段缺失: ${JSON.stringify(c)}`);
  const n = words.filter(w => w.cat === c.id).length;
  if (n < 10) errors.push(`分类 ${c.id} 只有 ${n} 词，至少 10 词`);
  if (n > 0) console.log(`  ${c.emoji} ${c.name.padEnd(6, "　")} ${String(n).padStart(3)} 词`);
}

for (const w of words) {
  const tag = w.w || "(无单词)";
  for (const k of ["w", "zh", "cat", "emoji", "s", "szh"]) {
    if (!w[k]) errors.push(`${tag}: 缺字段 ${k}`);
  }
  if (!w.w || !/^[a-z]+$/.test(w.w)) errors.push(`${tag}: 单词必须是纯小写字母（便于拼字游戏）`);
  if (seen.has(w.w)) errors.push(`${tag}: 单词重复`);
  seen.add(w.w);
  if (!catIds.has(w.cat)) errors.push(`${tag}: 分类 ${w.cat} 不存在`);
  if (w.s && !/[.!?]$/.test(w.s.trim())) errors.push(`${tag}: 例句缺少句末标点`);
  const count = w.s ? w.s.trim().split(/\s+/).length : 0;
  if (count > 12) warns.push(`${tag}: 例句 ${count} 词，偏长（建议 ≤ 12）`);
  if (w.s && w.w) {
    const re = new RegExp("\\b" + w.w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i");
    if (!re.test(w.s)) errors.push(`${tag}: 例句没有原样包含目标词 → ${w.s}`);
  }
  // 英式拼写小提醒：出现美式拼写时提示（不判错，方便老师自行决定）
  if (/\b(color|favorite|meter|neighbor|math|cookies)\b/i.test(w.w + " " + (w.s || ""))) {
    warns.push(`${tag}: 例句疑似美式拼写，KET 建议统一英式`);
  }
}

console.log(`\n词库：${cats.length} 个分类 / ${words.length} 个单词 / ${seen.size} 个不重复词`);
console.log(`例句平均长度：${(words.reduce((a, w) => a + w.s.trim().split(/\s+/).length, 0) / words.length).toFixed(1)} 词`);

if (warns.length) {
  console.log(`\n⚠️ 提醒 ${warns.length} 条：`);
  warns.forEach(x => console.log("  - " + x));
}
if (errors.length) {
  console.error(`\n❌ 校验失败，共 ${errors.length} 个问题：`);
  errors.forEach(x => console.error("  - " + x));
  process.exit(1);
}
console.log("\n✅ 全部通过：字段、分类、例句包含关系、KET 短句长度均合规。");
