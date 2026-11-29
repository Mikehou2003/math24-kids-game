/* =========================================================================
 * 生成 data/words.js
 * -------------------------------------------------------------------------
 * 数据来源（均已随仓库保存在 data/source/）：
 *   - KET_2000_Plus_Vocabulary.xlsx  → 2,188 词（10 主题模块 + A1/A2/A2+ 分级 + 搭配）
 *   - KET_A2_Key官方完整词汇背诵表_2025版.xlsx → 1,728 官方词（音标 / 官方示例）+ 25 官方主题索引
 *   - data/core-words.json → 120 个手写精讲词（真实情境例句，优先级最高）
 * 合并去重后约 2,549 词。
 *
 * 运行：node scripts/build-words.mjs
 * ========================================================================= */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const A = JSON.parse(fs.readFileSync(path.join(ROOT, "data/source/ket2000.json"), "utf8"));
const B = JSON.parse(fs.readFileSync(path.join(ROOT, "data/source/ket_a2_official.json"), "utf8"));
const CORE = JSON.parse(fs.readFileSync(path.join(ROOT, "data/core-words.json"), "utf8"));

/* ---------- 10 大主题模块（来自 2000 词表的「主题模块」列） ---------- */
const MODULES = [
  { id: "m1",  theme: "模块1：个人信息与家庭社交",     name: "家人与朋友",   en: "People & Family",      emoji: "👨‍👩‍👧", color: "#EE7BA0" },
  { id: "m2",  theme: "模块2：居家环境与日常用品",     name: "居家与用品",   en: "Home & Things",        emoji: "🏠", color: "#8B72DF" },
  { id: "m3",  theme: "模块3：饮食烹饪与餐厅点餐",     name: "饮食与餐厅",   en: "Food & Dining",        emoji: "🍎", color: "#FF8A65" },
  { id: "m4",  theme: "模块4：学校学科与职场工作",     name: "学校与工作",   en: "School & Work",        emoji: "🎒", color: "#5B8DEF" },
  { id: "m5",  theme: "模块5：兴趣运动与娱乐媒体",     name: "兴趣与娱乐",   en: "Hobbies & Media",      emoji: "⚽", color: "#EF9B2F" },
  { id: "m6",  theme: "模块6：交通出行与城市建筑",     name: "交通与城市",   en: "Travel & Places",      emoji: "🚌", color: "#3E9FE0" },
  { id: "m7",  theme: "模块7：购物服饰与数字时间",     name: "购物与服饰",   en: "Shopping & Clothes",   emoji: "👕", color: "#22B39A" },
  { id: "m8",  theme: "模块8：身体医疗与情绪感受",     name: "身体与感受",   en: "Body & Feelings",      emoji: "😊", color: "#E4665C" },
  { id: "m9",  theme: "模块9：自然天气与动植物地理",   name: "自然与天气",   en: "Nature & Weather",     emoji: "☀️", color: "#5DBB63" },
  { id: "m10", theme: "模块10：核心高频词与固定搭配",  name: "高频词与搭配", en: "Core Words & Phrases", emoji: "⭐", color: "#F2A93B" },
  { id: "m11", theme: "",                              name: "官方补充词",   en: "Official Extras",      emoji: "📘", color: "#7A8CA8" }
];
const THEME2ID = new Map(MODULES.map(m => [m.theme, m.id]));
const OLD_CAT2ID = {
  food: "m3", animals: "m9", school: "m4", family: "m1", home: "m2",
  clothes: "m7", transport: "m6", nature: "m9", sports: "m5", feelings: "m8"
};

/* 官方 25 主题 -> 模块（用于「官方独有词」归类） */
const TOPIC2ID = {
  "饮食": "m3", "旅行与交通": "m6", "体育运动": "m5", "娱乐与媒体": "m5",
  "工作与职业": "m4", "健康、医疗与运动": "m8", "房屋与家居": "m2",
  "服装与配饰": "m7", "教育": "m4", "时间": "m7", "通信与科技": "m10",
  "家人与朋友": "m1", "地点：建筑物": "m6", "自然世界": "m9",
  "爱好与休闲": "m5", "购物": "m7", "家用电器": "m2", "文件与文本": "m10",
  "地点：城镇": "m6", "地点：乡村": "m9", "度量与计量": "m10",
  "天气": "m9", "服务": "m10", "颜色": "m7",
  "个人感受、观点与经历（形容词）": "m8", "个人感受、观点与经历": "m8",
  "地点与方向": "m6", "食物与饮料": "m3"
};

/* ---------- 归一化 ---------- */
const norm = s => String(s || "").toLowerCase()
  .replace(/[（）()]/g, "")
  .replace(/\s*\/\s*/g, "/")
  .replace(/\s+/g, " ")
  .trim();

function cleanZh(raw) {
  if (!raw) return "KET 词汇";
  let t = String(raw).split(/[\r\n]/)[0].trim();
  // 去掉官方释义列里重复的词性前缀，如 "n. "、"det. / pron. "、"vi. "
  t = t.replace(/^(?:\s*[a-z]+\.\s*(?:\/\s*[a-z]+\.\s*)?){1,4}/i, "");
  t = t.replace(/\s+/g, " ").replace(/[,，]/g, "；").replace(/[;；]{2,}/g, "；").trim();
  const parts = t.split(/[；;]/).filter(Boolean).slice(0, 3);
  t = parts.join("；");
  if (t.length > 28) t = t.slice(0, 28) + "…";
  return t || "KET 词汇";
}

function posShort(raw) {
  if (!raw) return "";
  const m = String(raw).match(/^((?:[a-z]+\.\s*)+)/i);
  return m ? m[1].replace(/\s+/g, "") : String(raw).split(/\s/)[0].slice(0, 12);
}

function firstLine(raw) {
  if (!raw) return "";
  return String(raw).split(/[\r\n]/).map(x => x.trim()).filter(Boolean)[0] || "";
}

/* ---------- 例句模板：英文含 {w}，中文含 {m}（词义），永远合法、永远含目标词 ---------- */
const CARRIER = [
  { en: 'Can you spell "{w}"?',          zh: '你会拼「{m}」吗？' },
  { en: 'I learned "{w}" today.',        zh: '我今天学了「{m}」。' },
  { en: 'Listen to the word "{w}".',     zh: '听一听「{m}」这个词。' },
  { en: 'Please say "{w}" again.',       zh: '请再说一遍「{m}」。' },
  { en: 'Do you know the word "{w}"?',   zh: '你认识「{m}」这个词吗？' },
  { en: '"{w}" is a KET word.',          zh: '「{m}」是 KET 词汇。' },
  { en: 'Look at this word: "{w}".',     zh: '看看这个词：「{m}」。' },
  { en: 'The word "{w}" is useful.',     zh: '「{m}」这个词很有用。' }
];
const CTX = {
  adj: [
    { en: 'It is very {w}.',        zh: '它很「{m}」。' },
    { en: 'This one is {w}.',       zh: '这个很「{m}」。' },
    { en: 'I feel {w} today.',      zh: '我今天感觉很「{m}」。' }
  ],
  verb: [
    { en: 'Can you {w}?',           zh: '你会「{m}」吗？' },
    { en: 'Please {w} now.',        zh: '现在请「{m}」。' },
    { en: 'I can {w}.',             zh: '我会「{m}」。' }
  ],
  noun: []
};
// 这些虚词/系动词不适合套进 "Can you be?" 之类的情境句，统一用载体句
const NO_CONTEXT = new Set([
  "be", "am", "is", "are", "was", "were", "do", "does", "did", "have", "has", "had",
  "can", "could", "will", "would", "shall", "should", "may", "might", "must",
  "a", "an", "the", "this", "that", "these", "those", "it", "i", "you", "he", "she",
  "we", "they", "my", "your", "his", "her", "our", "their", "not", "no", "yes",
  "and", "or", "but", "if", "so", "than", "as", "at", "in", "on", "to", "of", "for",
  "with", "from", "by", "up", "out", "off", "about", "above", "across", "after"
]);

function groupOf(pos) {
  const p = String(pos || "").toLowerCase();
  if (/^adj|\/adj/.test(p)) return "adj";
  if (/^v|phr\.v|\/v/.test(p)) return "verb";
  return "noun";
}
function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function pick(arr, key) { return arr[hash(key) % arr.length]; }

function makeSentence(w, zh, pos) {
  const g = groupOf(pos);
  const canCtx = /^[a-z]{2,}$/i.test(w) && !NO_CONTEXT.has(w.toLowerCase());
  const pool = canCtx && CTX[g].length
    ? (hash(w) % 2 === 0 ? CTX[g] : CARRIER)
    : CARRIER;
  const t = pick(pool, w);
  let en = t.en.replace(/\{w\}/g, w);
  // "a.m."." 这类缩写词会多出一个句点，去掉末尾重复的标点
  if (/\.$/.test(w)) en = en.replace(/"\.$/, '"');
  return {
    s: en,
    szh: t.zh.replace(/\{m\}/g, zh)
  };
}

/* ---------- emoji：精讲词原图 + 中文释义关键词 → 兜底用模块图 ---------- */
const EMOJI = new Map(CORE.map(x => [norm(x.w), x.emoji]));
const ZH_EMOJI = [
  [/狗/, "🐶"], [/猫/, "🐱"], [/鸟/, "🐦"], [/鱼/, "🐟"], [/马/, "🐴"],
  [/兔/, "🐰"], [/虎/, "🐯"], [/象/, "🐘"], [/猴/, "🐵"], [/羊/, "🐑"],
  [/鸭/, "🦆"], [/狮/, "🦁"], [/牛/, "🐮"], [/猪/, "🐷"], [/熊/, "🐻"],
  [/书|课本/, "📖"], [/笔/, "✏️"], [/纸/, "📄"], [/包/, "🎒"], [/学校|教室/, "🏫"],
  [/车|巴士|公交/, "🚌"], [/火车/, "🚆"], [/飞机/, "✈️"], [/船/, "⛵"], [/自行车/, "🚲"],
  [/雨/, "🌧️"], [/雪/, "❄️"], [/风/, "🌬️"], [/云/, "☁️"], [/太阳/, "☀️"],
  [/海|河|湖/, "🌊"], [/山/, "⛰️"], [/树|花|草/, "🌳"], [/水果|苹果|香蕉/, "🍎"],
  [/面包|蛋糕|饼/, "🍰"], [/牛奶|饮料|果汁/, "🥛"], [/肉|鸡|饭|汤/, "🍲"],
  [/医院|医生|药/, "🏥"], [/病|疼|痛/, "🤒"], [/眼|耳|手|脚|头/, "👀"],
  [/衣|裤|裙|帽|鞋|袜/, "👕"], [/钱|购物|买/, "💰"], [/钟|表|时间/, "🕰️"],
  [/电话|手机|电脑/, "📱"], [/音乐|歌/, "🎵"], [/电影|电视/, "🎬"],
  [/足球|篮球|网球|运动/, "⚽"], [/游泳/, "🏊"], [/跑/, "🏃"], [/生日|礼物|聚会/, "🎂"],
  [/门|窗|床|桌|椅|灯|房|家/, "🏠"], [/厨房|做饭|烹饪/, "🍳"]
];
function emojiFor(w, zh, catId, fallback) {
  const k = norm(w);
  if (EMOJI.has(k)) return EMOJI.get(k);
  for (const [re, e] of ZH_EMOJI) if (re.test(zh)) return e;
  return fallback;
}

/* ---------- 官方主题索引：词 -> 官方主题 ---------- */
const TOPIC_OF = new Map();
for (const t of B.topics) {
  const k = norm(t.word);
  if (!TOPIC_OF.has(k)) TOPIC_OF.set(k, t.topic_cn);
}
const OFFICIAL = new Map();
for (const e of B.word_entries) {
  const k = norm(e.word);
  if (!OFFICIAL.has(k)) OFFICIAL.set(k, e);
}

/* ---------- 合并 ---------- */
const words = new Map();
function put(key, entry) {
  if (!words.has(key)) words.set(key, entry);
}

for (const e of A.word_entries) {
  const w = String(e.word || "").trim();
  if (!w) continue;
  const k = norm(w);
  const cat = THEME2ID.get(e.theme) || "m10";
  const zh = cleanZh(e.meaning);
  const sent = makeSentence(w, zh, posShort(e.pos));
  const off = OFFICIAL.get(k);
  const topic = TOPIC_OF.get(k) || "";
  put(k, {
    w, zh, cat, emoji: emojiFor(w, zh, cat, MODULES.find(m => m.id === cat).emoji),
    s: sent.s, szh: sent.szh,
    pos: posShort(e.pos), level: (e.level || "A2").trim(),
    ipa: off ? (off.ipa || "").trim() : "",
    col: (e.collocation || "").trim(),
    ex: off ? firstLine(off.example).slice(0, 120) : "",
    topic,
    src: off ? "both" : "2000",
    core: false
  });
}

let officialOnly = 0;
for (const e of B.word_entries) {
  const w = String(e.word || "").trim();
  if (!w) continue;
  const k = norm(w);
  if (words.has(k)) continue;             // 已在 2000 表里，前面已回填音标/示例
  officialOnly++;
  const zh = cleanZh(e.meaning);
  const cat = TOPIC2ID[TOPIC_OF.get(k)] || "m11";
  const sent = makeSentence(w, zh, posShort(e.pos));
  put(k, {
    w, zh, cat, emoji: emojiFor(w, zh, cat, MODULES.find(m => m.id === cat).emoji),
    s: sent.s, szh: sent.szh,
    pos: posShort(e.pos), level: "A2",
    ipa: (e.ipa || "").trim(),
    col: "",
    ex: firstLine(e.example).slice(0, 120),
    topic: TOPIC_OF.get(k) || "",
    src: "official",
    core: false
  });
}

/* ---------- 120 精讲词覆盖：保留手写例句与配图，补上源数据元信息 ---------- */
for (const c of CORE) {
  const k = norm(c.w);
  const cat = OLD_CAT2ID[c.cat] || "m10";
  const base = words.get(k) || {};
  words.set(k, {
    w: c.w, zh: c.zh, cat, emoji: c.emoji, s: c.s, szh: c.szh,
    pos: base.pos || "", level: "A1",
    ipa: base.ipa || "", col: base.col || "", ex: base.ex || "",
    topic: base.topic || "", src: "core", core: true
  });
}

/* ---------- 输出 ---------- */
const list = [...words.values()].sort((a, b) => a.w.localeCompare(b.w, "en"));
const header = `/* =========================================================================
 * KET 单词星球 · 词库（自动生成，请勿手工编辑）
 * 生成命令：node scripts/build-words.mjs
 * 来源：KET 2000 Plus 词表(2,188) + Cambridge A2 Key 官方完整词汇表 2025(1,728)
 *       + 120 个手写精讲词 → 合并去重 ${list.length} 词
 *
 * w 词条 / zh 中文 / cat 主题模块 / emoji / s 可填空短句 / szh 中文提示
 * pos 词性 / level 难度 A1|A2|A2+ / ipa 英式音标 / col 常见搭配
 * ex 官方示例 / topic 官方主题 / src 来源 / core 是否手写精讲词
 * ========================================================================= */

`;
const catsJs = "const KET_CATEGORIES = " + JSON.stringify(MODULES.map(({ id, name, en, emoji, color }) =>
  ({ id, name, en, emoji, color })), null, 2) + ";\n\n";
const wordsJs = "const KET_WORDS = [\n" + list.map(x => "  " + JSON.stringify(x)).join(",\n") + "\n];\n\n" +
  "if (typeof module !== \"undefined\" && module.exports) {\n  module.exports = { KET_CATEGORIES, KET_WORDS };\n}\n";

fs.writeFileSync(path.join(ROOT, "data/words.js"), header + catsJs + wordsJs, "utf8");

const byLevel = {}, byCat = {}, bySrc = {};
for (const x of list) {
  byLevel[x.level] = (byLevel[x.level] || 0) + 1;
  byCat[x.cat] = (byCat[x.cat] || 0) + 1;
  bySrc[x.src] = (bySrc[x.src] || 0) + 1;
}
console.log("生成 data/words.js");
console.log("  总词条:", list.length, "| 官方独有:", officialOnly, "| 精讲:", list.filter(x => x.core).length);
console.log("  难度:", byLevel);
console.log("  来源:", bySrc);
console.log("  模块:", byCat);
console.log("  多词/短语:", list.filter(x => /\s/.test(x.w)).length,
            "| 有音标:", list.filter(x => x.ipa).length,
            "| 有搭配:", list.filter(x => x.col).length,
            "| 有官方示例:", list.filter(x => x.ex).length);
