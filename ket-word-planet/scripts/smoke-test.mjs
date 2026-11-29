/* 运行时冒烟测试：node scripts/smoke-test.mjs
 * -------------------------------------------------------------------------
 * 用一个最小 DOM 桩加载全部 5 个脚本，逐个渲染视图、模拟点击 / 输入 / 键盘，
 * 确认 2,552 词大词库下每个页面都能正常生成 HTML、游戏循环不抛异常、
 * 页面里不出现 undefined / NaN，且难度筛选、搜索、主题筛选、分页都可用。
 * 不需要安装任何依赖，也不需要真实浏览器。
 * ------------------------------------------------------------------------- */
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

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

// 0. 词库规模（用户明确要求 2000+）
check("词库 · 达到 2000+ 词", words.length >= 2000, words.length + " 词");
check("词库 · 11 个主题岛", cats.length === 11, cats.length + " 个");
check("词库 · 全部带难度分级", words.every(w => ["A1", "A2", "A2+"].includes(w.level)));
check("词库 · 短语/标点词条例句仍含目标词",
      words.every(w => !w.s || w.s.toLowerCase().includes(w.w.toLowerCase())));

// 1. 首页
renderIsClean("首页");
check("首页 · 含 11 个分类", (html().match(/class="cat-card"/g) || []).length === 11);
check("首页 · 含 5 个游戏", (html().match(/class="game-card"/g) || []).length === 5);
check("首页 · 显示 2,552 词", /2[,，]?552/.test(html()));
check("首页 · 4 个难度筛选", (html().match(/data-action="level"/g) || []).length === 4);

// 2. 学习卡片（用真实主题岛 id m3，而非旧版 food）
click("open-cat", { cat: "m3" }); renderIsClean("学习卡片");
check("学习卡片 · 显示元信息行", html().includes('class="meta-row"'));
check("学习卡片 · 含随机抽卡", html().includes('data-action="study-random"'));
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

// 4. 句子填空（大词库下必须仍能挖出空）
click("start-game", { game: "sentence" }); renderIsClean("句子填空");
check("句子填空 · 出现挖空", html().includes("<mark>______</mark>"));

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

// 9. 词库页（大词库支撑：搜索 / 主题 / 分页 / 难度）
click("words"); renderIsClean("全部词库");
check("词库 · 有搜索框", html().includes('id="wordSearch"'));
check("词库 · 有官方主题下拉", html().includes('id="topicSelect"'));
check("词库 · 有分页器", html().includes('class="pager"'));
check("词库 · 每页 ≤ 40 行", (html().match(/class="word-row"/g) || []).length <= 40);
check("词库 · 显示总词数", /2[,，]?552/.test(html()));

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
console.log("✅ 冒烟测试通过：所有视图与游戏循环、难度筛选、搜索、分页均可正常运行。");
