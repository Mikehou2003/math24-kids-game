/* =========================================================================
 * Games · 题目生成器
 * -------------------------------------------------------------------------
 * 干扰项刻意「2 个同类 + 1 个异类」：同类词逼孩子做精细辨别，
 * 但又不会难到挫败。所有选项都能点 🔊 再听一次英式发音。
 * ========================================================================= */

const Games = (() => {
  function shuffle(a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  }
  const rnd = a => a[Math.floor(Math.random() * a.length)];

  /** 大小写不敏感的「字面」查找：短语 / 含标点重音的词条也能安全替换 */
  function findIn(text, needle) {
    if (!needle) return null;
    // 纯字母/数字词条先按「整词」找：避免 "a" 命中 about、"at" 命中 that、"in" 命中 interesting
    if (/^[a-z0-9]+$/i.test(needle)) {
      const re = new RegExp("\\b" + needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i");
      const m = re.exec(text);
      if (m) return { start: m.index, end: m.index + needle.length };
    }
    // 短语 / 含标点、重音字符的词条仍用字面查找
    const i = text.toLowerCase().indexOf(needle.toLowerCase());
    return i < 0 ? null : { start: i, end: i + needle.length };
  }
  function gap(sentence, w) {
    const hit = findIn(sentence, w);
    return hit ? sentence.slice(0, hit.start) + "______" + sentence.slice(hit.end) : sentence;
  }
  function highlight(sentence, w) {
    const hit = findIn(sentence, w);
    return hit
      ? escHtml(sentence.slice(0, hit.start)) + "<b>" + escHtml(sentence.slice(hit.start, hit.end)) + "</b>" + escHtml(sentence.slice(hit.end))
      : escHtml(sentence);
  }
  const escHtml = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function distractors(word, all, n) {
    n = n || 3;
    const same = all.filter(x => x.cat === word.cat && x.w !== word.w);
    const diff = all.filter(x => x.cat !== word.cat && x.w !== word.w);
    const picked = [];
    const push = arr => {
      for (const x of arr) {
        if (picked.length >= n) break;
        if (picked.indexOf(x) < 0) picked.push(x);
      }
    };
    push(shuffle(same).slice(0, 2));   // 2 个同类干扰
    push(shuffle(diff));                // 其余用异类补齐
    push(shuffle(same));
    return picked.slice(0, n);
  }

  /** 生成一道选择题：type = "listen" | "sentence"
   *  say = 词条在口语句子里的实际形式（带括号/斜杠的词条会不同），挖空与高亮都用它。 */
  function mcq(word, type, all) {
    const opts = shuffle([word].concat(distractors(word, all, 3)));
    const answer = opts.findIndex(x => x.w === word.w);
    const say = word.say || word.w;
    const scene = { prompt: word.q, promptZh: word.qzh, answerZh: word.ansZh, part: word.part, scene: word.scene, say };

    if (type === "listen") {
      return {
        type: "listen", word, answer,
        title: "🎧 听发音，选出听到的单词",
        tip: "点大喇叭可以再听一遍，也可以按键盘 1 / 2 / 3 / 4",
        options: opts.map(o => ({ emoji: o.emoji, main: o.w, sub: "" })),
        autoSpeak: word.w,
        fullSentence: word.s,
        ...scene
      };
    }

    return {
      type: "sentence", word, answer,
      title: "📖 KET 口语 · 补全考生的回答",
      tip: "先看考官怎么问，再把考生回答里缺的那个词补回去 · 点 🔊 可听整句英式朗读",
      gap: gap(word.s, say),
      gapZh: word.ansZh,
      options: opts.map(o => ({ emoji: "", main: o.w, sub: o.zh })),
      autoSpeak: null,
      fullSentence: word.s,
      ...scene
    };
  }

  /** 分类游戏：3 个岛 × 每岛 2 个词 */
  function sortRound(all, cats) {
    const chosen = shuffle(cats).slice(0, 3);
    const words = shuffle(chosen.reduce(
      (acc, c) => acc.concat(shuffle(all.filter(x => x.cat === c.id)).slice(0, 2)), []
    ));
    return { cats: chosen, words: words, remaining: words.slice(), placed: 0, chosenWord: null };
  }

  /** 拼写游戏：只用 3~9 个字母的纯小写词，避免一次排太多字母 */
  function spellWords(all, n) {
    const cand = all.filter(x => /^[a-z]{3,9}$/.test(x.w));
    return shuffle(cand.length >= n ? cand : all.filter(x => /^[a-z]+$/.test(x.w))).slice(0, n);
  }

  function tiles(word) {
    return shuffle(word.split("").map((ch, i) => ({ ch: ch, id: i, used: false })));
  }

  return { mcq, sortRound, spellWords, tiles, shuffle, rnd, gap, highlight };
})();
