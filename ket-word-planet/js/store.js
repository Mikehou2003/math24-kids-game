/* =========================================================================
 * Store · 学习进度 + Leitner 间隔重复
 * -------------------------------------------------------------------------
 * 每个词有 0~5 共 6 个「记忆盒」：
 *   答对 → 升一盒，复习间隔 1 / 2 / 4 / 7 / 15 / 30 天
 *   答错 → 直接回到 0 盒，立刻再出现
 * 这样「快忘的词」自动多出现，「已经牢的词」自动少出现，
 * 比按词表顺序一遍遍刷要省一半时间、记得更久。
 * 进度只存在本机 localStorage，不上传任何数据。
 * ========================================================================= */

const Store = (() => {
  const KEY = "ket-word-planet-v1";
  const DAY = 24 * 60 * 60 * 1000;
  const INTERVALS = [0, 1, 2, 4, 7, 15, 30]; // 天数，下标 = box
  const MAX_BOX = 5;

  function blank() {
    return {
      stars: 0,
      streak: 0,
      lastDay: null,
      words: {},                 // w -> { box, ok, bad, seen, last, due }
      settings: { source: "auto", rate: 0.85, dailyNew: 6 }
    };
  }

  let s = (() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      const d = JSON.parse(raw);
      const base = blank();
      return Object.assign(base, d, {
        settings: Object.assign(base.settings, d.settings || {})
      });
    } catch (e) { return blank(); }
  })();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 无痕模式 */ }
  }

  function localDay() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") +
           "-" + String(d.getDate()).padStart(2, "0");
  }

  function touchDay() {
    const today = localDay();
    if (s.lastDay === today) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    const yesterday = y.getFullYear() + "-" + String(y.getMonth() + 1).padStart(2, "0") +
                      "-" + String(y.getDate()).padStart(2, "0");
    s.streak = (s.lastDay === yesterday) ? s.streak + 1 : 1;
    s.lastDay = today;
    save();
  }

  function entry(w) {
    if (!s.words[w]) s.words[w] = { box: 0, ok: 0, bad: 0, seen: 0, last: 0, due: 0 };
    return s.words[w];
  }

  /** 每次答题后调用：更新记忆盒 + 星星 + 连续天数 */
  function record(w, correct) {
    touchDay();
    const p = entry(w);
    p.seen += 1;
    p.last = Date.now();
    if (correct) {
      p.ok += 1;
      p.box = Math.min(MAX_BOX, p.box + 1);
      p.due = Date.now() + INTERVALS[p.box] * DAY;
    } else {
      p.bad += 1;
      p.box = 0;
      p.due = Date.now();           // 马上再练
    }
    save();
  }

  /** 学习卡片「看过了」只记一次曝光，不判定对错 */
  function markSeen(w) {
    touchDay();
    const p = entry(w);
    p.seen += 1;
    p.last = Date.now();
    save();
  }

  function addStars(n) { s.stars += n; save(); }

  function isDue(p) {
    return !p || !p.due || p.due <= Date.now() || p.box === 0;
  }

  function shuffle(a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  }

  /**
   * 生成本轮词池：到期的旧词优先 + 少量新词，凑够 n 个。
   * 刻意「跨分类混合出题」，避免同类词互相干扰（见 README 设计说明）。
   */
  function sessionPool(all, n) {
    const learned = all.filter(x => s.words[x.w]);
    const fresh = all.filter(x => !s.words[x.w]);
    const due = shuffle(learned.filter(x => isDue(s.words[x.w])));
    const newOnes = shuffle(fresh).slice(0, s.settings.dailyNew);

    let pool = due.concat(newOnes);
    const has = x => pool.indexOf(x) >= 0;
    if (pool.length < n) pool = pool.concat(shuffle(learned.filter(x => !has(x))));
    if (pool.length < n) pool = pool.concat(shuffle(fresh.filter(x => !has(x))));
    return shuffle(pool).slice(0, n);
  }

  function mastery(catId, all) {
    const list = all.filter(x => x.cat === catId);
    if (!list.length) return 0;
    const sum = list.reduce((a, x) => a + (s.words[x.w] ? s.words[x.w].box : 0), 0);
    return Math.round((sum / (list.length * MAX_BOX)) * 100);
  }

  function stats(all) {
    const learned = all.filter(x => s.words[x.w]);
    return {
      stars: s.stars,
      streak: s.streak,
      learned: learned.length,
      total: all.length,
      due: learned.filter(x => isDue(s.words[x.w])).length,
      mastered: learned.filter(x => s.words[x.w].box >= 4).length
    };
  }

  function get()         { return s; }
  function word(w)       { return s.words[w] || null; }
  function setting(k)    { return s.settings[k]; }
  function setSetting(k, v) { s.settings[k] = v; save(); }
  function reset()       { s = blank(); save(); }

  return { get, word, record, markSeen, addStars, sessionPool, mastery,
           stats, setting, setSetting, reset, isDue };
})();
