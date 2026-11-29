/* =========================================================================
 * Speech · 英式发音引擎（标准伦敦音 / RP / en-GB）
 * -------------------------------------------------------------------------
 * 三条硬规则：
 *   1. 所有朗读的 lang 恒为 "en-GB"，永不回落到 en-US；
 *   2. 优先挑选系统里的英式「自然语音」（Windows 11: Sonia / Libby / Ryan，
 *      旧版 Hazel / George，Chrome: Google UK English，macOS: Daniel / Serena）；
 *   3. 若系统完全没有 en-GB 语音，单词自动改用有道英式词典真人录音（type=1 = 英音），
 *      句子仍用系统语音，并在设置页明确提示家长如何安装英式语音包。
 *
 * 发音源：auto（推荐）| browser（只用浏览器）| youdao（单词用英式词典录音）
 * ========================================================================= */

const Speech = (() => {
  // 优先级从高到低：越靠前越是「标准英式 / RP」的自然语音
  const PREFERRED = [
    /sonia/i, /libby/i, /ryan/i,                 // Windows 11 en-GB Natural
    /hazel/i, /george/i, /susan/i,               // Windows 传统 en-GB
    /google uk english/i,                        // Chrome / Android en-GB
    /daniel/i, /serena/i, /kate/i, /oliver/i,    // macOS / iOS en-GB
    /british|received pronunciation|\bRP\b/i
  ];

  let voice = null;
  let ukVoices = [];
  let source = "auto";
  let rate = 0.85;          // 给 8-9 岁孩子稍慢一点，听清每个音
  let unlocked = false;

  function available() {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  function rank(v) {
    let score = 100;
    for (let i = 0; i < PREFERRED.length; i++) {
      if (PREFERRED[i].test(v.name)) { score = i; break; }
    }
    if (/natural|online|neural|premium/i.test(v.name)) score -= 0.5; // 在线自然音质更好
    if (/^en[-_]GB/i.test(v.lang)) score -= 0.25;
    return score;
  }

  function refresh() {
    if (!available()) return;
    const all = window.speechSynthesis.getVoices() || [];
    ukVoices = all.filter(v =>
      /^en[-_]GB/i.test(v.lang) ||
      /united kingdom|great britain|british|\bUK\b/i.test(v.name)
    );
    voice = ukVoices.length
      ? ukVoices.slice().sort((a, b) => rank(a) - rank(b))[0]
      : null;
  }

  // 浏览器自动播放策略：第一次真实点击时用静音话语解锁语音队列
  function unlock() {
    if (unlocked || !available()) return;
    unlocked = true;
    try {
      const u = new SpeechSynthesisUtterance(" ");
      u.lang = "en-GB";
      u.volume = 0;
      window.speechSynthesis.speak(u);
    } catch (e) { /* 忽略 */ }
  }

  function makeUtterance(text, isWord) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-GB";                 // ← 伦敦音的关键：强制 en-GB
    if (voice) u.voice = voice;
    u.rate = isWord ? rate : Math.min(1, rate + 0.08);
    u.pitch = 1.02;
    u.volume = 1;
    return u;
  }

  function tts(text, isWord) {
    if (!available()) { App.toast("这个浏览器不支持语音，请用 Chrome 或 Edge 打开"); return; }
    try {
      window.speechSynthesis.cancel();
      // 部分 Chrome 版本 cancel 后立刻 speak 会丢音，留一帧缓冲
      setTimeout(() => window.speechSynthesis.speak(makeUtterance(text, isWord)), 60);
    } catch (e) {
      App.toast("语音播放失败，请检查系统是否安装了英语语音包");
    }
  }

  // 有道词典英式发音（type=1 为英音，type=2 为美音）
  function youdao(word, fallback) {
    const url = "https://dict.youdao.com/dictvoice?type=1&audio=" + encodeURIComponent(word);
    const audio = new Audio(url);
    let done = false;
    const fail = () => { if (!done) { done = true; fallback(); } };
    audio.onerror = fail;
    audio.onplaying = () => { done = true; };
    audio.play().then(() => { done = true; }).catch(fail);
    // 保险：4 秒还没开始播就走系统语音
    setTimeout(() => { if (!done) fail(); }, 4000);
  }

  /** 朗读。opts.word = true 表示这是单个单词（可走词典真人录音） */
  function speak(text, opts) {
    opts = opts || {};
    if (!text) return;
    unlock();
    const isWord = !!opts.word;
    const useYoudao = (source === "youdao") || (source === "auto" && !voice && isWord);
    if (useYoudao && isWord) {
      youdao(text, () => tts(text, true));
      return;
    }
    tts(text, isWord);
  }

  /** 依次朗读多段（词 → 例句 / 词 → 逐字母 → 词），靠 onend 串联 */
  function speakSequence(items) {
    if (!available() || !items.length) return;
    unlock();
    let i = 0;
    const run = () => {
      if (i >= items.length) return;
      const item = items[i++];
      const text = typeof item === "string" ? item : item.text;
      const isWord = typeof item === "string" ? true : !!item.word;
      let settled = false;
      const next = () => { if (!settled) { settled = true; setTimeout(run, 220); } };
      try {
        const u = makeUtterance(text, isWord);
        u.onend = next;
        u.onerror = next;
        window.speechSynthesis.speak(u);
        setTimeout(next, 9000); // 某些系统不触发 onend，兜底继续
      } catch (e) { next(); }
    };
    window.speechSynthesis.cancel();
    setTimeout(run, 80);
  }

  /** 拼读：单词 → 逐个字母（英式字母名称）→ 单词，帮助拼写记忆 */
  function spell(word) {
    speakSequence([
      { text: word, word: true },
      { text: word.split("").join(", "), word: false },
      { text: word, word: true }
    ]);
  }

  function setSource(v) { source = v; }
  function setRate(v)   { rate = v; }
  function getSource()  { return source; }
  function getRate()    { return rate; }

  function info() {
    refresh();
    return {
      supported: available(),
      voiceName: voice ? voice.name : null,
      voiceLang: voice ? voice.lang : null,
      ukCount: ukVoices.length,
      source: source,
      rate: rate
    };
  }

  if (available()) {
    refresh();
    window.speechSynthesis.addEventListener
      ? window.speechSynthesis.addEventListener("voiceschanged", refresh)
      : (window.speechSynthesis.onvoiceschanged = refresh);
    // 语音列表常常异步加载，多刷几次
    [300, 1200, 2500].forEach(t => setTimeout(refresh, t));
  }

  return { speak, speakSequence, spell, refresh, unlock, setSource, setRate,
           getSource, getRate, info, available };
})();
