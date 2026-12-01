/* 词库体检：node scripts/validate-data.mjs
 * -------------------------------------------------------------------------
 * 针对 2,552 词 + KET 口语情景对话：检查字段完整、分类/难度/环节/场景合法、
 * 考官提问不泄题、考官提问中文翻译 qzh 与考生回答中文翻译 ansZh 齐全且为纯中文、
 * 用户最终附件问答（data/source/qa-override.json）2,552 条逐条生效、
 * 语义安全（负面语义词不得出现喜好句）、
 * 考生回答里能定位到 say 并挖出空（整词查找兼容短语/标点/重音）、句末标点、
 * 词条与 say 不含会破坏页面的字符、无重复，并打印完整构成统计。
 * 词库由 scripts/build-words.mjs 生成；改词请改生成脚本/附件覆盖源，不要手改 words.js。
 * ------------------------------------------------------------------------- */
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEMANTIC_FIX, NEGATIVE_RE } from "./semantic-fix.mjs";
import { auditAll } from "./semantic-audit.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const code = fs.readFileSync(path.join(root, "data/words.js"), "utf8");
const QA_OVERRIDE = JSON.parse(fs.readFileSync(path.join(root, "data/source/qa-override.json"), "utf8"));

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
/* 与 build-words.mjs 的 norm 一致（去括号字符、斜杠归一），用于匹配 SEMANTIC_FIX 的 key */
const normKey = s => String(s || "").toLowerCase()
  .replace(/[（）()]/g, "").replace(/\s*\/\s*/g, "/").replace(/\s+/g, " ").trim();
const bump = (o, k) => { o[k] = (o[k] || 0) + 1; };
const escRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const leakRe = say => new RegExp("(^|[^a-z])" + escRe(say) + "([^a-z]|$)", "i");
/* 语义安全：中文释义为负面语义的词，回答里不允许出现这些「喜欢/想试试」表达 */
const LIKE_RE = /\b(?:I really like|I like|I'd like to|I would like to|My favourite|I enjoy|I'd choose|I love|I've always liked)\b|sounds exciting|good fun|fun and relaxing|easy to enjoy/i;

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
  ipa: 0, col: 0, ex: 0, topic: 0, core: 0, qzh: 0, ansZh: 0, semFix: 0, unsafe: 0,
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
  for (const k of ["w", "zh", "cat", "emoji", "q", "qzh", "s", "szh", "ansZh", "part", "scene", "say", "level"]) {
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

  /* 考生回答的中文句意翻译 ansZh：必须是纯中文，不含场景前缀 / 词义括注 / 英文残留。
     例外：词条本身自带的英文缩写（DVD / T-shirt / DVD player / PC / IT …）
     出现在中文里是标准中文表达（「T恤衫」「DVD 播放机」），予以放行；
     其余任何英文字母仍一律拦截。 */
  if (w.ansZh) {
    stat.ansZh++;
    if (!/[\u4e00-\u9fff]/.test(w.ansZh)) errors.push(`${tag}: ansZh 不含中文 → ${w.ansZh}`);
    if (/【|】|undefined|NaN|\{\w+\}/.test(w.ansZh))
      errors.push(`${tag}: ansZh 含场景前缀/词义括注/占位符 → ${w.ansZh}`);
    const latin = (w.ansZh.match(/[A-Za-z]+/g) || []);
    const inWord = String(w.w || "").toLowerCase();
    const stray = latin.filter(x => !inWord.includes(x.toLowerCase()));
    if (stray.length) errors.push(`${tag}: ansZh 含词条外的英文残留 → ${w.ansZh}（${stray.join(",")}）`);
  }

  /* 语义安全：中文释义为负面语义的词，回答里绝不能出现「喜欢 / 想试试」句式 */
  if (SEMANTIC_FIX[normKey(w.w)]) stat.semFix++;
  if (NEGATIVE_RE.test(w.zh || "") && LIKE_RE.test(w.s || "")) {
    stat.unsafe++;
    errors.push(`${tag}: 负面语义「${w.zh}」却用了喜好句 → ${w.s}`);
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

/* ---------- 共享语义安全断言（与 build-words.mjs 构建期同一套规则）----------
 * 四轮全库审查锁定的荒谬句 / 病句 / 答非所问 / 不适龄模式，逐词复核。 */
const audit = auditAll(words);
for (const p of audit.problems) {
  for (const issue of p.issues) errors.push(`语义安全 · ${p.w}: ${issue}`);
}
console.log(`共享语义审计：${words.length} 词逐条复核 · 命中问题 ${audit.total} 条`);

/* ---------- 用户最终附件问答：逐条确认真的写进了词库 ----------
 * 两份桌面 Excel 合并为 data/source/qa-override.json（2,552 条）。
 * 逐条核对 q / qzh / s / ansZh 与词库一致，且每条的提问不泄题、回答可挖空。 */
const byKey = new Map(words.map(w => [normKey(w.w), w]));
let qaOk = 0;
for (const o of QA_OVERRIDE) {
  const w = byKey.get(normKey(o.w));
  if (!w) { errors.push(`QA_OVERRIDE: 词条 ${o.w} 在词库中不存在`); continue; }
  if (w.q !== o.q) errors.push(`QA_OVERRIDE: ${o.w} 的英文提问未写入词库 → ${w.q}`);
  if (w.qzh !== o.qzh) errors.push(`QA_OVERRIDE: ${o.w} 的提问中文未写入词库 → ${w.qzh}`);
  if (w.s !== o.s) errors.push(`QA_OVERRIDE: ${o.w} 的英文回答未写入词库 → ${w.s}`);
  if (w.ansZh !== o.ansZh) errors.push(`QA_OVERRIDE: ${o.w} 的回答中文未写入词库 → ${w.ansZh}`);
  if (!o.s.toLowerCase().includes(String(w.say || w.w).toLowerCase()))
    errors.push(`QA_OVERRIDE: ${o.w} 的句子里找不到 say「${w.say}」 → ${o.s}`);
  if (leakRe(String(w.say || w.w)).test(o.q))
    errors.push(`QA_OVERRIDE: ${o.w} 的考官提问泄题 → ${o.q}`);
  if (!o.qzh || !/[\u4e00-\u9fff]/.test(o.qzh))
    errors.push(`QA_OVERRIDE: ${o.w} 的考官提问缺中文翻译`);
  qaOk++;
}
if (qaOk !== QA_OVERRIDE.length || QA_OVERRIDE.length !== words.length)
  errors.push(`QA_OVERRIDE 覆盖数不符：生效 ${qaOk} / 源 ${QA_OVERRIDE.length} / 词库 ${words.length}`);

/* ---------- 用户点名的关键词：逐条断言改写结果 ---------- */
const FIX_ASSERT = [
  ["injury", "warm up", /I (really )?like|I'd like|favourite|I enjoy/i],
  ["kiss", "mum", /I (really )?like|I'd like|favourite|I enjoy/i],
  ["die", "Plants", /I (really )?like|I'd like|favourite|I enjoy/i],
  ["steal", "wrong", /I (really )?like|I'd like|favourite|I enjoy/i],
  ["alcohol", "still a child", /I (really )?like|I'd like|favourite|I enjoy/i],
  ["headache", "short rest", /I (really )?like|I'd like|favourite|I enjoy/i],
  ["pollute", "walk to school", /I (really )?like|I'd like|favourite|I enjoy/i],
  ["cough", "cover my mouth", /I (really )?like|I'd like|favourite|I enjoy/i],
  ["be late for", "leave home early", /I usually be/i]
];
for (const [word, needle, bad] of FIX_ASSERT) {
  const w = words.find(x => x.w.toLowerCase() === word);
  if (!w) { errors.push(`关键词断言: 词库里找不到 ${word}`); continue; }
  if (!w.s.includes(needle)) errors.push(`关键词断言: ${word} 的回答不是预期改写 → ${w.s}`);
  if (bad.test(w.s)) errors.push(`关键词断言: ${word} 的回答仍含不合理表达 → ${w.s}`);
}

const p = n => `${n} (${(n / words.length * 100).toFixed(1)}%)`;
console.log(`\n词库：${cats.length} 个分类 / ${words.length} 个词条 / ${seen.size} 个不重复词`);
console.log(`难度：A1 ${stat.level.A1 || 0} · A2 ${stat.level.A2 || 0} · A2+ ${stat.level["A2+"] || 0}`);
console.log(`来源：2000 ${stat.src["2000"] || 0} · official ${stat.src.official || 0} · both ${stat.src.both || 0} · core ${stat.src.core || 0}`);
console.log(`口语环节：Part 1 ${stat.part["Part 1"] || 0} · Part 2 ${stat.part["Part 2"] || 0}`);
console.log(`话题场景：${Object.entries(stat.scene).map(([k, v]) => k + " " + v).join(" · ")}`);
console.log(`元信息：英式音标 ${stat.ipa} · 常见搭配 ${stat.col} · 官方示例 ${stat.ex} · 官方主题 ${stat.topic} · 手写精讲 ${stat.core}`);
console.log(`中文翻译：考官 qzh ${p(stat.qzh)}（${qZhMap.size} 种提问中文一致）· 考生 ansZh ${p(stat.ansZh)}`);
console.log(`最终问答覆盖：附件 ${QA_OVERRIDE.length} 条逐条生效 ${qaOk} 条 · 历史语义安全改写表 ${Object.keys(SEMANTIC_FIX).length} 条（命中词 ${stat.semFix}）· 负面语义喜好句 ${stat.unsafe} 条`);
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
console.log("\n✅ 全部通过：字段（含 qzh 考官中文 / ansZh 考生中文）、分类、难度、环节、场景、考官提问不泄题且中文一致、回答含目标词且可挖空、附件问答 2,552 条逐条生效、负面词零喜好句、句末标点、无重复。");
