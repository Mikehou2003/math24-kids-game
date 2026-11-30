/* 词库体检：node scripts/validate-data.mjs
 * -------------------------------------------------------------------------
 * 针对 2,552 词 + KET 口语情景对话：检查字段完整、分类/难度/环节/场景合法、
 * 考官提问不泄题、考官提问中文翻译 qzh 齐全且为中文、考生回答里能定位到 say 并挖出空
 * （整词查找兼容短语/标点/重音）、句末标点、词条与 say 不含会破坏页面的字符、无重复，
 * 并打印完整构成统计。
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
const PARTS = new Set(["Part 1", "Part 2"]);
const SRCS = new Set(["2000", "official", "both", "core"]);
const seen = new Set();
const seenNorm = new Set();
const qZhMap = new Map();   // 英文提问 -> 中文翻译，用于校验一致性
const norm = s => String(s).toLowerCase().trim().replace(/\s+/g, " ");
const bump = (o, k) => { o[k] = (o[k] || 0) + 1; };
const escRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const leakRe = say => new RegExp("(^|[^a-z])" + escRe(say) + "([^a-z]|$)", "i");

/* 与 Games.findIn 完全一致的定位逻辑：纯字母词先整词匹配，其余字面匹配 */
function locate(text, say) {
  if (/^[a-z0-9]+$/i.test(say)) {
    const m = new RegExp("\\b" + escRe(say) + "\\b", "i").exec(text);
    if (m) return { start: m.index, end: m.index + say.length };
  }
  const i = text.toLowerCase().indexOf(say.toLowerCase());
  return i < 0 ? null : { start: i, end: i + say.length };
}

const stat = {
  level: {}, src: {}, part: {}, scene: {},
  ipa: 0, col: 0, ex: 0, topic: 0, core: 0, qzh: 0,
  phrase: 0, special: 0, sayDiff: 0,
  lenSum: 0, lenMax: 0, lenMaxW: "", longSentence: 0, usSpell: 0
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
  for (const k of ["w", "zh", "cat", "emoji", "q", "qzh", "s", "szh", "part", "scene", "say", "level"]) {
    if (!w[k]) errors.push(`${tag}: 缺字段 ${k}`);
  }
  if (!w.w) continue;

  /* 词条与口语形式：允许短语、连字符、斜杠、重音、缩写点；禁止破坏页面/数据的字符 */
  for (const [label, v] of [["词条 w", w.w], ["口语形式 say", w.say]]) {
    if (!v) continue;
    if (/[\r\n\\]/.test(v)) errors.push(`${tag}: ${label} 含换行或反斜杠`);
    if (/[\u0000-\u001f\u007f]/.test(v)) errors.push(`${tag}: ${label} 含控制字符`);
    if (/\s{2,}/.test(v)) warns.push(`${tag}: ${label} 含连续空格`);
  }

  if (seen.has(w.w)) errors.push(`${tag}: 词条重复`);
  seen.add(w.w);
  const nk = norm(w.w);
  if (seenNorm.has(nk)) warns.push(`${tag}: 归一化后与别的词条重复（${nk}）`);
  seenNorm.add(nk);

  if (!catIds.has(w.cat)) errors.push(`${tag}: 分类 ${w.cat} 不存在`);
  if (!LEVELS.has(w.level)) errors.push(`${tag}: 难度 ${w.level} 非法（应为 A1 / A2 / A2+）`);
  if (!PARTS.has(w.part)) errors.push(`${tag}: 口语环节 ${w.part} 非法（应为 Part 1 / Part 2）`);
  if (w.src && !SRCS.has(w.src)) errors.push(`${tag}: 来源 ${w.src} 非法`);
  bump(stat.level, w.level);
  bump(stat.src, w.src || "(空)");
  bump(stat.part, w.part);
  bump(stat.scene, w.scene);

  if (/\s/.test(w.w)) stat.phrase++;
  if (/[^a-z\s'-]/i.test(w.w)) stat.special++;
  if (w.ipa) stat.ipa++;
  if (w.col) stat.col++;
  if (w.ex) stat.ex++;
  if (w.topic) stat.topic++;
  if (w.core) stat.core++;
  if (w.say && w.say !== w.w) stat.sayDiff++;
  if (/\b(color|favorite|meter|neighbor|math|cookies)\b/i.test(w.w)) stat.usSpell++;

  /* 考官提问的中文翻译 qzh：必须有中文、无英文残留/占位符、同一英文提问中文一致 */
  if (w.qzh) {
    stat.qzh++;
    if (!/[\u4e00-\u9fff]/.test(w.qzh)) errors.push(`${tag}: qzh 不含中文 → ${w.qzh}`);
    if (/undefined|NaN|\{\w+\}|[A-Za-z]/.test(w.qzh)) errors.push(`${tag}: qzh 含英文残留或占位符 → ${w.qzh}`);
    if (w.q) {
      if (qZhMap.has(w.q) && qZhMap.get(w.q) !== w.qzh) {
        errors.push(`${tag}: 同一英文提问出现不同中文 → ${w.q} / ${w.qzh} vs ${qZhMap.get(w.q)}`);
      }
      qZhMap.set(w.q, w.qzh);
    }
  }

  /* 口语对话三要素：提问 / 回答 / 场景 */
  if (w.q && w.say) {
    if (!/[.!?…"']$/.test(w.q.trim())) warns.push(`${tag}: 考官提问缺少句末标点 → ${w.q}`);
    if (leakRe(w.say).test(w.q)) {
      errors.push(`${tag}: 考官提问里出现了目标词「${w.say}」，填空题会泄题 → ${w.q}`);
    }
  }
  if (w.q && w.q.length > 120) warns.push(`${tag}: 考官提问偏长`);

  if (w.s) {
    const s = w.s.trim();
    if (!/[.!?"'…!]$/.test(s)) errors.push(`${tag}: 考生回答缺少句末标点 → ${w.s}`);
    const len = s.split(/\s+/).length;
    stat.lenSum += len;
    if (len > stat.lenMax) { stat.lenMax = len; stat.lenMaxW = w.w; }
    if (len > 22) stat.longSentence++;

    /* 关键：回答里必须能按 say 定位并挖出空，与 Games.gap / Games.highlight 一致 */
    if (w.say) {
      const hit = locate(s, w.say);
      if (!hit) {
        errors.push(`${tag}: 回答里定位不到 say「${w.say}」，句子填空会挖不出空 → ${w.s}`);
      } else {
        const gapped = s.slice(0, hit.start) + "______" + s.slice(hit.end);
        if (gapped === s) errors.push(`${tag}: 挖空前后相同，句子填空异常`);
      }
    }
  }
}

const p = n => `${n} (${(n / words.length * 100).toFixed(1)}%)`;
console.log(`\n词库：${cats.length} 个分类 / ${words.length} 个词条 / ${seen.size} 个不重复词`);
console.log(`难度：A1 ${stat.level.A1 || 0} · A2 ${stat.level.A2 || 0} · A2+ ${stat.level["A2+"] || 0}`);
console.log(`来源：2000 ${stat.src["2000"] || 0} · official ${stat.src.official || 0} · both ${stat.src.both || 0} · core ${stat.src.core || 0}`);
console.log(`口语环节：Part 1 ${stat.part["Part 1"] || 0} · Part 2 ${stat.part["Part 2"] || 0}`);
console.log(`话题场景：${Object.entries(stat.scene).map(([k, v]) => k + " " + v).join(" · ")}`);
console.log(`元信息：英式音标 ${stat.ipa} · 常见搭配 ${stat.col} · 官方示例 ${stat.ex} · 官方主题 ${stat.topic} · 手写精讲 ${stat.core}`);
console.log(`中文提问：${p(stat.qzh)} 词条带 qzh · ${qZhMap.size} 种不同英文提问均有一致中文翻译`);
console.log(`词条形态：多词短语/固定搭配 ${p(stat.phrase)} · 含标点或重音字符 ${stat.special} · say 与词条不同 ${stat.sayDiff}`);
console.log(`口语回答：平均 ${(stat.lenSum / words.length).toFixed(1)} 词 · 最长 ${stat.lenMax} 词（${stat.lenMaxW}）· 超过 22 词 ${stat.longSentence} 条`);
console.log(`拼写提示：词条含疑似美式拼写 ${stat.usSpell} 个（词表来自官方/教辅原文，不判错，仅供老师核对）`);

if (stat.longSentence) warns.push(`共 ${stat.longSentence} 条口语回答超过 22 词，已记入统计`);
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
console.log("\n✅ 全部通过：字段（含 qzh 中文提问）、分类、难度、环节、场景、考官提问不泄题且中文一致、回答含目标词且可挖空、句末标点、无重复。");
