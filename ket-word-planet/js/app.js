/* =========================================================================
 * KET 单词星球 · 主程序（视图路由 / 交互 / 游戏循环）
 * 无框架、无构建、无第三方依赖，双击 index.html 即可运行。
 * ========================================================================= */

(() => {
  "use strict";

  const appEl = document.getElementById("app");
  const toastEl = document.getElementById("toast");
  const sparksEl = document.getElementById("sparks");

  // Speech 模块内部会用到 App.toast，先挂到全局
  window.App = { toast: showToast };

  const esc = s => String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  const GAMES = [
    { id: "listen",   emoji: "🎧", name: "听音选词", desc: "听伦敦音，从 4 个词里找出它",        color: "#4A7DFF", n: 8,  types: ["listen"] },
    { id: "sentence", emoji: "📖", name: "句子填空", desc: "在 KET 小句子里补回缺的词",          color: "#22B487", n: 8,  types: ["sentence"] },
    { id: "sort",     emoji: "🏠", name: "单词回家", desc: "把 6 个词送回同类的小岛",            color: "#EF9B2F", n: 6,  types: ["sort"] },
    { id: "spell",    emoji: "🔤", name: "字母拼拼", desc: "听发音，把打乱的字母排成单词",       color: "#8B72DF", n: 6,  types: ["spell"] },
    { id: "daily",    emoji: "⭐", name: "每日挑战", desc: "听音 + 例句混合，按遗忘曲线出题",    color: "#E4665C", n: 10, types: ["listen", "sentence"] }
  ];

  const state = {
    view: "home", cat: null, studyIdx: 0, filter: "all",
    level: "all", wordQuery: "", wordPage: 1, topicFilter: "all",
    gameId: null, questions: [], qi: 0, answered: false, nextTimer: null,
    roundTotal: 0, roundCorrect: 0, roundStars: 0, wrongWords: [],
    sort: null, spell: null, spellList: [], spellIdx: 0,
    shadowTimers: []
  };
  const PAGE_SIZE = 40;
  const LEVELS = [
    { id: "all", name: "全部" }, { id: "A1", name: "A1 基础" },
    { id: "A2", name: "A2 核心" }, { id: "A2+", name: "A2+ 冲刺" }
  ];

  /** 当前难度下可见的词（游戏、学习卡、词库都基于它） */
  function activeWords() {
    return state.level === "all" ? KET_WORDS : KET_WORDS.filter(w => w.level === state.level);
  }
  function levelChipHtml() {
    return LEVELS.map(l =>
      `<button class="filter-chip ${state.level === l.id ? "filter-chip--on" : ""}"
               data-action="level" data-level="${l.id}">${l.name}</button>`).join("");
  }

  /* --------------------------------------------------------------------- */
  /* 小工具                                                                */
  /* --------------------------------------------------------------------- */
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("toast--show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove("toast--show"), 2000);
  }

  function sparks(n) {
    n = n || 10;
    for (let i = 0; i < n; i++) {
      const el = document.createElement("span");
      el.className = "spark";
      el.textContent = ["⭐", "✨", "🌟", "🎉"][i % 4];
      el.style.left = (20 + Math.random() * 60) + "%";
      el.style.top = (35 + Math.random() * 35) + "%";
      el.style.animationDelay = (Math.random() * 0.25) + "s";
      sparksEl.appendChild(el);
      setTimeout(() => el.remove(), 1400);
    }
  }

  function clearTimers() {
    clearTimeout(state.nextTimer);
    state.shadowTimers.forEach(clearTimeout);
    state.shadowTimers = [];
  }

  const highlight = (s, w) => Games.highlight(s, w);

  function catOf(id) { return KET_CATEGORIES.find(c => c.id === id) || KET_CATEGORIES[0]; }
  function wordOf(w) { return KET_WORDS.find(x => x.w === w); }

  /* --------------------------------------------------------------------- */
  /* 通用骨架                                                              */
  /* --------------------------------------------------------------------- */
  function topbar() {
    const st = Store.stats(activeWords());
    return `
    <header class="topbar"><div class="topbar-inner">
      <div class="brand" data-action="home">
        <span class="brand-logo">🌍</span>
        <span><span class="brand-name">KET 单词星球</span><br><span class="brand-sub">标准英式发音 · Cambridge A2 Key</span></span>
      </div>
      <div class="top-actions">
        <span class="pill">⭐ ${st.stars}</span>
        <span class="pill">🔥 ${st.streak} 天</span>
        <button class="icon-btn" data-action="settings" title="发音设置">⚙️</button>
      </div>
    </div></header>`;
  }

  function render() {
    clearTimers();
    const views = {
      home: viewHome, study: viewStudy, mcq: viewMCQ, sort: viewSort,
      spell: viewSpell, result: viewResult, settings: viewSettings,
      help: viewHelp, words: viewWords
    };
    appEl.innerHTML = topbar() + `<main class="wrap">${(views[state.view] || viewHome)()}</main>`;
    window.scrollTo(0, 0);
    afterRender();
  }

  function afterRender() {
    if (state.view === "mcq") {
      const q = state.questions[state.qi];
      if (q && q.autoSpeak && !state.answered) {
        setTimeout(() => Speech.speak(q.autoSpeak, { word: true }), 420);
      }
    }
    if (state.view === "study") {
      const w = currentStudyWord();
      Store.markSeen(w.w);
      setTimeout(() => Speech.speak(w.w, { word: true }), 420);
    }
    if (state.view === "settings") Speech.refresh();
    if (state.view === "words" && state._focusSearch) {
      state._focusSearch = false;
      const el = document.getElementById("wordSearch");
      if (el && typeof el.focus === "function") {
        el.focus();
        if (typeof el.setSelectionRange === "function") {
          const n = String(el.value || "").length;
          el.setSelectionRange(n, n);
        }
      }
    }
  }

  function goHome() { state.view = "home"; render(); }

  /* --------------------------------------------------------------------- */
  /* 首页                                                                  */
  /* --------------------------------------------------------------------- */
  function viewHome() {
    const st = Store.stats(activeWords());
    const cats = KET_CATEGORIES.map(c => {
      const pct = Store.mastery(c.id, activeWords());
      const count = activeWords().filter(w => w.cat === c.id).length;
      return `
      <div class="cat-card" data-action="open-cat" data-cat="${c.id}">
        <span class="cat-count">${count} 词</span>
        <div class="cat-emoji">${c.emoji}</div>
        <div class="cat-name">${c.name}</div>
        <div class="cat-en">${c.en}</div>
        <div class="cat-bar"><div class="cat-bar-fill" style="width:${pct}%;background:${c.color}"></div></div>
      </div>`;
    }).join("");

    const games = GAMES.map(g => `
      <button class="game-card" data-action="start-game" data-game="${g.id}" style="border-color:${g.color}22">
        <div class="game-emoji">${g.emoji}</div>
        <div class="game-name">${g.name}</div>
        <div class="game-desc">${g.desc}</div>
        <span class="game-go" style="color:${g.color}">开始玩 →</span>
      </button>`).join("");

    return `
      <section class="hero">
        <h1>${KET_WORDS.length.toLocaleString()} 个 KET 单词，一起闯关！</h1>
        <p>🔊 2,552 词来自 KET 2000 表 + 剑桥 A2 Key 官方表。<b>每个词都是一段 KET 口语实战对话</b>——考官怎么问、你用完整句怎么答，<b>两句英文下面都直接跟着中文翻译</b>，全部标准英式发音。回答按 Cambridge「In Use」教材风格写，真实、合理、对孩子有积极意义。先听问答、再开口跟读、最后玩游戏把它「拽」出来。</p>
        <button class="btn" data-action="start-game" data-game="daily">⭐ 开始今天的挑战</button>
        <div class="hero-emoji">🚀</div>
      </section>

      <div class="level-bar">
        <span class="level-label">🎚️ 难度</span>${levelChipHtml()}
        <span class="level-note">当前 ${activeWords().length.toLocaleString()} 词 · 三年级建议从 A1 开始</span>
      </div>

      <div class="stat-row">
        <div class="stat"><div class="stat-num">${st.learned}</div><div class="stat-label">已学单词</div></div>
        <div class="stat"><div class="stat-num">${st.due}</div><div class="stat-label">今天该复习</div></div>
        <div class="stat"><div class="stat-num">${st.mastered}</div><div class="stat-label">已经记牢</div></div>
        <div class="stat"><div class="stat-num">${KET_WORDS.length.toLocaleString()}</div><div class="stat-label">词库总量</div></div>
      </div>

      <div class="info-box" style="margin-top:14px">
        📊 词库构成：<b>2,552 词条</b> = 仅 KET 2000 的 825 + 两表重合 1,246 + 官方独有 361 + 手写精讲 120 ｜
        分级 A1 809 / A2 1,144 / A2+ 599 ｜ 1,723 词带英式音标、499 词带常见搭配、252 词带官方示例、855 词带官方主题（25 类）。
      </div>

      <div class="section-head">
        <h2 class="section-title">🏝️ 第一步 · 按类认识新朋友</h2>
        <span class="section-sub">11 个主题岛，先从一个岛开始，不必一次面对 2,552 个陌生词</span>
        <span class="section-link" data-action="words">查看全部词库 →</span>
      </div>
      <div class="cat-grid">${cats}</div>

      <div class="section-head">
        <h2 class="section-title">🎮 第二步 · 玩游戏把它想起来</h2>
        <span class="section-sub">打乱分类出题，练的是「从脑子里找词」，不是「看着词表读」</span>
        <span class="section-link" data-action="help">玩法与原理 →</span>
      </div>
      <div class="game-grid">${games}</div>

      <div class="footer">
        建议每天 10–15 分钟：先用难度筛选锁定 A1 → 看 1 个岛的学习卡 → 跟读 → 再玩 2 个小游戏。<br>
        进度只保存在这台设备的浏览器里 · 词库由 <code>scripts/build-words.mjs</code> 从两份官方词表生成
      </div>`;
  }

  /* --------------------------------------------------------------------- */
  /* 学习卡片                                                              */
  /* --------------------------------------------------------------------- */
  function studyList() {
    const list = activeWords().filter(w => w.cat === state.cat);
    return list.length ? list : KET_WORDS.filter(w => w.cat === state.cat);
  }
  function currentStudyWord() {
    const list = studyList();
    return list[((state.studyIdx % list.length) + list.length) % list.length];
  }
  function metaRow(w) {
    const bits = [];
    if (w.ipa) bits.push(`<span class="meta-item">🔉 ${esc(w.ipa)}</span>`);
    if (w.pos) bits.push(`<span class="meta-item">📎 ${esc(w.pos)}</span>`);
    if (w.level) bits.push(`<span class="meta-item">🎚️ ${esc(w.level)}</span>`);
    if (w.topic) bits.push(`<span class="meta-item">🏷️ ${esc(w.topic)}</span>`);
    if (w.core) bits.push(`<span class="meta-item meta-item--core">⭐ 精讲词</span>`);
    return bits.length ? `<div class="meta-row">${bits.join("")}</div>` : "";
  }
  function extraRow(w) {
    const bits = [];
    if (w.col) bits.push(`<div class="extra-line">🔗 <b>常见搭配</b> ${esc(w.col)}</div>`);
    if (w.ex) bits.push(`<div class="extra-line">📘 <b>官方示例</b> ${esc(w.ex)}</div>`);
    return bits.length ? `<div class="extra-box">${bits.join("")}</div>` : "";
  }

  function viewStudy() {
    const c = catOf(state.cat);
    const list = studyList();
    const idx = ((state.studyIdx % list.length) + list.length) % list.length;
    const w = list[idx];
    const pct = Math.round(((idx + 1) / list.length) * 100);

    return `
      <div class="section-head" style="margin-top:22px">
        <h2 class="section-title">${c.emoji} ${c.name} · 学习卡片</h2>
        <span class="section-sub">第 ${idx + 1} / ${list.length} 张 · 每张都会自动读一遍</span>
        <span class="section-link" data-action="home">← 回首页</span>
      </div>
      <div class="progress"><div class="progress-fill" style="width:${pct}%"></div></div>

      <div class="card study-card">
        <div class="study-emoji">${w.emoji}</div>
        <div class="study-word">${esc(w.w)}</div>
        <div class="study-zh">${esc(w.zh)}</div>
        ${metaRow(w)}
        <button class="speak-big" data-say="${esc(w.w)}" data-kind="word" title="再听一次">🔊</button>
        <div class="btn-row" style="justify-content:center;margin-top:0">
          <button class="btn btn--soft btn--small" data-say="${esc(w.w)}" data-kind="spell">🔤 听拼读</button>
          <button class="btn btn--soft btn--small" data-say="${esc(w.q)}" data-kind="sentence">🎙️ 听考官提问</button>
          <button class="btn btn--soft btn--small" data-say="${esc(w.s)}" data-kind="sentence">💬 听考生回答</button>
          <button class="btn btn--ghost btn--small" data-action="shadow">🗣️ 跟我读</button>
        </div>

        <div class="dialog-head">
          <span class="part-tag">${esc(w.part)}</span>
          <span class="scene-tag">🏷️ ${esc(w.scene)}</span>
          <span class="dialog-src">KET 口语实战对话</span>
        </div>
        <div class="dialog">
          <div class="bubble bubble--examiner">
            <div class="bubble-who">🎙️ 考官 / 同伴</div>
            <div class="bubble-text">${esc(w.q)}</div>
            ${w.qzh ? `<div class="bubble-zh">${esc(w.qzh)}</div>` : ""}
          </div>
          <div class="bubble bubble--candidate">
            <div class="bubble-who">🧒 你（考生）</div>
            <div class="bubble-text">${highlight(w.s, w.say || w.w)}</div>
            ${w.ansZh ? `<div class="bubble-zh">${esc(w.ansZh)}</div>` : ""}
          </div>
        </div>
        ${w.say && w.say !== w.w ? `<div class="say-note">💡 口语里说作 <b>${esc(w.say)}</b>（词表里写作 ${esc(w.w)}）</div>` : ""}
        ${extraRow(w)}

        <div class="shadow-box" id="shadowText" style="margin-top:16px">
          🗣️ 跟读三步：听一遍 → 自己大声读一遍 → 再听一遍比一比。开口说过 的词，比只看过的词记得牢得多。
        </div>

        <div class="study-nav">
          <button class="btn btn--ghost" data-action="study-prev">← 上一个</button>
          <button class="btn btn--soft" data-action="study-random">🔀 随机一个</button>
          <button class="btn btn--primary" data-action="study-next">认识了，下一个 →</button>
        </div>
        <div class="btn-row" style="justify-content:center">
          <button class="btn btn--soft btn--small" data-action="start-game" data-game="listen">🎧 去玩听音选词</button>
        </div>
      </div>`;
  }

  function shadowRead() {
    const w = currentStudyWord();
    const el = document.getElementById("shadowText");
    if (!el) return;
    state.shadowTimers.forEach(clearTimeout);
    state.shadowTimers = [];
    const set = (ms, txt, speak) => state.shadowTimers.push(setTimeout(() => {
      el.textContent = txt;
      if (speak) Speech.speak(w.w, { word: true });
    }, ms));
    set(0,    "🎧 第 1 步：认真听 " + w.w, true);
    set(1700, "🗣️ 第 2 步：该你啦！大声读 3 遍 " + w.w, false);
    set(5000, "🎧 第 3 步：再听一遍，比一比像不像", true);
    set(7000, "👏 真棒！开口读过的词会记得更久。点「下一个」继续吧。", false);
  }

  /* --------------------------------------------------------------------- */
  /* 选择题（听音选词 / 句子填空 / 每日挑战）                               */
  /* --------------------------------------------------------------------- */
  function viewMCQ() {
    const q = state.questions[state.qi];
    const g = GAMES.find(x => x.id === state.gameId) || GAMES[0];
    const pct = Math.round((state.qi / state.questions.length) * 100);
    const stage = q.type === "listen"
      ? `<div class="q-stage">
           <button class="speak-big" data-say="${esc(q.word.w)}" data-kind="word">🔊</button>
           <div class="muted">点喇叭再听一遍 · 听到的是标准英式发音</div>
         </div>`
      : `<div class="q-stage">
           ${q.prompt ? `<div class="dialog-head" style="margin:0 0 8px">
             <span class="part-tag">${esc(q.part)}</span><span class="scene-tag">🏷️ ${esc(q.scene)}</span>
           </div>` : ""}
           <div class="dialog" style="margin:0 0 10px">
             ${q.prompt ? `<div class="bubble bubble--examiner bubble--compact">
               <div class="bubble-who">🎙️ 考官 / 同伴</div>
               <div class="bubble-text">${esc(q.prompt)}</div>
               ${q.promptZh ? `<div class="bubble-zh">${esc(q.promptZh)}</div>` : ""}
             </div>` : ""}
             <div class="bubble bubble--candidate bubble--compact">
               <div class="bubble-who">🧒 你（考生）应该这样回答：</div>
               <div class="sentence">${esc(q.gap).replace("______", "<mark>______</mark>")}</div>
               ${(q.answerZh || q.gapZh) ? `<div class="bubble-zh">${esc(q.answerZh || q.gapZh)}</div>` : ""}
             </div>
           </div>
           <button class="btn btn--soft btn--small" data-say="${esc(q.fullSentence)}" data-kind="sentence">🔊 听整句（提示）</button>
         </div>`;

    const opts = q.options.map((o, i) => `
      <button class="opt" data-action="opt" data-i="${i}">
        <span class="opt-num">${i + 1}</span>
        ${o.emoji ? `<div class="opt-emoji">${o.emoji}</div>` : ""}
        <div class="opt-main">${esc(o.main)}</div>
        ${o.sub ? `<div class="opt-sub">${esc(o.sub)}</div>` : ""}
      </button>`).join("");

    return `
      <div class="section-head" style="margin-top:22px">
        <h2 class="section-title">${g.emoji} ${g.name}</h2>
        <span class="section-sub">第 ${state.qi + 1} / ${state.questions.length} 题</span>
        <span class="section-link" data-action="home">← 退出</span>
      </div>
      <div class="progress"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div class="q-panel">
        <div class="q-title">${q.title}</div>
        <div class="q-tip">${q.tip}</div>
        ${stage}
        <div class="options">${opts}</div>
        <div id="fb"></div>
      </div>`;
  }

  function answer(i) {
    if (state.answered) return;
    state.answered = true;
    const q = state.questions[state.qi];
    const ok = i === q.answer;

    Store.record(q.word.w, ok);
    if (ok) {
      state.roundCorrect++; state.roundStars++; Store.addStars(1); sparks();
    } else {
      addWrong(q.word);
    }

    document.querySelectorAll(".opt").forEach((el, idx) => {
      if (idx === q.answer) el.classList.add("opt--correct");
      else if (idx === i) el.classList.add("opt--wrong");
      else el.classList.add("opt--dim");
    });

    const fb = document.getElementById("fb");
    fb.innerHTML = `
      <div class="feedback ${ok ? "feedback--ok" : "feedback--no"}">
        <span>${ok
          ? `🎉 太棒了！+1 ⭐ &nbsp; ${esc(q.word.w)} · ${esc(q.word.zh)}`
          : `💡 记住它：<u>${esc(q.word.w)}</u> · ${esc(q.word.zh)}　<span class="muted">这个词马上还会再出现一次</span>`}</span>
        <button class="btn btn--ghost btn--small" style="margin-left:auto" data-action="next">下一题 →</button>
      </div>`;

    // 无论对错都再听一遍词 + 例句：让「正确的声音」最后留在大脑里
    Speech.speakSequence([
      { text: q.word.w, word: true },
      { text: q.fullSentence, word: false }
    ]);
    state.nextTimer = setTimeout(nextQuestion, 2800);
  }

  function nextQuestion() {
    clearTimeout(state.nextTimer);
    if (state.qi + 1 >= state.questions.length) { showResult(); return; }
    state.qi++; state.answered = false; render();
  }

  /* --------------------------------------------------------------------- */
  /* 单词回家（分类）                                                      */
  /* --------------------------------------------------------------------- */
  function viewSort() {
    const s = state.sort;
    const baskets = s.cats.map(c => `
      <div class="basket" data-action="basket" data-cat="${c.id}">
        <div class="basket-emoji">${c.emoji}</div>
        <div class="basket-name">${c.name}</div>
        <div class="basket-count">已收 ${countPlaced(c.id)} / 2</div>
      </div>`).join("");

    const chips = s.remaining.map(w => `
      <button class="word-chip ${s.chosenWord && s.chosenWord.w === w.w ? "word-chip--chosen" : ""}"
              data-action="word-chip" data-w="${esc(w.w)}">
        ${w.emoji} ${esc(w.w)}
      </button>`).join("") || `<div class="muted" style="padding:10px">全部送回家啦！🎉</div>`;

    return `
      <div class="section-head" style="margin-top:22px">
        <h2 class="section-title">🏠 单词回家</h2>
        <span class="section-sub">已送 ${s.placed} / ${s.words.length} 个 · 点单词就能听发音</span>
        <span class="section-link" data-action="home">← 退出</span>
      </div>
      <div class="progress"><div class="progress-fill" style="width:${Math.round(s.placed / s.words.length * 100)}%"></div></div>
      <div class="q-panel" id="sortBox">
        <div class="q-title">先点一个单词，再点它属于的小岛</div>
        <div class="q-tip">同类词一起认，记得快 —— 但游戏里会打乱顺序，逼你真的想起来</div>
        <div class="baskets">${baskets}</div>
        <div class="word-pool">${chips}</div>
        <div id="fb"></div>
      </div>`;
  }

  function countPlaced(catId) {
    return state.sort.words.filter(w => w.cat === catId && state.sort.remaining.indexOf(w) < 0).length;
  }

  function sortSelect(w) {
    state.sort.chosenWord = w;
    Speech.speak(w.w, { word: true });
    document.querySelectorAll(".word-chip").forEach(el =>
      el.classList.toggle("word-chip--chosen", el.dataset.w === w.w));
  }

  function sortPlace(catId) {
    const s = state.sort;
    if (!s.chosenWord) { showToast("先点一个单词，再点小岛哦 🙂"); return; }
    const w = s.chosenWord;
    const ok = w.cat === catId;
    Store.record(w.w, ok);

    if (ok) {
      s.tries = s.tries || {};
      const firstTry = !s.tries[w.w];
      s.remaining = s.remaining.filter(x => x.w !== w.w);
      s.placed++;
      s.chosenWord = null;
      state.roundCorrect++;
      if (firstTry) { state.roundStars++; Store.addStars(1); sparks(8); }
      showToast(`✅ ${w.w} 回到 ${catOf(catId).name}！`);
      Speech.speak(w.w, { word: true });
      render();
      if (s.remaining.length === 0) state.nextTimer = setTimeout(showResult, 800);
    } else {
      s.tries = s.tries || {};
      s.tries[w.w] = (s.tries[w.w] || 0) + 1;
      if (s.tries[w.w] === 1) addWrong(w);
      const box = document.getElementById("sortBox");
      box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake");
      showToast(`🤔 ${w.w} 不是这一家，再想想～`);
      Speech.speak(w.w, { word: true });
    }
  }

  /* --------------------------------------------------------------------- */
  /* 字母拼拼                                                              */
  /* --------------------------------------------------------------------- */
  function setupSpell() {
    const w = state.spellList[state.spellIdx];
    state.spell = { word: w, tiles: Games.tiles(w.w), picked: [], tries: 0, locked: false };
    setTimeout(() => Speech.speak(w.w, { word: true }), 380);
  }

  function viewSpell() {
    const sp = state.spell;
    const w = sp.word;
    const slots = w.w.split("").map((_, i) => {
      const p = sp.picked[i];
      return `<div class="slot ${p ? "slot--filled" : ""}" data-action="slot" data-i="${i}">${p ? esc(p.ch) : ""}</div>`;
    }).join("");
    const tiles = sp.tiles.map(t =>
      `<button class="tile ${t.used ? "tile--used" : ""}" data-action="tile" data-id="${t.id}">${esc(t.ch)}</button>`
    ).join("");

    return `
      <div class="section-head" style="margin-top:22px">
        <h2 class="section-title">🔤 字母拼拼</h2>
        <span class="section-sub">第 ${state.spellIdx + 1} / ${state.spellList.length} 个 · 听发音，把字母排好</span>
        <span class="section-link" data-action="home">← 退出</span>
      </div>
      <div class="progress"><div class="progress-fill" style="width:${Math.round(state.spellIdx / state.spellList.length * 100)}%"></div></div>
      <div class="q-panel" id="spellBox">
        <div class="q-stage">
          <div class="play-emoji">${w.emoji}</div>
          <div class="play-zh">${esc(w.zh)}</div>
          <button class="speak-big" data-say="${esc(w.w)}" data-kind="word">🔊</button>
        </div>
        <div class="spell-slots">${slots}</div>
        <div class="tile-pool">${tiles}</div>
        <div class="btn-row" style="justify-content:center">
          <button class="btn btn--soft btn--small" data-say="${esc(w.w)}" data-kind="spell">🔤 听逐字母拼读</button>
          <button class="btn btn--primary" data-action="spell-check">检查 ✓</button>
        </div>
        <div id="fb"></div>
      </div>`;
  }

  function spellPick(id) {
    if (state.spell.locked) return;
    const t = state.spell.tiles.find(x => x.id === Number(id));
    if (!t || t.used) return;
    t.used = true;
    state.spell.picked.push({ ch: t.ch, id: t.id });
    render();
  }

  function spellRemove(i) {
    if (state.spell.locked) return;
    const p = state.spell.picked[i];
    if (!p) return;
    const t = state.spell.tiles.find(x => x.id === p.id);
    if (t) t.used = false;
    state.spell.picked.splice(i, 1);
    render();
  }

  function spellCheck() {
    const sp = state.spell;
    if (sp.locked) return;
    const guess = sp.picked.map(p => p.ch).join("");
    if (!guess) { showToast("先点下面的字母排一排～"); return; }
    const box = document.getElementById("spellBox");

    if (guess === sp.word.w) {
      sp.locked = true;
      Store.record(sp.word.w, true);
      state.roundCorrect++;
      if (sp.tries === 0) { state.roundStars++; Store.addStars(1); sparks(); }
      Speech.spell(sp.word.w);   // 词 → 逐字母 → 词，把拼写和声音绑在一起
      document.getElementById("fb").innerHTML =
        `<div class="feedback feedback--ok">🎉 拼对啦！${esc(sp.word.w)} · ${esc(sp.word.zh)}　+1 ⭐</div>`;
      state.nextTimer = setTimeout(() => {
        if (state.spellIdx + 1 >= state.spellList.length) { showResult(); return; }
        state.spellIdx++; setupSpell(); render();
      }, 2200);
    } else {
      sp.tries++;
      if (sp.tries === 1) addWrong(sp.word);
      box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake");
      showToast("还差一点点，再听一次 🔊");
      Speech.speak(sp.word.w, { word: true });
      sp.picked = [];
      sp.tiles.forEach(t => t.used = false);
      setTimeout(render, 450);
    }
  }

  /* --------------------------------------------------------------------- */
  /* 结果页                                                                */
  /* --------------------------------------------------------------------- */
  function addWrong(w) {
    if (!state.wrongWords.some(x => x.w === w.w)) state.wrongWords.push(w);
  }

  function showResult() {
    clearTimers();
    state.view = "result";
    render();
    sparks(16);
  }

  function viewResult() {
    const g = GAMES.find(x => x.id === state.gameId) || GAMES[0];
    const pct = Math.round(state.roundStars / Math.max(1, state.roundTotal) * 100);
    const emoji = pct >= 90 ? "🏆" : pct >= 60 ? "🎉" : "🌱";
    const line = pct >= 90 ? "太厉害了，几乎一次全对！"
               : pct >= 60 ? "很棒！错过的词明天还会来陪你练～"
               : "刚开始都这样，多听几遍就熟啦 💪";
    const review = state.wrongWords.length
      ? `<div class="card-title" style="margin-top:18px">🔁 这几个再听一遍</div>
         <div class="muted">点一下就能听英式发音，它们已被排进最近的复习</div>
         <div class="review-list">${state.wrongWords.map(w =>
           `<span class="review-item" data-say="${esc(w.w)}" data-kind="word" style="cursor:pointer">${w.emoji} ${esc(w.w)} 🔊</span>`).join("")}</div>`
      : `<div class="info-box" style="margin-top:18px">✨ 全部一次答对，没有需要补的词！</div>`;

    return `
      <div class="card" style="margin-top:22px">
        <div class="result-emoji">${emoji}</div>
        <div class="result-stars">+ ${state.roundStars} ⭐</div>
        <div style="text-align:center;font-weight:800;color:var(--ink2)">${line}</div>
        <div class="stat-row" style="margin-top:18px">
          <div class="stat"><div class="stat-num">${state.roundStars}/${state.roundTotal}</div><div class="stat-label">一次答对</div></div>
          <div class="stat"><div class="stat-num">${pct}%</div><div class="stat-label">本轮表现</div></div>
          <div class="stat"><div class="stat-num">${Store.stats(activeWords()).stars}</div><div class="stat-label">累计星星</div></div>
          <div class="stat"><div class="stat-num">${Store.stats(activeWords()).due}</div><div class="stat-label">待复习词</div></div>
        </div>
        ${review}
        <div class="btn-row" style="justify-content:center;margin-top:22px">
          <button class="btn btn--primary" data-action="again">🔄 再玩一次</button>
          <button class="btn btn--blue" data-action="start-game" data-game="daily">⭐ 每日挑战</button>
          <button class="btn btn--ghost" data-action="home">🏠 回首页</button>
        </div>
      </div>`;
  }

  /* --------------------------------------------------------------------- */
  /* 词库                                                                  */
  /* --------------------------------------------------------------------- */
  function viewWords() {
    const chips = [{ id: "all", name: "全部", emoji: "📚" }].concat(KET_CATEGORIES)
      .map(c => `<button class="filter-chip ${state.filter === c.id ? "filter-chip--on" : ""}"
                  data-action="filter" data-cat="${c.id}">${c.emoji} ${c.name}</button>`).join("");
    const topics = [...new Set(KET_WORDS.map(w => w.topic).filter(Boolean))].sort((a, b) => a.localeCompare(b, "zh"));

    const q = state.wordQuery.trim().toLowerCase();
    const filtered = activeWords().filter(w => {
      if (state.filter !== "all" && w.cat !== state.filter) return false;
      if (state.topicFilter !== "all" && w.topic !== state.topicFilter) return false;
      if (!q) return true;
      return w.w.toLowerCase().includes(q) || w.zh.includes(q) ||
             (w.topic && w.topic.includes(q)) || (w.col && w.col.toLowerCase().includes(q)) ||
             (w.scene && w.scene.includes(q)) || (w.q && w.q.toLowerCase().includes(q)) ||
             (w.qzh && w.qzh.includes(q)) || (w.ansZh && w.ansZh.includes(q)) ||
             (w.s && w.s.toLowerCase().includes(q));
    });
    const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (state.wordPage > pages) state.wordPage = pages;
    const page = filtered.slice((state.wordPage - 1) * PAGE_SIZE, state.wordPage * PAGE_SIZE);
    const rows = page.map(w => `
      <div class="word-row">
        <span class="word-row-emoji">${w.emoji}</span>
        <div style="min-width:0">
          <div class="word-row-main">${esc(w.w)} <span class="word-tag">${esc(w.level)}</span>
            <span style="font-size:12px;color:var(--muted)">${esc(w.zh)}</span></div>
          <div class="word-row-sub">${w.ipa ? esc(w.ipa) + " · " : ""}<span class="word-part">${esc(w.part)} · ${esc(w.scene)}</span> ${esc(w.s)}</div>
          ${w.qzh ? `<div class="word-row-zh">🎙️ ${esc(w.qzh)}</div>` : ""}
          ${w.ansZh ? `<div class="word-row-zh word-row-zh--ans">🧒 ${esc(w.ansZh)}</div>` : ""}
        </div>
        <button class="mini-speak" data-say="${esc(w.w)}" data-kind="word" title="英式发音">🔊</button>
      </div>`).join("") || `<div class="muted" style="padding:20px">没有找到匹配的词，换个关键词试试 🔍</div>`;

    return `
      <div class="section-head" style="margin-top:22px">
        <h2 class="section-title">📚 全部词库</h2>
        <span class="section-sub">共 ${KET_WORDS.length.toLocaleString()} 词 · 当前筛出 ${filtered.length.toLocaleString()} 词 · 点 🔊 听英式发音</span>
        <span class="section-link" data-action="home">← 回首页</span>
      </div>
      <div class="search-bar">
        <input id="wordSearch" class="search-input" type="search" placeholder="🔍 搜单词 / 中文 / 搭配，例如 apple、游泳、email"
               value="${esc(state.wordQuery)}" autocomplete="off">
        <select id="topicSelect" class="search-select">
          <option value="all">🏷️ 全部官方主题</option>
          ${topics.map(t => `<option value="${esc(t)}" ${state.topicFilter === t ? "selected" : ""}>${esc(t)}</option>`).join("")}
        </select>
      </div>
      <div class="words-toolbar">
        <span class="level-label">🎚️</span>${levelChipHtml()}
      </div>
      <div class="words-toolbar">${chips}</div>
      <div class="word-list">${rows}</div>
      <div class="pager">
        <button class="btn btn--ghost btn--small" data-action="word-page" data-delta="-1"
                ${state.wordPage <= 1 ? "disabled" : ""}>← 上一页</button>
        <span class="pager-info">第 ${state.wordPage} / ${pages} 页 · 每页 ${PAGE_SIZE} 词</span>
        <button class="btn btn--ghost btn--small" data-action="word-page" data-delta="1"
                ${state.wordPage >= pages ? "disabled" : ""}>下一页 →</button>
      </div>`;
  }

  /* --------------------------------------------------------------------- */
  /* 设置                                                                  */
  /* --------------------------------------------------------------------- */
  function seg(key, options, current) {
    return `<div class="seg">${options.map(o => `
      <button class="seg-btn ${String(current) === String(o.v) ? "seg-btn--on" : ""}"
              data-action="seg" data-key="${key}" data-val="${o.v}">${o.t}</button>`).join("")}</div>`;
  }

  function viewSettings() {
    const info = Speech.info();
    const voiceOk = info.voiceName;
    const voiceHtml = voiceOk
      ? `<div class="info-box">
           ✅ <b>已启用英式语音</b><br>
           语音名称：${esc(info.voiceName)}<br>
           语言标记：<code>${esc(info.voiceLang)}</code> · 检测到 ${info.ukCount} 个 en-GB 语音<br>
           所有单词与例句都会用这个声音朗读（lang 强制 en-GB）。
         </div>`
      : `<div class="warn-box">
           ⚠️ <b>这台设备还没检测到英式（en-GB）语音</b><br>
           现在单词会自动改用有道英式词典真人录音（英音），句子只能用系统默认声音。<br>
           想要全程标准伦敦音，请按下面装一个英式语音包（Windows 11，约 1 分钟）：<br>
           ① 设置 → 时间和语言 → 语言和区域 → 添加语言，选 <b>English (United Kingdom)</b>；<br>
           ② 进入该语言 → 语言选项 → 下载「语音」，会得到 Sonia / Libby / Ryan 自然语音；<br>
           ③ 用 <b>Chrome 或 Edge</b> 重新打开本页，回到这里看是否显示 ✅；<br>
           macOS：系统设置 → 辅助功能 → 朗读内容 → 系统声音 → 管理声音，勾选 <b>Daniel / Serena (en-GB)</b>。
         </div>`;

    return `
      <div class="section-head" style="margin-top:22px">
        <h2 class="section-title">⚙️ 发音与学习设置</h2>
        <span class="section-sub">标准伦敦音（RP / en-GB）是这个游戏的硬要求</span>
        <span class="section-link" data-action="home">← 回首页</span>
      </div>

      <div class="card">
        <div class="settings-row">
          <span class="settings-label">发音来源</span>
          ${seg("source", [
            { v: "auto",    t: "自动（推荐）" },
            { v: "browser", t: "浏览器英式语音" },
            { v: "youdao",  t: "英式词典真人录音" }
          ], Store.setting("source"))}
          <div class="settings-note">自动 = 有 en-GB 语音就用系统自然语音；没有时单词改走英式词典录音（需联网）。</div>
        </div>
        <div class="settings-row">
          <span class="settings-label">学习难度</span>
          <div class="seg">${LEVELS.map(l =>
            `<button class="seg-btn ${state.level === l.id ? "seg-btn--on" : ""}"
                     data-action="level" data-level="${l.id}">${l.name}</button>`).join("")}</div>
          <div class="settings-note">切换后，首页、学习卡片、游戏出题、词库都只使用该难度的词（A1 809 / A2 1,144 / A2+ 599）。三年级建议先锁 A1。</div>
        </div>
        <div class="settings-row">
          <span class="settings-label">朗读语速</span>
          ${seg("rate", [
            { v: "0.72", t: "🐢 慢" },
            { v: "0.85", t: "🙂 正常（推荐）" },
            { v: "1",    t: "🐇 快" }
          ], String(Store.setting("rate")))}
          <div class="settings-note">三年级建议用「慢 / 正常」，听清每个音节再跟读。</div>
        </div>
        <div class="settings-row">
          <span class="settings-label">每日新词</span>
          ${seg("dailyNew", [
            { v: "4", t: "4 个（轻松）" },
            { v: "6", t: "6 个（推荐）" },
            { v: "8", t: "8 个（进阶）" }
          ], String(Store.setting("dailyNew")))}
          <div class="settings-note">每轮游戏会混入这么多没学过的新词，其余是到期该复习的旧词。</div>
        </div>
        <div class="settings-row">
          <span class="settings-label">试听一下</span>
          <button class="btn btn--soft btn--small" data-say="Hello! I live in London. This is British English." data-kind="sentence">🔊 播放英式试听句</button>
          <button class="btn btn--soft btn--small" data-say="apple" data-kind="word">🔊 听单词 apple</button>
        </div>
      </div>

      <div class="card">${voiceHtml}</div>

      <div class="card">
        <div class="card-title">🧹 学习进度</div>
        <div class="muted">星星、连续天数、每个词的记忆盒都存在本机浏览器里，不会上传。</div>
        <div class="btn-row">
          <button class="btn btn--ghost btn--small" data-action="reset">重置全部进度</button>
          <button class="btn btn--soft btn--small" data-action="help">查看记忆方法说明</button>
        </div>
      </div>`;
  }

  /* --------------------------------------------------------------------- */
  /* 玩法说明（设计原理）                                                  */
  /* --------------------------------------------------------------------- */
  function viewHelp() {
    return `
      <div class="section-head" style="margin-top:22px">
        <h2 class="section-title">💡 为什么这样设计</h2>
        <span class="section-sub">给家长 / 老师看的 3 分钟说明</span>
        <span class="section-link" data-action="home">← 回首页</span>
      </div>
      <div class="card prose">
        <p><b>结论先说：三种方法都要，但分工完全不同，缺一不可。</b>孤立地背词表、只玩游戏、或只按类分组，效果都不如把三者按「编码 → 挂钩 → 检索」串起来。</p>

        <table>
          <tr><th>方法</th><th>在游戏里负责什么</th><th>为什么对三年级有效</th></tr>
          <tr><td>③ 一类一类记<br>（分类）</td><td>首页 11 个「单词岛」+ 学习卡片 +「单词回家」</td><td>降低第一次接触的认知负荷。8-9 岁孩子一次面对 2,552 个陌生词会直接放弃，按主题岛成组出现，大脑能把新词挂到已有的生活经验上。</td></tr>
          <tr><td>① KET 口语句子<br>（语境）</td><td>每词一组「考官提问 → 考生回答」+「句子填空」</td><td>孤立的词只有一个线索。KET 口语考的就是「听到问题、当场说出完整句」，所以每个词都放进真实考场问答：Part 1 考官问答 / "Tell me something about …"，Part 2 五图讨论 "Do you like these …? Say why or why not."。孩子记住的是「这句话在考场上怎么说」，不是孤零零的词义。</td></tr>
          <tr><td>② 游戏<br>（检索）</td><td>听音选词 / 字母拼拼 / 每日挑战</td><td>真正决定记不记得住的是「主动把词从脑子里拽出来」，而不是「又看了一遍」。句子填空题先给考官提问、再让孩子补回考生回答里的词，练的正是考场上的即时检索。</td></tr>
        </table>

        <h3>KET 口语情景：每个词都是一段实战对话</h3>
        <p>依据 Cambridge English《A2 Key for Schools Speaking test》官方题型（8–10 分钟、2 名考生 + 2 名考官）：<b>Part 1</b> 考官问日常生活、爱好、过去经历与未来计划，并有 "Tell me something about …" 长回答题；<b>Part 2</b> 两人围绕同一话题的五张图片讨论，考官问 "Do you like these …? Say why or why not."，再问最喜欢哪一个。官方评分明确要求<b>用完整句回答并给出理由</b>，不要只蹦单词。</p>
        <ul>
          <li>每个词都有 <code>q</code>（考官/同伴提问，官方问法）、<code>qzh</code>（提问的中文翻译）、<code>s</code>（考生回答，含目标词、带理由）与 <code>ansZh</code>（考生回答的中文句意翻译），并标注 <code>part</code>（Part 1 / Part 2）和 <code>scene</code>（话题场景）。<b>考官与考生两个气泡，都是英文下面直接跟着中文</b>，孩子和家长一眼看懂整段对话。</li>
          <li>学习卡用两个气泡把问答读出来（两个气泡都中英双语），可分别点「🎙️ 听考官提问」「💬 听考生回答」「🗣️ 跟我读」；句子填空题把考官提问和考生回答都摆成中英双语气泡，再挖掉回答里的词；词库页每行同时标出考官提问与考生回答的中文。</li>
          <li><b>回答合理、积极、适龄。</b>伤病、危险、成人、情绪、环境类词共 205 条，依据 Cambridge《English Vocabulary in Use》《English Phrasal Verbs in Use》教材例句逐条手写改写（见 <code>scripts/semantic-fix.mjs</code>）：<code>injury</code> 是「踢球前先热身，免得受伤」，<code>kiss</code> 是「上学前亲一下妈妈」，<code>pollution</code> 是「学校附近污染更少，因为很多家庭步行或骑车」。绝不出现「喜欢受伤 / 想试试咳嗽」这类句子；构建时还有语义安全网，负面语义词若再用喜好句会直接终止生成。</li>
          <li>120 个精讲词保留手写真实情境句（其中 4 个情绪/医疗类词统一走上面的语义安全改写），按句式配「看图说话 / 课堂用语 / 考官问答」提问；缩写（a.m.）、感叹应答语（Guess what?）、短语动词（look after）与 <code>be late for</code> 类短语都有专门句，不会套出「I usually be …」这类病句。</li>
          <li>带括号或斜杠的词条（如 mobile (phone)）在口语里说作 <code>say</code> 字段；学习卡会提示「口语里说作 …」，挖空与高亮也按 <code>say</code> 定位。</li>
        </ul>

        <h3>4 条关键设计</h3>
        <ul>
          <li><b>每个词、每句例句都出声，且只出英式音。</b>代码里 lang 恒为 <code>en-GB</code>，优先 Sonia / Libby / Ryan 等英式自然语音；没有 en-GB 语音时单词自动用英式词典真人录音。听 → 大声跟读 → 再听，把「声音、字母、意思」绑成一条记忆。</li>
          <li><b>学的时候按类，考的时候打乱类。</b>同类词一起学容易，但同类词也最容易互相干扰（cat / dog / rabbit 混成一团）。所以所有游戏的干扰项刻意「2 个同类 + 1 个异类」，逼孩子做精细辨别。</li>
          <li><b> Leitner 间隔重复。</b>每个词有 0~5 号记忆盒，答对升一盒（1/2/4/7/15/30 天后再见），答错立刻回 0 盒并在本轮/下轮再出现。快忘的词自动多练，记牢的词自动让路。</li>
          <li><b>不扣分、不倒计时、只给星星。</b>答错不惩罚，只是把词再放一遍并读一遍正确发音。低焦虑 + 即时反馈，孩子才肯反复玩。</li>
        </ul>

        <h3>建议的每天 10–15 分钟</h3>
        <ul>
          <li>① 打开 1 个单词岛，看 6–8 张学习卡：先听考官提问 → 听考生回答 → 点「🗣️ 跟我读」把回答大声说一遍；</li>
          <li>② 玩「听音选词」或「句子填空」一局（8 题），句子填空会先给考官提问再让你补回答；</li>
          <li>③ 再玩一局「每日挑战」，它会自动把今天该复习的词混进来；</li>
          <li>④ 结束页把红色词点着再听一遍即可，不必额外抄写。</li>
        </ul>

        <h3>关于发音</h3>
        <p>浏览器用的是系统语音，音质取决于设备。要接近「标准伦敦音 / RP」，请在「⚙️ 设置」里确认显示 ✅ 英式语音；若显示 ⚠️，按页面里的步骤安装 <b>English (United Kingdom)</b> 语音包（Windows 11 的 Sonia / Libby / Ryan，或 macOS 的 Daniel / Serena），然后用 Chrome / Edge 打开。项目本身不含音频文件，因此体积很小、离线也能用（词典录音兜底需联网）。</p>

        <h3>关于词库（2,552 词，已达到 2000+ 目标）</h3>
        <p>合并两份表并去重：<b>KET 2000 Plus 词表 2,188 条</b>（自带 10 个主题模块 + A1/A2/A2+ 难度 + 常见搭配）＋<b>Cambridge A2 Key 官方完整词汇表 2025 版 1,728 条</b>（带英式音标、官方示例、25 个官方主题索引），官方表独有 361 词，另有 <b>120 个手写精讲词</b>（真实情境例句，优先保留）。并集 2,552 词条，含 237 个短语动词/固定搭配。</p>
        <ul>
          <li><b>分级：</b>A1 809 / A2 1,144 / A2+ 599。首页「🎚️ 难度」可锁定某一级，三年级建议先学 A1；切换后学习卡、游戏出题、词库都跟着变。</li>
          <li><b>元信息：</b>1,723 词带英式音标、499 词带常见搭配、252 词带官方示例，学习卡片上会显示；词库页支持按单词/中文/搭配搜索、按官方主题筛选、分页浏览。</li>
          <li><b>口语对话如何生成，如实说明：</b>205 个敏感语义词按 Cambridge「In Use」教材例句逐条手写改写；120 个精讲词保留手写真实情境句并配考官提问；其余词按词性与话题套用 KET 口语功能句型（I usually … / I'd like to … / I think it's … because … / Which one do you like best?），按 Part 1 / Part 2 与场景分类生成。这些是<b>为练习口语表达而设计的应试句型</b>，不是剑桥官方原句；官方搭配与示例原文以 <code>col</code> / <code>ex</code> 单独展示在学习卡上，不伪造中文翻译。考生回答的中文是对应英文句子的<b>句意翻译</b>，不是官方译文。</li>
          <li><b>可复现：</b>原始两份 xlsx 经只读导出为 <code>data/source/*.json</code>，运行 <code>node scripts/build-words.mjs</code> 即重新生成 <code>data/words.js</code>；<code>node scripts/validate-data.mjs</code> 检查每个回答是否真的含目标词、提问是否泄题、中英双语字段是否齐全、负面语义词是否误用喜好句，并专门断言 <code>injury</code> / <code>kiss</code> 等关键词的改写。</li>
        </ul>
      </div>`;
  }

  /* --------------------------------------------------------------------- */
  /* 游戏启动                                                              */
  /* --------------------------------------------------------------------- */
  function startGame(id) {
    const g = GAMES.find(x => x.id === id) || GAMES[0];
    clearTimers();
    state.gameId = id;
    state.qi = 0; state.answered = false;
    state.roundCorrect = 0; state.roundStars = 0; state.wrongWords = [];
    state.roundTotal = g.n;

    if (id === "sort") {
      // 分类游戏用全库取样，保证每个岛都凑得到 2 个词
      state.sort = Games.sortRound(KET_WORDS, KET_CATEGORIES);
      state.sort.tries = {};
      state.view = "sort";
    } else if (id === "spell") {
      state.spellList = Games.spellWords(activeWords(), g.n);
      state.roundTotal = state.spellList.length;
      state.spellIdx = 0;
      setupSpell();
      state.view = "spell";
    } else {
      const pool = Store.sessionPool(activeWords(), g.n);
      state.questions = pool.map((w, i) => Games.mcq(w, g.types[i % g.types.length], activeWords()));
      state.roundTotal = state.questions.length;
      state.view = "mcq";
    }
    render();
  }

  /* --------------------------------------------------------------------- */
  /* 事件                                                                  */
  /* --------------------------------------------------------------------- */
  function handle(action, d) {
    switch (action) {
      case "home":        goHome(); break;
      case "words":       state.view = "words"; state.filter = "all"; render(); break;
      case "help":        state.view = "help"; render(); break;
      case "settings":    state.view = "settings"; render(); break;
      case "open-cat":    state.cat = d.cat; state.studyIdx = 0; state.view = "study"; render(); break;
      case "start-game":  startGame(d.game); break;
      case "again":       startGame(state.gameId || "daily"); break;
      case "study-prev":  state.studyIdx--; render(); break;
      case "study-next":  state.studyIdx++; render(); break;
      case "study-random": state.studyIdx = Math.floor(Math.random() * studyList().length); render(); break;
      case "shadow":      shadowRead(); break;
      case "opt":         answer(Number(d.i)); break;
      case "next":        nextQuestion(); break;
      case "basket":      sortPlace(d.cat); break;
      case "word-chip":   sortSelect(wordOf(d.w)); break;
      case "tile":        spellPick(d.id); break;
      case "slot":        spellRemove(Number(d.i)); break;
      case "spell-check": spellCheck(); break;
      case "filter":      state.filter = d.cat; state.wordPage = 1; render(); break;
      case "level":       state.level = d.level; state.wordPage = 1; state.studyIdx = 0; render(); break;
      case "word-page":   state.wordPage = Math.max(1, state.wordPage + Number(d.delta)); render(); break;
      case "seg": {
        const key = d.key;
        let val = d.val;
        if (key === "rate") val = Number(val);
        if (key === "dailyNew") val = Number(val);
        if (key === "source") Speech.setSource(val);
        if (key === "rate") Speech.setRate(val);
        Store.setSetting(key, val);
        render();
        break;
      }
      case "reset":
        if (window.confirm("确定清空所有星星和单词进度吗？此操作不能撤销。")) {
          Store.reset(); Speech.setSource("auto"); Speech.setRate(0.85);
          showToast("进度已清空，重新开始吧 🌱"); goHome();
        }
        break;
    }
  }

  document.addEventListener("click", e => {
    Speech.unlock();                       // 首次点击解锁浏览器语音队列
    const say = e.target.closest("[data-say]");
    if (say) {
      const text = say.dataset.say;
      const kind = say.dataset.kind;
      if (kind === "word") Speech.speak(text, { word: true });
      else if (kind === "spell") Speech.spell(text);
      else Speech.speak(text);
      return;
    }
    const el = e.target.closest("[data-action]");
    if (el) handle(el.dataset.action, el.dataset);
  });

  // 词库搜索：重绘后把光标放回输入框，避免每敲一个字就失焦
  document.addEventListener("input", e => {
    if (e.target && e.target.id === "wordSearch") {
      state.wordQuery = e.target.value;
      state.wordPage = 1;
      state._focusSearch = true;
      render();
    }
  });
  document.addEventListener("change", e => {
    if (e.target && e.target.id === "topicSelect") {
      state.topicFilter = e.target.value;
      state.wordPage = 1;
      render();
    }
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { goHome(); return; }
    if (state.view === "mcq") {
      if (!state.answered && /^[1-4]$/.test(e.key)) { Speech.unlock(); answer(Number(e.key) - 1); }
      else if (e.key === "Enter" && state.answered) nextQuestion();
    } else if (state.view === "study") {
      if (e.key === "ArrowLeft") { state.studyIdx--; render(); }
      if (e.key === "ArrowRight") { state.studyIdx++; render(); }
    }
  });

  // 启动时把持久化的偏好同步给发音引擎
  Speech.setSource(Store.setting("source") || "auto");
  Speech.setRate(Number(Store.setting("rate")) || 0.85);
  render();
})();
