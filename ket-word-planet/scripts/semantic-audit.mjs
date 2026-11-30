/* =========================================================================
 * 共享语义安全断言：scripts/semantic-audit.mjs
 * -------------------------------------------------------------------------
 * 由 scripts/build-words.mjs（构建期）与 scripts/validate-data.mjs（校验期）
 * 同时调用，保证两处规则完全一致，任何一条命中都视为失败。
 *
 * 这些规则来自四轮全库审查（含两轮双模型独立通读），锁定的是通用模板
 * 「按词性硬套」曾经产生的荒谬句 / 病句 / 答非所问 / 不适龄内容：
 *   1. 抽象概念、身体部位、时间、自然物质被当成 Part 2 里可挑选的商品
 *      （I'd choose the air / My favourite one is advice / I like the brain）
 *   2. 及物动词 / 短语动词 / 非原形被套进无宾语框架
 *      （I usually apply at weekends / I decided to examine with my family）
 *   3. 绝对 / 分类 / 人的品质形容词被 quite 修饰或当作物品表语
 *      （quite main / I think it's careful / 挺各种各样的）
 *   4. 考官问「感受」却答外貌、商品或无关内容
 *   5. 生理动作当爱好（I like to breathe because it's fun）
 *   6. 超长句（> 20 词，三年级跟读偏难）
 *   7. 中文标签残留（<美>）、「挺X的」中文病句
 *   8. 英文否定但中文译作肯定
 *   9. 负面语义词仍使用喜好句
 *  10. 第 5 轮（最终双模型终检）新增：功能词 / 副词被硬塞进主谓之间
 *      （I be go there / I else play / I here get up / I've got himself friends）、
 *      考生反向祝贺考官（角色错乱）、-ed 情绪形容词作物品表语（it's amazed）、
 *      favourite 绝对搭配（it's favourite）、中文标签残留 / 括号未闭合 /
 *      「挺+绝对词」病句、英文打电话却译作「包围」的源词表释义误植、
 *      静态动词被套进「决定和家人一起 X」「每周都会 X」的荒谬模板。
 * ========================================================================= */
import { NEGATIVE_RE } from "./semantic-fix.mjs";

/* 1. KET Part 2 不会画成可挑选图片的抽象 / 身体 / 时间 / 自然 / 医疗词 */
export const NOT_CHOICEABLE = new Set((`
advice afternoon age air ankle arrival autumn beard birth brain century cheek childhood chin
climate course culture day decade degree departure difference direction distance dream dust earth
electricity emotion energy evening exam examination experience eyebrow eye fact feeling feelings
finger fog foot forehead friendship fuel fun future gas grade grammar grass habit hair half health
heel hip history hour hundred ice idea importance information knee language leg life light lip mark
meaning memory metal midnight million minute moment money month mood moon morning moustache muscle
mouth nature neck nerve news night noon nose number ocean oil opinion paper part past pity plastic
plaster appointment prescription practice pronunciation quality quarter result rock routine sand
schedule science second secret sentence silence silk silver space speed spelling spring star stomach
stone subject success time tongue tooth value view waist world wrist youth zero middle
`).trim().split(/\s+/).filter(Boolean));

/* 2. 及物动词 / 必须带宾语的短语动词 / 非动词原形 */
export const NEEDS_OBJECT = new Set((`
apply attend belong born borrow cancel carry carry on cause celebrate check check out choose climb
come across concentrate control deal with discover divide examine fill fill in find fry get along
with get back give back go on guess hand in help invite keep keep on like make up manage paint pay
back pick prefer put away put off put on recognise remain require review roast say separate set up
spell take take off take place taste try turn turn down turn into turn off use wear whisper wonder
write down
`).trim().split(/\s+/).filter(Boolean));

/* 3. 绝对 / 分类 / 人的品质形容词：不能被 quite 修饰或当物品表语 */
export const ABSOLUTE_ADJ = new Set((`
advanced best blonde brilliant careful central certain clever correct delayed electric equal exact
fantastic free frequent general hard-working honest important individual informal main major medium
minor musical neighbouring offline original particular perfect personal possible previous public pure
raw ready real reasonable recent regular relaxed responsible return rich right sharp silent solid
solar spare strict successful sudden sure thin true unlikely various whole wonderful young
`).trim().split(/\s+/).filter(Boolean));

export const CHOICE_RE = /I'd choose|would be a good choice|My favourite one is|I really like|I like the .* very much|I like .* a lot|and that's why I like it|easy to enjoy/i;
export const NOOBJ_RE = /^I usually .+ at weekends, and I really enjoy it\.$|^I like to .+ because it's fun and relaxing\.$|^I can .+ quite well, and I do it every week\.$|^Last Saturday I decided to .+ with my family\.$/;
export const ADJ_BAD_RE = /I think it's .* and easy to enjoy|For me it's quite |I think it's .* because it looks really nice|I think it's .*, and that's why I like it|I was .*, and we had/i;
export const FEEL_Q_RE = /how you feel/i;
export const FEEL_OK_RE = /feel|felt|happy|sad|tired|angry|afraid|calm|better|rest|breath|mum|talk|cheer|smile|excited|worried|nervous|ill|sick|water|drink|ache|pain|hurt|cough|cold|headache|medicine|count|deep|brave|glad|proud|lonely|bored|hungry|thirsty|cry|laugh|sleep|relax|shy|upset|annoyed|ashamed|embarrassed|disappointed|confident|warm up|knees|hello|walk/i;
export const PHYSIO_RE = /I (?:really )?like to (?:breathe|sleep|bleed|sneeze|hiccup|blink|yawn|swallow|sweat|snore|die) /i;
export const LIKE_RE = /\b(?:I really like|I like|I'd like to|I would like to|My favourite|I enjoy|I'd choose|I love|I've always liked|I prefer|I want to be)\b|sounds exciting|good fun|fun and relaxing|easy to enjoy|looks like fun/i;
export const ZH_BAD_RE = /挺(?:仔细|聪明|诚实|勤奋|负责任|严格|确信|富有|年轻|准备好|以前|最近|定期|突然|成功|平等|特定|个人的|公共的|非正式的|一般的|原始的|可能的|不太可能的|各种各样的|往返的|右手的|太阳能的|音乐的|电的|纯洁的|沉默的|放松的|邻近的|离线的|精确的|确定的|频繁的|重要的|合理的|在前的|定时的|极好的|完美的|你的|自由的|免费的|真实的|正确的|主要的|次要的|中等的|整个的|多余的|生的|固体的|金发的|中心的|冷静的|最好的)/;
export const NEG_EN_RE = /\b(?:never|hardly|seldom|nothing|nobody|no one|neither|none|cannot|don't|doesn't|isn't|aren't|won't)\b/i;
export const NEG_ZH_RE = /不|没|从不|几乎不|很少|绝不|谁也|别|无|非|免得/;
export const BAD_SENTENCE_RE = [
  /\bat at\b|\bto to\b|\bof of\b|\bin in\b/i,
  /\bI (?:usually|often|always|sometimes|never) be\b/i,
  /\bmore (?:bald|closed|cloudy|cool|dear|deep|dry|empty|far|loud|lucky|new|pink|poor|slim|smart|smooth|snowy|strange|tight|warm) than\b/i,
  /\bIt was (?:polite|tasty|male|unemployed|delighted|interested|confident|golden|humid|online|formal|shy|wise|average|dark|famous|natural|normal|obvious|positive|rainy|suitable|tidy|necessary|international|early|different) and we had/i,
  /\bI'd like (?:nobody|nothing|no one|neither|none) of them\b/i,
  /\bI've got (?:no one|nobody|none|nothing) friends\b/i,
  /\bYes, I like it never\b/i,
  /\bquite (?:perfect|fantastic|wonderful|best|main|major|medium|minor|whole|spare|raw|real|solid|possible|unlikely|certain|equal|various)\b/i,
  /* 第 5 轮终检：功能词 / 副词中位误用、角色错乱、情绪形容词与绝对搭配病句 */
  /\bI (?:be|else|here|where|rather|straight|upstairs) (?:go|play|get)\b/i,
  /\bI've got (?:himself|herself|themselves|myself|yourself)\b/i,
  /\bCongratulations! You\b/i,
  /\bit's favourite\b/i,
  /\b(?:it's|I think it's) (?:amazed|amused|excited|interested|surprised|frightened|bored|tired|worried|confused|delighted|pleased|relaxed|satisfied|shocked|terrified|puzzled|embarrassed)\b/i
];

/* 中文标签 / 学科标签 / 「挺+绝对或比较级」病句 */
export const ZH_LABEL_RE = /\[[^\]]+\]|[<＜][^>＞]+[>＞]/;
export const ZH_TING_BAD_RE = /挺(?:更|最|极|必|绝对|完全)/;
/* 负面 / 抽象名词不该被当成「最喜欢 / 我特别喜欢」的可挑选对象。
   只匹配「首义项就是该负面名词」的词（difficulty / mess / waste / delay），
   不放宽到 difficult / hard 这类「困难的」形容词。 */
export const NEG_NOUN_RE = /^(?:杂乱|一团糟|困难|延误|推迟|废物|浪费|麻烦)(?:[；;]|$)/;
/* 静态 / 生理动词不能套进「上周六决定和家人一起 X」「我每周都会 X，做得挺好」 */
export const NO_FAMILY_VERBS = new Set(`melt love hear believe land agree feel imagine increase pretend prevent prove recommend respect succeed stand`.trim().split(/\s+/));
export const NO_WEEKLY_VERBS = new Set(`chew swallow touch wait smell see know remember realise suppose avoid appear let own end follow complain`.trim().split(/\s+/));

const key = w => String(w.w || "").toLowerCase().trim();

/** 返回该词条所有语义安全问题（字符串数组）；空数组表示通过。 */
export function auditWord(w) {
  const out = [];
  const k = key(w);
  const s = String(w.s || "");
  const zh = String(w.zh || "");
  const ansZh = String(w.ansZh || "");
  const q = String(w.q || "");

  // 1. 抽象/身体/时间/自然词被当成可选商品
  if (CHOICE_RE.test(s) && NOT_CHOICEABLE.has(k)) out.push(`不可选词被当商品：${s}`);
  // 2. 及物动词 / 非原形缺宾语
  if (NOOBJ_RE.test(s) && NEEDS_OBJECT.has(k)) out.push(`及物动词缺宾语：${s}`);
  // 3. 绝对 / 分类 / 品质形容词搭配病句
  if (ADJ_BAD_RE.test(s) && ABSOLUTE_ADJ.has(k)) out.push(`绝对/品质形容词搭配病句：${s}`);
  // 4. 问感受答非所问
  if (FEEL_Q_RE.test(q) && !FEEL_OK_RE.test(s)) out.push(`问感受答非所问：${s}`);
  // 5. 生理动作当爱好
  if (PHYSIO_RE.test(s)) out.push(`生理动作当爱好：${s}`);
  // 6. 超长句
  if (s.split(/\s+/).length > 20) out.push(`超长句 ${s.split(/\s+/).length} 词：${s}`);
  // 7. 中文标签残留 / 「挺X的」病句
  if (/[<＜][^>＞]+[>＞]/.test(ansZh)) out.push(`中文含标签残留：${ansZh}`);
  if (ZH_BAD_RE.test(ansZh)) out.push(`中文程度副词搭配病句：${ansZh}`);
  // 8. 英文否定但中文肯定
  if (NEG_EN_RE.test(s) && !NEG_ZH_RE.test(ansZh)) out.push(`英文否定但中文肯定：${s} / ${ansZh}`);
  // 9. 负面语义词仍使用喜好句
  if (NEGATIVE_RE.test(zh) && LIKE_RE.test(s)) out.push(`负面语义词使用喜好句：${s}`);
  // 10. 已知语病模式
  for (const re of BAD_SENTENCE_RE) if (re.test(s)) { out.push(`已知语病模式：${s}`); break; }
  // 11. 中文标签残留 / 括号未闭合 / 「挺+绝对或比较级」病句
  if (ZH_LABEL_RE.test(ansZh)) out.push(`中文含标签残留：${ansZh}`);
  const opens = (ansZh.match(/[（(<＜]/g) || []).length;
  const closes = (ansZh.match(/[）)>＞]/g) || []).length;
  if (opens !== closes) out.push(`中文括号未闭合：${ansZh}`);
  if (ZH_TING_BAD_RE.test(ansZh)) out.push(`中文「挺+绝对/比较级」病句：${ansZh}`);
  // 12. 英文打电话却译作「包围 / 套住」（源词表释义误植）
  if (/\bcall\b|\bphone\b/i.test(s) && /包围|套住/.test(ansZh)) out.push(`中英完全不对应（打电话/包围）：${s} / ${ansZh}`);
  // 13. 负面 / 抽象名词被当成喜好对象
  if (NEG_NOUN_RE.test(zh) && CHOICE_RE.test(s)) out.push(`负面名词被当喜好对象：${s}`);
  // 14. 静态 / 生理动词被套进荒谬模板
  const fam = /^Last Saturday I decided to ([a-z]+) with my family\.$/i.exec(s);
  if (fam && NO_FAMILY_VERBS.has(fam[1].toLowerCase())) out.push(`静态动词套「决定和家人一起 X」：${s}`);
  const wk = /^I can ([a-z]+) quite well, and I do it every week\.$/i.exec(s);
  if (wk && NO_WEEKLY_VERBS.has(wk[1].toLowerCase())) out.push(`生理/静态动词当每周爱好：${s}`);

  return out;
}

/** 批量审查，返回 { problems: [{w, issues}], total } */
export function auditAll(words) {
  const problems = [];
  for (const w of words) {
    const issues = auditWord(w);
    if (issues.length) problems.push({ w: w.w, issues });
  }
  return { problems, total: problems.length };
}
