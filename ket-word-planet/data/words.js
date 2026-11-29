/* =========================================================================
 * KET 单词星球 · 词库 (Cambridge English: A2 Key 主题核心词 · 教学精选版)
 * -------------------------------------------------------------------------
 * 字段说明
 *   w    单词（统一使用英式拼写，如 favourite / metres / neighbour）
 *   zh   中文释义
 *   cat  分类 id（见 KET_CATEGORIES）
 *   emoji 图形提示（低龄儿童靠图像建立「音—义」直连，避免中文翻译做中介）
 *   s    KET 难度例句：短句、高频词、一般现在时/过去时为主，且必须原样包含 w
 *   szh  例句中文
 *
 * 设计约定（由 scripts/validate-data.mjs 自动校验）：
 *   1. 例句 ≤ 12 个词，保证三年级孩子读得懂；
 *   2. 例句中必须出现目标词的原形，方便做「句子填空」游戏；
 *   3. 全部发音强制 en-GB，不出现 en-US 语音。
 *
 * 想加词？照着下面一行复制一条即可，无需改动任何其它文件。
 * ========================================================================= */

const KET_CATEGORIES = [
  { id: "food",      name: "食物饮品", en: "Food & Drink",   emoji: "🍎", color: "#FF8A65" },
  { id: "animals",   name: "动物朋友", en: "Animals",        emoji: "🐾", color: "#E8A33D" },
  { id: "school",    name: "校园生活", en: "School",         emoji: "🎒", color: "#5B8DEF" },
  { id: "family",    name: "家人伙伴", en: "Family & People",emoji: "👨‍👩‍👧", color: "#EE7BA0" },
  { id: "home",      name: "我的家",   en: "Home & Rooms",   emoji: "🏠", color: "#8B72DF" },
  { id: "clothes",   name: "穿穿戴戴", en: "Clothes",        emoji: "👕", color: "#22B39A" },
  { id: "transport", name: "出行地点", en: "Transport & Places", emoji: "🚌", color: "#3E9FE0" },
  { id: "nature",    name: "天气自然", en: "Weather & Nature", emoji: "☀️", color: "#5DBB63" },
  { id: "sports",    name: "运动爱好", en: "Sports & Hobbies", emoji: "⚽", color: "#EF9B2F" },
  { id: "feelings",  name: "感受形容", en: "Feelings & Adjectives", emoji: "😊", color: "#E4665C" }
];

const KET_WORDS = [
  // 🍎 食物饮品 -----------------------------------------------------------
  { w: "apple",   zh: "苹果",   cat: "food", emoji: "🍎", s: "I eat an apple after lunch.",              szh: "午饭后我吃一个苹果。" },
  { w: "bread",   zh: "面包",   cat: "food", emoji: "🍞", s: "Mum buys fresh bread every morning.",      szh: "妈妈每天早上买新鲜面包。" },
  { w: "cheese",  zh: "奶酪",   cat: "food", emoji: "🧀", s: "I put cheese on my sandwich.",             szh: "我把奶酪放在三明治上。" },
  { w: "chicken", zh: "鸡肉",   cat: "food", emoji: "🍗", s: "We have chicken and rice for dinner.",     szh: "晚饭我们吃鸡肉和米饭。" },
  { w: "milk",    zh: "牛奶",   cat: "food", emoji: "🥛", s: "I drink a glass of milk before bed.",      szh: "睡前我喝一杯牛奶。" },
  { w: "rice",    zh: "米饭",   cat: "food", emoji: "🍚", s: "Would you like some rice?",                szh: "你想来点米饭吗？" },
  { w: "soup",    zh: "汤",     cat: "food", emoji: "🍲", s: "This tomato soup is very hot.",            szh: "这碗番茄汤很烫。" },
  { w: "cake",    zh: "蛋糕",   cat: "food", emoji: "🍰", s: "We made a cake for her birthday.",         szh: "我们为她的生日做了个蛋糕。" },
  { w: "juice",   zh: "果汁",   cat: "food", emoji: "🧃", s: "Can I have some orange juice, please?",    szh: "请给我一些橙汁好吗？" },
  { w: "egg",     zh: "鸡蛋",   cat: "food", emoji: "🥚", s: "I have an egg for breakfast.",              szh: "我早餐吃一个鸡蛋。" },
  { w: "banana",  zh: "香蕉",   cat: "food", emoji: "🍌", s: "I put a banana in my bag.",                szh: "我把一根香蕉放进书包。" },
  { w: "water",   zh: "水",     cat: "food", emoji: "💧", s: "Please drink more water.",                  szh: "请多喝点水。" },

  // 🐾 动物朋友 -----------------------------------------------------------
  { w: "cat",      zh: "猫",     cat: "animals", emoji: "🐱", s: "The cat is sleeping on the sofa.",        szh: "猫正在沙发上睡觉。" },
  { w: "dog",      zh: "狗",     cat: "animals", emoji: "🐶", s: "My dog runs in the park every day.",      szh: "我的狗每天在公园里跑。" },
  { w: "bird",     zh: "鸟",     cat: "animals", emoji: "🐦", s: "A bird is singing in the tree.",          szh: "一只鸟在树上唱歌。" },
  { w: "fish",     zh: "鱼",     cat: "animals", emoji: "🐟", s: "There are five fish in the tank.",        szh: "鱼缸里有五条鱼。" },
  { w: "horse",    zh: "马",     cat: "animals", emoji: "🐴", s: "She can ride a horse.",                   szh: "她会骑马。" },
  { w: "rabbit",   zh: "兔子",   cat: "animals", emoji: "🐰", s: "The rabbit has long ears.",               szh: "兔子有长耳朵。" },
  { w: "tiger",    zh: "老虎",   cat: "animals", emoji: "🐯", s: "We saw a tiger at the zoo.",              szh: "我们在动物园看到了老虎。" },
  { w: "elephant", zh: "大象",   cat: "animals", emoji: "🐘", s: "An elephant has a very long nose.",       szh: "大象有很长的鼻子。" },
  { w: "monkey",   zh: "猴子",   cat: "animals", emoji: "🐵", s: "The monkey is climbing the tree.",        szh: "猴子正在爬树。" },
  { w: "sheep",    zh: "绵羊",   cat: "animals", emoji: "🐑", s: "The sheep are eating grass.",             szh: "绵羊正在吃草。" },
  { w: "duck",     zh: "鸭子",   cat: "animals", emoji: "🦆", s: "The duck is swimming on the lake.",       szh: "鸭子在湖上游泳。" },
  { w: "lion",     zh: "狮子",   cat: "animals", emoji: "🦁", s: "The lion sleeps in the sun.",             szh: "狮子在阳光下睡觉。" },

  // 🎒 校园生活 -----------------------------------------------------------
  { w: "book",      zh: "书",       cat: "school", emoji: "📖", s: "Please open your book at page ten.",       szh: "请把书翻到第十页。" },
  { w: "pen",       zh: "钢笔",     cat: "school", emoji: "🖊️", s: "I need a blue pen.",                        szh: "我需要一支蓝色钢笔。" },
  { w: "pencil",    zh: "铅笔",     cat: "school", emoji: "✏️", s: "Can I borrow your pencil?",                 szh: "我能借你的铅笔吗？" },
  { w: "desk",      zh: "书桌",     cat: "school", emoji: "🪑", s: "My bag is under the desk.",                 szh: "我的书包在书桌下面。" },
  { w: "chair",     zh: "椅子",     cat: "school", emoji: "💺", s: "Sit on this chair, please.",                szh: "请坐这把椅子。" },
  { w: "teacher",   zh: "老师",     cat: "school", emoji: "👩‍🏫", s: "Our teacher is very kind.",                 szh: "我们的老师很和蔼。" },
  { w: "student",   zh: "学生",     cat: "school", emoji: "🧑‍🎓", s: "I am a student at this school.",            szh: "我是这所学校的学生。" },
  { w: "classroom", zh: "教室",     cat: "school", emoji: "🏫", s: "Our classroom is on the first floor.",     szh: "我们的教室在一楼。" },
  { w: "homework",  zh: "作业",     cat: "school", emoji: "📝", s: "I do my homework after dinner.",            szh: "我晚饭后做作业。" },
  { w: "lesson",    zh: "课程",     cat: "school", emoji: "⏰", s: "The maths lesson starts at nine.",          szh: "数学课九点开始。" },
  { w: "library",   zh: "图书馆",   cat: "school", emoji: "📚", s: "We read books in the library.",             szh: "我们在图书馆看书。" },
  { w: "board",     zh: "黑板",     cat: "school", emoji: "📋", s: "The teacher writes on the board.",          szh: "老师在黑板上写字。" },

  // 👨‍👩‍👧 家人伙伴 ---------------------------------------------------------
  { w: "mother",      zh: "妈妈",   cat: "family", emoji: "👩", s: "My mother works in a hospital.",          szh: "我妈妈在医院工作。" },
  { w: "father",      zh: "爸爸",   cat: "family", emoji: "👨", s: "My father cooks dinner on Sundays.",      szh: "我爸爸周日做晚饭。" },
  { w: "sister",      zh: "姐妹",   cat: "family", emoji: "👧", s: "My sister is eight years old.",           szh: "我妹妹八岁。" },
  { w: "brother",     zh: "兄弟",   cat: "family", emoji: "👦", s: "My brother plays football after school.", szh: "我哥哥放学后踢足球。" },
  { w: "grandmother", zh: "奶奶",   cat: "family", emoji: "👵", s: "My grandmother makes great cakes.",       szh: "我奶奶做的蛋糕很棒。" },
  { w: "grandfather", zh: "爷爷",   cat: "family", emoji: "👴", s: "My grandfather likes reading newspapers.",szh: "我爷爷喜欢看报纸。" },
  { w: "friend",      zh: "朋友",   cat: "family", emoji: "🧑‍🤝‍🧑", s: "My best friend sits next to me.",        szh: "我最好的朋友坐我旁边。" },
  { w: "baby",        zh: "婴儿",   cat: "family", emoji: "👶", s: "The baby is sleeping in its bed.",        szh: "宝宝正在床上睡觉。" },
  { w: "uncle",       zh: "叔叔",   cat: "family", emoji: "🧔", s: "My uncle lives in London.",               szh: "我叔叔住在伦敦。" },
  { w: "aunt",        zh: "阿姨",   cat: "family", emoji: "👩‍🦰", s: "My aunt has a small garden.",             szh: "我阿姨有个小花园。" },
  { w: "cousin",      zh: "堂表兄妹", cat: "family", emoji: "🧒", s: "My cousin comes to see us in July.",     szh: "我表姐七月来看我们。" },
  { w: "neighbour",   zh: "邻居",   cat: "family", emoji: "🏘️", s: "Our neighbour has a big dog.",            szh: "我们的邻居有一只大狗。" },

  // 🏠 我的家 -------------------------------------------------------------
  { w: "house",    zh: "房子",   cat: "home", emoji: "🏠", s: "We live in a small house.",               szh: "我们住在一所小房子里。" },
  { w: "kitchen",  zh: "厨房",   cat: "home", emoji: "🍳", s: "Dad is in the kitchen.",                  szh: "爸爸在厨房里。" },
  { w: "bedroom",  zh: "卧室",   cat: "home", emoji: "🛏️", s: "My bedroom is next to the bathroom.",     szh: "我的卧室在浴室旁边。" },
  { w: "bathroom", zh: "浴室",   cat: "home", emoji: "🛁", s: "The bathroom is upstairs.",               szh: "浴室在楼上。" },
  { w: "garden",   zh: "花园",   cat: "home", emoji: "🌷", s: "There are flowers in the garden.",        szh: "花园里有花。" },
  { w: "door",     zh: "门",     cat: "home", emoji: "🚪", s: "Please close the door.",                  szh: "请关门。" },
  { w: "window",   zh: "窗户",   cat: "home", emoji: "🪟", s: "Open the window, it is hot.",             szh: "把窗户打开，天很热。" },
  { w: "bed",      zh: "床",     cat: "home", emoji: "🛌", s: "I go to bed at nine o'clock.",            szh: "我九点上床睡觉。" },
  { w: "table",    zh: "桌子",   cat: "home", emoji: "🍽️", s: "The keys are on the table.",              szh: "钥匙在桌子上。" },
  { w: "sofa",     zh: "沙发",   cat: "home", emoji: "🛋️", s: "The cat is on the sofa.",                 szh: "猫在沙发上。" },
  { w: "lamp",     zh: "台灯",   cat: "home", emoji: "💡", s: "Turn on the lamp, please.",               szh: "请把台灯打开。" },
  { w: "clock",    zh: "时钟",   cat: "home", emoji: "🕰️", s: "The clock on the wall is old.",           szh: "墙上的钟很旧了。" },

  // 👕 穿穿戴戴 -----------------------------------------------------------
  { w: "shirt",    zh: "衬衫",   cat: "clothes", emoji: "👕", s: "He is wearing a white shirt.",           szh: "他穿着一件白衬衫。" },
  { w: "dress",    zh: "连衣裙", cat: "clothes", emoji: "👗", s: "She has a new red dress.",               szh: "她有一条新的红裙子。" },
  { w: "coat",     zh: "外套",   cat: "clothes", emoji: "🧥", s: "Put on your coat, it is cold.",          szh: "穿上外套，天冷。" },
  { w: "cap",      zh: "鸭舌帽", cat: "clothes", emoji: "🧢", s: "He wears a blue cap.",                   szh: "他戴着一顶蓝色帽子。" },
  { w: "scarf",    zh: "围巾",   cat: "clothes", emoji: "🧣", s: "This scarf is very soft.",               szh: "这条围巾很柔软。" },
  { w: "socks",    zh: "袜子",   cat: "clothes", emoji: "🧦", s: "I can't find my socks.",                 szh: "我找不到我的袜子了。" },
  { w: "trousers", zh: "裤子",   cat: "clothes", emoji: "👖", s: "These trousers are too long.",           szh: "这条裤子太长了。" },
  { w: "sweater",  zh: "毛衣",   cat: "clothes", emoji: "🧶", s: "Grandma made me a sweater.",             szh: "奶奶给我织了件毛衣。" },
  { w: "shoes",    zh: "鞋",     cat: "clothes", emoji: "👟", s: "My new shoes are black.",                szh: "我的新鞋是黑色的。" },
  { w: "bag",      zh: "书包",   cat: "clothes", emoji: "🎒", s: "My school bag is very heavy.",           szh: "我的书包很重。" },
  { w: "gloves",   zh: "手套",   cat: "clothes", emoji: "🧤", s: "Where are my warm gloves?",              szh: "我的保暖手套在哪儿？" },
  { w: "hat",      zh: "帽子",   cat: "clothes", emoji: "👒", s: "Don't forget your hat.",                 szh: "别忘了你的帽子。" },

  // 🚌 出行地点 -----------------------------------------------------------
  { w: "bus",      zh: "公交车", cat: "transport", emoji: "🚌", s: "We take the bus to school.",            szh: "我们坐公交车上学。" },
  { w: "train",    zh: "火车",   cat: "transport", emoji: "🚆", s: "The train leaves at half past eight.",  szh: "火车八点半发车。" },
  { w: "bike",     zh: "自行车", cat: "transport", emoji: "🚲", s: "I ride my bike in the park.",           szh: "我在公园里骑自行车。" },
  { w: "car",      zh: "汽车",   cat: "transport", emoji: "🚗", s: "Dad's car is in the garage.",           szh: "爸爸的车在车库里。" },
  { w: "plane",    zh: "飞机",   cat: "transport", emoji: "✈️", s: "The plane is flying over the city.",    szh: "飞机正飞过城市上空。" },
  { w: "boat",     zh: "小船",   cat: "transport", emoji: "⛵", s: "There is a small boat on the river.",   szh: "河上有一条小船。" },
  { w: "station",  zh: "车站",   cat: "transport", emoji: "🚉", s: "Meet me at the station at ten.",        szh: "十点在车站见我。" },
  { w: "airport",  zh: "机场",   cat: "transport", emoji: "🛫", s: "The airport is far from here.",         szh: "机场离这儿很远。" },
  { w: "park",     zh: "公园",   cat: "transport", emoji: "🌳", s: "Children are playing in the park.",     szh: "孩子们正在公园里玩。" },
  { w: "shop",     zh: "商店",   cat: "transport", emoji: "🏪", s: "The shop opens at nine o'clock.",       szh: "商店九点开门。" },
  { w: "hospital", zh: "医院",   cat: "transport", emoji: "🏥", s: "My mum works at the hospital.",         szh: "我妈妈在医院工作。" },
  { w: "street",   zh: "街道",   cat: "transport", emoji: "🛣️", s: "Be careful when you cross the street.", szh: "过马路时要小心。" },

  // ☀️ 天气自然 -----------------------------------------------------------
  { w: "sun",      zh: "太阳",   cat: "nature", emoji: "☀️", s: "The sun is shining today.",              szh: "今天阳光灿烂。" },
  { w: "rain",     zh: "雨",     cat: "nature", emoji: "🌧️", s: "We can't play outside in the rain.",    szh: "下雨天我们不能出去玩。" },
  { w: "snow",     zh: "雪",     cat: "nature", emoji: "❄️", s: "The snow is white and cold.",            szh: "雪又白又冷。" },
  { w: "wind",     zh: "风",     cat: "nature", emoji: "🌬️", s: "The wind is very strong today.",        szh: "今天风很大。" },
  { w: "cloud",    zh: "云",     cat: "nature", emoji: "☁️", s: "There is one big cloud in the sky.",    szh: "天上有一大朵云。" },
  { w: "sky",      zh: "天空",   cat: "nature", emoji: "🌤️", s: "The sky is blue and clear.",             szh: "天空湛蓝晴朗。" },
  { w: "sea",      zh: "大海",   cat: "nature", emoji: "🌊", s: "We swim in the sea in summer.",         szh: "夏天我们在海里游泳。" },
  { w: "river",    zh: "河",     cat: "nature", emoji: "🏞️", s: "There are ducks on the river.",         szh: "河上有鸭子。" },
  { w: "mountain", zh: "山",     cat: "nature", emoji: "⛰️", s: "They climbed a high mountain.",          szh: "他们爬了一座高山。" },
  { w: "tree",     zh: "树",     cat: "nature", emoji: "🌳", s: "There is an old tree in our garden.",   szh: "我们花园里有棵老树。" },
  { w: "flower",   zh: "花",     cat: "nature", emoji: "🌸", s: "This flower smells very nice.",          szh: "这朵花闻起来很香。" },
  { w: "beach",    zh: "海滩",   cat: "nature", emoji: "🏖️", s: "We played on the beach all day.",       szh: "我们在海滩上玩了一整天。" },

  // ⚽ 运动爱好 -----------------------------------------------------------
  { w: "football",   zh: "足球",   cat: "sports", emoji: "⚽", s: "They play football on Saturdays.",       szh: "他们每周六踢足球。" },
  { w: "swim",       zh: "游泳",   cat: "sports", emoji: "🏊", s: "I can swim twenty metres.",              szh: "我能游二十米。" },
  { w: "basketball", zh: "篮球",   cat: "sports", emoji: "🏀", s: "He is tall and plays basketball.",       szh: "他个子高，打篮球。" },
  { w: "tennis",     zh: "网球",   cat: "sports", emoji: "🎾", s: "We play tennis after school.",           szh: "放学后我们打网球。" },
  { w: "run",        zh: "跑步",   cat: "sports", emoji: "🏃", s: "I run in the park every morning.",       szh: "我每天早上在公园跑步。" },
  { w: "dance",      zh: "跳舞",   cat: "sports", emoji: "💃", s: "She likes to dance to music.",           szh: "她喜欢跟着音乐跳舞。" },
  { w: "draw",       zh: "画画",   cat: "sports", emoji: "🎨", s: "Can you draw a horse?",                  szh: "你会画一匹马吗？" },
  { w: "read",       zh: "阅读",   cat: "sports", emoji: "📚", s: "I read a story before bed.",             szh: "睡前我读一个故事。" },
  { w: "sing",       zh: "唱歌",   cat: "sports", emoji: "🎤", s: "Let's sing this song together.",         szh: "我们一起唱这首歌吧。" },
  { w: "music",      zh: "音乐",   cat: "sports", emoji: "🎵", s: "My favourite music is pop music.",       szh: "我最喜欢的音乐是流行乐。" },
  { w: "game",       zh: "游戏",   cat: "sports", emoji: "🎮", s: "This game is fun and easy.",             szh: "这个游戏又好玩又简单。" },
  { w: "photo",      zh: "照片",   cat: "sports", emoji: "📷", s: "I took a photo of the sea.",             szh: "我拍了一张大海的照片。" },

  // 😊 感受形容 -----------------------------------------------------------
  { w: "happy",   zh: "开心的", cat: "feelings", emoji: "😄", s: "I am happy because it is my birthday.",  szh: "我很开心，因为今天是我的生日。" },
  { w: "sad",     zh: "难过的", cat: "feelings", emoji: "😢", s: "Don't be sad, I am here.",               szh: "别难过，我在这儿。" },
  { w: "tired",   zh: "累的",   cat: "feelings", emoji: "😴", s: "I am tired after the long walk.",        szh: "走了很久我累了。" },
  { w: "hungry",  zh: "饿的",   cat: "feelings", emoji: "🍽️", s: "Are you hungry? Let's have lunch.",      szh: "你饿了吗？我们吃午饭吧。" },
  { w: "thirsty", zh: "渴的",   cat: "feelings", emoji: "🥤", s: "I am thirsty, can I have some water?",   szh: "我渴了，能喝点水吗？" },
  { w: "angry",   zh: "生气的", cat: "feelings", emoji: "😠", s: "Please don't be angry with me.",         szh: "请别生我的气。" },
  { w: "big",     zh: "大的",   cat: "feelings", emoji: "🐘", s: "They live in a big house.",              szh: "他们住在一所大房子里。" },
  { w: "small",   zh: "小的",   cat: "feelings", emoji: "🐭", s: "This shirt is too small.",               szh: "这件衬衫太小了。" },
  { w: "hot",     zh: "热的",   cat: "feelings", emoji: "🥵", s: "It is very hot in July.",                szh: "七月非常热。" },
  { w: "cold",    zh: "冷的",   cat: "feelings", emoji: "🥶", s: "It is cold outside, wear your coat.",    szh: "外面冷，穿上外套。" },
  { w: "fast",    zh: "快的",   cat: "feelings", emoji: "🚀", s: "That train is very fast.",               szh: "那列火车很快。" },
  { w: "slow",    zh: "慢的",   cat: "feelings", emoji: "🐢", s: "This old bus is slow.",                  szh: "这辆旧公交车很慢。" }
];

/* 便于 Node 侧做数据校验（浏览器里这段不会执行） */
if (typeof module !== "undefined" && module.exports) {
  module.exports = { KET_CATEGORIES, KET_WORDS };
}
