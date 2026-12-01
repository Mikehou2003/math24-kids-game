/* 运行时冒烟测试：node scripts/smoke-test.mjs
 * -------------------------------------------------------------------------
 * 用一个最小 DOM 桩加载全部 5 个脚本，逐个渲染视图、模拟点击 / 输入 / 键盘，
 * 确认 2,552 词大词库 + KET 口语情景对话下每个页面都能正常生成 HTML、
 * 游戏循环不抛异常、页面里不出现 undefined / NaN，
 * 且考官提问中英双语气泡（qzh）、Part / 场景标签、难度筛选、搜索、主题筛选、分页都可用。
 * 不需要安装任何依赖，也不需要真实浏览器。
 * ------------------------------------------------------------------------- */
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEMANTIC_FIX, NEGATIVE_RE } from "./semantic-fix.mjs";
import { auditAll } from "./semantic-audit.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const QA_OVERRIDE = JSON.parse(fs.readFileSync(path.join(root, "data/source/qa-override.json"), "utf8"));

class ClassList {
  constructor() { this.s = new Set(); }
  add(...c) { c.forEach(x => this.s.add(x)); }
  remove(...c) { c.forEach(x => this.s.delete(x)); }
  toggle(c, on) { on ? this.s.add(c) : this.s.delete(c); }
  contains(c) { return this.s.has(c); }
}
class El {
  constructor(id) {
    this.id = id; this.dataset = {}; this.style = {}; this.classList = new ClassList();
    this._html = ""; this.textContent = ""; this.className = ""; this.offsetWidth = 0;
    this.value = ""; this._focused = false;
  }
  set innerHTML(v) { this._html = String(v); }
  get innerHTML() { return this._html; }
  appendChild() {} remove() {}
  addEventListener() {}
  querySelectorAll() { return []; }
  focus() { this._focused = true; }
  setSelectionRange() {}
}

const els = {
  app: new El("app"), toast: new El("toast"), sparks: new El("sparks"),
  fb: new El("fb"), sortBox: new El("sortBox"), spellBox: new El("spellBox"),
  shadowText: new El("shadowText"),
  wordSearch: new El("wordSearch"), topicSelect: new El("topicSelect")
};

const listeners = {};
const mem = {};
let timerId = 0;
const noopTimer = () => ++timerId;

const speechSynthesis = {
  getVoices: () => [],
  addEventListener: () => {},
  speak: () => {},
  cancel: () => {},
  resume: () => {}
};

const sandbox = {
  console,
  window: {
    speechSynthesis,
    scrollTo: () => {},
    confirm: () => true,
    App: null
  },
  document: {
    getElementById: id => els[id] || new El(id),
    querySelectorAll: () => [],
    createElement: () => new El("spark"),
    addEventListener: (type, fn) => { listeners[type] = fn; }
  },
  localStorage: {
    getItem: k => (k in mem ? mem[k] : null),
    setItem: (k, v) => { mem[k] = String(v); },
    removeItem: k => { delete mem[k]; }
  },
  speechSynthesis,
  SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } },
  Audio: class { constructor(u) { this.src = u; } play() { return Promise.resolve(); } },
  setTimeout: noopTimer,
  clearTimeout: () => {},
  encodeURIComponent
};

const ctx = vm.createContext(sandbox);
for (const f of ["data/words.js", "js/speech.js", "js/store.js", "js/games.js", "js/app.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });
}
const { KET_CATEGORIES: cats, KET_WORDS: words } = (() => {
  const c = vm.createContext({ console });
  vm.runInContext(fs.readFileSync(path.join(root, "data/words.js"), "utf8") +
    "\n;this.__D = { KET_CATEGORIES, KET_WORDS };", c);
  return c.__D;
})();

// 把 HTML 属性里的实体还原成真实词条，保证 wordOf() 能精确命中
const decode = s => String(s)
  .replace(/&amp;/g, "&").replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const escRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const leakRe = say => new RegExp("(^|[^a-z])" + escRe(say) + "([^a-z]|$)", "i");
const normW = s => String(s || "").toLowerCase()
  .replace(/[（）()]/g, "").replace(/\s*\/\s*/g, "/").replace(/\s+/g, " ").trim();

const checks = [];
function check(name, cond, extra) {
  checks.push({ name, ok: !!cond, extra });
  console.log(`${cond ? "✅" : "❌"} ${name}${cond ? "" : "  → " + extra}`);
}
function html() { return els.app.innerHTML; }
function click(action, data, say) {
  const target = {
    dataset: say ? { say: say.text, kind: say.kind } : Object.assign({ action }, data || {}),
    closest(sel) {
      if (sel === "[data-say]") return say ? this : null;
      if (sel === "[data-action]") return say ? null : this;
      return null;
    }
  };
  listeners.click({ target });
}
function renderIsClean(label) {
  const h = html();
  check(label + " · 渲染非空", h.length > 200, "HTML 长度 " + h.length);
  check(label + " · 无 undefined/NaN", !/undefined|NaN/.test(h),
        (h.match(/.{0,60}(undefined|NaN).{0,60}/) || [""])[0]);
}

// 0. 词库规模 + KET 口语对话字段
check("词库 · 达到 2000+ 词", words.length >= 2000, words.length + " 词");
check("词库 · 11 个主题岛", cats.length === 11, cats.length + " 个");
check("词库 · 全部带难度分级", words.every(w => ["A1", "A2", "A2+"].includes(w.level)));
check("词库 · 短语/标点词条回答仍含 say",
      words.every(w => !w.s || w.s.toLowerCase().includes(String(w.say || w.w).toLowerCase())));
check("词库 · 全部词条有口语对话字段",
      words.every(w => w.q && w.qzh && w.part && w.scene && w.say && w.s && w.szh));
const qzhMap = new Map();
let qzhSame = true;
for (const w of words) {
  if (qzhMap.has(w.q) && qzhMap.get(w.q) !== w.qzh) qzhSame = false;
  qzhMap.set(w.q, w.qzh);
}
check("词库 · 全部考官提问有中文翻译 qzh",
      words.every(w => w.qzh && /[\u4e00-\u9fff]/.test(w.qzh)));
check("词库 · qzh 无英文残留/占位符/undefined",
      words.every(w => !/undefined|NaN|\{\w+\}|[A-Za-z]/.test(w.qzh || "")));
check("词库 · 同一英文提问中文翻译一致", qzhSame, "存在同 q 不同 qzh");
check("词库 · 每种考官提问逐条有中文",
      qzhMap.size >= 90 && [...qzhMap.values()].every(v => /[\u4e00-\u9fff]/.test(v || "")),
      "不同提问 " + qzhMap.size + " 种");
check("词库 · 考官提问零泄题",
      words.every(w => !leakRe(w.say || w.w).test(w.q || "")));
check("词库 · Part 1 与 Part 2 都覆盖",
      words.some(w => w.part === "Part 1") && words.some(w => w.part === "Part 2"));
check("词库 · 话题场景齐全", new Set(words.map(w => w.scene)).size >= 10);
check("词库 · 场景问法来自官方题型",
      words.some(w => /Tell me something about/.test(w.q)) &&
      words.some(w => /Say why or why not/.test(w.q)));

// 0b. 考生回答中文翻译（ansZh）与语义安全（第五阶段）
check("词库 · 全部词条有考生回答中文翻译 ansZh",
      words.every(w => w.ansZh && /[\u4e00-\u9fff]/.test(w.ansZh)));
// 词条自带英文缩写（DVD / T-shirt / PC …）出现在中文里是标准中文表达，允许；其余英文字母仍拦截
const strayLatin = w => (String(w.ansZh || "").match(/[A-Za-z]+/g) || [])
  .filter(x => !String(w.w || "").toLowerCase().includes(x.toLowerCase()));
check("词库 · ansZh 是纯中文句意翻译（无场景前缀/词义括注/英文残留）",
      words.every(w => w.ansZh && !/【|】|undefined|NaN|\{\w+\}/.test(w.ansZh) && strayLatin(w).length === 0),
      (words.filter(w => w.ansZh && (/【|】|undefined|NaN|\{\w+\}/.test(w.ansZh) || strayLatin(w).length))
        .slice(0, 3).map(w => w.w + ": " + w.ansZh).join(" / ")) || "");
check("词库 · 共享语义审计零命中（与构建期/校验期同规则）",
      auditAll(words).total === 0,
      auditAll(words).problems.slice(0, 3).map(p => p.w + ": " + p.issues[0]).join(" / "));
check("词库 · 历史语义安全改写表保留 200+ 条审查记录",
      Object.keys(SEMANTIC_FIX).length >= 200, Object.keys(SEMANTIC_FIX).length + " 条");
const LIKE_RE = /\b(?:I really like|I like|I'd like to|I would like to|My favourite|I enjoy|I'd choose|I love|I've always liked)\b|sounds exciting|good fun|fun and relaxing|easy to enjoy/i;
const unsafeWords = words.filter(w => NEGATIVE_RE.test(w.zh || "") && LIKE_RE.test(w.s || ""));
check("词库 · 负面语义词零喜好句", unsafeWords.length === 0,
      unsafeWords.slice(0, 5).map(w => w.w + ": " + w.s).join(" / "));
const byW = new Map(words.map(w => [w.w.toLowerCase(), w]));
const safeFix = (word, needle) => {
  const x = byW.get(word);
  return !!x && x.s.includes(needle) && !/I (really )?like|I'd like|favourite|I enjoy|I love/i.test(x.s);
};
check("语义安全 · injury 改写成运动热身防受伤", safeFix("injury", "warm up"));
check("语义安全 · kiss 改成儿童家庭亲情", safeFix("kiss", "mum"));
check("语义安全 · die 改成植物科普", safeFix("die", "Plants"));
check("语义安全 · steal 改成诚实教育", safeFix("steal", "wrong"));
check("语义安全 · pollution 改成环保", safeFix("pollution", "pollution"));
check("语义安全 · cough 改成卫生习惯", safeFix("cough", "cover my mouth"));
check("语义安全 · be late for 不再有 I usually be 病句",
      !!byW.get("be late for") && !/I usually be/.test(byW.get("be late for").s));
check("最终问答 · 附件 2,552 条逐条生效（q / qzh / s / ansZh 与词库一致）",
      QA_OVERRIDE.length === words.length && QA_OVERRIDE.every(o => {
        const x = words.find(w => normW(w.w) === normW(o.w));
        return x && x.q === o.q && x.qzh === o.qzh && x.s === o.s && x.ansZh === o.ansZh;
      }));

// 1. 首页
renderIsClean("首页");
check("首页 · 含 11 个分类", (html().match(/class="cat-card"/g) || []).length === 11);
check("首页 · 含 5 个游戏", (html().match(/class="game-card"/g) || []).length === 5);
check("首页 · 显示 2,552 词", /2[,，]?552/.test(html()));
check("首页 · 4 个难度筛选", (html().match(/data-action="level"/g) || []).length === 4);
check("首页 · 说明口语实战对话", html().includes("KET 口语实战对话"));
check("首页 · 说明两句英文都配中文翻译", html().includes("两句英文下面都直接跟着中文翻译"));

// 2. 学习卡片（用真实主题岛 id m3）
click("open-cat", { cat: "m3" }); renderIsClean("学习卡片");
check("学习卡片 · 显示元信息行", html().includes('class="meta-row"'));
check("学习卡片 · 含随机抽卡", html().includes('data-action="study-random"'));
check("学习卡片 · 显示考官提问气泡", html().includes('class="bubble bubble--examiner"'));
check("学习卡片 · 考官气泡含中文翻译 qzh", html().includes('class="bubble-zh"'));
check("学习卡片 · 显示考生回答气泡", html().includes('class="bubble bubble--candidate"'));
check("学习卡片 · 考生气泡含中文翻译 ansZh",
      /class="bubble bubble--candidate"[\s\S]*?class="bubble-zh"/.test(html()));
check("学习卡片 · 显示 Part 与话题标签",
      html().includes('class="part-tag"') && html().includes('class="scene-tag"'));
check("学习卡片 · 可分别听提问与回答",
      html().includes("听考官提问") && html().includes("听考生回答"));
click("study-next"); renderIsClean("学习卡片·下一张");
click("study-prev"); renderIsClean("学习卡片·上一张");
click("study-random"); renderIsClean("学习卡片·随机一个");
click("shadow"); check("跟读三步不抛异常", true);
click("say", null, { text: "apple", kind: "word" }); check("发音按钮可用", true);

// 3. 听音选词（含答题反馈）
click("start-game", { game: "listen" }); renderIsClean("听音选词");
check("听音选词 · 4 个选项", (html().match(/class="opt"/g) || []).length === 4);
click("opt", { i: "0" }); check("答题后显示反馈", els.fb.innerHTML.includes("feedback"));
click("next"); renderIsClean("听音选词·下一题");

// 4. 句子填空（大词库下必须仍能挖出空，且题面给考官提问）
click("start-game", { game: "sentence" }); renderIsClean("句子填空");
check("句子填空 · 出现挖空", html().includes("<mark>______</mark>"));
check("句子填空 · 题面显示考官提问",
      /class="bubble bubble--examiner[^"]*"[\s\S]*?class="bubble-text">[^<]{10,}/.test(html()));
check("句子填空 · 考官气泡含中文提问",
      /class="bubble bubble--examiner[^"]*"[\s\S]*?class="bubble-zh"/.test(html()));
check("句子填空 · 考生气泡含中文翻译",
      /class="bubble bubble--candidate[^"]*"[\s\S]*?class="bubble-zh"/.test(html()));
check("句子填空 · 标注口语环节与场景",
      html().includes("part-tag") && html().includes("scene-tag"));

// 5. 单词回家（从渲染结果里取真实分类 id，兼容短语词条）
click("start-game", { game: "sort" }); renderIsClean("单词回家");
check("单词回家 · 3 个篮子", (html().match(/class="basket"/g) || []).length === 3);
const chipRaw = (html().match(/data-action="word-chip" data-w="([^"]+)"/) || [])[1];
const chip = chipRaw ? decode(chipRaw) : words[0].w;
click("word-chip", { w: chip }); check("选中单词不抛异常", true);
const basketCat = (html().match(/data-action="basket" data-cat="([^"]+)"/) || [])[1] || cats[0].id;
click("basket", { cat: basketCat }); renderIsClean("单词回家·投放后");

// 6. 字母拼拼
click("start-game", { game: "spell" }); renderIsClean("字母拼拼");
const tile = (html().match(/data-id="(\d+)"/) || [])[1];
click("tile", { id: tile }); renderIsClean("字母拼拼·点字母后");
click("spell-check"); check("拼写检查不抛异常", true);

// 7. 每日挑战 / 结果页
click("start-game", { game: "daily" }); renderIsClean("每日挑战");
click("again"); renderIsClean("再玩一次");

// 8. 设置 / 说明
click("settings"); renderIsClean("设置页");
check("设置页 · 提示英式语音状态", html().includes("en-GB") || html().includes("英式"));
check("设置页 · 含难度切换", (html().match(/data-action="level"/g) || []).length === 4);
click("seg", { key: "rate", val: "0.72" }); renderIsClean("设置·改语速");
click("seg", { key: "source", val: "browser" }); renderIsClean("设置·改音源");
click("help"); renderIsClean("玩法说明");
check("玩法说明 · 写明 2,552 词来源", html().includes("2,552") && html().includes("KET 2000"));
check("玩法说明 · 写明口语题型依据",
      html().includes("A2 Key for Schools Speaking") && html().includes("Part 2"));
check("玩法说明 · 写明 qzh 中文翻译", html().includes("qzh") && html().includes("中文翻译"));

// 9. 词库页（大词库支撑：搜索 / 主题 / 分页 / 难度 / 口语环节标签）
click("words"); renderIsClean("全部词库");
check("词库 · 有搜索框", html().includes('id="wordSearch"'));
check("词库 · 有官方主题下拉", html().includes('id="topicSelect"'));
check("词库 · 有分页器", html().includes('class="pager"'));
check("词库 · 每页 ≤ 40 行", (html().match(/class="word-row"/g) || []).length <= 40);
check("词库 · 显示总词数", /2[,，]?552/.test(html()));
check("词库 · 每行标注口语环节与场景", html().includes('class="word-part"'));
check("词库 · 每行标注考官提问中文", html().includes('class="word-row-zh"'));
check("词库 · 每行标注考生回答中文", html().includes('class="word-row-zh word-row-zh--ans"'));

if (listeners.input) {
  els.wordSearch.value = "apple";
  listeners.input({ target: { id: "wordSearch", value: "apple" } });
  renderIsClean("词库·搜索 apple");
  check("词库 · 搜索命中 apple", html().includes("apple"));
  check("词库 · 搜索后重绘保持焦点", els.wordSearch._focused === true);
  listeners.input({ target: { id: "wordSearch", value: "" } });
}
if (listeners.change) {
  listeners.change({ target: { id: "topicSelect", value: "all" } });
  renderIsClean("词库·主题筛选");
}
click("level", { level: "A1" }); renderIsClean("词库·切到 A1");
check("词库 · A1 筛出 809 词", html().includes("809"));
click("word-page", { delta: "1" }); renderIsClean("词库·下一页");
click("level", { level: "all" });
click("filter", { cat: "m1" }); renderIsClean("词库·筛选主题岛");
click("filter", { cat: "all" });
click("reset"); renderIsClean("重置后首页");

// 10. 键盘事件
if (listeners.keydown) {
  listeners.keydown({ key: "Escape" }); renderIsClean("Esc 回首页");
}

const failed = checks.filter(c => !c.ok);
console.log(`\n共 ${checks.length} 项检查，失败 ${failed.length} 项。`);
if (failed.length) process.exit(1);
console.log("✅ 冒烟测试通过：所有视图与游戏循环、考官提问中英双语气泡、难度筛选、搜索、分页均可正常运行。");
