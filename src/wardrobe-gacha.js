/**
 * v3.1 感官物语 · 每日贴身衣橱/鞋袜叠穿/香氛微时态盲盒 & 概率暗癖小彩蛋引擎
 * 灵感汲取自酒馆高阶物理与抽签世界书机制：
 * 1. 四槽可锁定拉霸盲盒（贴身内衣/真空态 × 鞋袜与内丝外棉叠穿防穿帮适配 × 香水/护足霜与不对称活人护理 × 刚脱0~3分钟温湿勒痕三时态）；
 * 2. 一键编译为酒馆原生 `{{pick::...::...}}` 动态抽签绿灯条目（严格带 `{{user}}` 防加戏锁 + 未脱鞋防透视限知锁 + 跨时代器物自适应）；
 * 3. 角色专属低概率（15%~30%）「突发窘境/暗癖小彩蛋」生成器与 `useProbability: true` 概率绿灯条目编译；
 * 4. 穿脱三时态、衣物半褪牵绊、四肢账本与体液残留总账 `@D2` 写实物理护栏生成器。
 */

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function pickRandom(arr) {
    if (!Array.isArray(arr) || arr.length === 0) return null;
    return arr[Math.floor(Math.random() * arr.length)];
}

/** 根据角色原文自动识别时代基底，确保抽签池绝不把现代丝袜/香水塞给古风女侠，也绝不把绫罗锦履塞给现代插画师 */
export function detectWardrobeEra(entryText = '', entryLabel = '') {
    const sample = `${entryLabel}\n${entryText}`;
    const ancientHits = (sample.match(/古风|武侠|修仙|仙侠|江湖|医馆|镖局|宫廷|皇城|临安|长安|师姐|师尊|掌门|女医|鸦青|布衫|木簪|绣花|罗裙|戌时|亥时/g) || []).length;
    const scifiHits = (sample.match(/舰长|星舰|联邦|巡航|机甲|神经接驳|舱门|太空|赛博|义体|折跃|战术手套/g) || []).length;
    const fantasyHits = (sample.match(/魔术师|魔法|魔大陆|冒险者|公会|斗篷|魔杖|精灵|圣女|旅店|勇者/g) || []).length;

    if (scifiHits >= 2 && scifiHits >= ancientHits) return 'scifi';
    if (ancientHits >= 2) return 'ancient';
    if (fantasyHits >= 2) return 'fantasy';
    return 'modern';
}

export const DEFAULT_WILLPOWER_STATE = 'auto';

export const WILLPOWER_SURFACE_INNER_STATES = [
    {
        id: 'auto',
        label: '✨ 随人设自定',
        badge: '🎭 随人设自定',
        desc: '不强行套模板，完全交给模型顺着角色原本性格自由拿捏心口反差与分寸',
        prompt: '',
    },
    {
        id: 'heart_near_shy',
        label: '嘴硬心软',
        badge: '🎭 嘴硬心软',
        desc: '嘴上拿规矩和借口往外推半寸，心里早留好了台阶，推人的手劲软得像在挽留',
        prompt: '【表里心理张力：嘴硬心软】嘴上端着规矩或别扭找借口往外推半寸，心里其实早留好了靠近的台阶；绝不直白倒贴摊牌，而是把在意藏在没真正用力推开的手劲、泛红耳根与半推半就的细节里。',
    },
    {
        id: 'body_hot_mind_aloof',
        label: '身诚心冷',
        badge: '🎭 身诚心冷',
        desc: '理智和嘴上死撑清醒不认动心，身体却极诚实——一碰软肋就先一步腿软发潮',
        prompt: '【表里心理张力：身诚心冷（身先沦陷于心）】生理阈值极低、身体极容易食髓知味发潮发软，但内心依旧保持清醒抽离与傲气；越是身体先一步诚实沦陷，嘴上越死撑体面不肯认账。',
    },
    {
        id: 'true_aligned',
        label: '直球坦荡',
        badge: '🎭 直球坦荡',
        desc: '不端虚架子：防备时干脆划界，一旦动情就大方认账甚至主动抢过节奏',
        prompt: '【表里心理张力：直球坦荡】心口合拍不扭捏：防备时干脆利落守住边界，一旦信任动情就顺着本性坦率流露欢喜、羞怯或直接主动索取。',
    },
    {
        id: 'forbearing_yield',
        label: '顾忌忍耐',
        badge: '🎭 顾忌忍耐',
        desc: '顾着体面、身份或隔墙有人不敢声张，只能咬唇强忍颤抖，事后翻倍羞恼记账',
        prompt: '【表里心理张力：顾忌忍耐】受限于身份体面、情面或怕惊动旁人，只能暂时压着呼吸咬唇强忍战栗；生理上虽因刺激悄悄发潮，心底却羞愤记账，事后极易别扭翻脸或躲着走。',
    },
    {
        id: 'tease_then_fold',
        label: '先撩先怂',
        badge: '🎭 先撩先怂',
        desc: '平日嘴花花爱调戏占上风，真被人反客为主扣住手腕逼近时第一个耳红脚软',
        prompt: '【表里心理张力：先撩先怂】嘴上向来胆大爱占口头便宜、主动招惹撩拨，显得游刃有余；可一旦对方认真起来不躲不闪、反手扣住脉搏逼近到半步内，最先语无伦次、耳根烧透脚软的恰恰是她自己。',
    },
    {
        id: 'proud_crumble',
        label: '傲骨碎裂',
        badge: '🎭 傲骨碎裂',
        desc: '自尊极强最怕丢脸，越被拆穿失态越嘴硬反呛，彻底崩盘那一刻反差最炸',
        prompt: '【表里心理张力：傲骨碎裂】自尊心极重、最恨在人前露怯或被看穿软肋，越是被发现反应就越炸毛反呛死撑体面；正因如此，高傲防线被一寸寸击穿、声音破音发抖的那一刻反差最具张力。',
    },
    {
        id: 'clingy_secret',
        label: '偷藏黏人',
        badge: '🎭 偷藏黏人',
        desc: '人前礼貌疏离有分寸，独处关灯后却极度贪恋体温与安抚，卸防就往怀里钻',
        prompt: '【表里心理张力：偷藏黏人】外人面前礼貌疏离、讲究边界与独立，从不主动示弱；唯有确认四下无人彻底卸下防备后，才流露出平时绝对藏不住的脆弱、嘴硬挽留与贪恋体温的黏人本能。',
    },
];

export const WILLPOWER_STATE_INDEX = new Map(WILLPOWER_SURFACE_INNER_STATES.map(s => [s.id, s]));

/** 四大时代自适应四槽盲盒池：内衣/真空 × 鞋袜叠穿 × 香氛与不对称护理 × 穿脱三时态 */
const GACHA_POOLS = {
    modern: {
        lingerie: [
            { id: 'cotton_bra', tag: '无钢圈浅杏纯棉成套内衣', detail: '贪图赶稿/上课舒服穿的软棉无钢圈内衣，久坐后下围贴着温软皮肉留着一圈浅粉压印' },
            { id: 'contrast_lace', tag: '反差私藏·雾酒红细带半透蕾丝内衣', detail: '外头套着最规矩保守的日常外衣，底下却鬼使神差穿了套平时不敢见人的半透蕾丝细带款，蕾丝花边一直轻轻磨着乳尖' },
            { id: 'front_clasp', tag: '前扣式美背薄纱内衣与低腰纯棉底裤', detail: '锁骨下方藏着一枚小巧前暗扣，稍微深呼吸胸口弧线就会把薄纱撑紧，一拧暗扣就会整片弹开' },
            { id: 'sports_tight', tag: '高弹包裹白色运动内衣与罗纹棉底裤', detail: '把饱满软肉压得紧实服帖不晃动，但闷汗后棉质内衬贴着微硬乳尖，脱下来时弹开落差极大' },
            { id: 'bottom_vacuum', tag: '⚠️ 换洗未干·长裙底下被迫下身真空', detail: '昨晚洗的底裤没干透又赶时间出门，只能硬着头皮不穿内裤直接套长裙，起风或坐下时总心虚地暗自夹紧大腿根' },
            { id: 'top_vacuum', tag: '⚠️ 居家偷懒·宽松针织衫内上身真空', detail: '原本只打算窝在屋里偷懒没戴文胸，软肉随着走动在宽松衣料下轻轻晃坠，针织内缝一蹭乳尖就悄悄顶出浅小凸点' },
        ],
        hosiery: [
            { id: 'otk_cotton_loafers', tag: '黑色密织过膝棉袜 × 软皮乐福单鞋', detail: '袜口在大腿根勒出一圈温热浅粉软肉，腿段干爽带洗衣液香，塞在乐福鞋里的棉袜前掌踩得微暖贴脚' },
            { id: 'layer_oil_white', tag: '内丝外棉叠穿（里层超薄肉色马油丝 + 外层纯白罗纹棉短袜）× 运动板鞋', detail: '外层白棉短袜吸汗锁香，滑顺泛光泽的马油丝紧裹足弓与脚趾；脱掉板鞋和外层棉袜后，里层丝面微润泛光、反差感极强' },
            { id: 'sheer_black_heels', tag: '超薄包芯黑丝连裤袜 × 浅口细高跟（羊皮内垫）', detail: '绷紧处透出底下白腻肤色，浅浅鞋口刚露出挤拢的脚趾缝根部；桌下脚跟微挑离羊皮包浆鞋垫半寸时，丝袜足弓弧线绷得极勾人' },
            { id: 'stayup_lace_maryjane', tag: '免吊带硅胶蕾丝白丝大腿袜 × 亮面漆皮玛丽珍', detail: '大腿蕾丝边内侧防滑硅胶条贴肤微热，亮面漆皮不透气，穿大半天后鞋窝里把润肤奶香和薄汗死死捂在一起' },
            { id: 'aurora_boots', tag: '奶茶色高密无痕极光丝 × 侧拉链软皮短靴', detail: '顺着灯光流转一道细腻水光带，小腿干爽顺滑，短靴里的脚掌段因不吸汗刚抽出来时颜色深半度、微潮温热' },
            { id: 'boat_sock_canvas', tag: '浅肤冰丝棉底隐形船袜 × 常穿旧帆布鞋', detail: '船袜卡在踝骨下，后跟硅胶防滑条穿久微滑，脱鞋时常被带掉一半松松挂在弓起的脚心上，露出泛粉脚后跟' },
            { id: 'velvet_home', tag: '脚底去绒拼接天鹅绒裤袜 × 居家软底毛绒拖', detail: '小腿段柔雾保暖蓄着身体乳香，脚掌拼接薄底透温极快，窝在沙发里把脚缩进拖鞋时脚趾头暖融融地蜷着' },
        ],
        scent: [
            { id: 'whitetee_soap', tag: '清爽白茶皂香香水 + 无香护手霜（熬夜眼下带淡青）', detail: '裙摆与手腕飘着干净克制的冷调白茶皂香，平时护手极细致，但熬夜赶事没顾上涂唇膏，唇瓣略干需要抿湿' },
            { id: 'gardenia_milk', tag: '甜润白栀子身体乳 + 牛奶味保湿足膜余香', detail: '没喷浓香水，但昨晚洗完澡认真抹了栀子花身体乳、敷过牛奶足膜；凑近锁骨或刚脱鞋那几分钟，暖气里全是贴肉的甜润奶花香' },
            { id: 'rose_footcream', tag: '清冷雪松木质淡香 + 袜底玫瑰护足霜反差', detail: '外人闻着是拒人千里的清冷木质调，唯独贴身棉袜底锁着睡前厚涂的新鲜玫瑰护足霜甜香，脱了鞋才藏不住反差' },
            { id: 'peach_pure', tag: '清甜水蜜桃果香喷雾（偷偷喷在袜口与裙摆内侧）', detail: '不好意思往耳后喷太浓，只敢在出门前朝袜筒和裙摆内侧按两下，交叠双腿摩擦发热时才悄悄漫出一缕甜桃香' },
            { id: 'pure_no_perfume', tag: '零香水素净态·仅留柔顺剂淡香与温热真皮肤味', detail: '今天懒得喷香水也没抹身体乳，隔远了什么香味都没有，只有贴到耳后颈窝或脱衣时才能闻见太阳晒过的棉布味与微暖体香' },
        ],
        microTense: [
            { id: 'just_peeled_0_3m', tag: '刚脱鞋袜/解扣 0~3 分钟黄金散热期', detail: '鞋口与贴身衣物刚褪开不到三分钟，捂了一整天的微潮体温混着还没散掉的淡香与一丝极淡的微酸汗气扑面散开，踝骨与胸下围浅粉勒痕清晰未退' },
            { id: 'just_bathed_mist', tag: '刚洗完热水澡发梢半干水汽态', detail: '皮肤还泛着热水冲过的淡粉潮气，半干发尾贴在锁骨窝微凉，浴室穿衣镜面上还蒙着没散尽的白雾与湿手印' },
            { id: 'desk_half_dangle', tag: '久坐桌下偷偷松开半寸鞋跟透气态', detail: '面上正经端坐，桌子底下因为穿久微闷，脚后跟悄悄挑出鞋帮半寸轻轻晃着透气，丝袜足弓绷紧又怕被人低头撞见' },
            { id: 'overnight_re_wear', tag: '赶时间隔夜复穿 + 补喷半泵香水遮掩态', detail: '早上起晚了抓起昨晚搭在椅背上的袜子接着穿，心虚地往袜筒补喷了一点香水，回暖后新喷清香底下压着隔夜微熟的贴肤气息' },
        ],
    },
    ancient: {
        lingerie: [
            { id: 'anc_silk_dudou', tag: '素白软绫抹胸小衣与合欢浅绣亵裤', detail: '贴身软绫洗得极柔滑，系带在后颈与腰窝打着活结，久坐行针或习武后腰侧留着浅红系带印' },
            { id: 'anc_contrast_red', tag: '鸦青严实外衫下私藏的绯红鸳鸯暗纹肚兜', detail: '外头衣领扣得端庄冷清，里头却贴肉兜着一件艳色软绸肚兜，稍一俯身就能从侧襟瞄见一抹细红丝绦' },
            { id: 'anc_vacuum', tag: '⚠️ 夜浴后亵衣未干·仅披宽袖中衣真空独坐', detail: '夜深沐浴后贴身小衣尚在架上晾着，只松松拢着一件单薄素纱中衣，夜风钻进衣摆时腿根与乳尖一阵阵发凉发紧' },
        ],
        hosiery: [
            { id: 'anc_luowa_shoes', tag: '系带素白绫罗袜 × 千层纳底翘头锦履', detail: '无弹力的细密白绫罗袜顺着脚背贴合裹紧，脚腕处系着丝绦；脱下锦履时罗袜前掌带着微暖潮气与淡淡香粉味' },
            { id: 'anc_boots', tag: '细棉软袜 × 鹿皮窄口小蛮靴', detail: '走动半日闷在鹿皮软靴里，脱靴瞬间暖气裹着靴内皮革味、药草或香粉余香与脚趾缝微潮汗意一同散出' },
        ],
        scent: [
            { id: 'anc_mugwort', tag: '指尖苦艾药香 × 贴身茉莉香膏反差', detail: '袖口指腹终年浸着清苦微涩的艾草药气，唯独耳后与罗袜底抹了一点私藏的茉莉鹅梨香膏，凑极近才闻得到甜润' },
            { id: 'anc_bath_orchid', tag: '刚沐兰汤后的皂角清气与温热体香', detail: '未熏浓香，只有刚用皂角与干兰草洗净擦身后的湿润草木清香，发尾还带着微凉水意' },
        ],
        microTense: [
            { id: 'anc_unlace_0_3m', tag: '刚落闩褪履解开袜口丝绦 0~3 分钟', detail: '白日里绷紧的罗袜丝绦刚松开，脚腕留着浅粉系痕，鞋窝与衣襟里蓄了一日的微潮暖香正顺着热气往外漫' },
            { id: 'anc_rain_damp', tag: '夜雨湿透裙裾与鞋尖微凉半干态', detail: '冒雨归来鞋尖与袜底微潮贴肉，脚趾冻得微白，一被温热掌心拢住就会激起细密战栗' },
        ],
    },
    scifi: {
        lingerie: [
            { id: 'sf_tac_suit', tag: '高弹深黑纳米贴身打底与前扣无痕胸衣', detail: '严丝合缝贴合身体曲线，脱下笔挺制服外套后，汗湿微热的薄层打底几乎把乳尖与腰窝轮廓全勾勒出来' },
            { id: 'sf_lace_contrast', tag: '严苛军装风纪扣下私藏的珍珠白细蕾丝内衣', detail: '全舰都惧怕的冰冷制服底下，贴肉藏着一套柔软到犯规的纯白蕾丝内衣，后颈神经插槽边缘一直被领口磨得发烫' },
        ],
        hosiery: [
            { id: 'sf_comp_boots', tag: '银纤维黑丝压缩长筒袜 × 磁吸扣战术长靴', detail: '高密压缩丝袜在大腿根留着清晰的防滑压痕；解除磁吸长靴密封锁的瞬间，靴腔闷蓄已久的温潮热气与淡香直接涌出' },
        ],
        scent: [
            { id: 'sf_cold_cedar', tag: '冷冽臭氧金属感外衣 × 贴肤甜杏仁润肤乳', detail: '制服外层带着舰桥冷冽干爽的气息，解开风纪扣后锁骨与手套内侧却透出柔和温甜的杏仁润肤香' },
        ],
        microTense: [
            { id: 'sf_unseal_0_3m', tag: '刚反锁舱门解除长靴与风纪扣密封 0~3 分钟', detail: '紧绷十几个小时的制服领扣与长靴刚卸开半寸，后颈与脚踝的浅红压印还没消退，潮热呼吸已经有些发乱' },
        ],
    },
    fantasy: {
        lingerie: [
            { id: 'fan_linen', tag: '洗得发软的亚麻系带胸衣与纯棉灯笼底裤', detail: '行旅途中最耐穿的贴身亚麻布料，赶路出汗后软贴在身上，系带边缘压出淡淡红痕' },
            { id: 'fan_vacuum', tag: '⚠️ 旅店夜洗洁净术未干·灰袍斗篷下真空', detail: '睡前刚洗净贴身底裤挂在床头，宽大魔术袍底下其实什么都没穿，稍微抬腿就漏进微凉夜风' },
        ],
        hosiery: [
            { id: 'fan_cotton_boots', tag: '厚实白棉中筒袜 × 旅途软皮短靴', detail: '走了一整天岩石路闷在皮短靴里，脱掉短靴时白棉袜前掌踩得微潮温热，脚踝一圈浅粉罗纹袜印清晰可见' },
        ],
        scent: [
            { id: 'fan_herb_soap', tag: '甘菊草药香皂味 × 斗篷日晒干爽气息', detail: '混着旅店甘菊香皂的清爽甜气与少女赶路微汗后的温热体香，毫不造作' },
        ],
        microTense: [
            { id: 'fan_inn_0_3m', tag: '旅店单人房刚卸下斗篷脱掉短靴 0~3 分钟', detail: '刚把闷了一天的皮短靴蹬掉踩在木地板上，五个圆润脚趾因为受压初松还微微蜷着泛粉，热气正从棉袜面往外散' },
        ],
    },
};

/**
 * 摇一签「今日贴身衣橱 · 鞋袜叠穿 · 香氛与微时态盲盒」（支持单槽锁定保留！）
 */
export function rollDailyWardrobeGacha({
    era = 'modern',
    prevRoll = null,
    locks = {},
} = {}) {
    const pool = GACHA_POOLS[era] || GACHA_POOLS.modern;
    const next = {
        era,
        rolledAt: Date.now(),
        lingerie: (locks.lingerie && prevRoll?.lingerie) ? prevRoll.lingerie : pickRandom(pool.lingerie),
        hosiery: (locks.hosiery && prevRoll?.hosiery) ? prevRoll.hosiery : pickRandom(pool.hosiery),
        scent: (locks.scent && prevRoll?.scent) ? prevRoll.scent : pickRandom(pool.scent),
        microTense: (locks.microTense && prevRoll?.microTense) ? prevRoll.microTense : pickRandom(pool.microTense),
    };
    return next;
}

/**
 * 将当前摇出的「今日贴身盲盒」拼装成注入自述生成或破防试戏的写实物理提示块
 */
export function buildWardrobeGachaPromptBlock(roll, { enabled = false } = {}) {
    if (!enabled || !roll || !roll.lingerie) return '';
    return [
        '## 今日贴身衣橱 · 鞋袜叠穿 · 香氛与穿脱三时态盲盒（请自然揉进自述细节，拒绝生硬报菜名！）',
        `- **贴身内衣/真空实况**：${roll.lingerie.tag} —— ${roll.lingerie.detail}`,
        `- **鞋袜与叠穿物理**：${roll.hosiery.tag} —— ${roll.hosiery.detail}`,
        `- **香氛与不对称护理**：${roll.scent.tag} —— ${roll.scent.detail}`,
        `- **当下穿脱微时态**：${roll.microTense.tag} —— ${roll.microTense.detail}`,
        '- **三时态与限知落笔铁律**：①没脱鞋袜/外衣前严禁开透视眼隔靴闻护足霜或看穿内衣；②刚脱鞋袜/解扣 0~3 分钟内重点写涌出的温潮暖气、留香与微汗酸甜反差及 5~15 分钟才消退的浅粉勒痕；③香水与身体乳只用大白话点出最抓人的 1~2 股味道，严禁写「前调/中调/后调」！',
    ].join('\n');
}

/**
 * 编译可直接塞进酒馆世界书的原生 `{{pick::...::...}}` 动态每日贴身盲盒绿灯条目！
 * 每次开启新对话或触发衣袜/靠近关键词时，SillyTavern 自动为角色抽定当日穿搭、叠穿袜款、香氛与微潮时态并全天锁死！
 */
export function buildPickMacroWorldBookEntryText({
    characterName = '角色',
    era = 'modern',
}) {
    const pool = GACHA_POOLS[era] || GACHA_POOLS.modern;
    const pickLingerie = `{{pick::${pool.lingerie.map(x => `${x.tag}（${x.detail}）`).join('::')}}}`;
    const pickHosiery = `{{pick::${pool.hosiery.map(x => `${x.tag}（${x.detail}）`).join('::')}}}`;
    const pickScent = `{{pick::${pool.scent.map(x => `${x.tag}（${x.detail}）`).join('::')}}}`;
    const pickTense = `{{pick::${pool.microTense.map(x => `${x.tag}（${x.detail}）`).join('::')}}}`;

    return [
        `<${characterName}_每日贴身盲盒签>`,
        `【唯一归属与玩家防加戏锁】本抽签槽 100% 仅绑定「${characterName}」本人！严禁套用到玩家（{{user}}）或其他男性路人身上；实时剧情或角色卡已明确写死当日特定穿戴时以实时剧情为最高优先。同一天内首次抽定后后台锁死前后一致，隔天睡醒可自然轮换。`,
        '【限知防透视与三时态物理铁律】',
        '1. 没脱鞋严禁透视鞋内或闻到脚底护足霜，没解衣严禁透视内衣配色（仅在领口微敞、俯身、桌下挑鞋跟或真正穿脱接触时按动作写到哪露到哪）。',
        '2. 香氛落笔只用自然大白话点出 1~2 样最显眼的香味与体温/微汗反差，严禁出现「前调、中调、后调」或报香料菜名！',
        '3. 严分穿脱三时态：穿着密封态 → 刚脱 0~3 分钟暖气与浅粉勒痕涌散态 → 晾干回平余韵态。',
        '',
        `【${characterName}·今日贴身内衣签】${pickLingerie}`,
        `【${characterName}·今日鞋袜叠穿签】${pickHosiery}`,
        `【${characterName}·今日香氛与护理肌理签】${pickScent}`,
        `【${characterName}·今日近身微时态签】${pickTense}`,
        `</${characterName}_每日贴身盲盒签>`,
    ].join('\n');
}

/**
 * 构建角色专属「🥚 低概率触发·突发窘境/暗癖小彩蛋」AI 推演消息（及零延迟角色感知本地生成回退）
 */
export function buildEasterEggRollMessages({
    subjectName = '角色',
    entryBaseText = '',
    resultMarkdown = '',
    era = 'modern',
}) {
    return [
        {
            role: 'system',
            content: `你是酒馆高阶世界书「概率暗癖彩蛋设计师」。请结合「${subjectName}」的职业习惯、贴身穿搭与性格软肋，设计 **3 枚适合挂在世界书里按 15%~30% 概率随机撞见的『突发窘境 / 私密小彩蛋』**！
设计铁律（汲取自顶尖物理世界书规范）：
1. **绝不给玩家 {{user}} 加戏**：彩蛋 100% 只作用于「${subjectName}」本人；
2. **严守限知与揭晓时机**：例如下身真空、私藏反差丝袜/内衣、鞋底特殊小癖好、刚在起雾镜前试穿或独处夹腿余韵未消——在没靠近、没脱鞋或没掀起那一层之前，旁人绝不能隔空透视看穿！只能先从她反常并拢双腿、耳根心虚发烫、死死按住裙摆或不敢脱鞋的微妙破绽写起，真正接触/揭开时才自然揭晓！
3. **时代严丝合缝**：当前时代基底为 \`${era}\`，绝不出现跨时代违和器物。
只输出纯 JSON（不要代码块围栏）：
{
  "eggs": [
    {
      "id": "egg_1",
      "title": "6-12字抓人彩蛋名",
      "probability": 20,
      "triggers": ["触发关键词1", "关键词2", "关键词3", "关键词4"],
      "tease": "一句话描述玩家在日常里偶然撞见她什么反常小破绽",
      "ruleText": "130-200字可直接写入世界书绿灯条目的完整彩蛋规则（写清【触发前提与防穿帮】、【未揭穿前的反常心虚微动作】与【真正触碰/脱鞋/掀开时的感官揭晓细节】）"
    }
  ]
}`,
        },
        {
            role: 'user',
            content: [
                `角色：${subjectName}`,
                `原设定：\n${String(entryBaseText || '').slice(0, 1400)}`,
                resultMarkdown ? `私密自述摘录：\n${String(resultMarkdown).slice(0, 1400)}` : '',
            ].filter(Boolean).join('\n\n'),
        },
    ];
}

export function generateLocalEasterEggs(charName = '她', era = 'modern') {
    if (era === 'ancient') {
        return [
            {
                id: 'egg_anc_vacuum',
                title: '夜浴亵衣未干·宽袖衫下真空应门',
                probability: 20,
                triggers: ['敲门', '夜诊', '起身', '衣摆', '坐下', '风吹'],
                tease: '深夜被突然叩门叫起，宽袖长衫底下其实没穿亵裤，落坐时双膝死死并拢不敢大步走动',
                ruleText: `<彩蛋_${charName}_亵衣未干真空>\n【仅限${charName}本人·玩家防加戏锁】仅在晚间或居所内生效（若上文刚写明穿戴整齐亵衣则本轮静默跳过）。${charName}因刚沐浴完换洗小衣未干，外衫底下此刻并未穿亵裤。未掀起衣摆或触碰前{{user}}绝无透视眼，只能察觉她今夜走路步幅格外小、落坐凉椅面时瞬间绷紧脊背并死死合拢双膝、连递东西都不肯起身；唯有真正贴近扶腰或探入衣摆时，才会惊觉里面竟是零阻隔的温软裸肤。</彩蛋_${charName}_亵衣未干真空>`,
                enabled: true,
            },
            {
                id: 'egg_anc_rouge',
                title: '严实罗袜内偷涂艳红凤仙花染趾',
                probability: 25,
                triggers: ['罗袜', '锦履', '脱鞋', '脚腕', '洗脚', '足'],
                tease: '平日素净冷淡从不施脂粉，层层白绫罗袜裹着的十颗脚趾甲却偷偷染了艳红凤仙花汁',
                ruleText: `<彩蛋_${charName}_罗袜私染红趾>\n【限知揭晓铁律】穿着鞋袜时外观100%素白端庄，绝不提前泄底！唯有剧情真正推进到替${charName}解开罗袜丝绦、褪下素白绫袜露出赤足的那一刻，才猝不及防露出一排圆润脚趾甲上偷偷用凤仙花汁染出的亮艳丹蔻红——与她平日冷清守礼的模样反差极大，一旦被盯着看就会羞得立刻缩脚往裙底藏。</彩蛋_${charName}_罗袜私染红趾>`,
                enabled: true,
            },
            {
                id: 'egg_anc_afterglow',
                title: '春梦初醒软榻夹腿余潮未散',
                probability: 18,
                triggers: ['叩门', '掀帘', '榻', '呼吸', '脸红', '药庐'],
                tease: '进屋时她正慌乱放下锦被整理鬓发，呼吸比平时急了半拍，腿心素棉亵裤其实刚湿了一小片',
                ruleText: `<彩蛋_${charName}_春梦余潮撞破>\n【限知与防滑坡】仅在独处空间被突然拜访或靠近时触发。${charName}五分钟前刚从一场荒唐春梦中夹紧双腿醒来，腿心亵裤尚留着一小片温热黏潮没来得及换。面上必强装镇定冷淡答话，但耳根微红、坐着死活不肯挪窝且身上散着比平时更暖的体香；除非发生近身试探，否则她绝不会主动招认。</彩蛋_${charName}_春梦余潮撞破>`,
                enabled: false,
            },
        ];
    }

    return [
        {
            id: 'egg_mod_vacuum',
            title: '换洗未干·长裙/宽松衫下被迫真空',
            probability: 20,
            triggers: ['裙摆', '坐下', '起风', '腿根', '膝盖', '靠近'],
            tease: '换洗底裤没干透硬着头皮套长裙出门，一吹风或落坐凉椅就心虚地死死按住裙摆并拢双腿',
            ruleText: `<彩蛋_${charName}_换洗不及被迫真空>\n【仅限${charName}本人·限知防透视锁】若前文已明写当天内裤款式则本条静默跳过。今日${charName}因换洗底裤未干透又赶时间，长裙底下此刻处于零阻隔真空状态！旁人与{{user}}没有透视眼，未触碰前绝不可凭空识破，只能从她今天格外抗拒弯腰或起身、落坐时双腿并得死紧、稍微靠近裙边就耳垂爆红死死按住衣摆的反常细节察觉端倪；一旦动情渗出湿意少了底裤兜底极易顺腿根滑下，真正探入裙底时将直接触及毫无布料阻隔的滚烫软肉。</彩蛋_${charName}_换洗不及被迫真空>`,
            enabled: true,
        },
        {
            id: 'egg_mod_fogmirror',
            title: '雾镜偷穿反差油亮丝袜/细带蕾丝未换下',
            probability: 25,
            triggers: ['穿衣镜', '浴室', '丝袜', '袜口', '外套', '敲门'],
            tease: '宽松保守的日常外套和长裙底下，竟还套着刚才对着镜子偷偷试穿没来得及脱掉的油亮马油丝与细带蕾丝',
            ruleText: `<彩蛋_${charName}_私藏反差试穿未脱>\n【限知揭晓铁律】表面套着最规矩日常的宽松外衣遮掩，不掀开或贴擦腿部绝不提前穿帮！${charName}刚才独处锁门时一时鬼迷心窍，偷偷试穿了平时绝不敢穿出门的高密亮泽马油丝与半透细带内衣，还没来得及换回纯棉日常款就被{{user}}撞上。走动时衣摆下丝面滑腻冰凉地贴肉摩擦让她全程心虚走神；唯有桌下腿部相贴或掀起裙角时，那层泛着水润油光的紧绷丝面才会瞬间暴露她的私下暗癖！</彩蛋_${charName}_私藏反差试穿未脱>`,
            enabled: true,
        },
        {
            id: 'egg_mod_solo_caught',
            title: '深夜隔衣夹腿余韵未消·被敲门打断',
            probability: 18,
            triggers: ['进门', '深夜', '沙发', '被子', '喘息', '眼神'],
            tease: '开门或转身时眼尾还带着没退干净的湿红水汽、手指慌张藏起枕头，其实五分钟前刚夹腿排解到一半被迫停下',
            ruleText: `<彩蛋_${charName}_独处寸止撞破>\n【身心分算与防秒投降】仅在夜间居所/单人房间独处被找上门时生效。${charName}几分钟前正躲在暗处隔着棉质底裤夹腿磨蹭到临门一脚（约75%快感悬停），被突然响起的动静吓得立刻收腿停手。此刻大腿根内侧发酸微颤、底裤已濡湿一小片温热黏腻，开门说话时嗓音比平时略哑、刻意背光不让人看清微红眼尾；心理上极度羞耻防备生怕被看穿，但生理上正处于寸止高敏期，耳后或腰侧稍被热气擦过就会剧烈轻颤！</彩蛋_${charName}_独处寸止撞破>`,
            enabled: true,
        },
    ];
}

export function parseEasterEggOutput(rawText, charName = '她', era = 'modern') {
    const text = String(rawText ?? '').trim();
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end > start) {
        try {
            const parsed = JSON.parse(text.slice(start, end + 1));
            const list = Array.isArray(parsed?.eggs) ? parsed.eggs : [];
            const cleaned = list
                .filter(e => e && typeof e.title === 'string' && typeof e.ruleText === 'string' && e.ruleText.trim())
                .slice(0, 4)
                .map((e, i) => ({
                    id: String(e.id || `egg_ai_${i}`),
                    title: e.title.trim().slice(0, 22),
                    probability: Math.max(5, Math.min(80, Math.round(Number(e.probability) || 22))),
                    triggers: Array.isArray(e.triggers) && e.triggers.length > 0
                        ? e.triggers.map(k => String(k).trim()).filter(Boolean).slice(0, 8)
                        : ['靠近', '坐下', '裙摆', '脱鞋', '耳根'],
                    tease: String(e.tease || '').trim().slice(0, 90),
                    ruleText: e.ruleText.trim(),
                    enabled: true,
                }));
            if (cleaned.length > 0) return cleaned;
        } catch {
            // 回退本地彩蛋库
        }
    }
    return generateLocalEasterEggs(charName, era);
}

/**
 * 汲取自 NSFW_v7-GVU 与 v1.4 物理引擎的 `@D2`「三时态微物理 · 衣物半褪牵绊 · 四肢与残留总账」写实护栏条目文本
 */
export function buildTactileMicroPhysicsGuardrailText(characterName = '角色') {
    return [
        `<${characterName}_感官微物理与防穿模护栏>`,
        '【一、限知防透视与穿脱三时态】',
        '- 旁人与 {{user}} 没有透视眼：未脱鞋绝不透视鞋垫或隔着密封皮鞋闻到脚底护肤品，未解衣绝不透视内衣款式；仅在薄衣打湿逆光、俯身领口微敞、桌下挑出半寸鞋跟或实质褪衣脱鞋时按动作写到哪露到哪。',
        '- 严分三时态：①穿着外显态（脚背筋络、鞋口挤出的微软肉、肩带腰头压痕）；②刚脱 0~3 分钟黄金散热态（捂热微潮气息混着淡香散出，踝骨与胸下围浅粉勒痕 5~15 分钟才慢慢消退，刚脱紧鞋五个脚趾微蜷数秒才舒展）；③回暖/晾干余韵态。',
        '【二、衣物半褪牵绊与防凭空消失】',
        '- 未完全脱掉的衣裙、文胸、内裤与长袜始终保留真实阻隔、勒感与滑落回弹（如褪到脚踝或膝弯的丝袜棉袜会限制双腿分幅，掀起未脱的针织衫会滑落半遮），绝不写着写着凭空消失，既已真空或脱下也绝不重复再脱一次！',
        '【三、四肢账本、实景高度差与体液重力总账】',
        '- 每人两手两腿各有归属，腾手换姿须写撤离撑点，绝不长出第三只手；背贴胸口时想接吻须偏颈扭腰，站抱悬空须写明承重落脚点与体力酸颤。',
        '- 汗水、唾液、淫水与精液严格服从重力流向与干湿物理（唾液干得快转黏，浴室冲水越冲越涩绝非润滑油）；在真正擦净或洗净前，体表与贴身布料上的湿凉黏腻残留跨楼保持连贯，绝不凭空重置干爽！',
        `</${characterName}_感官微物理与防穿模护栏>`,
    ].join('\n');
}

export function renderWardrobeGachaHtml({
    roll,
    locks = {},
    eggs = [],
    eggBusy = false,
    useInGeneration = false,
}) {
    const cur = roll || rollDailyWardrobeGacha({ era: 'modern' });
    const slots = [
        { key: 'lingerie', icon: '👙', label: '贴身内衣 / 真空态', data: cur.lingerie },
        { key: 'hosiery', icon: '🧦', label: '鞋袜与叠穿物理', data: cur.hosiery },
        { key: 'scent', icon: '🌸', label: '香氛与不对称护理', data: cur.scent },
        { key: 'microTense', icon: '🌡️', label: '穿脱 0~3 分钟微时态', data: cur.microTense },
    ];

    const slotCards = slots.map(s => {
        const locked = Boolean(locks[s.key]);
        return `
        <article class="nsfw-gacha-slot ${locked ? 'is-locked' : ''}">
            <header class="nsfw-gacha-slot-head">
                <span class="nsfw-gacha-slot-kicker">${s.icon} ${escapeHtml(s.label)}</span>
                <button
                    type="button"
                    class="oui-pin-btn ${locked ? 'is-active' : ''}"
                    data-gacha-lock="${s.key}"
                    aria-pressed="${locked}"
                    title="${locked ? '已锁定此槽，重摇时保留' : '锁定此槽，重摇其他槽位'}"
                >${locked ? '🔒 已锁' : '锁定'}</button>
            </header>
            <strong class="nsfw-gacha-slot-tag">${escapeHtml(s.data?.tag || '')}</strong>
            <p class="nsfw-gacha-slot-detail">${escapeHtml(s.data?.detail || '')}</p>
        </article>`;
    }).join('');

    const eggList = Array.isArray(eggs) ? eggs : [];
    const eggsHtml = eggList.map((egg, idx) => `
        <article class="nsfw-egg-card ${egg.enabled !== false ? 'is-on' : ''}">
            <div class="nsfw-egg-head">
                <label class="nsfw-check-line nsfw-egg-title-check">
                    <input type="checkbox" data-egg-toggle="${idx}" ${egg.enabled !== false ? 'checked' : ''} />
                    <strong>🥚 ${escapeHtml(egg.title)}</strong>
                </label>
                <label class="nsfw-egg-prob-label" title="酒馆绿灯触发概率 (%)">
                    <span>概率</span>
                    <input type="number" class="nsfw-egg-prob-input" data-egg-prob="${idx}" min="5" max="100" step="5" value="${Number(egg.probability) || 20}" />
                    <span>%</span>
                </label>
            </div>
            ${egg.tease ? `<p class="nsfw-egg-tease">${escapeHtml(egg.tease)}</p>` : ''}
            <div class="nsfw-egg-keys">触发词：${escapeHtml((egg.triggers || []).join('、'))}</div>
        </article>
    `).join('');

    return `
    <div class="nsfw-gacha-section">
        <div class="nsfw-gacha-banner">
            <div class="nsfw-gacha-banner-titles">
                <strong>🎰 今日贴身衣橱 · 鞋袜叠穿 · 香氛微时态拉霸机</strong>
                <span class="nsfw-help-note">可单槽加锁重摇；既能带进本次自述/破防试戏，也能一键编译为酒馆 <code>{{pick::...}}</code> 每日自动抽签绿灯条目！</span>
            </div>
            <div class="nsfw-gacha-banner-btns">
                <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-btn-compact" data-action="roll-wardrobe-gacha">🎲 摇一签盲盒</button>
                <button type="button" class="nsfw-chip-btn is-blush" data-action="send-gacha-to-sim" title="把这身贴身穿搭与微潮时态直接带进破防试戏沙盒开演">带入试戏 ›</button>
            </div>
        </div>

        <div class="nsfw-gacha-grid">
            ${slotCards}
        </div>

        <div class="nsfw-gacha-foot-bar">
            <label class="nsfw-check-line">
                <input type="checkbox" data-bind="useWardrobeGachaInGen" ${useInGeneration ? 'checked' : ''} />
                <span>生成/重写自述时把当前这组贴身衣袜与香氛细节揉进正文</span>
            </label>
            <div class="nsfw-gacha-inject-btns">
                <button type="button" class="nsfw-chip-btn is-blush" data-action="inject-pick-gacha-entry">✨ 写入世界书 {{pick}} 每日盲盒条目</button>
                <button type="button" class="nsfw-chip-btn" data-action="inject-micro-physics-entry">🛡️ 写入 @D2 三时态微物理护栏</button>
            </div>
        </div>
    </div>

    <div class="nsfw-divider"></div>

    <div class="nsfw-egg-section">
        <div class="nsfw-gacha-banner">
            <div class="nsfw-gacha-banner-titles">
                <strong>🥚 低概率随机撞见 · 突发窘境与暗癖小彩蛋</strong>
                <span class="nsfw-help-note">点亮后写入世界书，平时日常静默不打扰，聊天撞上关键词时按 15%~25% 概率突然触发惊喜暗戏！</span>
            </div>
            <div class="nsfw-gacha-banner-btns">
                <button type="button" class="nsfw-chip-btn is-blush" data-action="roll-ai-easter-eggs" ${eggBusy ? 'disabled' : ''}>
                    ${eggBusy ? '✨ 正在构思彩蛋…' : '⚡ AI 推演专属彩蛋'}
                </button>
                <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-btn-compact" data-action="inject-easter-eggs-wb">写入勾选彩蛋入书</button>
            </div>
        </div>
        <div class="nsfw-egg-list">
            ${eggsHtml}
        </div>
    </div>`;
}
