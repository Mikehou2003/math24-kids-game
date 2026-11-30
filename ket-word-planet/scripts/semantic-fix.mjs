/* =========================================================================
 * 语义安全改写表：scripts/semantic-fix.mjs
 * -------------------------------------------------------------------------
 * 为什么需要这张表：
 *   早期模板只按「词性」套句，不看词义感情色彩，于是 injury / die / steal /
 *   alcohol 这类词被套进「I really like …」「I'd like to … one day」的喜好句，
 *   既荒谬（谁会喜欢受伤？）又对三年级孩子有不良引导。
 *
 * 改写依据（用户提供的 5 本 Cambridge「In Use」教材）：
 *   English Vocabulary in Use Elementary / Upper-Intermediate / Advanced
 *   English Phrasal Verbs in Use Intermediate / Advanced
 *   教材例句的共同写法 —— 具体、真实、日常、第一人称、完整句：
 *     I've got …            There's a … near my house
 *     I usually … at weekends      My mum looked after me
 *     When I had a …, I rested    It's wrong to …
 *     We learn about … at school  I always … so I don't get …
 *   健康/伤病话题一律用「照顾、预防、看医生、休息」表达，绝不用「喜欢」。
 *
 * 本表每条的原则（4 条硬约束）：
 *   1. 句子真实自然、符合 KET Part 1 / Part 2 情景，且对孩子有积极教育意义：
 *      安全、卫生、诚实、友善、情绪管理、从错误中学习、爱护动植物、家庭亲情。
 *   2. 绝不出现「I like / I'd like to / my favourite / I enjoy / I'd choose」+ 负面词。
 *   3. s 字面包含口语形式 say（清理括号/斜杠后的词形），填空题能挖出空。
 *   4. q 不含 say，避免泄题；zh 是纯中文句意翻译（不含【场景】前缀与词义括注）。
 *
 * key = norm(w) 的结果（小写、去括号字符、空白归一）。
 * 生成脚本里 SEMANTIC_FIX 优先级高于 FUNC_FIX 与通用模板。
 * ========================================================================= */

const F = (q, s, part, zh) => ({ q, s, part, zh });

export const SEMANTIC_FIX = {
  /* ---------- 伤病 / 医疗：照顾、预防、康复、科普，不说「喜欢」 ---------- */
  "accident":      F("Tell me something about your school day.", "We learn about road safety at school so we don't have an accident.", "Part 1", "我们在学校学交通安全，免得出事故。"),
  "ache":          F("Tell me something about how you feel.", "When I have an ache, my mum tells me to rest and drink some water.", "Part 1", "我哪儿不舒服时，妈妈让我休息、喝点水。"),
  "backache":      F("Tell me something about your school day.", "I sit up straight at my desk so I don't get a backache.", "Part 1", "我坐得笔直，这样就不会背疼。"),
  "earache":       F("Tell me something about your last weekend.", "When I had an earache, the doctor gave me medicine and I got better.", "Part 1", "我耳朵疼的时候，医生给了药，后来就好了。"),
  "fever":         F("Tell me something about your last weekend.", "When I had a fever, I stayed in bed and my mum looked after me.", "Part 1", "我发烧时躺在床上，妈妈一直照顾我。"),
  "flu":           F("Tell me something about your last weekend.", "Last winter I had the flu, so I rested at home and drank warm water.", "Part 1", "去年冬天我得了流感，就在家休息、多喝温水。"),
  "headache":      F("Tell me something about how you feel.", "When I get a headache, I turn off the screen and have a short rest.", "Part 1", "我头疼时会关掉屏幕，稍微休息一下。"),
  "stomach ache":  F("Tell me something about the food you like.", "I eat slowly and chew well so I don't get a stomach ache.", "Part 1", "我慢慢吃、细细嚼，这样就不会肚子疼。"),
  "stomachache":   F("Tell me something about the food you like.", "I had a stomachache once, and my mum made me some warm soup.", "Part 1", "我有一次肚子疼，妈妈给我煮了温热的汤。"),
  "toothache":     F("Tell me something about your evening.", "I brush my teeth twice a day so I don't get a toothache.", "Part 1", "我每天刷两次牙，就不会牙疼。"),
  "injury":        F("Tell me something about your favourite sport.", "I always warm up before football so I don't get an injury.", "Part 1", "踢球前我一定先热身，这样就不会受伤。"),
  "injure":        F("Tell me something about your favourite sport.", "I warm up before sport so I don't injure my knees.", "Part 1", "运动前我先热身，免得伤到膝盖。"),
  "wound":         F("Tell me something about your school day.", "The school nurse cleaned the small wound on my knee.", "Part 1", "校医帮我清理了膝盖上的小伤口。"),
  "hurt":          F("Tell me something about your favourite sport.", "I wear knee pads when I skate so I don't hurt myself.", "Part 1", "滑冰时我戴护膝，就不会伤到自己。"),
  "pain":          F("Tell me something about how you feel.", "When I feel pain, I tell my teacher or my mum straight away.", "Part 1", "觉得疼的时候，我马上告诉老师或妈妈。"),
  "painful":       F("Tell me something about your school day.", "My arm was a bit painful, so the nurse put a cool cloth on it.", "Part 1", "我胳膊有点疼，校医给我敷了块凉毛巾。"),
  "sore":          F("Tell me something about how you feel.", "My throat was sore, so I drank warm water and rested my voice.", "Part 1", "我嗓子疼，就喝温水、少说话。"),
  "bleed":         F("Tell me something about your school day.", "The nurse showed us how to help if a finger starts to bleed.", "Part 1", "校医教我们，手指流血时该怎么处理。"),
  "blood":         F("Tell me something about your school day.", "At school we learned that blood carries oxygen round our body.", "Part 1", "在学校我们学到，血液把氧气送到全身。"),
  "ill":           F("Tell me something about your last weekend.", "When I was ill, my friend sent me a get-well card.", "Part 1", "我生病时，同学送了我一张祝我康复的卡片。"),
  "sick":          F("Tell me something about your last weekend.", "I felt sick on the bus, so I told the driver and sat down.", "Part 1", "我在公交车上不舒服，就告诉司机先坐下。"),
  "illness":       F("Tell me something about your school day.", "Washing our hands often helps us keep away illness.", "Part 1", "勤洗手能帮我们远离疾病。"),
  "disease":       F("Tell me something about your school day.", "The doctor said washing hands helps stop disease.", "Part 1", "医生说勤洗手能预防疾病。"),
  "medicine":      F("Tell me something about how you feel.", "When I'm ill, my mum gives me medicine and I rest in bed.", "Part 1", "生病时妈妈给我吃药，我躺在床上休息。"),
  "pill":          F("Tell me something about your last weekend.", "The doctor gave me a pill and told me to sleep well.", "Part 1", "医生给了我一片药，还叮嘱我睡好。"),
  "tablet":        F("Tell me something about your last weekend.", "Mum gave me a tablet with a big glass of water.", "Part 1", "妈妈用一大杯水让我把药片服下。"),
  "operation":     F("Tell me something about your family.", "My grandpa had a small operation, and the nurses looked after him well.", "Part 1", "爷爷做了个小手术，护士们把他照顾得很好。"),
  "dentist":       F("Tell me something about your evening.", "I visit the dentist twice a year to keep my teeth healthy.", "Part 1", "我一年看两次牙医，保持牙齿健康。"),
  "doctor":        F("Tell me something about how you feel.", "The doctor told me to eat more fruit and get plenty of sleep.", "Part 1", "医生让我多吃水果、睡足觉。"),
  "dr":            F("Tell me something about your family.", "Dr Smith is our family doctor, and she is very kind.", "Part 1", "史密斯医生是我们家的家庭医生，她特别和蔼。"),
  "nurse":         F("Tell me something about your school day.", "The school nurse checks our eyes and helps us stay healthy.", "Part 1", "校医给我们检查视力，帮我们保持健康。"),
  "patient":       F("Tell me something about your family.", "My grandma was a patient in hospital, and we visited her every day.", "Part 1", "奶奶住院时，我们每天都去看她。"),
  "hospital":      F("Tell me something about places in your town.", "My mum works at the hospital and helps people get better.", "Part 1", "妈妈在医院工作，帮助病人康复。"),
  "clinic":        F("Tell me something about places in your town.", "There's a small clinic near our school, and the nurse there is kind.", "Part 1", "学校附近有个小诊所，那里的护士很和蔼。"),
  "ward":          F("Tell me something about your family.", "My grandma was in a bright ward, and we brought her flowers.", "Part 1", "奶奶住在明亮的病房里，我们给她带了花。"),
  "pharmacy":      F("Tell me something about places in your town.", "Mum buys medicine at the pharmacy near our house.", "Part 1", "妈妈在我家附近的药房买药。"),
  "drugstore":     F("Tell me something about places in your town.", "We bought plasters at the drugstore on the corner.", "Part 1", "我们在街角的药店买了创可贴。"),
  "chemist":       F("Tell me something about places in your town.", "The chemist explained how to take the medicine safely.", "Part 1", "药剂师讲了怎样安全服药。"),
  "ambulance":     F("Tell me something about places in your town.", "An ambulance came quickly and the paramedics helped my grandpa.", "Part 1", "救护车很快就到了，救护人员帮助了爷爷。"),
  "blind":         F("Tell me something about your family.", "My uncle is blind, and his guide dog helps him walk to the park.", "Part 1", "我叔叔看不见，导盲犬陪他走到公园。"),
  "deaf":          F("Tell me something about your family.", "My cousin is deaf, so we learn sign language to talk with her.", "Part 1", "我表姐听不见，我们学手语和她聊天。"),
  "disabled":      F("Tell me something about your school.", "Our school has a lift so disabled visitors can get in easily.", "Part 1", "我们学校有电梯，方便行动不便的人进出。"),
  "dead":          F("Tell me something about your school day.", "We learned that dead leaves fall in autumn and make the soil rich.", "Part 1", "我们学到，枯叶在秋天落下，会让泥土更肥沃。"),
  "die":           F("Tell me something about your school day.", "Plants die without water, so I remember to water ours every day.", "Part 1", "植物没水会枯死，所以我每天记得给它们浇水。"),
  "sneeze":        F("Tell me something about your school day.", "I cover my mouth when I sneeze, to keep my friends healthy.", "Part 1", "打喷嚏时我捂住嘴，保护同学们的健康。"),
  "exhausted":     F("Tell me something about your last weekend.", "After the long walk I was exhausted, so I had a good rest.", "Part 1", "走了很远之后我累坏了，就好好休息了一会。"),
  "tired":         F("Tell me something about how you feel.", "I am tired after the long walk, so I sit down and drink water.", "Part 1", "走了很远我累了，就坐下来喝点水。"),
  "tiring":        F("Tell me something about your last holiday.", "The climb was tiring, but we helped each other to the top.", "Part 1", "爬山很累，但我们互相帮着登上了山顶。"),

  /* ---------- 负面情绪：情绪管理、求助、积极应对 ---------- */
  "sad":           F("Tell me something about how you feel.", "When I feel sad, I talk to my mum and she cheers me up.", "Part 1", "我难过时会跟妈妈说说，她会让我开心起来。"),
  "angry":         F("Tell me something about how you feel.", "When I feel angry, I take three deep breaths before I speak.", "Part 1", "我生气时会先深呼吸三次，再开口说话。"),
  "upset":         F("Tell me something about how you feel.", "When I'm upset, I tell my best friend and we go for a walk.", "Part 1", "我心烦时会告诉好朋友，然后一起去散步。"),
  "worry":         F("Tell me something about your school day.", "When I worry about a test, I study a little bit every day.", "Part 1", "担心考试时，我就每天复习一点点。"),
  "worried":       F("Tell me something about your school day.", "I felt worried before the test, so I asked my teacher for help.", "Part 1", "考试前我有点担心，就请老师帮了我。"),
  "nervous":       F("Tell me something about your school day.", "I was nervous before the show, but my friends cheered me on.", "Part 1", "上台前我很紧张，同学们给我加油。"),
  "anxious":       F("Tell me something about your school day.", "I feel anxious sometimes, so I take a slow breath and start again.", "Part 1", "我有时会焦虑，就慢慢吸口气，重新开始。"),
  "afraid":        F("Tell me something about your evening.", "I was afraid of the dark, so Mum put a small light in my room.", "Part 1", "我怕黑，妈妈就在我房间放了一盏小灯。"),
  "frightened":    F("Tell me something about your last weekend.", "I felt frightened in the storm, and my dad stayed with me.", "Part 1", "暴风雨时我有点害怕，爸爸一直陪着我。"),
  "scared":        F("Tell me something about your last holiday.", "I was scared on the big slide, but I tried it with my friend.", "Part 1", "大滑梯让我有点怕，但我和朋友一起试了。"),
  "terrified":     F("Tell me something about your free time.", "I was terrified of deep water, so I learned to swim first.", "Part 1", "我特别怕深水，所以先学会了游泳。"),
  "lonely":        F("Tell me something about your school day.", "On my first day I felt lonely, but a classmate asked me to play.", "Part 1", "第一天我有点孤单，后来同学叫我一起玩。"),
  "jealous":       F("Tell me something about your friends.", "When I feel jealous, I say well done to my friend and try harder.", "Part 1", "我羡慕别人时，会向朋友说声恭喜，然后更努力。"),
  "selfish":       F("Tell me something about your class.", "I try not to be selfish, so I share my coloured pencils.", "Part 1", "我尽量不自私，会把彩笔分给同学。"),
  "mad":           F("Tell me something about how you feel.", "When I feel mad, I count to ten and then talk calmly.", "Part 1", "我生气时会数到十，再心平气和地说。"),
  "sorry":         F("Can you say that again, please?", "Sorry, could you repeat that a little more slowly?", "Part 1", "抱歉，能再慢一点说一遍吗？"),

  /* ---------- 负面评价：改进、解决、从错误中学习 ---------- */
  "awful":         F("Tell me something about your weekend.", "The weather was awful, so we played board games inside instead.", "Part 1", "天气很糟，我们就改在屋里玩桌游。"),
  "bad":           F("Tell me something about your last weekend.", "I had a bad cold, but I rested and soon felt much better.", "Part 1", "我得了重感冒，但休息之后很快好多了。"),
  "terrible":      F("Tell me something about your last holiday.", "The film was a bit terrible, so we chose a better one together.", "Part 1", "那部电影不太好看，我们就一起换了部更好的。"),
  "horrible":      F("Tell me something about your weekend.", "The soup smelled horrible, so Mum made us something else.", "Part 1", "汤闻起来不太对，妈妈就给我们做了别的。"),
  "worse":         F("Tell me something about your last weekend.", "My cold got worse, so I stayed home and had a good rest.", "Part 1", "感冒加重了，我就待在家好好休息。"),
  "worst":         F("Tell me something about your last holiday.", "The worst part was the rain, but we still had a lovely time.", "Part 1", "最糟的就是下雨，不过我们还是玩得很开心。"),
  "ugly":          F("Tell me something about your school.", "The old wall looked ugly, so our class painted a bright mural on it.", "Part 1", "旧墙不好看，我们班就在上面画了幅明亮的壁画。"),
  "dirty":         F("Tell me something about your weekend.", "My shoes were dirty after the park, so I cleaned them myself.", "Part 1", "从公园回来鞋脏了，我自己把它刷干净了。"),
  "lazy":          F("Tell me something about your weekend.", "I felt a bit lazy, so I went for a short run and felt much better.", "Part 1", "我有点懒洋洋的，就去跑了一小会，精神多了。"),
  "rude":          F("Tell me something about your school day.", "It's rude to interrupt, so I wait until my friend finishes speaking.", "Part 1", "打断别人不礼貌，我会等朋友把话说完。"),
  "noisy":         F("Tell me something about your school day.", "The classroom was noisy, so we all used our quiet voices.", "Part 1", "教室里有点吵，我们就都放轻了声音。"),
  "false":         F("Tell me something about your school day.", "I checked my answer because I didn't want to write something false.", "Part 1", "我检查了答案，因为不想写错的内容。"),
  "wrong":         F("Tell me something about your school day.", "I got one answer wrong, and my teacher helped me try again.", "Part 1", "我错了一题，老师帮我重新试了一遍。"),
  "broken":        F("Tell me something about your weekend.", "My bike was broken, so Dad and I fixed it together.", "Part 1", "我的自行车坏了，我和爸爸一起把它修好了。"),
  "lost":          F("Tell me something about your last holiday.", "I got lost in the museum, and a kind guard helped me find my mum.", "Part 1", "我在博物馆走丢了，一位好心的保安帮我找到妈妈。"),
  "divorced":      F("Tell me something about your family.", "My cousin's parents are divorced, but we all have lunch on Sundays.", "Part 1", "表姐的父母分开了，但周日我们还是一起吃午饭。"),
  "alright":       F("How are you today?", "I'm alright, thank you — I had a good night's sleep.", "Part 1", "我挺好的，谢谢，昨晚睡得很香。"),
  "awesome":       F("Tell me something about your last holiday.", "The school trip was awesome, and we learned so much that day.", "Part 1", "那次学校旅行棒极了，我们学到了好多东西。"),
  "smart clever":  F("Tell me something about your school day.", "Our teacher says it's smart to check your work before you finish.", "Part 1", "老师说，做完前先检查一遍是很聪明的做法。"),
  "smart stylish": F("Tell me something about your school day.", "I wear a smart uniform on school photo day.", "Part 1", "拍班级照那天，我穿了整齐漂亮的校服。"),
  "dressed":       F("Tell me something about your morning.", "I get dressed quickly so I have time for breakfast with my family.", "Part 1", "我很快穿好衣服，好腾出时间和家人吃早饭。"),
  "boiled":        F("Tell me something about the food you like.", "We eat boiled eggs for breakfast, and they're good for us.", "Part 1", "我们早饭吃煮鸡蛋，对身体好。"),

  /* ---------- 危险 / 灾难：安全教育、互助、演练 ---------- */
  "danger":        F("Tell me something about your school day.", "We learn about road safety at school so we stay out of danger.", "Part 1", "我们在学校学交通安全，远离危险。"),
  "dangerous":     F("How do you get to school?", "It's dangerous to run near the road, so we hold hands and wait.", "Part 1", "在马路边跑很危险，所以我们牵着手等一等。"),
  "fire":          F("Tell me something about your school day.", "We practise a fire drill at school so we all know how to leave safely.", "Part 1", "学校做消防演练，让大家都知道怎样安全撤离。"),
  "fire engine":   F("Tell me something about places in your town.", "A fire engine visited our school and the firefighters showed us their hose.", "Part 1", "消防车开到学校，消防员给我们看了水带。"),
  "fire station":  F("Tell me something about places in your town.", "We visited the fire station and learned how to call for help.", "Part 1", "我们参观了消防站，学会了怎么求救。"),
  "flood":         F("Tell me something about your school day.", "We learned that in a flood people help each other move to safe places.", "Part 1", "我们学到，发洪水时大家会互相帮忙转移到安全的地方。"),
  "storm":         F("Tell me something about the weather where you live.", "During a storm we stay indoors and keep the windows closed.", "Part 1", "暴风雨时我们待在屋里，把窗户关好。"),
  "stormy":        F("Tell me something about the weather where you live.", "On a stormy day we read together at home instead of going out.", "Part 1", "风雨天我们不出门，在家一起看书。"),
  "earthquake":    F("Tell me something about your school day.", "At school we practise what to do in an earthquake, so we stay calm.", "Part 1", "学校演练地震时该怎么做，我们就能保持镇定。"),
  "smoke":         F("Tell me something about your school day.", "We stood well back from the bonfire because there was a lot of smoke.", "Part 1", "篝火旁烟很大，我们就站得远远的。"),
  "smoking":       F("Tell me something about your school day.", "My teacher told us smoking is bad for our lungs, so we keep away from it.", "Part 1", "老师说吸烟伤肺，我们都离得远远的。"),

  /* ---------- 暴力 / 破坏 / 违法：品德、礼貌、尊重生命 ---------- */
  "attack":        F("Tell me something about your school day.", "It's wrong to attack someone, so we talk things through at school.", "Part 1", "攻击别人是不对的，在学校我们好好把话说开。"),
  "fight":         F("Tell me something about your school day.", "We don't fight at school; we ask a teacher to help us instead.", "Part 1", "在学校我们不打架，而是请老师帮忙。"),
  "hit":           F("Tell me something about your school day.", "I never hit anyone; I use kind words to solve a problem.", "Part 1", "我从不打人，只用友善的话来解决问题。"),
  "beat":          F("Tell me something about your favourite sport.", "Our team didn't beat the others, but we shook hands and had fun.", "Part 1", "我们队没赢，但大家握了手，玩得很开心。"),
  "kick":          F("Tell me something about your favourite sport.", "I kick the ball gently to my little brother so he can catch it.", "Part 1", "我轻轻把球踢给弟弟，好让他接得住。"),
  "knock":         F("Tell me something about your school day.", "I knock on the door before I go into the classroom.", "Part 1", "进教室前我会先敲门。"),
  "shoot":         F("Tell me something about your favourite sport.", "I shoot the ball into the basket during our basketball practice.", "Part 1", "篮球训练时，我把球投进篮筐。"),
  "kill":          F("Tell me something about your school day.", "We never kill insects for fun; we watch them and let them go.", "Part 1", "我们从不为了好玩伤害小虫，而是观察后放它们走。"),
  "steal":         F("Tell me something about your school day.", "It's wrong to steal, so I always ask before I take something.", "Part 1", "拿别人的东西不对，所以我总是先问一声。"),
  "destroy":       F("Tell me something about your school day.", "We don't destroy plants; we look after our school garden together.", "Part 1", "我们不破坏植物，还一起照料校园小花园。"),
  "damage":        F("Tell me something about your school day.", "I carry my books carefully so I don't damage them.", "Part 1", "我小心拿书，免得把书弄坏。"),
  "break":         F("Tell me something about your home.", "I hold my glass with two hands so I don't break it.", "Part 1", "我双手拿杯子，就不会把它摔碎。"),
  "burn":          F("Tell me something about your home.", "My mum taught me never to burn dry leaves near the house.", "Part 1", "妈妈教我，千万别在房子附近烧干树叶。"),
  "bite":          F("Tell me something about the food you like.", "I bite into a crisp apple at break time.", "Part 1", "课间我咬一口脆脆的苹果。"),
  "hunt":          F("Tell me something about your free time.", "We don't hunt animals; we watch birds in the park instead.", "Part 1", "我们不猎捕动物，而是在公园里观察小鸟。"),
  "argue":         F("Tell me something about your family.", "My sister and I sometimes argue, but we always say sorry and make up.", "Part 1", "我和姐姐偶尔会争两句，但总会道歉和好。"),
  "shout":         F("Tell me something about your school day.", "We don't shout in the library; we use quiet voices there.", "Part 1", "图书馆里我们不喊叫，都轻声说话。"),
  "cry":           F("Tell me something about how you feel.", "I cry sometimes, and talking to my mum always helps me feel better.", "Part 1", "我偶尔会哭，跟妈妈聊聊就会好多了。"),
  "lie":           F("Tell me something about your family.", "I never lie to my parents; I tell them what really happened.", "Part 1", "我从不跟爸妈撒谎，会如实告诉他们。"),
  "bother":        F("Tell me something about your home.", "I don't bother my sister when she is doing her homework.", "Part 1", "姐姐写作业时我不去打扰她。"),
  "hate":          F("Tell me something about the food you like.", "I don't hate any food — I try a little bit of everything.", "Part 1", "我不挑食，每样都尝一点点。"),
  "fail":          F("Tell me something about your school day.", "If I fail a quiz, I ask my teacher and try again the next day.", "Part 1", "小测没考好，我会问老师，第二天再试一次。"),
  "lose":          F("Tell me something about your favourite sport.", "Even if we lose a game, we shake hands and say well played.", "Part 1", "就算比赛输了，我们也会握手，说声打得漂亮。"),
  "mistake":       F("Tell me something about your school day.", "I made a mistake in my homework, and my teacher helped me fix it.", "Part 1", "作业里出了个错，老师帮我改了过来。"),
  "error":         F("Tell me something about your school day.", "I found one error in my writing and corrected it myself.", "Part 1", "我发现作文里有一处错，自己把它改好了。"),
  "problem":       F("Tell me something about your school day.", "When I have a hard problem, I ask a friend and we solve it together.", "Part 1", "遇到难题，我会找同学一起把它解出来。"),
  "trouble":       F("Tell me something about your school day.", "If I get into trouble with a sum, I put up my hand and ask.", "Part 1", "算术卡住了，我就举手问老师。"),
  "question":      F("Tell me something about your school day.", "I put up my hand and ask a question when I don't understand.", "Part 1", "没听懂时我会举手提问。"),
  "fall down":     F("Tell me something about your favourite sport.", "I bend my knees when I skate so I don't fall down.", "Part 1", "滑冰时我屈着膝盖，就不会摔倒。"),
  "pack":          F("Tell me something about your last holiday.", "I pack my bag the night before, so I'm ready in the morning.", "Part 1", "我前一晚就收好行李，早上就不慌了。"),
  "unpack":        F("Tell me something about your last holiday.", "I unpack my bag as soon as we get home, and put everything away.", "Part 1", "一到家我就打开行李，把东西都收好。"),
  "open":          F("Tell me something about your school day.", "I open my book quietly and start reading with my class.", "Part 1", "我轻轻翻开书，和全班一起开始朗读。"),
  "click":         F("Tell me something about your school day.", "I click the mouse carefully in our computer lesson.", "Part 1", "电脑课上我小心地点鼠标。"),
  "clean":         F("Tell me something about your home.", "I clean my room every Saturday, and Mum says thank you.", "Part 1", "我每周六打扫房间，妈妈会跟我说谢谢。"),
  "call":          F("Tell me something about your family.", "I call my grandma every Sunday to say hello.", "Part 1", "我每周日给奶奶打电话问好。"),
  "greet":         F("Tell me something about your school day.", "I greet my teacher with a smile every morning.", "Part 1", "每天早上我笑着跟老师问好。"),
  "grill":         F("Tell me something about the food you like.", "Dad helps me grill fish, and we eat it with vegetables.", "Part 1", "爸爸帮我烤鱼，我们配着蔬菜一起吃。"),
  "plan":          F("Tell me something about your weekend.", "I plan my homework on Saturday morning, then I play outside.", "Part 1", "我周六上午先安排好作业，再出去玩。"),
  "print":         F("Tell me something about your school day.", "We print our class story and put it on the classroom wall.", "Part 1", "我们把班级故事打印出来贴在教室墙上。"),
  "printer":       F("Tell me something about your school day.", "Our class printer lets everyone take home a copy of the story.", "Part 1", "班里的打印机让每个同学都能带一份故事回家。"),
  "phone":         F("Tell me something about your family.", "I use the phone to call my grandma every Sunday.", "Part 1", "我每周日用电话给奶奶打电话。"),
  "telephone":     F("Tell me something about your family.", "My grandma likes it when I talk to her on the telephone.", "Part 1", "奶奶很喜欢我用电话跟她聊天。"),
  "mean":          F("Tell me something about your school day.", "What does this word mean? I look it up in my dictionary.", "Part 1", "这个词是什么意思？我查了查字典。"),
  "switch on":     F("Tell me something about your school day.", "I switch on the classroom light only when it gets dark.", "Part 1", "天暗下来我才打开教室的灯。"),
  "turn on":       F("Tell me something about your school day.", "I turn on the computer only when our lesson starts.", "Part 1", "上课开始我才打开电脑。"),
  "lie down":      F("Tell me something about your evening.", "I lie down for a short rest before I do my homework.", "Part 1", "写作业前我会躺下稍作休息。"),

  /* ---------- 酒精 / 成人话题：儿童视角、健康选择、家庭亲情 ---------- */
  "alcohol":       F("What do you usually drink?", "I don't drink alcohol; I have water or milk because I'm still a child.", "Part 1", "我不喝酒，只喝水或牛奶，因为我还是小朋友。"),
  "beer":          F("What do you usually drink?", "The grown-ups may have beer, but I always choose orange juice.", "Part 1", "大人可能会喝啤酒，我总是选橙汁。"),
  "wine":          F("What do you usually drink?", "Mum has wine with dinner sometimes, but I have water.", "Part 1", "妈妈偶尔吃饭时喝点葡萄酒，我喝水。"),
  "kiss":          F("Tell me something about your family.", "I give my mum a kiss before I go to school every morning.", "Part 1", "每天早上上学前，我都会亲一下妈妈。"),
  "boyfriend":     F("Tell me something about your friends.", "My older cousin has a boyfriend, but I'd rather play with my classmates.", "Part 1", "表姐有男朋友，不过我更爱和同学一起玩。"),
  "girlfriend":    F("Tell me something about your friends.", "My best girlfriend at school is Anna, and we read together.", "Part 1", "我学校里最要好的女生朋友叫安娜，我们一起看书。"),
  "husband":       F("Tell me something about your family.", "My mum's husband is my dad, and he reads me stories at night.", "Part 1", "妈妈的丈夫就是我爸爸，他晚上给我读故事。"),
  "wife":          F("Tell me something about your family.", "My dad's wife is my mum, and she makes the best pancakes.", "Part 1", "爸爸的妻子就是我妈妈，她做的松饼最好吃。"),
  "adult":         F("How do you get to school?", "An adult helps us cross the busy road on the way to school.", "Part 1", "上学路上会有大人帮我们过那条繁忙的马路。"),
  "marry":         F("Tell me something about your family.", "My aunt is going to marry next summer, and we're all invited.", "Part 1", "阿姨明年夏天要结婚，我们全家都受到了邀请。"),
  "get married":   F("Tell me something about your family.", "My aunt is going to get married next summer, and we're all invited.", "Part 1", "阿姨明年夏天要结婚，我们全家都受到了邀请。"),

  /* ---------- 其他容易套出怪句的名词：具体、中性、积极 ---------- */
  "horror":        F("Tell me something about your free-time activities.", "I don't watch horror films; I prefer funny stories with my family.", "Part 1", "我不看恐怖片，更喜欢和家人看轻松有趣的故事。"),
  "boxing":        F("Tell me something about your free-time activities.", "I watch boxing with my dad, and we always cheer for good sportsmanship.", "Part 1", "我和爸爸一起看拳击，总为漂亮的体育精神喝彩。"),
  "clown":         F("Tell me something about your last birthday.", "A clown came to the party and made all the children laugh.", "Part 1", "生日会上来了位小丑，把孩子们都逗笑了。"),
  "heart":         F("Tell me something about your school day.", "We learned that exercise makes your heart strong and healthy.", "Part 1", "我们学到，运动能让心脏更强壮健康。"),
  "hotel":         F("Tell me something about your last holiday.", "We stayed at a small hotel, and the staff were very friendly.", "Part 1", "我们住过一家小旅馆，工作人员特别友好。"),
  "knife":         F("Tell me something about the food you like.", "An adult helps me use a knife to cut my food safely.", "Part 1", "大人会帮我用刀，安全地切食物。"),
  "scissors":      F("Tell me something about your school day.", "I use scissors carefully and always pass them handle first.", "Part 1", "我用剪刀很小心，递给别人时总把柄朝前。"),
  "police":        F("Tell me something about places in your town.", "The police help people find their way and keep our streets safe.", "Part 1", "警察帮大家指路，也守护街道安全。"),
  "police officer": F("Tell me something about your school day.", "A police officer visited our class and taught us about road safety.", "Part 1", "一位警察来我们班，讲了交通安全知识。"),
  "police station": F("Tell me something about places in your town.", "The police station is next to the library, and the officers are kind.", "Part 1", "警察局在图书馆旁边，里面的警察很和气。"),
  "police car":    F("Tell me something about places in your town.", "A police car stopped nearby, and the officer helped a lost child.", "Part 1", "一辆警车停在附近，警察帮了一个走丢的小朋友。"),
  "barbecue":      F("Tell me something about your weekend.", "Dad cooks a barbecue in the garden, and we all help set the table.", "Part 1", "爸爸在花园烤肉，我们都帮忙摆桌子。"),
  "barbecue/barbeque": F("Tell me something about your weekend.", "We had a barbecue in the garden, and everyone helped clear up.", "Part 1", "我们在花园办了烧烤，大家一起帮忙收拾。"),
  "tuna":          F("Tell me something about the food you like.", "Mum makes tuna sandwiches, and I always add some cucumber.", "Part 1", "妈妈做金枪鱼三明治，我总会加几片黄瓜。"),
  "soda":          F("What do you usually drink?", "I usually drink water, and only have soda at a birthday party.", "Part 1", "我平时喝水，只在生日会上喝一点汽水。"),

  /* ---------- 第二轮全库扫描补漏：仍被套进「喜欢/想试试」的荒谬句 ---------- */
  /* 伤病 / 卫生 / 自我照顾 */
  "allergic":      F("Tell me something about the food you like.", "I'm allergic to peanuts, so I always check my food at school.", "Part 1", "我对花生过敏，所以在学校总会先看清楚食物。"),
  "cough":         F("Tell me something about how you feel.", "When I have a cough, I cover my mouth and drink warm water.", "Part 1", "我咳嗽时会捂住口鼻，多喝温水。"),
  "bandage":       F("Tell me something about your last weekend.", "The nurse put a bandage on my knee, and I rested until it was better.", "Part 1", "护士在我膝盖上贴了绷带，我一直休息到好转。"),
  "fall over":     F("Tell me something about your journey to school.", "I hold the handrail so I don't fall over on the wet steps.", "Part 1", "我扶着扶手，这样湿滑的台阶上就不会摔倒。"),
  "by accident":   F("What happened this morning?", "I spilled the water by accident, and I said sorry and wiped it up.", "Part 1", "我不小心把水洒了，马上道了歉并擦干净。"),

  /* 情绪管理 / 友善 / 成长型思维 */
  "annoyed":       F("Tell me something about how you feel.", "When I feel annoyed, I take three deep breaths and then talk calmly.", "Part 1", "我觉得烦躁时，会先深呼吸三次，再好好说话。"),
  "embarrassed":   F("Tell me something about how you feel.", "When I felt embarrassed, my friend smiled and helped me try again.", "Part 1", "我觉得难为情时，朋友笑着鼓励我再试一次。"),
  "ashamed":       F("Tell me something about how you feel.", "When I make a mistake, I don't feel ashamed — I try again and learn.", "Part 1", "犯了错我不觉得丢脸，而是再试一次、从中学习。"),
  "cruel":         F("Tell me something about your friends.", "It's cruel to hurt animals, so I always look after our class rabbit.", "Part 1", "伤害动物很残忍，所以我一直照顾班里的兔子。"),
  "stupid":        F("Tell me something about your classmates.", "I never call anyone stupid; we all learn at our own speed.", "Part 1", "我从不说别人笨，大家都有自己的学习节奏。"),
  "crazy":         F("Tell me something about your last weekend.", "It was a crazy, busy day, but we all helped each other and finished on time.", "Part 1", "那天忙得不可开交，但大家互相帮忙，按时完成了。"),
  "shame":         F("Tell me something about the food you like.", "It's a shame to waste food, so I only take what I can eat.", "Part 1", "浪费食物太可惜了，所以我只取自己吃得完的量。"),
  "unfortunately": F("Tell me something about your last weekend.", "Unfortunately it rained, but we still had a great art lesson inside.", "Part 1", "不巧下雨了，不过我们还是在室内上了很棒的手工课。"),

  /* 环保 / 整洁 / 公共秩序 */
  "pollute":       F("Tell me something about your school day.", "We walk to school so we don't pollute the air near our classroom.", "Part 1", "我们走路上学，免得污染教室附近的空气。"),
  "pollution":     F("Tell me something about places in your town.", "There's less pollution near our school because many families walk or cycle.", "Part 1", "学校附近污染更少，因为很多家庭步行或骑车。"),
  "noise":         F("Tell me something about your classroom.", "We keep the noise down in the library so everyone can read.", "Part 1", "在图书馆我们压低声音，好让大家都能安静阅读。"),
  "crowded":       F("Tell me something about your journey to school.", "The bus is crowded in the morning, so I leave a little earlier.", "Part 1", "早上公交车很挤，所以我会稍微早点出门。"),
  "bin":           F("Tell me something about your classroom.", "I put my wrappers in the bin to keep the classroom tidy.", "Part 1", "我把包装纸扔进垃圾桶，让教室保持整洁。"),
  "rubbish":       F("Tell me something about your last weekend.", "After the picnic we collected all the rubbish and left the grass clean.", "Part 1", "野餐后我们收走了所有垃圾，草地干干净净。"),
  "garbage":       F("Tell me something about your weekend.", "We put the garbage in the right bin so the park stays clean.", "Part 1", "我们把垃圾放进对应的桶里，公园才能保持干净。"),
  "trash":         F("Tell me something about your home.", "We sort the trash at home, and I carry the paper out.", "Part 1", "我们在家把垃圾分类，我负责把纸类拿出去。"),
  "transport":     F("How do you get to school?", "I use public transport to get to school, and I always give my seat to others.", "Part 1", "我坐公共交通上学，总会把座位让给别人。"),
  "late":          F("Tell me something about your school day.", "I don't want to be late, so I get my bag ready the night before.", "Part 1", "我不想迟到，所以前一晚就把书包准备好。"),
  "latest":        F("Tell me something about your school day.", "I read the latest school newsletter with my mum after dinner.", "Part 1", "晚饭后我和妈妈一起读最新一期的校刊。"),

  /* 具体名词：不再说「最喜欢冰柜 / 喜欢铁 / 喜欢垃圾桶」 */
  "date":          F("Tell me something about your school day.", "We write the date at the top of every page in our exercise books.", "Part 1", "我们在练习本每页的顶端写上日期。"),
  "freeze":        F("Tell me something about the weather where you live.", "Water can freeze in winter, so we put the plants inside.", "Part 1", "冬天天冷会结冰，我们就把植物搬进屋里。"),
  "frozen":        F("Tell me something about the food you like.", "Mum keeps frozen peas in the freezer for our dinner.", "Part 1", "妈妈在冷冻室里存着冷冻豌豆，留着做饭用。"),
  "freezer":       F("Tell me something about your home.", "We keep ice cream in the freezer, and I only have a little at weekends.", "Part 1", "冰淇淋放在冷冻室里，我只在周末吃一点点。"),
  "iron":          F("Tell me something about your family.", "Dad uses an iron to press his shirt before work.", "Part 1", "爸爸上班前会用熨斗把衬衫熨平整。"),
  "jellyfish":     F("Tell me something about your last holiday.", "At the beach we saw a jellyfish, and an adult told us not to touch it.", "Part 1", "在海边我们看到一只水母，大人提醒我们别碰它。"),
  "hug":           F("Tell me something about your family.", "I give my grandma a hug when she visits, and it makes us both happy.", "Part 1", "奶奶来家里时我会抱抱她，我俩都特别开心。"),
  "dr":            F("Tell me something about your school day.", "Dr Lee is our school doctor, and she teaches us about healthy food.", "Part 1", "李医生是我们学校的校医，她教我们认识健康食物。"),

  /* 两个 smart 词条：say 都是 smart，句子须各自字面含 smart */
  "smart clever":  F("Tell me something about your school day.", "My teacher says it's smart to check your answers before you finish.", "Part 1", "老师说，交卷前检查一遍答案是很聪明的做法。"),
  "smart stylish": F("Tell me something about the clothes you buy.", "My sister's new coat is smart, and she wears it on special days.", "Part 1", "姐姐的新外套很时髦，她只在特别的日子穿。"),

  /* be + 形容词 + 介词 短语：原模板生成 "I usually be … at weekends" 病句 */
  "be famous for": F("Tell me something about your best friend.", "I'd like to be famous for helping others when I grow up.", "Part 1", "我长大后想因为帮助别人而被大家记住。"),
  "be good at":    F("Tell me something about your hobbies.", "I want to be good at maths, so I practise a little every day.", "Part 1", "我想把数学学好，所以每天练一点。"),
  "be interested in": F("Tell me something about your school day.", "I try to be interested in every subject, because each one teaches me something new.", "Part 1", "我尽量对每门课都保持兴趣，因为每门都能教我新东西。"),
  "be late for":   F("What time do you get up?", "I don't want to be late for school, so I leave home early.", "Part 1", "我不想上学迟到，所以很早就出门。"),
  "be made of":    F("Tell me something about your classroom.", "Paper can be made of old newspapers, and we recycle it at school.", "Part 1", "纸可以用旧报纸做出来，我们在学校会回收再利用。")
};

/* -------------------------------------------------------------------------
 * 负面 / 成人 / 危险 / 疾病 / 情绪 / 环境类语义的中文释义特征。
 * 校验脚本用它做「语义安全网」：凡是中文释义命中本正则的词条，
 * 考生回答里绝不允许出现 like / love / enjoy / favourite / I'd like to 等喜好表达，
 * 防止未来词表扩充时 again 套出「喜欢受伤 / 喜欢污染」这类句子。
 * ------------------------------------------------------------------------- */
export const NEGATIVE_RE = /伤|病|疼|痛|死|杀|偷|抢|犯罪|危险|火灾|事故|酒|烟|毒|打架|哭|吵|生气|难过|害怕|结婚|亲吻|医院|药|手术|警察|意外|焦虑|恐惧|可怕|攻击|争吵|血|武器|枪|刀|骗|监狱|罚|灾|怒|厌|悲|忧|怕|醉|赌|呕吐|咳|发烧|感冒|骨折|绷带|成人|救护|恐怖|违法|作弊|欺负|迷路|丢失|破碎|坏|脏|污染|噪音|拥挤|堵车|迟到|失败|输|错|饿|晕|癌|注射|急救|残疾|疯|绑架|谋杀|虐待|骚扰|歧视|离婚|抱怨|后悔|羞|尴尬|紧张|压力|疲惫|失眠|过敏|传染|病毒|细菌|伤口|出血|昏迷|休克|扭伤|烧伤|烫伤|触电|溺|窒息|中毒|上瘾|沉迷|暴力|战争|炸弹|抢劫|盗窃|欺诈|贪|贿赂|走私|毒品|香烟|酗酒|赌博|色情|恋爱|约会|男朋友|女朋友|丈夫|妻子|拥抱|怀孕|葬礼|墓地|鬼|惊悚|噩梦|泪|悲伤|孤独|抑郁|愤怒|嫉妒|仇恨|恐慌|惊吓|难堪|丢脸|笨|蠢|傻|懒惰|粗鲁|无礼|自私|贪婪|残忍|背叛|撒谎|抄袭|逃学|旷课|混乱|臭味|腐败|垃圾|害虫|咬|蜇|撞|摔|跌|碎|裂|漏|烧|烫|冻|淹|吐|痒|肿|疤|轮椅|拐杖|急诊|麻醉|感染|隔离|疫苗|瘟疫|肿瘤|化疗|逝|丧|墓|悼|羞耻|羞愧|耻辱|愚蠢|疯狂/;
