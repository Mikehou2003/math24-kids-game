/* =========================================================================
 * 生成 data/words.js
 * -------------------------------------------------------------------------
 * 数据来源（均已随仓库保存在 data/source/）：
 *   - KET_2000_Plus_Vocabulary.xlsx  → 2,188 词（10 主题模块 + A1/A2/A2+ 分级 + 搭配）
 *   - KET_A2_Key官方完整词汇背诵表_2025版.xlsx → 1,728 官方词（音标 / 官方示例）+ 25 官方主题索引
 *   - data/core-words.json → 120 个手写精讲词（真实情境例句，优先级最高）
 * 合并去重后 2,552 词。
 *
 * 例句 = KET 口语考场「一问一答」（不是「Can you spell apple?」这类展示句）：
 *   Part 1：考官问答 / "Tell me something about …" 长回答 / 谈过去经历与未来计划
 *   Part 2：五图讨论 "Do you like these …? Say why or why not." / 看图说话
 *   每条回答都是完整句 + because 理由（官方评分明确要求给理由、不要用单词作答）。
 * 依据：Cambridge English《A2 Key for Schools Speaking test》官方说明。
 *
 * 最终问答覆盖（最高优先级）：用户提供的两份附件合并成
 *   data/source/qa-override.json（2,552 条 { no, w, q, qzh, s, ansZh }）。
 *   构建时覆盖 q / qzh / s / ansZh，保留程序原有的 part / scene / say /
 *   分类 / 难度 / 音标 / 搭配等元信息；SEMANTIC_FIX / FUNC_FIX / TEMPLATES
 *   仍作为生成期兜底与历史安全记录，但其问答不再写入最终词库。
 *
 * 运行：node scripts/build-words.mjs
 * ========================================================================= */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEMANTIC_FIX, NEGATIVE_RE } from "./semantic-fix.mjs";
import { auditAll } from "./semantic-audit.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const A = JSON.parse(fs.readFileSync(path.join(ROOT, "data/source/ket2000.json"), "utf8"));
const B = JSON.parse(fs.readFileSync(path.join(ROOT, "data/source/ket_a2_official.json"), "utf8"));
const CORE = JSON.parse(fs.readFileSync(path.join(ROOT, "data/core-words.json"), "utf8"));
/* 用户最终附件：两份 Excel 合并的 2,552 条最终问答（最高优先级覆盖数据源） */
const QA_OVERRIDE = JSON.parse(fs.readFileSync(path.join(ROOT, "data/source/qa-override.json"), "utf8"));

/* ---------- 11 大主题模块（来自 2000 词表的「主题模块」列） ---------- */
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

/* =========================================================================
 * KET 口语情景：11 个话题场景
 * p1     = Part 1 "Tell me something about …" 的话题（官方原句的后半段）
 * things = Part 2 五图讨论 "Do you like these …?" 的宾语
 * ========================================================================= */
const SCENES = {
  m1:  { cn: "家人与朋友", p1: "your family and friends",     things: "these people" },
  m2:  { cn: "居家与用品", p1: "your home",                   things: "these things in a home" },
  m3:  { cn: "饮食与餐厅", p1: "the food you like",            things: "these kinds of food" },
  m4:  { cn: "学校与工作", p1: "your school day",              things: "these school activities" },
  m5:  { cn: "兴趣与娱乐", p1: "your free-time activities",    things: "these free-time activities" },
  m6:  { cn: "交通与城市", p1: "places in your town",          things: "these places" },
  m7:  { cn: "购物与服饰", p1: "the clothes you buy",          things: "these things to buy" },
  m8:  { cn: "身体与感受", p1: "how you feel",                 things: "these feelings" },
  m9:  { cn: "自然与天气", p1: "the weather where you live",   things: "these places" },
  m10: { cn: "日常生活",   p1: "your daily life",              things: "these everyday things" },
  m11: { cn: "日常生活",   p1: "your everyday life",           things: "these everyday things" }
};

/* =========================================================================
 * 口语模板：q = 考官/同伴提问（官方问法，不含目标词，避免泄题）
 *           s = 考生完整回答，含 {w}，一律「完整句 + 理由」
 *           zh = 中文场景提示；词义放在句末括注，不硬塞进句子，避免出现病句
 * ========================================================================= */
const T = (q, s, part, zh) => ({ q, s, part, zh });

/* {t} = 中文词义槽（取第一个义项）。双模型复核发现旧模板中文一律说「它 / 这么做 / 很不错」，
   约 400 条翻译丢了目标词义，甚至出现「英文否定、中文肯定」直接教反的情况。
   现在让中文句意翻译包含词义，英文否定词（never / hardly / seldom）也能与中文一致。 */
const TEMPLATES = {
  /* 名词 / 名词短语：Part 2 五图讨论「最喜欢哪一个」最贴合，语法也最安全 */
  /* {d} = 限定词槽：单数可数名词用 the（对应 Part 2 指着图片说 I like the trumpet），
     复数 / 不可数名词不加。所有句型都不用 it 回指名词，避免 the gloves is / the golf 这类错误。 */
  noun: [
    T("Tell me something about {p1}.",
      "I really like {d}{w}, because there's always something new to enjoy.", "Part 1",
      "【{scene} · {part} 长回答】我特别喜欢{t}，因为总能发现有意思的地方。（{m}）"),
    T("Do you like {things}? Say why or why not.",
      "Yes, I like {d}{w} very much, and my family does too.", "Part 2",
      "【{scene} · {part} 看图讨论】喜欢，我特别喜欢{t}，家人也一样。（{m}）"),
    T("Which one do you like best? Say why.",
      "My favourite one is {d}{w}, without a doubt.", "Part 2",
      "【{scene} · {part} 选一个并说理由】我最喜欢{t}，毫无疑问。（{m}）"),
    T("Tell me something about {p1}.",
      "I think {d}{w} would be a good choice, and my friends agree.", "Part 1",
      "【{scene} · {part} 长回答】我觉得{t}是个好选择，朋友们也这么想。（{m}）"),
    T("Which of these do you prefer? Say why.",
      "I'd choose {d}{w} — I've always liked that kind of thing.", "Part 2",
      "【{scene} · {part} 比较与选择】我会选{t}，我一直喜欢这类东西。（{m}）"),
    T("Tell me something about {p1}.",
      "I like {d}{w} a lot, and so do my friends.", "Part 1",
      "【{scene} · {part} 长回答】我很喜欢{t}，朋友们也都喜欢。（{m}）")
  ],

  /* 动词：like to + V、usually + V、decided to + V，结构对任何原形动词都成立 */
  verb: [
    T("Tell me something about {p1}.",
      "I like to {w} because it's fun and relaxing.", "Part 1",
      "【{scene} · {part} 长回答】我喜欢{t}，因为好玩又放松。（{m}）"),
    T("What do you usually do at weekends?",
      "I usually {w} at weekends, and I really enjoy it.", "Part 1",
      "【{scene} · {part} 日常问答】周末我通常会{t}，特别喜欢。（{m}）"),
    T("Tell me something about what you did last weekend.",
      "Last Saturday I decided to {w} with my family.", "Part 1",
      "【{scene} · {part} 谈过去经历】上周六我决定和家人一起{t}。（{m}）"),
    T("Would you like to try a new activity?",
      "Yes, I'd like to {w} one day, because it sounds exciting.", "Part 1",
      "【{scene} · {part} 谈未来计划】想，我以后想试试{t}，听起来很带劲。（{m}）"),
    T("Do you like these activities? Say why or why not.",
      "I'd like to {w}, because it looks like fun.", "Part 2",
      "【{scene} · {part} 看图讨论】我想试试{t}，看起来很好玩。（{m}）"),
    T("Can you tell me about your hobbies?",
      "I can {w} quite well, and I do it every week.", "Part 1",
      "【{scene} · {part} 谈爱好】我每周都会{t}，做得挺好。（{m}）")
  ],

  /* 短语动词：及物性不一，统一用「like to + 原形」保证结构正确 */
  phrv: [
    T("Tell me something about {p1}.",
      "I like to {w} at weekends, and it's always fun.", "Part 1",
      "【{scene} · {part} 长回答】我周末喜欢用「{t}」这个搭配，总是很好玩。（{m}：固定搭配，按课本搭配记）"),
    T("What do you usually do at weekends?",
      "I usually {w} at weekends, and I really enjoy it.", "Part 1",
      "【{scene} · {part} 日常问答】周末我通常用「{t}」这个搭配，很享受。（{m}：固定搭配，按课本搭配记）"),
    T("Would you like to try a new activity?",
      "Yes, I'd like to {w} more often, because it's good fun.", "Part 1",
      "【{scene} · {part} 谈未来计划】想，我想多练习「{t}」这个搭配，挺好玩的。（{m}：固定搭配，按课本搭配记）")
  ],

  /* 形容词：I think it's … / I feel … / because …
     双模型复核后删除两条会造病句的模板：
       - "It was {w}, and we had a really good time." 与 polite / tasty / male 等词搭配荒谬；
       - "more {w} than the others" 对单音节形容词产生 more warm 这类比较级语法错。 */
  adj: [
    T("What do you think about this one?",
      "I think it's {w}, because it looks really nice.", "Part 2",
      "【{scene} · {part} 看图讨论】我觉得它挺{t}的，因为看起来特别好。（{m}）"),
    T("Do you like {things}? Say why or why not.",
      "Yes, I do — I think it's {w} and easy to enjoy.", "Part 2",
      "【{scene} · {part} 看图讨论】喜欢，我觉得它挺{t}的，很容易喜欢上。（{m}）"),
    T("Tell me something about {p1}.",
      "I think it's {w}, and that's why I like it.", "Part 1",
      "【{scene} · {part} 长回答】我觉得它挺{t}的，所以我喜欢。（{m}）"),
    T("Tell me something about {p1}.",
      "For me it's quite {w}, and that's why I like it.", "Part 1",
      "【{scene} · {part} 长回答】对我来说它挺{t}的，所以我喜欢。（{m}）"),
    T("Which one do you like best? Say why.",
      "I'd choose this one, because it's {w}.", "Part 2",
      "【{scene} · {part} 比较与选择】我选这个，因为它挺{t}的。（{m}）")
  ],

  /* 副词：频率副词放在实义动词前，正是 KET 口语评分看重的句型。
     中文用 {t} 直译该副词，避免 never / hardly / seldom 被译成「常常」直接教反。 */
  adv: [
    T("Tell me something about what you do after school.",
      "I {w} play with my friends in the park.", "Part 1",
      "【{scene} · {part} 日常问答】放学后我{t}和朋友们在公园玩。（{m}）"),
    T("How often do you go there?",
      "I {w} go there with my family at weekends.", "Part 1",
      "【{scene} · {part} 频率问答】我周末{t}和家人去那儿。（{m}）"),
    T("Do you like it? Say why.",
      "Yes, I like it {w}, because it's fun.", "Part 2",
      "【{scene} · {part} 看图讨论】是的，我{t}喜欢它，因为很好玩。（{m}）"),
    T("Tell me something about your school day.",
      "I {w} get up at seven and walk to school.", "Part 1",
      "【{scene} · {part} 长回答】我{t}七点起床，走路去上学。（{m}）"),
    T("What did you do last weekend?",
      "We {w} went to the park and had a picnic.", "Part 1",
      "【{scene} · {part} 谈过去经历】我们{t}去公园野餐。（{m}）")
  ]
};

/* 功能词分组模板（介词/连词/限定词/情态） */
const FUNC_TEMPLATES = {
  mv: [
    T("Tell me something about your hobbies.",
      "I {w} play football with my friends at weekends.", "Part 1",
      "【{scene} · {part} 谈爱好】我周末会和朋友们踢足球。（{m}）")
  ],
  det: [
    T("Tell me something about your classmates.",
      "I've got {w} friends in my class, and we play together.", "Part 1",
      "【{scene} · {part} 谈学校】我班上有几个朋友，我们一起玩。（{m}）"),
    T("Tell me something about {p1}.",
      "I'd like {w} of them, please, because they look nice.", "Part 2",
      "【{scene} · {part} 看图讨论】我想要几个，看起来挺好的。（{m}）")
  ],
  prep: [
    T("Tell me something about your weekend.",
      "I usually go to the park {w} my family on Sundays.", "Part 1",
      "【{scene} · {part} 日常问答】星期天我通常和家人去公园。（{m}）"),
    T("Tell me something about {p1}.",
      "I like it a lot, {w} my friends like it too.", "Part 1",
      "【{scene} · {part} 长回答】我很喜欢，朋友们也喜欢。（{m}）")
  ],
  /* 感叹/应答语兜底（绝大多数已由 FUNC_FIX 精确覆盖） */
  exclam: [
    T("How was your weekend?",
      "{w}! We had a really good time, thanks.", "Part 1",
      "【{scene} · {part} 应答与互动】我们玩得很开心，谢谢。（{m}）"),
    T("Would you like to come with us?",
      "{w}, yes — I'd love to.", "Part 1",
      "【{scene} · {part} 邀请与应答】好啊，我很乐意。（{m}）")
  ],
  /* 时间缩写兜底（a.m. / p.m. 已由 FUNC_FIX 覆盖） */
  abbr: [
    T("What time do you get up?",
      "I get up at seven {w} on school days.", "Part 1",
      "【{scene} · {part} 时间问答】上学日我七点起床。（{m}）")
  ]
};

/* =========================================================================
 * 高频功能词 / 感叹应答语 / 时间缩写：手写 KET 口语真实句。
 * s 必须字面包含 say（清理后的词条），q 不含目标词，避免填空题泄题。
 * ========================================================================= */
const F = (q, s, part, zh, say) => ({ q, s, part, zh, say });
const FUNC_FIX = {
  "a/an":      F("Tell me something about your school day.", "I take a bus to school every morning.", "Part 1", "我每天早上坐公交车上学。"),
  "at / @":    F("What time do you get up?", "I get up at seven o'clock on school days.", "Part 1", "上学日我七点起床。"),
  "a":         F("Tell me something about your school day.", "I take a bus to school every morning.", "Part 1", "我每天早上坐公交车上学。"),
  "an":        F("Tell me something about your free time.", "I read an interesting book every evening.", "Part 1", "我每天晚上读一本有趣的书。"),
  "the":       F("Tell me something about your weekend.", "We go to the park near my house on Sundays.", "Part 1", "星期天我们去我家附近的公园。"),
  "at":        F("What time do you get up?", "I get up at seven o'clock on school days.", "Part 1", "上学日我七点起床。"),
  "in":        F("Tell me something about your free time.", "In my free time I like reading and playing football.", "Part 1", "空闲时我喜欢看书和踢球。"),
  "on":        F("Tell me something about your weekend.", "On Saturdays I go swimming with my family.", "Part 1", "周六我和家人去游泳。"),
  "of":        F("Tell me something about your hobbies.", "Of all my hobbies, I like football best.", "Part 1", "所有爱好里我最喜欢足球。"),
  "to":        F("Tell me something about your school day.", "I walk to school with my best friend every day.", "Part 1", "我每天和好朋友走路去上学。"),
  "for":       F("Tell me something about your birthday.", "My mum made a cake for my birthday party.", "Part 1", "妈妈为我的生日聚会做了蛋糕。"),
  "from":      F("Tell me something about your family.", "My cousin is from London, but he lives here now.", "Part 1", "我表哥来自伦敦，不过现在住这儿。"),
  "with":      F("Tell me something about your journey to school.", "I go to school with my best friend every day.", "Part 1", "我每天和好朋友一起上学。"),
  "without":   F("Tell me something about your weekend.", "I never go out without my phone.", "Part 1", "我出门一定带着手机。"),
  "by":        F("How do you get to school?", "I usually get there by bus.", "Part 1", "我通常坐公交车去。"),
  "about":     F("What did you do last weekend?", "I read a book about animals at the weekend.", "Part 1", "周末我读了一本关于动物的书。"),
  "after":     F("Tell me something about your school day.", "After school I play football with my friends.", "Part 1", "放学后我和朋友们踢球。"),
  "before":    F("Tell me something about your morning.", "Before school I always have breakfast with my family.", "Part 1", "上学前我总和家人一起吃早饭。"),
  "because":   F("Why do you like football?", "I like football because it's exciting.", "Part 1", "我喜欢足球，因为它很刺激。"),
  "and":       F("Tell me something about your weekend.", "On Saturday I play football and watch a film with my family.", "Part 1", "周六我踢球，还和家人看电影。"),
  "but":       F("Do you like sport?", "I like football, but I'm not very good at it.", "Part 1", "我喜欢足球，但踢得不太好。"),
  "or":        F("What do you usually drink?", "I usually have water or orange juice.", "Part 1", "我通常喝水或橙汁。"),
  "so":        F("Tell me something about your weekend.", "It was raining, so we stayed at home and played games.", "Part 1", "下雨了，所以我们待在家玩游戏。"),
  "than":      F("Which do you prefer, football or tennis?", "I like football more than tennis.", "Part 2", "相比网球我更喜欢足球。"),
  "if":        F("What will you do at the weekend?", "If it's sunny, we'll go to the beach.", "Part 1", "要是天晴，我们就去海边。"),
  "when":      F("Tell me something about your evening.", "When I get home, I always do my homework first.", "Part 1", "到家后我总是先写作业。"),
  "while":     F("Tell me something about your evening.", "I listen to music while I do my homework.", "Part 1", "我写作业时听音乐。"),
  "up":        F("Tell me something about your morning.", "I get up at seven and have breakfast.", "Part 1", "我七点起床，然后吃早饭。"),
  "out":       F("Tell me something about your weekend.", "We go out with friends on Saturday afternoons.", "Part 1", "周六下午我们和朋友出去玩。"),
  "off":       F("Tell me something about your last holiday.", "We had a day off and went to the beach.", "Part 1", "我们放了一天假，去了海边。"),
  "near":      F("Tell me something about where you live.", "I live near my school, so I walk there.", "Part 1", "我住得离学校近，所以走路去。"),
  "between":   F("Tell me something about your school.", "There's a small park between my house and the school.", "Part 1", "我家和学校之间有个小公园。"),
  "behind":    F("Tell me something about your school.", "The playground is behind the main building.", "Part 1", "操场在主楼后面。"),
  "during":    F("Tell me something about your holiday.", "During the holidays we visited my grandparents.", "Part 1", "假期里我们去看望了爷爷奶奶。"),
  "until":     F("Tell me something about your evening.", "I do my homework until seven, then I watch TV.", "Part 1", "我写作业到七点，然后看电视。"),
  "a few":     F("Tell me something about your friends.", "I've got a few good friends at school.", "Part 1", "我在学校有几个好朋友。"),
  "a little":  F("Do you like milk?", "Yes, just a little in my tea, please.", "Part 1", "要，茶里加一点点就好。"),
  "a lot":     F("Do you like reading?", "Yes, I like it a lot.", "Part 1", "喜欢，我特别喜欢。"),
  "lots / a lot": F("Do you like reading?", "I've got lots of books at home.", "Part 1", "我家里有很多书。"),
  "all the time": F("Tell me something about your free time.", "I listen to music all the time.", "Part 1", "我一直都在听音乐。"),
  "as well":   F("Tell me something about your hobbies.", "I like swimming, and I play tennis as well.", "Part 1", "我喜欢游泳，也打网球。"),
  "because of": F("Tell me something about your last weekend.", "We stayed at home because of the rain.", "Part 1", "因为下雨，我们待在了家里。"),
  "by the way": F("Tell me something about your weekend.", "By the way, we're having a party on Sunday.", "Part 1", "顺便说一句，我们周日有个聚会。"),
  "at all":    F("Do you like horror films?", "No, I don't like them at all.", "Part 1", "不，我一点都不喜欢。"),
  "of course": F("Would you like to come with us?", "Of course! I'd love to.", "Part 1", "当然！我很乐意。"),
  "excuse me": F("Can you tell me the time, please?", "Excuse me, have you got the time?", "Part 1", "打扰一下，请问几点了？"),
  "i":         F("Tell me something about your weekend.", "I usually play football with my friends.", "Part 1", "我周末通常和朋友们踢球。"),
  "you":       F("Tell me something about your family.", "You can meet my brother at the party.", "Part 1", "聚会上你能见到我哥哥。"),
  "it":        F("Do you like this game?", "Yes, I like it a lot — it's my favourite.", "Part 2", "喜欢，这是我最喜欢的。"),
  "we":        F("Tell me something about your weekend.", "We usually go to the park on Sundays.", "Part 1", "我们周日通常去公园。"),
  "they":      F("Tell me something about your friends.", "They are in my class at school.", "Part 1", "他们和我在同一个班。"),
  "my":        F("Tell me something about your hobbies.", "My favourite hobby is swimming.", "Part 1", "我最喜欢的爱好是游泳。"),
  "your":      F("Tell me something about your school.", "Your school looks really nice.", "Part 2", "你的学校看起来真好。"),
  "this":      F("Which one do you like best?", "I like this one because it's easy.", "Part 2", "我喜欢这个，因为它简单。"),
  "that":      F("Which one do you like best?", "I'd choose that one, because it looks fun.", "Part 2", "我选那个，看起来好玩。"),
  "some":      F("Tell me something about your birthday.", "I had some cake at the party.", "Part 1", "聚会上我吃了些蛋糕。"),
  "any":       F("Have you got any brothers or sisters?", "I haven't got any, but I've got a cousin.", "Part 1", "没有，不过我有个表姐。"),
  "can":       F("Tell me something about your hobbies.", "I can swim quite well now.", "Part 1", "我现在游泳游得挺好了。"),
  "not":       F("Do you like coffee?", "No, I do not like it very much.", "Part 1", "不，我不太喜欢。"),
  "no":        F("Do you like horror films?", "No, I don't, but I like comedies.", "Part 1", "不，不过我喜欢喜剧片。"),
  "yes":       F("Do you like sport?", "Yes, I do, and I play every weekend.", "Part 1", "喜欢，我每个周末都玩。"),
  "please":    F("What would you like to drink?", "Water, please.", "Part 1", "请给我水。"),
  "thanks":    F("Would you like some cake?", "Thanks, I'd love some.", "Part 1", "谢谢，我来一点。"),
  "sorry":     F("Can you say that again, please?", "Sorry, could you repeat that?", "Part 1", "抱歉，能再说一遍吗？"),
  "well":      F("Tell me something about your weekend.", "Well, I usually play football on Saturdays.", "Part 1", "嗯，我周六通常踢球。"),
  "wow":       F("How was your holiday?", "Wow! It was amazing, thank you.", "Part 1", "哇！太棒了，谢谢。"),
  "great":     F("Would you like to come with us?", "Great! That sounds like fun.", "Part 1", "太好了！听起来很好玩。"),
  "at first":  F("Tell me something about your hobby.", "At first it was difficult, but now I love it.", "Part 1", "一开始挺难，但现在我很喜欢。"),
  "on foot":   F("How do you get to school?", "I usually go there on foot.", "Part 1", "我通常走路去。"),
  "in front of": F("Tell me something about your school.", "There's a big tree in front of the library.", "Part 1", "图书馆前面有棵大树。"),
  "next to":   F("Tell me something about your classroom.", "I sit next to my best friend.", "Part 1", "我坐在好朋友旁边。"),

  /* 时间缩写 */
  "a.m.":      F("What time do you get up?", "I get up at seven a.m. on school days.", "Part 1", "上学日我早上七点起床。"),
  "p.m.":      F("When do you finish school?", "School finishes at four p.m.", "Part 1", "学校下午四点放学。"),
  "v/versus":  F("Tell me something about your favourite sport.", "It's Brazil versus Argentina in the final.", "Part 1", "决赛是巴西对阿根廷。"),

  /* 感叹语 / 打招呼 / 应答语（KET 口语 Part 1 互动用语） */
  "bye":       F("See you next week!", "Bye! See you on Monday.", "Part 1", "再见！周一见。"),
  "goodbye":   F("See you next week!", "Goodbye! Have a nice weekend.", "Part 1", "再见！周末愉快。"),
  "hello":     F("Nice to meet you.", "Hello! It's nice to meet you too.", "Part 1", "你好！我也很高兴认识你。"),
  "hi":        F("Nice to meet you.", "Hi! How are you today?", "Part 1", "嗨！你今天好吗？"),
  "hey":       F("Nice to meet you.", "Hey! Great to see you again.", "Part 1", "嘿！又见到你真高兴。"),
  "good morning":   F("How are you today?", "Good morning! I'm fine, thank you.", "Part 1", "早上好！我很好，谢谢。"),
  "good afternoon": F("How are you today?", "Good afternoon! I'm very well, thanks.", "Part 1", "下午好！我很好，谢谢。"),
  "good evening":   F("Did you have a good day?", "Good evening! Yes, it was great.", "Part 1", "晚上好！是的，今天很棒。"),
  "good night":     F("Are you going to bed?", "Good night! See you tomorrow.", "Part 1", "晚安！明天见。"),
  "congratulations!": F("How did you do in the test?", "Congratulations! You did really well.", "Part 1", "恭喜！你考得真好。"),
  "guess what?":    F("Tell me something about your weekend.", "Guess what? I got a new bike yesterday.", "Part 1", "你猜怎么着？我昨天得了辆新自行车。"),
  "oh":              F("How was your holiday?", "Oh, it was wonderful, thank you.", "Part 1", "哦，棒极了，谢谢。"),
  "oh dear!":        F("What happened this morning?", "Oh dear! I missed the bus again.", "Part 1", "哎呀！我又没赶上公交车。"),
  "ok/okay":         F("Shall we meet at four?", "Okay, that sounds good to me.", "Part 1", "好啊，我觉得可以。"),
  "pardon":          F("Can you tell me the time, please?", "Pardon? Could you say that again?", "Part 1", "抱歉，能再说一遍吗？"),
  "thank you":       F("Would you like some cake?", "Thank you, that's very kind.", "Part 1", "谢谢，你真好。"),
  "welcome":         F("Can I come in?", "Welcome! Come in and sit down.", "Part 1", "欢迎！进来坐吧。"),
  "yeah!":           F("Would you like to come with us?", "Yeah, I'd love to!", "Part 1", "好啊，我很乐意！"),

  /* 代词 / 限定词 / 数词：套「可数物体」模板会出现 I think me is… 这类语法错，逐一给真实口语句 */
  "he":        F("Tell me something about your best friend.", "He is in my class at school.", "Part 1", "他和我同班。"),
  "she":       F("Tell me something about your English teacher.", "She is very kind and always helps us.", "Part 1", "她很和蔼，总是帮我们。"),
  "me":        F("Who sits next to you in class?", "My best friend sits next to me.", "Part 1", "我好朋友坐我旁边。"),
  "him":       F("Tell me something about your weekend.", "I play football with him every Saturday.", "Part 1", "我每周六和他踢球。"),
  "her":       F("Tell me something about your last birthday.", "I gave her a book for her birthday.", "Part 1", "我送了她一本书当生日礼物。"),
  "us":        F("Tell me something about your teacher.", "Our teacher always helps us with our homework.", "Part 1", "老师总是帮我们辅导作业。"),
  "them":      F("Tell me something about your free time.", "I often play games with them after school.", "Part 1", "放学后我常和他们玩游戏。"),
  "mine":      F("Is this your bag?", "That blue bag is mine, not my brother's.", "Part 1", "那个蓝包是我的，不是我哥的。"),
  "myself":    F("Tell me something about your hobby.", "I made this card myself.", "Part 1", "这张卡是我自己做的。"),
  "who":       F("Tell me something about your best friend.", "My best friend is someone who loves football.", "Part 1", "我好朋友是个特别爱足球的人。"),
  "one":       F("Which do you prefer? Say why.", "I'd like this one, because it's nice.", "Part 2", "我想要这个，因为它挺好。"),
  "two":       F("Tell me something about your family.", "I've got two brothers and one sister.", "Part 1", "我有两个哥哥和一个姐姐。"),
  "many":      F("Tell me something about your friends.", "I've got many friends at school.", "Part 1", "我在学校有很多朋友。"),
  "much":      F("Tell me something about your school week.", "I don't have much free time on weekdays.", "Part 1", "上学日我空闲时间不多。"),
  "more":      F("Tell me something about your free time.", "I'd like to spend more time with my friends.", "Part 1", "我想多花点时间和朋友在一起。"),
  "most":      F("Tell me something about your classmates.", "Most of my friends like football.", "Part 1", "我大多数朋友都喜欢足球。"),
  "other":     F("Which do you prefer? Say why.", "I like this one, but I'd like to see the other one too.", "Part 2", "我喜欢这个，但也想看看另一个。"),
  "another":   F("Would you like something to eat?", "Can I have another biscuit, please?", "Part 1", "能再给我一块饼干吗？"),
  "all":       F("Tell me something about your classmates.", "All my friends are in the same class.", "Part 1", "我所有朋友都在同一个班。"),
  "both":      F("Do you and your friend like sport?", "Yes, we both like swimming.", "Part 1", "喜欢，我们俩都喜欢游泳。"),
  "each":      F("Tell me something about your class.", "Each of us has a favourite sport.", "Part 1", "我们每个人都有自己最喜欢的运动。"),
  "every":     F("Tell me something about your free time.", "I play football every Saturday.", "Part 1", "我每周六都踢足球。"),

  /* 高频抽象名词：避免 I like town / I think weather is a good choice 这类缺冠词或不自然的说法 */
  "school":    F("Tell me something about where you study.", "My school is quite big, and I like my teachers.", "Part 1", "我的学校挺大，我喜欢我的老师们。"),
  "town":      F("Tell me something about where you live.", "I live in a small town near the sea.", "Part 1", "我住在海边的一个小镇。"),
  "weather":   F("Tell me something about where you live.", "The weather is usually warm and sunny here.", "Part 1", "这儿天气通常暖和又晴朗。"),
  "people":    F("Tell me something about your family.", "There are four people in my family.", "Part 1", "我家有四口人。"),
  "daily":     F("Tell me something about your school week.", "I take the bus to school daily.", "Part 1", "我每天坐公交车上学。"),
  "few":       F("Tell me something about your friends.", "I've got a few good friends at school.", "Part 1", "我在学校有几个好朋友。"),
  "several":   F("Tell me something about your hobbies.", "I've got several favourite sports.", "Part 1", "我有好几项喜欢的运动。")
};

/* ---------- 归一化 ---------- */
const norm = s => String(s || "").toLowerCase()
  .replace(/[（）()]/g, "")
  .replace(/\s*\/\s*/g, "/")
  .replace(/\s+/g, " ")
  .trim();

/* 源词表个别词条的中文释义被误植或排序不当，导致「英文是打电话、中文却写包围」
   这类中英完全不对应，或首义项把孩子带向成人场所 / 危险物品。最终双模型复核逐条校正：
     give somebody a call/ring → 源表沿用了 ring 的「包围；套住；按铃」
     ID                       → 源表沿用了心理学 id 的「遗传素质；本能冲动」
     pants                    → 源表分号截断后留下「裤子（美；复数）」的怪写法
     disco                    → 首义项「夜总会」不适龄，改为「迪斯科音乐」
     match                    → 首义项「火柴」被写成「最爱」，把「比赛」调到首位
     dressed                  → 源表混入「去内脏及分割加工好的（特指动物」且括号未闭合
   key 用与 SEMANTIC_FIX 相同的 norm(w) 结果。 */
const ZH_OVERRIDE = {
  "give somebody a call/ring": "给某人打电话",
  "id": "身份证明；证件",
  "pants": "裤子（美式英语，常用复数）",
  "disco": "迪斯科音乐；迪斯科舞会",
  "match": "比赛；火柴",
  "dressed": "穿好衣服的；打扮好的"
};
const meaningOf = (w, raw) => ZH_OVERRIDE[norm(w)] || cleanZh(raw);

function cleanZh(raw) {
  if (!raw) return "KET 词汇";
  let t = String(raw).split(/[\r\n]/)[0].trim();
  t = t.replace(/^(?:\s*[a-z]+\.\s*(?:\/\s*[a-z]+\.\s*)?){1,4}/i, "");
  t = t.replace(/\[[^\]]*\]/g, "");              // 去掉 [体] / [电] 这类学科标签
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

/* 口语形式：去掉词表里的括号注释、斜杠备选、句末问号/叹号。
   例：mobile (phone) -> mobile；all right/alright -> all right；Guess what? -> Guess what
   斜杠两段：一般取第一段；若第一段极短而第二段更长，取第二段（v/versus -> versus）。 */
function sayForm(w) {
  let s = String(w).trim().replace(/\s*\([^)]*\)/g, "");
  const slash = s.match(/^(.*?)\s*\/\s*([^\/]+)$/);
  if (slash) {
    const a = slash[1].trim(), b = slash[2].trim();
    s = (a.length <= 2 && b.length > 2) ? b : a;
  }
  s = s.replace(/[?!]+\s*$/g, "").replace(/\s+/g, " ").trim();
  return s || String(w).trim();
}

function groupOf(pos, w) {
  const p = String(pos || "").toLowerCase();
  if (/exclam|^excl/.test(p) || /[?!]/.test(w)) return "exclam";
  if (/^[a-z](\.[a-z])+\.$/i.test(w)) return "abbr";
  if (/phr\.v|^phr\./.test(p)) return "phrv";
  if (/^adj/.test(p)) return "adj";
  if (/^v/.test(p)) return "verb";
  if (/^adv|^av\./.test(p)) return "adv";
  if (/^n/.test(p)) return "noun";
  return "func";   // 代词 / 限定词 / 数词 / 介词 / 连词：不能当「可喜欢的东西」讨论
}
function funcSub(pos) {
  const p = String(pos || "").toLowerCase();
  if (/mv|modal/.test(p)) return "mv";
  if (/^det|^num|^pron/.test(p)) return "det";
  return "prep";
}
function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function pick(arr, key) { return arr[hash(key) % arr.length]; }
const fill = (s, sc) => s.replace(/\{p1\}/g, sc.p1).replace(/\{things\}/g, sc.things);
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const leakRe = say => new RegExp("(^|[^a-z])" + escRe(say) + "([^a-z]|$)", "i");

/* =========================================================================
 * 考官提问的中文翻译：按最终英文提问精确映射（覆盖全部 93 种句式 + 泄题候选）。
 * 中文要贴合 KET 口语考场语气，方便孩子和家长看懂「考官到底在问什么」。
 * ========================================================================= */
const Q_ZH = {
  // Part 2 图片讨论 / 选择与理由
  "Which one do you like best? Say why.": "你最喜欢哪一个？说说为什么。",
  "Which one do you like best?": "你最喜欢哪一个？",
  "Which of these do you prefer? Say why.": "这些里面你更喜欢哪个？说说为什么。",
  "Which do you prefer? Say why.": "你更喜欢哪个？说说为什么。",
  "Which do you prefer, football or tennis?": "足球和网球，你更喜欢哪个？",
  "What do you think about this one?": "你觉得这个怎么样？",
  "Do you like it? Say why.": "你喜欢它吗？说说为什么。",
  "Do you like this? Say why or why not.": "你喜欢这个吗？说说为什么喜欢或不喜欢。",
  "Do you like these activities? Say why or why not.": "你喜欢这些活动吗？说说为什么喜欢或不喜欢。",
  "Do you like these everyday things? Say why or why not.": "你喜欢这些日常用品吗？说说为什么喜欢或不喜欢。",
  "Do you like these places? Say why or why not.": "你喜欢这些地方吗？说说为什么喜欢或不喜欢。",
  "Do you like these things to buy? Say why or why not.": "你喜欢这些东西吗？说说为什么想买或不想买。",
  "Do you like these kinds of food? Say why or why not.": "你喜欢这几种食物吗？说说为什么喜欢或不喜欢。",
  "Do you like these free-time activities? Say why or why not.": "你喜欢这些课余活动吗？说说为什么喜欢或不喜欢。",
  "Do you like these school activities? Say why or why not.": "你喜欢这些校园活动吗？说说为什么喜欢或不喜欢。",
  "Do you like these feelings? Say why or why not.": "你喜欢这些感受吗？说说为什么喜欢或不喜欢。",
  "Do you like these things in a home? Say why or why not.": "你喜欢家里的这些东西吗？说说为什么喜欢或不喜欢。",
  "Do you like these people? Say why or why not.": "你喜欢这些人吗？说说为什么喜欢或不喜欢。",

  // Part 1「Tell me something about …」长回答（按话题场景）
  "Tell me something about your family and friends.": "跟我说说你的家人和朋友吧。",
  "Tell me something about your home.": "跟我说说你的家吧。",
  "Tell me something about the food you like.": "跟我说说你喜欢的食物吧。",
  "Tell me something about your school day.": "跟我说说你在学校的一天吧。",
  "Tell me something about your free-time activities.": "跟我说说你空闲时喜欢做什么吧。",
  "Tell me something about places in your town.": "跟我说说你住的城市里有哪些地方吧。",
  "Tell me something about the clothes you buy.": "跟我说说你平时买的衣服吧。",
  "Tell me something about how you feel.": "跟我说说你的感受吧。",
  "Tell me something about the weather where you live.": "跟我说说你那儿的天气吧。",
  "Tell me something about your daily life.": "跟我说说你的日常生活吧。",
  "Tell me something about your everyday life.": "跟我说说你的日常生活吧。",
  "Tell me something about what you did last weekend.": "跟我说说你上周末做了什么吧。",
  "Tell me something about what you do after school.": "跟我说说你放学后做什么吧。",
  "Tell me something about your weekend.": "跟我说说你的周末吧。",
  "Tell me something about your last weekend.": "跟我说说你上周末吧。",
  "Tell me something about your classmates.": "跟我说说你的同学吧。",
  "Tell me something about your hobbies.": "跟我说说你的爱好吧。",
  "Tell me something about your hobby.": "跟我说说你的爱好吧。",
  "Tell me something about your free time.": "跟我说说你的空闲时间吧。",
  "Tell me something about your friends.": "跟我说说你的朋友吧。",
  "Tell me something about your school.": "跟我说说你的学校吧。",
  "Tell me something about your family.": "跟我说说你的家人吧。",
  "Tell me something about where you live.": "跟我说说你住的地方吧。",
  "Tell me something about where you study.": "跟我说说你上学的地方吧。",
  "Tell me something about your evening.": "跟我说说你晚上通常做什么吧。",
  "Tell me something about your morning.": "跟我说说你早上通常做什么吧。",
  "Tell me something about your school week.": "跟我说说你上学的一周吧。",
  "Tell me something about your birthday.": "跟我说说你的生日吧。",
  "Tell me something about your best friend.": "跟我说说你最好的朋友吧。",
  "Tell me something about your holiday.": "跟我说说你的假期吧。",
  "Tell me something about your last holiday.": "跟我说说你上次假期吧。",
  "Tell me something about your last birthday.": "跟我说说你上次生日吧。",
  "Tell me something about your class.": "跟我说说你们班吧。",
  "Tell me something about your classroom.": "跟我说说你们的教室吧。",
  "Tell me something about your teacher.": "跟我说说你的老师吧。",
  "Tell me something about your English teacher.": "跟我说说你的英语老师吧。",
  "Tell me something about your favourite sport.": "跟我说说你最喜欢的运动吧。",
  "Tell me something about your plans for the future.": "跟我说说你未来的打算吧。",
  "Tell me something about your favourite film.": "跟我说说你最喜欢的电影吧。",
  "Tell me something about your journey to school.": "跟我说说你上学的路程吧。",

  // Part 1 日常问答 / 过去经历 / 未来计划
  "What do you usually do at weekends?": "你周末通常做什么？",
  "What did you do last weekend?": "你上周末做了什么？",
  "What are you going to do next weekend?": "下周末你打算做什么？",
  "What will you do at the weekend?": "这周末你打算做什么？",
  "What was your weekend like?": "你周末过得怎么样？",
  "How was your weekend?": "你周末过得怎么样？",
  "How was your holiday?": "你假期过得怎么样？",
  "How often do you go there?": "你多久去一次那儿？",
  "How do you usually spend your free time?": "你平时怎么度过空闲时间？",
  "How are you today?": "你今天好吗？",
  "How do you get to school?": "你怎么去上学？",
  "How did you do in the test?": "你考试考得怎么样？",
  "Would you like to try a new activity?": "你想尝试一项新活动吗？",
  "Would you like to come with us?": "想和我们一起去吗？",
  "Would you like some cake?": "想来点蛋糕吗？",
  "Would you like something to eat?": "想吃点什么吗？",
  "What would you like to drink?": "你想喝点什么？",
  "What do you usually drink?": "你通常喝什么？",
  "Can you tell me about your hobbies?": "能跟我说说你的爱好吗？",
  "Can you tell me the time, please?": "请问现在几点？",
  "Can you say that again, please?": "能再说一遍吗？",
  "Can I come in?": "我可以进来吗？",
  "What can you see in this picture? Tell me about it.": "你在这张图片里看到了什么？跟我说说。",
  "What does your teacher say in class?": "上课时老师会说什么？",
  "What time do you get up?": "你几点起床？",
  "When do you finish school?": "你几点放学？",
  "What happened this morning?": "今天早上发生了什么？",
  "Who sits next to you in class?": "上课时谁坐在你旁边？",
  "Why do you like football?": "你为什么喜欢足球？",
  "Did you have a good day?": "今天过得开心吗？",
  "Are you going to bed?": "你要去睡了吗？",
  "Is this your bag?": "这是你的包吗？",
  "Have you got any brothers or sisters?": "你有兄弟姐妹吗？",
  "Do you like sport?": "你喜欢运动吗？",
  "Do you like reading?": "你喜欢阅读吗？",
  "Do you like horror films?": "你喜欢恐怖片吗？",
  "Do you like coffee?": "你喜欢咖啡吗？",
  "Do you like this game?": "你喜欢这个游戏吗？",
  "Do you and your friend like sport?": "你和你朋友都喜欢运动吗？",
  "Shall we meet at four?": "我们四点见好吗？",

  // 打招呼 / 应答语（KET 口语 Part 1 互动用语）
  "Nice to meet you.": "很高兴认识你。",
  "See you next week!": "下周见！"
};

/* 兜底：即便以后新增提问句式，也保证 qzh 是纯中文、不会是 undefined 或残留英文 */
function fallbackZh(q) {
  if (/^Tell me something about/.test(q)) return "跟我说说这个话题吧。";
  if (/^Do you like/.test(q)) return "你喜欢这个吗？说说为什么喜欢或不喜欢。";
  if (/^Which/.test(q)) return "你更喜欢哪一个？说说为什么。";
  if (/^What/.test(q)) return "说说你的想法吧。";
  if (/^How/.test(q)) return "说说你的情况吧。";
  if (/^Would you like/.test(q)) return "你愿意试试吗？";
  if (/^Can you/.test(q)) return "能跟我说说吗？";
  return "请回答考官的问题。";
}

/* 从模板中文提示里提取「纯中文句意翻译」：
   去掉【场景 · Part】前缀与句末（词义）括注，得到和考官 qzh 一样干净的句子。
   考生气泡里，中文直接显示在英文回答下面；szh 仍保留场景提示供词库行使用。 */
function pureZh(tplZh) {
  return String(tplZh || "")
    .replace(/^【[^】]*】/, "")
    .replace(/（\{m\}[^）]*）\s*$/, "")
    .trim();
}

/* 中文词义槽 {t}：取第一个义项（cleanZh 用「；」连接多个义项），去掉截断省略号。
   让模板中文句意翻译包含目标词义，而不是一律说「它 / 这么做 / 很不错」。 */
function zhTerm(zh) {
  return String(zh || "")
    .split(/[；;]/)[0]
    .replace(/[（(][^）)]*[）)]/g, "")   // 去掉「（不可数）」这类语法括注
    .replace(/[（(].*$/, "")            // 去掉被分号截断后残留的未闭合左括号（裤子（美）
    .replace(/的$/, "")                  // 避免「挺美丽的的」
    .replace(/…$/, "").trim() || "它";
}

/* 「身体与感受」岛里并非所有词都是情绪词（beard / hair / leg / tall …）。
   这些词已由 SEMANTIC_FIX 逐条配好真实语境句与贴切的考官提问；
   未来若新增词仍被问「说说你的感受」却答非所问，
   scripts/semantic-audit.mjs 的 FEEL_Q_RE + FEEL_OK_RE 会在构建期直接拦截。 */

/* 不可数 / 运动 / 动名词：不加 the，也不能用 it 回指 */
const BARE_UNCOUNT = new Set([
  "golf", "tennis", "football", "basketball", "baseball", "volleyball", "rugby", "hockey",
  "badminton", "swimming", "skiing", "skating", "running", "cycling", "athletics", "gymnastics",
  "boxing", "fishing", "camping", "hiking", "dancing", "singing", "reading", "writing",
  "drawing", "painting", "cooking", "shopping", "travelling", "travel", "exercise", "practice",
  "music", "art", "history", "geography", "science", "maths", "mathematics", "english",
  "chinese", "physics", "chemistry", "biology", "homework", "housework", "information",
  "advice", "news", "weather", "rain", "snow", "wind", "sunshine", "water", "milk",
  "juice", "coffee", "tea", "rice", "bread", "cheese", "butter", "meat", "fish", "food",
  "fruit", "sugar", "salt", "soup", "money", "time", "work", "fun", "love", "luck",
  "traffic", "furniture", "luggage", "baggage", "equipment", "nature", "air", "space",
  "health", "help", "noise", "pollution", "transport", "progress", "research", "safety",
  "danger", "energy", "fire", "ice", "grass", "sand", "wood", "paper", "glass", "gold",
  "silver", "iron", "plastic", "cloth", "sunlight", "darkness", "heat", "cold", "light"
]);
function isBare(say) {
  const s = say.toLowerCase();
  if (BARE_UNCOUNT.has(s)) return true;
  if (/ing$/.test(s)) return true;                                   // swimming / reading
  if (/s$/.test(s) && !/(ss|us|is|ics)$/.test(s)) return true;       // gloves / trousers / glasses
  return false;
}

/* 提问里不能出现目标词，否则填空题会直接泄题。
   场景词里恰含目标词时（school / town / daily / people / me / about…），
   从官方问法候选里挑一个不含该词的。 */
function ensureNoLeak(q, say, sc, part) {
  if (!say) return q;
  const re = leakRe(say);
  if (!re.test(q)) return q;
  const p1 = [
    "What did you do last weekend?",
    "What are you going to do next weekend?",
    "Tell me something about your last holiday.",
    `Tell me something about ${sc.p1}.`,
    "How do you usually spend your free time?"
  ];
  const p2 = [
    `Do you like ${sc.things}? Say why or why not.`,
    "Which one do you like best? Say why.",
    "What do you think about this one?",
    "Do you like this? Say why or why not."
  ];
  const cands = part === "Part 2" ? [...p2, ...p1] : [...p1, ...p2];
  return cands.find(x => !re.test(x)) || cands[cands.length - 1];
}

/** 生成一条 KET 口语情景对话
 *  优先级：SEMANTIC_FIX（语义安全）> FUNC_FIX（功能词手写句）> core（精讲词手写句）> TEMPLATES
 *  ansZh = 考生英文回答的纯中文句意翻译（气泡内直接显示在英文下面） */
function makeDialogue(w, zh, pos, catId, core) {
  const sc = SCENES[catId] || SCENES.m10;
  const key = norm(w);
  const sem = SEMANTIC_FIX[key];
  const fix = FUNC_FIX[key] || FUNC_FIX[String(w).toLowerCase().trim()];
  const say = (fix && fix.say) || sayForm(w);
  let q, s, szh, part, ansZh;

  if (sem) {
    /* 伤病 / 危险 / 违法 / 成人 / 情绪 / 环境类词：用 Cambridge「In Use」教材风格的
       真实、具体、第一人称完整句，含目标词、给理由，且对孩子有积极教育意义。
       绝不出现「I like / I'd like to / my favourite」+ 负面词。 */
    ({ q, s, part } = sem);
    ansZh = sem.zh;
    szh = `【${sc.cn} · ${part}】${sem.zh}`;
  } else if (fix) {
    ({ q, s, part } = fix);
    ansZh = fix.zh;
    szh = `【${sc.cn} · ${part}】${fix.zh}`;
  } else if (core && core.s && !/\?$/.test(core.s.trim()) &&
             core.s.toLowerCase().includes(say.toLowerCase())) {
    /* 精讲词：保留手写真实情境句，按句式配考官提问，让手写句成为自然回答 */
    const cs = core.s.trim();
    const third = /^(The|This|That|There|He|She|They|It|An?\s|A\s|Mum|Dad|Grandma|Children|My\s+\w+'s)/i.test(cs);
    const imperative = /^(Please|Don't|Let's|Open|Sit|Turn|Put|Meet|Be\s|Can\s+I)/i.test(cs);
    if (third) {
      q = "What can you see in this picture? Tell me about it."; part = "Part 2";
      szh = `【${sc.cn} · Part 2 看图说话】${core.szh || ""}`;
    } else if (imperative) {
      q = "What does your teacher say in class?"; part = "Part 1";
      szh = `【${sc.cn} · Part 1 课堂用语】${core.szh || ""}`;
    } else {
      q = `Tell me something about ${sc.p1}.`; part = "Part 1";
      szh = `【${sc.cn} · Part 1 考官问答】${core.szh || ""}`;
    }
    s = cs;
    ansZh = String(core.szh || "").replace(/[（(][^）)]*[）)]\s*$/, "").trim();
  } else {
    const g = groupOf(pos, w);
    const pool = TEMPLATES[g] ||
      (FUNC_TEMPLATES[g] || (g === "func" ? FUNC_TEMPLATES[funcSub(pos)] : null)) ||
      FUNC_TEMPLATES.prep;
    const t = pick(pool, w + "|" + catId);
    q = fill(t.q, sc);
    s = t.s.replace(/\{d\}/g, isBare(say) ? "" : "the ").replace(/\{w\}/g, say);
    part = t.part;
    szh = t.zh.replace(/\{scene\}/g, sc.cn).replace(/\{part\}/g, part)
              .replace(/\{m\}/g, zh).replace(/\{t\}/g, zhTerm(zh));
    ansZh = pureZh(t.zh).replace(/\{m\}/g, zh).replace(/\{t\}/g, zhTerm(zh));
  }

  s = s.trim().replace(/^([a-z])/, c => c.toUpperCase());
  q = ensureNoLeak(q.trim(), say, sc, part);
  const qzh = Q_ZH[q] || fallbackZh(q);
  return { q, qzh, s, szh, ansZh, part, scene: sc.cn, say };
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
function put(key, entry) { if (!words.has(key)) words.set(key, entry); }

for (const e of A.word_entries) {
  const w = String(e.word || "").trim();
  if (!w) continue;
  const k = norm(w);
  const cat = THEME2ID.get(e.theme) || "m10";
  const zh = meaningOf(w, e.meaning);
  const pos = posShort(e.pos);
  const d = makeDialogue(w, zh, pos, cat, null);
  const off = OFFICIAL.get(k);
  put(k, {
    w, zh, cat, emoji: emojiFor(w, zh, cat, MODULES.find(m => m.id === cat).emoji),
    q: d.q, qzh: d.qzh, s: d.s, szh: d.szh, ansZh: d.ansZh, part: d.part, scene: d.scene, say: d.say,
    pos, level: (e.level || "A2").trim(),
    ipa: off ? (off.ipa || "").trim() : "",
    col: (e.collocation || "").trim(),
    ex: off ? firstLine(off.example).slice(0, 120) : "",
    topic: TOPIC_OF.get(k) || "",
    src: off ? "both" : "2000",
    core: false
  });
}

let officialOnly = 0;
for (const e of B.word_entries) {
  const w = String(e.word || "").trim();
  if (!w) continue;
  const k = norm(w);
  if (words.has(k)) continue;
  officialOnly++;
  const zh = meaningOf(w, e.meaning);
  const cat = TOPIC2ID[TOPIC_OF.get(k)] || "m11";
  const pos = posShort(e.pos);
  const d = makeDialogue(w, zh, pos, cat, null);
  put(k, {
    w, zh, cat, emoji: emojiFor(w, zh, cat, MODULES.find(m => m.id === cat).emoji),
    q: d.q, qzh: d.qzh, s: d.s, szh: d.szh, ansZh: d.ansZh, part: d.part, scene: d.scene, say: d.say,
    pos, level: "A2",
    ipa: (e.ipa || "").trim(),
    col: "",
    ex: firstLine(e.example).slice(0, 120),
    topic: TOPIC_OF.get(k) || "",
    src: "official",
    core: false
  });
}

/* ---------- 120 精讲词覆盖：手写真实句 + 匹配的考官提问 ---------- */
for (const c of CORE) {
  const k = norm(c.w);
  const cat = OLD_CAT2ID[c.cat] || "m10";
  const base = words.get(k) || {};
  const d = makeDialogue(c.w, c.zh, base.pos || "n.", cat, c);
  words.set(k, {
    w: c.w, zh: c.zh, cat, emoji: c.emoji,
    q: d.q, qzh: d.qzh, s: d.s, szh: d.szh, ansZh: d.ansZh, part: d.part, scene: d.scene, say: d.say,
    pos: base.pos || "", level: "A1",
    ipa: base.ipa || "", col: base.col || "", ex: base.ex || "",
    topic: base.topic || "", src: "core", core: true
  });
}

/* ---------- 输出 ---------- */
const list = [...words.values()].sort((a, b) => a.w.localeCompare(b.w, "en"));

/* ---------- 用户最终附件问答覆盖（最高优先级） ----------
 * data/source/qa-override.json 由「请直接生成#1-#1300 / #1301-#2552」两份
 * 桌面 Excel 合并而成，2,552 条与词库逐行对齐（no 1..2552）。
 * 覆盖 q / qzh / s / ansZh，并重算 szh；part / scene / say / cat / level /
 * pos / ipa / col / ex / topic / src / core 等元信息一律保留程序原值。
 * 这是生成期最后一道数据写入，之后才进入共享语义安全断言。 */
const qaByWord = new Map(QA_OVERRIDE.map(x => [norm(x.w), x]));
if (qaByWord.size !== QA_OVERRIDE.length) throw new Error("QA_OVERRIDE 存在重复词条");
let qaHits = 0;
for (const x of list) {
  const o = qaByWord.get(norm(x.w));
  if (!o) throw new Error(`QA_OVERRIDE 缺少词条：${x.w}`);
  x.q = o.q;
  x.qzh = o.qzh;
  x.s = o.s;
  x.ansZh = o.ansZh;
  x.szh = `【${x.scene} · ${x.part}】${o.ansZh}`;
  qaHits++;
}
if (qaHits !== list.length || QA_OVERRIDE.length !== list.length)
  throw new Error(`QA_OVERRIDE 覆盖数不符：${qaHits}/${list.length}，源 ${QA_OVERRIDE.length}`);

/* ---------- 语义安全网（构建期硬断言）----------
 * 四轮全库审查（含两轮双模型独立通读）发现的所有荒谬句 / 病句 / 答非所问 /
 * 不适龄模式，统一固化在 scripts/semantic-audit.mjs，由本脚本与
 * scripts/validate-data.mjs 共用同一套规则。任何一条命中都直接终止构建，
 * 强制补写 scripts/semantic-fix.mjs，保证永远不会再生成「喜欢受伤」「喜欢空气」
 * 「I usually apply at weekends」这类句子。 */
const { problems } = auditAll(list);
if (problems.length) {
  console.error(`✗ 语义安全 / 病句检查未通过：${problems.length} 个词条命中已固化的问题模式，请补写 scripts/semantic-fix.mjs：`);
  problems.slice(0, 60).forEach(p => console.error(`   ${p.w}: ${p.issues.join("；")}`));
  if (problems.length > 60) console.error(`   … 另有 ${problems.length - 60} 个词条`);
  throw new Error(`语义安全断言失败：${problems.length} 个词条`);
}
const unsafe = { length: 0 }, broken = { length: 0 };  // 兼容下方统计输出

const header = `/* =========================================================================
 * KET 单词星球 · 词库（自动生成，请勿手工编辑）
 * 生成命令：node scripts/build-words.mjs
 * 来源：KET 2000 Plus 词表(2,188) + Cambridge A2 Key 官方完整词汇表 2025(1,728)
 *       + 120 个手写精讲词 → 合并去重 ${list.length} 词
 *
 * 例句 = KET 口语考场一问一答（依据 Cambridge《A2 Key for Schools Speaking test》）：
 *   q 考官/同伴提问（官方问法）/ qzh 考官提问的中文翻译 / s 考生完整回答，含目标词且可挖空
 *   ansZh 考生回答的纯中文句意翻译（气泡内直接显示在英文下面）
 *   szh 中文场景提示 / part Part 1|Part 2 / scene 话题场景 / say 口语中实际说的形式
 * 问答数据源：data/source/qa-override.json（用户最终提供的两份附件，2,552 条全量覆盖）
 *   构建期最高优先级覆盖 q/qzh/s/ansZh；元信息与英式发音仍由本脚本生成。
 * 语义安全：scripts/semantic-fix.mjs 为历史五轮审查记录，最终问答仍受
 *   scripts/semantic-audit.mjs 共享断言逐条复核（负面词零喜好句、无荒谬句、纯中文翻译）。
 * w 词条 / zh 中文 / cat 主题模块 / emoji
 * pos 词性 / level 难度 A1|A2|A2+ / ipa 英式音标 / col 常见搭配
 * ex 官方示例 / topic 官方主题 / src 来源 / core 是否手写精讲词
 * ========================================================================= */

`;
const catsJs = "const KET_CATEGORIES = " + JSON.stringify(MODULES.map(({ id, name, en, emoji, color }) =>
  ({ id, name, en, emoji, color })), null, 2) + ";\n\n";
const wordsJs = "const KET_WORDS = [\n" + list.map(x => "  " + JSON.stringify(x)).join(",\n") + "\n];\n\n" +
  "if (typeof module !== \"undefined\" && module.exports) {\n  module.exports = { KET_CATEGORIES, KET_WORDS };\n}\n";

fs.writeFileSync(path.join(ROOT, "data/words.js"), header + catsJs + wordsJs, "utf8");

const byLevel = {}, byCat = {}, bySrc = {}, byPart = {}, byScene = {};
let fixHits = 0, semHits = 0, coreKept = 0, sayDiff = 0, leak = 0, special = 0, qaFinal = 0;
for (const x of list) {
  byLevel[x.level] = (byLevel[x.level] || 0) + 1;
  byCat[x.cat] = (byCat[x.cat] || 0) + 1;
  bySrc[x.src] = (bySrc[x.src] || 0) + 1;
  byPart[x.part] = (byPart[x.part] || 0) + 1;
  byScene[x.scene] = (byScene[x.scene] || 0) + 1;
  if (SEMANTIC_FIX[norm(x.w)]) semHits++;
  if (qaByWord.has(norm(x.w))) qaFinal++;
  if (FUNC_FIX[norm(x.w)] || FUNC_FIX[x.w.toLowerCase().trim()]) fixHits++;
  if (x.core) coreKept++;
  if (x.say !== x.w) sayDiff++;
  if (leakRe(x.say).test(x.q)) leak++;
  if (["exclam", "abbr", "phrv"].includes(groupOf(x.pos, x.w))) special++;
}
console.log("生成 data/words.js");
console.log("  总词条:", list.length, "| 官方独有:", officialOnly, "| 精讲:", coreKept);
console.log("  难度:", byLevel);
console.log("  来源:", bySrc);
console.log("  模块:", byCat);
console.log("  口语环节:", byPart);
console.log("  话题场景:", byScene);
console.log("  多词/短语:", list.filter(x => /\s/.test(x.w)).length,
            "| 有音标:", list.filter(x => x.ipa).length,
            "| 有搭配:", list.filter(x => x.col).length,
            "| 有官方示例:", list.filter(x => x.ex).length);
console.log("  功能词/感叹语/缩写手写句命中:", fixHits,
            "| 特殊组(感叹/缩写/短语动词):", special,
            "| say 与词条不同:", sayDiff,
            "| 提问泄题:", leak);
console.log("  历史语义安全改写表命中词:", semHits, "（最终问答已由附件覆盖）",
            "| 附件问答全量覆盖:", qaFinal, "/", QA_OVERRIDE.length,
            "| ansZh 考生纯中文翻译:", list.filter(x => x.ansZh).length,
            "| 语义安全违规:", unsafe.length, "| 病句:", broken.length);
