/**
 * v3.0 反套路叙事核心引擎：
 * 1. 六种「不可靠自白叙事透镜」(Narrative Confession Lenses) —— 打破老实巴交的百科式第一人称招供，引入嘴硬划掉真话 (~~...~~)、凌晨三点春梦余温备忘、被戳穿破防招供、身体死穴黑匣子、未寄出假想投射；
 * 2. 敏感度死穴分级矩阵 (Sensitivity Hierarchy Tiers) —— 拒绝 18 个部位平摊用力，区分「🔥致命死穴 / ⚡嘴硬破绽 / 🔒羞耻禁区」；
 * 3. 四阶「防线失守与破防因果链」(4-Stage Defense Collapse Chain) —— 解决酒馆 RP 第一回合碰一下手就秒发情崩人设的顽疾；
 * 4. 「AI 灵魂X光暗癖推演器」+「实况聊天记忆萃取」+「同书双角色暗涌对比视角」。
 */

import { MODULES } from './modules.js';
import { FETISH_TAGS } from './kink-presets.js';

/**
 * 世界书常态准确性护栏（严防小剧场时间点、删除线符号与第二人称“你”污染酒馆世界书！）
 */
export const WORLDBOOK_ACCURACY_GUARDRAIL = `【世界书全场景准确性铁律（严禁小剧场外壳与符号污染！）】
- 本篇自述将直接存入酒馆（SillyTavern）世界书，在白天/深夜、初识/熟稔等**任何剧情场景**下都可能被触发读取：
  1. **必须是常态化、全时间线通用的准确设定**：用我（「我」）一贯的真实脾气与主观好恶（自卑嫌弃、保守嘴硬、骄傲护短或坦荡直球）准确交代我的身体特征、日常穿戴质感、敏感死穴与「怎么碰我 → 触发怎样的生理反应与嘴硬表现」的常态规律；**绝对禁止锁死在“此刻是凌晨三点我刚醒来底裤正湿着”“你现在把我逼到墙角了”等单一时间点小剧场**！
  2. **绝对禁止特殊排版污染**：世界书正文中**严禁使用 Markdown 删除线 \`~~...~~\`** 搞划掉吐槽（嘴硬与生理拆台请直接用正常的自然语言写清楚），杜绝模型在正常聊天正文里模仿乱飙删除线！
  3. **绝对禁止第二人称书信喊话**：世界书里严禁对着「你」写信或对话，避免模型在提示词中产生指代错乱。`;

/**
 * 16 款纯娱乐阅览向「📖 私房手账 / 偷看小剧场」体裁池：
 * 物理隔离于世界书写入流程之外——一次点击自动批量随机抽写多篇（默认 4 篇，支持固定心仪题材与调节 1~6 篇）；
 * 严禁把所有题材锁死在同一个刻板时间点（如“凌晨 3:17”），每篇各自选取贴合角色日常作息与时代的随机时刻！
 */
export const DIARY_COUNT_OPTIONS = [1, 2, 3, 4, 6];

export const PLAYFUL_DIARY_FORMATS = [
    {
        id: 'denial_diary',
        label: '涂改日记',
        badge: '带锁笔记本 · 涂改漏嘴页',
        desc: '一本正经拿天气/布料/太累给自己洗白，却频频写漏嘴慌忙划掉（~~...~~）的私密日记。',
        prompt: '在带锁的私密日记本上写一页绝对不给外人看的日记：先找正经借口洗白，中间穿插 3~4 处 `~~不小心写漏嘴又慌张涂掉的羞耻真心话~~`，后面立刻欲盖弥彰地找补！',
    },
    {
        id: 'dream_afterglow',
        label: '梦醒备忘',
        badge: '私密备忘录 · 梦醒余悸',
        desc: '午休小憩、雨夜熟睡或周末清早从荒唐春梦里惊醒不到三分钟，呼吸未平胡乱敲下的余温碎片。',
        prompt: '刚从一场荒唐春梦（或半睡半醒间偷偷排解的余韵）里惊醒不到三分钟，抓起纸笔或手机记下潮热发软、贴身衣物发潮的狼狈现场与「待会儿怎么装若无其事」的慌乱懊恼；时刻随机贴合作息（如午睡醒、清早、梅雨夜，绝不千篇一律写凌晨三点）。',
    },
    {
        id: 'unsent_letter',
        label: '未寄私信',
        badge: '抽屉底层 · 废稿信笺',
        desc: '对着不敢点破的「你」写下的羞怯试探与身体坦白，写完自己羞得揉皱塞进抽屉最底层。',
        prompt: '对着心里那个不敢当面点破的「你」（原设无伴侣则为假想中的心上人；有伴侣则直指伴侣），写一封永远不敢寄出去的私密废稿信，坦白白天死活不肯承认的软肋、偷穿衣袜的小心思与滚烫念头。',
    },
    {
        id: 'secret_checkup',
        label: '体测手账',
        badge: '个人秘密观察手卡',
        desc: '背着所有人偷偷记录内衣压痕、排卵期敏感变化与本月失控次数的个人小档案。',
        prompt: '用角色自己的性格口吻做一张「个人敏感度与衣袜体感观察手卡」，简短分段记下【最近勒痕最烦的贴身衣物】、【最扛不住的软肋实测】和【近期没忍住的丢人次数与嘴硬检讨】。',
    },
    {
        id: 'cart_confession',
        label: '偷买清单',
        badge: '隐秘购物车 · 心理拉锯',
        desc: '半夜刷到不敢穿出门的细带蕾丝、薄透丝袜或香氛，加购又删掉、最后偷偷下单的心虚备注。',
        prompt: '记录一次偷偷逛贴身衣袜/香膏清单的心虚纠结（现代写加密购物车与隐蔽包裹备注，古风/奇幻写裁缝铺私订或集市偷藏）：列出 2~3 件平时端庄人设打死不会买的反差物件，边嫌弃「买了肯定没地方穿」边给自己找理由付款。',
    },
    {
        id: 'fitting_room_note',
        label: '雾镜便签',
        badge: '镜前独处 · 视觉破功',
        desc: '刚洗完澡起雾的镜子前或狭小试衣间里，无意瞥见自己泛红皮肤、勒痕轮廓与湿透边缝的心惊一瞥。',
        prompt: '写一段在浴室雾镜前或狭小试衣间里独处的瞬时记录：原本只是想检查衣服合不合身或擦汗，却不小心看清镜里自己泛红的眼尾、紧绷衣袜下的曲线与微妙潮热反应，慌张转开眼却又忍不住偷瞄第二眼。',
    },
    {
        id: 'anon_treehole',
        label: '匿名树洞',
        badge: '匿名马甲 · 深夜求助',
        desc: '切小号装作「我有一个朋友」发帖求助，字里行间破绽百出，一眼就能看出说的是她自己。',
        prompt: '用角色切小号/匿名发帖（古风/奇幻则为不署名折子或匿名投递问心签）的口气求助：「替我朋友问一下，平时很正经的人如果因为〇〇就腿软发湿正常吗？」——全程死撑不是自己，却不断漏出本人职业与穿搭细节穿帮。',
    },
    {
        id: 'voice_memo_draft',
        label: '撤回语音',
        badge: '未发送录音 · 破碎气音',
        desc: '本来录好了一段带着微哑喘息或情绪上头的话，听了一遍羞得耳根烧透立刻按掉撤回的转写残稿。',
        prompt: '写成一段「按住说话录下、回放时羞得当场删除」的语音转文字残稿：包含停顿省略号、吸气声、说了一半急刹车改口的碎句与自己最后慌乱按掉发送键的心虚自白。',
    },
    {
        id: 'thin_wall_record',
        label: '险些撞破',
        badge: '隔墙禁声 · 劫后余生',
        desc: '刚在被窝/屋里动情到一半，门外突然响起脚步或敲门声，死死咬袖憋声逃过一劫的心悸复盘。',
        prompt: '写一次「差半步就被人撞破失态」的惊魂实录：刚因为贴身刺激或自我排解呼吸发乱、衣袜半乱，外面偏偏传来敲门、脚步或隔壁声响；写透死死捂嘴憋声、心虚胡乱拽平衣摆开门装镇定时的腿软余悸。',
    },
    {
        id: 'laundry_evidence',
        label: '偷洗衣物',
        badge: '洗护日常 · 灭证现场',
        desc: '蹲在洗手池边做贼一样搓洗沾湿底裤或揉平褶皱丝袜，生怕被室友/旁人看见的憋屈碎念。',
        prompt: '从「事后偷偷清洗贴身衣物销毁证据」的烟火气视角落笔：蹲在洗漱台或木盆边拿香皂拼命搓掉那小片羞人湿痕，顺带吐槽自己贴身布料湿了干得慢、藏哪里晾才不会被别人瞧见。',
    },
    {
        id: 'tipsy_ramble',
        label: '微醺碎念',
        badge: '微醺放空 · 防线滑坡',
        desc: '小酌几口或彻底累到放空后脸颊发烫，平日里死撑的冷静体面松开两条缝，吐出平时绝不敢讲的实话。',
        prompt: '写在微醺两杯或疲惫放空后的松弛语境里：平日咬紧的克制和矜持稍微溶开了一点，句式变慢变软，带着一点滚烫鼻音半迷糊地招认平日死活藏着的欲望、敏感处和莫名想被抱紧的念头。',
    },
    {
        id: 'fantasy_script',
        label: '妄想草稿',
        badge: '午夜剧场 · 未然分镜',
        desc: '趁没人发现偷偷在心里排练的「假如真有那一天」私密分镜草稿，写着写着自己先红透脸喊停。',
        prompt: '用略带偷感的小说草稿/脑内剧场体写下角色偷偷臆想过的「假如将来某天……」未然情节（严格遵守无伴侣时不编造既有性史！）：写到越界刺激那半拍突然自己羞得打住涂掉或合上本子骂自己没出息。',
    },
    {
        id: 'aftermath_blame',
        label: '羞恼检讨',
        badge: '冷静复盘 · 气急败坏',
        desc: '快感退潮彻底清醒后的自我清算，一边咬牙写检讨发誓下不为例，一边心虚知道下次照样破功。',
        prompt: '写成一篇气急败坏又嘴硬的「自我检讨书」（可带 1、2、3 条款）：在彻底冷静下来后羞恼复盘自己怎么这么不经撩、哪处软肋太不争气、发誓往后守住体面，却在最后一条自己都心虚泄了气。',
    },
    {
        id: 'sensory_trigger_log',
        label: '弱点避雷',
        badge: '危险预警 · 绝对禁碰',
        desc: '一本正经整理出来的「一旦被碰到/听到绝对会破功」私房避雷清单，看着像防备指南，实则全是弱点自白。',
        prompt: '用清单体列出 3~4 条「日常高危避雷项」（如：某类贴身衣袜勒痕、贴耳说话声线、某个光线环境或冷热温差），每条标出危险等级与自己中招后嘴硬撑不住的具体生理破绽。',
    },
    {
        id: 'garment_dress_journal',
        label: '衣袜手记',
        badge: '法式私记 · 衣物与温度',
        desc: '借鉴法式私密日记传统，借今天贴身内衣、丝袜、潮气与布料褶皱的变化，侧写内心暗涌的情欲热度。',
        prompt: '借鉴 Anaïs Nin 等法式私密手记笔触：克制不流俗，专注记录贴身织物（棉布/蕾丝/丝袜/衬衣）一整天从干爽微凉到被体温薄汗烘热潮湿、贴合身体起伏与摩擦留印的细腻感官演变，暗藏滚烫欲望。',
    },
    {
        id: 'pillow_talk_echo',
        label: '枕边余韵',
        badge: '退潮软糯 · 卸防坦白',
        desc: '日系事后ピロートーク风味：风暴停歇后整个人窝在被窝里防备归零，罕见地卸下硬壳流露出软糯依赖。',
        prompt: '捕捉高潮或激烈心动彻底退潮后的几分钟——浑身发软汗湿、嗓音微哑、窗外静下来；防备暂时归零，用格外柔和坦率的短句记下此刻贪恋暖被、希望被人轻拍哄着安抚或替自己擦净留痕的脆弱私心。',
    },
];

export const PLAYFUL_DIARY_INDEX = new Map(PLAYFUL_DIARY_FORMATS.map(d => [d.id, d]));

/**
 * 根据固定题材 ID 与生成篇数（默认 4 篇）抽取本批私房手账组合
 */
export function pickPlayfulDiaryBatch({ pinnedIds = [], count = 4 } = {}) {
    const safeCount = Math.max(1, Math.min(6, Math.round(Number(count) || 4)));
    const validPinned = [];
    const seen = new Set();
    if (Array.isArray(pinnedIds)) {
        for (const id of pinnedIds) {
            if (PLAYFUL_DIARY_INDEX.has(id) && !seen.has(id)) {
                seen.add(id);
                validPinned.push(PLAYFUL_DIARY_INDEX.get(id));
                if (validPinned.length >= safeCount) break;
            }
        }
    }

    const pool = PLAYFUL_DIARY_FORMATS.filter(f => !seen.has(f.id));
    for (let i = pool.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const picked = validPinned.map(fmt => ({ ...fmt, isPinned: true }));
    while (picked.length < safeCount && pool.length > 0) {
        picked.push({ ...pool.shift(), isPinned: false });
    }
    return picked;
}

/**
 * 4 套「直白器官与情色语域锁」（提炼自酒馆写卡工程 adult-events §7）：
 * 彻底消灭“那里/下面/私处/分身/花径”式含糊萎缩代称，且防止同一篇里医学词、日系黄油词、市井粗口随机乱窜
 */
export const ORGAN_REGISTERS = [
    {
        id: 'natural_colloquial',
        label: '自然直白（默认）',
        short: '自然直白',
        desc: '贴合角色教养的当代直白口语（胸、乳头、乳晕、大腿根、阴蒂、阴唇、小穴、内壁、爱液/水），零含糊代称、零古风串味。',
        prompt: `【器官与动作语域锁：现代自然直白口语】
- 器官、体液与动作点名直说（胸、乳肉、乳头、乳晕、锁骨窝、大腿根、阴蒂、阴唇、小穴、穴口、内壁、后穴、爱液/水），禁止用「那里、下面、私密处、禁地、分身」含糊绕弯，也禁止混入妇科报告词或古风艳词。`,
    },
    {
        id: 'jp_acg_eroge',
        label: '日系 Eroge',
        short: '日系Eroge',
        desc: '纯正二次元/Galgame/日系同人色情语域（蜜穴、膣内、膣壁、子宫口、阴核、爱液、潮吹、绝顶、雌穴），镜头特写感极强。',
        prompt: `【器官与动作语域锁：日系 ACG / Eroge 官能语域】
- 统一采用地道日系色情中文借词体系（乳首、蜜穴、雌穴、膣口、膣内、膣壁褶皱、子宫口、阴核、爱液、淫丝、绝顶、潮吹、余韵痉挛），保持整篇语域高度纯粹统一，打出强烈的日系 CG 特写与湿润粘膜感！`,
    },
    {
        id: 'raw_vulgar',
        label: '直白糙话',
        short: '粗野直球',
        desc: '去一切文雅遮羞布的市井糙话（奶子、奶头、逼、骚逼、嫩肉、骚水、屁眼），适合放浪直球或极度羞耻的反差破防自骂。',
        prompt: `【器官与动作语域锁：民间粗野直球语域（宁糙勿雅）】
- 撕掉一切文雅修饰，直接采用最具肉体冲击力的直白俗语（奶子、奶头、大屁股、逼、嫩逼、逼口、肉缝、骚水、淫水、屁眼）；哪怕角色平时再端庄，私下崩溃自骂或失控招供时吐出的直白粗口反而形成致命反差！`,
    },
    {
        id: 'clinical_cold',
        label: '临床冷感',
        short: '临床冷感',
        desc: '克制精准的生理词汇（乳房、乳晕、阴阜、阴蒂包皮、阴道内壁、前庭、粘膜充血、分泌液），适合高智/医生/舰长/机械理智型角色。',
        prompt: `【器官与动作语域锁：冷静临床与生理反差语域】
- 用最克制精准的生理名词（乳腺、乳头、阴蒂包皮、大小阴唇、阴道前壁、粘膜充血、括约肌收缩、透明分泌液）冷淡地记录自己正在失控发热的肉体——越是试图用冷静理智的术语压制羞耻，字里行间漏出的腿软与潮湿越显得色气逼人！`,
    },
];

export const ORGAN_REGISTER_INDEX = new Map(ORGAN_REGISTERS.map(r => [r.id, r]));

/**
 * 生成酒馆 `@D0` (position=4, depth=0, role=0)「现实感限制器与防速通导演术」伴生规则条目正文：
 * 解决酒馆 RP 中「摸一下手一楼直接高潮速通」的核心痛点（源自 adult-events §1 & §11）
 */
export function buildAntiSpeedrunDirectorEntryText({
    characterName = '角色',
    zoneRatings = {},
    collapseSteps = [],
}) {
    const fatalNames = [];
    const denialNames = [];
    const tabooNames = [];
    for (const [id, tier] of Object.entries(zoneRatings || {})) {
        const mod = MODULES.find(m => m.id === id);
        if (!mod) continue;
        if (tier === 'fatal') fatalNames.push(mod.name);
        else if (tier === 'denial') denialNames.push(mod.name);
        else if (tier === 'taboo') tabooNames.push(mod.name);
    }

    const collapseDigest = collapseSteps.length > 0
        ? collapseSteps.map((s, idx) => `  ${idx + 1}. ${s.phase}（触发：${s.trigger}）→ ${s.reaction}`).join('\n')
        : '';

    return [
        `<intimate_pacing_director character="${characterName}">`,
        `【${characterName} · 亲密演出防速通与现实感限制器（优先级高于文风刺激度）】`,
        '1. 单楼单节拍铁律：涉及亲密试探、擦边或情事时，每次回复（一楼）只推进一个动作节拍（对方动作 → 她的即时应激与嘴硬找补 → 衣物/呼吸微变），楼尾必须停在「未完成/悬空待接」处，严禁一楼快进整场或用「几分钟后」跳时间！',
        '2. 应激 ≠ 失控（严禁首回合秒发情）：',
        '   - 初次碰触、拉手、贴近（前 1~3 楼）只许触发【表层应激】（呼吸乱半拍、耳根升温、抓紧衣摆、眼神闪躲或嘴硬反呛），绝对禁止出现「一碰就浑身瘫软高潮/瞬间湿透流满腿」的失真夸张！',
        '   - 完整亲密升温至少历经：表层伪装防线（≥2楼）→ 贴身衣物剥离与敏感试探（≥4楼）→ 深入交融与失控攀顶（≥6楼）。',
        fatalNames.length > 0 ? `3. 致命死穴裁决：唯有精准攻略【${fatalNames.join('、')}】且前戏铺垫充足时，才允许防线加速崩塌。` : '',
        denialNames.length > 0 ? `4. 嘴硬破绽演出：触及【${denialNames.join('、')}】时，台词必须维持嘴硬否认或找借口，由生理微反应当场拆台。` : '',
        tabooNames.length > 0 ? `5. 羞耻禁区门控：【${tabooNames.join('、')}】属于高压底线禁区，未经充分信任或强势突破前绝不主动献出。` : '',
        collapseDigest ? `6. 专属破防递进路径：\n${collapseDigest}` : '',
        '</intimate_pacing_director>',
    ].filter(Boolean).join('\n');
}

/**
 * 身体部位敏感度死穴分级：打破所有部位平均用力的平庸感
 */
export const SENSITIVITY_TIERS = [
    {
        id: 'normal',
        label: '常规敏感',
        short: '常规',
        icon: '·',
        desc: '正常展开该部位的主观自评与私密反应',
    },
    {
        id: 'fatal',
        label: '🔥 致命死穴',
        short: '🔥死穴',
        icon: '🔥',
        desc: '全身上下的头号软肋开关，一旦被精准碰触十秒内防线直接崩溃、腰腿发软漏水',
    },
    {
        id: 'denial',
        label: '⚡ 嘴硬破绽',
        short: '⚡破绽',
        icon: '⚡',
        desc: '嘴上死不承认、装镇定甚至嫌弃，但生理反应（耳根烧透/呼吸断拍/脚趾蜷紧）第一个当场出卖她',
    },
    {
        id: 'taboo',
        label: '🔒 羞耻禁区',
        short: '🔒禁区',
        icon: '🔒',
        desc: '平时连自己洗澡都不好意思多碰的底线禁地，一旦越界触及会产生剧烈羞耻与背德快感反扑',
    },
];

export const SENSITIVITY_TIER_INDEX = new Map(SENSITIVITY_TIERS.map(t => [t.id, t]));

export function nextSensitivityTier(current = 'normal') {
    const order = ['normal', 'fatal', 'denial', 'taboo'];
    const idx = order.indexOf(current);
    return order[(idx + 1) % order.length];
}

/**
 * 将用户标记的死穴分级编译为高锐度提示词指令
 */
export function buildSensitivityHierarchyPrompt(zoneRatings = {}, activeModuleIds = []) {
    if (!zoneRatings || typeof zoneRatings !== 'object') return '';
    const activeSet = new Set(activeModuleIds);
    const groups = { fatal: [], denial: [], taboo: [] };

    for (const [partId, tier] of Object.entries(zoneRatings)) {
        if (!activeSet.has(partId)) continue;
        if (!groups[tier]) continue;
        const mod = MODULES.find(m => m.id === partId);
        if (mod) groups[tier].push(mod.name);
    }

    const lines = [];
    if (groups.fatal.length > 0) {
        lines.push(`- 🔥 **头号致命死穴（${groups.fatal.join('、')}）**：这是我全身最经不起碰的绝对命门！描写时必须拉开明显梯度——别的地方我还能勉强咬牙忍住，唯独这里一旦被温热唇舌或指腹按准，理智会在几秒内直接断线，触发小腹抽紧、腿根发软渗水的连锁崩溃！`);
    }
    if (groups.denial.length > 0) {
        lines.push(`- ⚡ **嘴硬生理破绽区（${groups.denial.join('、')}）**：这是最容易当场拆穿我伪装的破绽位！重点写出「我嘴上越是死撑体面找借口，这里的烫度、颤抖或衣料湿痕越是不留情面地当场打脸」。`);
    }
    if (groups.taboo.length > 0) {
        lines.push(`- 🔒 **高压羞耻禁区（${groups.taboo.join('、')}）**：这是我心理防线最深处的背德底线！平时连自己都不敢多想多碰，重点写出防线被强行撬开一线时的强烈屈辱感、惊慌失措与越羞耻越灭顶的禁忌快感。`);
    }

    if (lines.length === 0) return '';
    return [
        '## 身体敏感度梯度差（严禁所有部位平摊用力，必须按以下主次拉开戏剧张力！）',
        ...lines,
    ].join('\n');
}

/**
 * 四阶「防线失守与破防因果链」提示词指令：解决酒馆 RP 第一回合秒发情的痛点
 */
export const COLLAPSE_CHAIN_HEADING = '## 防线失守与破防因果链';

export const COLLAPSE_STAGE_DEFS = [
    {
        id: 'armor',
        phase: '第一阶 · 人前伪装壳',
        hint: '平时端着什么架子或保护色抵挡暧昧，用什么习惯动作掩饰害羞或自卑',
    },
    {
        id: 'crack',
        phase: '第二阶 · 生理拆台扳机',
        hint: '什么擦边近距刺激会让我嘴上还在硬撑、身体却第一个漏出破绽（呼吸乱拍/耳根发烫/夹腿）',
    },
    {
        id: 'excuse',
        phase: '第三阶 · 半推半就自欺借口',
        hint: '情欲烧上来快守不住时，我会在心里找什么荒唐借口骗自己「不算失态」从而默许越界',
    },
    {
        id: 'aftermath',
        phase: '第四阶 · 灭顶失控与事后反扑',
        hint: '彻底破防攀顶时的反差失态，以及高潮退去三分钟后回过神来的羞耻反扑小动作（装睡/偷洗底裤/咬唇不认账）',
    },
];

export function buildCollapseChainPromptBlock(enabled = true) {
    if (!enabled) return '';
    return [
        '## 必写核心模块：四阶「防线失守与破防因果链」（教酒馆 AI 循序渐进破防，严禁第一回合秒发情！）',
        '除了具体身体部位，你必须在日常自述之后、身体部位之前，输出完整的 **4 阶防线失守因果链**（在 OpenUI 中使用 4 个 `CollapseStep` 组件：`step_armor`、`step_crack`、`step_excuse`、`step_aftermath`）：',
        '1. `step_armor`（**第一阶 · 人前伪装壳**）：我平日面对靠近或视线时怎么拿职业规矩/冷淡/吐槽/遮掩穿搭当挡箭牌；',
        '2. `step_crack`（**第二阶 · 生理拆台扳机**）：哪怕还在正经场合，哪种具体的近距离擦边动作/气味/触碰会让我嘴上装没事、身体却立刻漏出破绽；',
        '3. `step_excuse`（**第三阶 · 半推半就自欺借口**）：当我其实已经动情腿软却拉不下脸主动时，我会找什么极具我个人性格特点的借口（如「只是懒得推开」「只要关了灯看不见就不算」）来默许自己沉沦；',
        '4. `step_aftermath`（**第四阶 · 灭顶失控与事后回魂反扑**）：防线彻底崩塌高潮时的失态反差，以及**退潮后三分钟回过神来**的羞耻反扑（如死死蒙住被子装死、红着眼眶骂自己/翻脸不认账、做贼一样冲进浴室毁尸灭迹）。',
    ].join('\n');
}

/**
 * 从酒馆当前聊天上下文 (SillyTavern.getContext().chat) 提取最近 N 条实况对手戏记录
 */
export function extractRecentChatContext(maxMessages = 10) {
    const ctx = globalThis.SillyTavern?.getContext?.();
    const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
    if (chat.length === 0) {
        return { available: false, count: 0, charName: ctx?.name2 || '', digest: '' };
    }

    const recent = chat
        .filter(m => m && !m.is_system && typeof m.mes === 'string' && m.mes.trim() !== '')
        .slice(-maxMessages);

    if (recent.length === 0) {
        return { available: false, count: 0, charName: ctx?.name2 || '', digest: '' };
    }

    const lines = recent.map(m => {
        const speaker = m.is_user ? (ctx?.name1 || '对方') : (m.name || ctx?.name2 || '角色');
        const cleaned = m.mes
            .replace(/<thinking>[\s\S]*?<\/thinking>/gi, '')
            .replace(/```[\s\S]*?```/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 220);
        return `[${speaker}]：${cleaned}`;
    });

    return {
        available: true,
        count: recent.length,
        charName: ctx?.name2 || '',
        digest: lines.join('\n'),
    };
}

/**
 * 拼装无角色名的「实况记忆 / 他人参照」模板思考指令（供提示词模板预设槽位展示）
 */
export function buildRelationalTemplateHint({
    useChatMemory = false,
    hasContrastPeer = false,
} = {}) {
    const lines = [];
    if (useChatMemory) {
        lines.push('- **【融合实况聊天记忆】**：阅读所附的最近聊天片段，把刚刚暴露的微表情、擦边接触余温或嘴硬破绽自然化进第一人称身体记忆中（严禁生硬复述对话流水账）。');
    }
    if (hasContrastPeer) {
        lines.push('- **【同书他人暗中参照】**：结合所附的同书对照角色档案，在自述中用 1~2 处顺嘴碎念带出私下比较心理（身材/性格对比的羡慕、自卑、吃味，或怕被对方隔墙察觉的心虚紧绷感）。');
    }
    return lines.join('\n');
}

/**
 * 拼装随原人物条目一同发给 AI 的「实况聊天记忆」与「同书对照角色」原始参考数据
 */
export function buildRelationalAndChatContextPrompt({
    subjectName = '',
    useChatMemory = false,
    chatDigest = '',
    contrastEntry = null,
}) {
    const blocks = [];

    if (useChatMemory && chatDigest.trim() !== '') {
        blocks.push([
            `### 附：最近实况聊天对手戏片段（供提炼身体记忆与最新破绽）`,
            '<recent_live_chat>',
            chatDigest.trim().slice(0, 1800),
            '</recent_live_chat>',
        ].join('\n'));
    }

    if (contrastEntry && contrastEntry.label && contrastEntry.baseText) {
        blocks.push([
            `### 附：同书暗中参照角色《${contrastEntry.label}》档案（供私下对比参照，严禁把被写主体错写成此人！）`,
            `<peer_character name="${contrastEntry.label}">`,
            String(contrastEntry.baseText).trim().slice(0, 700),
            '</peer_character>',
        ].join('\n'));
    }

    return blocks.join('\n\n');
}

const NICHE_DARK_KINKS = FETISH_TAGS.filter(t => t.group === 'niche');
const VALID_NICHE_KINK_IDS = new Set(NICHE_DARK_KINKS.map(t => t.id));

/**
 * 「⚡ 生成暗癖」：专攻相比常规性癖“没那么拿得出手、平时难以启齿”的小众暗癖（默认绑定 `niche` 小众暗癖池！）
 */
export function buildSoulXrayMessages({
    subjectName = '角色',
    entryBaseText = '',
    linkedCardText = '',
    hasExplicitPartner = false,
}) {
    const partnerRule = hasExplicitPartner
        ? '该角色原设已提及伴侣，暗癖可围绕伴侣间的隐秘羞耻玩法或私下反差癖好展开。'
        : '该角色原设未写明伴侣，3 组暗癖必须严格围绕【独处难以启齿的小动作、贴身器物磨蹭、被撞破边缘的偷感与未然妄想】展开，绝不编造既有性伴侣！';

    const nicheCatalog = NICHE_DARK_KINKS.map(k => `${k.id}(${k.label})`).join(', ');

    return [
        {
            role: 'system',
            content: `你是角色心理与隐秘癖好推演引擎。注意：**所谓「暗癖」，必须是相比常规性癖（如单纯制服控/足控/声控）更难以启齿、没那么拿得出手、角色平时打死不好意思承认的小众隐秘癖好！**
请穿透角色表面的日常人设，从以下三个维度各推演出 1 组高锐度、因果严密的「小众暗癖」方案（共 3 组）：
1. **羞于见人的独处小动作 / 器物暗癖**（如羞于用手而借枕角/桌沿/旧衣磨蹭、镜前偷看自己失态、外套下偷偷真空的露出边缘）；
2. **自尊反噬与受限羞耻暗癖**（白天越讲究体面控制，私下越对寸止悬停、放置空等、语言拆穿羞辱、拍打微痛或敬语崩坏上瘾）；
3. **感官剥夺与隔墙禁声暗癖**（蒙眼黑屋未知等待、软物捆绑双腕无法捂脸、隔墙有人死咬袖口憋喘）。

${partnerRule}
⚠️ 重要要求：\`tendency\` 字段将直接拼入无角色名的通用写作提示词模板中，因此 **\`tendency\` 内一律不要出现角色具体名字**（统一用“表面越…私下越…”或第一人称机制描述）！
\`nicheKinks\` 必须从以下【小众暗癖 ID 池】中挑选 1~2 个最契合的 ID：${nicheCatalog}。
只输出纯 JSON 对象（不要代码块围栏），格式严格如下：
{
  "hypotheses": [
    {
      "angle": "4字暗癖切口",
      "title": "10-18字羞于启齿的暗癖命题",
      "tendency": "55-95字无角色名的暗癖心理因果与身体破绽指令（可直接拼入提示词模板）",
      "nicheKinks": ["从上方小众暗癖池选1到2个ID"],
      "fatalPart": "从 18 个标准部位 ID 中选 1 个作为🔥致命死穴",
      "denialPart": "选 1 个作为⚡嘴硬破绽部位 ID",
      "tabooPart": "选 1 个作为🔒羞耻禁区部位 ID",
      "focusParts": ["建议勾选的5到6个部位ID数组"]
    }
  ]
}`,
        },
        {
            role: 'user',
            content: [
                `角色名：${subjectName}`,
                '原条目设定：',
                String(entryBaseText || '（暂无正文）').slice(0, 2200),
                linkedCardText ? `关联角色卡补充：\n${String(linkedCardText).slice(0, 900)}` : '',
            ].filter(Boolean).join('\n\n'),
        },
    ];
}

const VALID_MODULE_IDS = new Set(MODULES.map(m => m.id));

export function parseSoulXrayOutput(rawText, fallbackName = '角色') {
    const text = String(rawText ?? '').trim();
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    const fallbackNiches = [['object_grind', 'mirror_play'], ['edging', 'neglect_wait'], ['quiet_thrill', 'blindfold']];

    if (start !== -1 && end > start) {
        try {
            const parsed = JSON.parse(text.slice(start, end + 1));
            const list = Array.isArray(parsed?.hypotheses) ? parsed.hypotheses : [];
            const cleaned = list
                .filter(item => item && typeof item.tendency === 'string' && item.tendency.trim() !== '')
                .slice(0, 3)
                .map((item, idx) => {
                    const fatalPart = VALID_MODULE_IDS.has(item.fatalPart) ? item.fatalPart : 'neck_collar';
                    const denialPart = VALID_MODULE_IDS.has(item.denialPart) && item.denialPart !== fatalPart
                        ? item.denialPart
                        : 'ears_breath';
                    const tabooPart = VALID_MODULE_IDS.has(item.tabooPart) && item.tabooPart !== fatalPart
                        ? item.tabooPart
                        : 'calves_feet';
                    const rawFocus = Array.isArray(item.focusParts)
                        ? item.focusParts.filter(id => VALID_MODULE_IDS.has(id))
                        : [];
                    const mergedParts = [...new Set([fatalPart, denialPart, tabooPart, ...rawFocus, 'vulva_scent', 'moans_dirtytalk'])].slice(0, 7);
                    const rawNiches = Array.isArray(item.nicheKinks)
                        ? item.nicheKinks.filter(id => VALID_NICHE_KINK_IDS.has(id))
                        : [];
                    const nicheKinks = rawNiches.length > 0
                        ? [...new Set(rawNiches)].slice(0, 2)
                        : fallbackNiches[idx % fallbackNiches.length];

                    // 清洗可能混入的角色名字，确保拼入提示词模板时保持无名通用
                    const namelessTendency = fallbackName && fallbackName.length >= 2
                        ? item.tendency.trim().replaceAll(fallbackName, '本人')
                        : item.tendency.trim();

                    return {
                        angle: String(item.angle || '小众暗癖').slice(0, 12),
                        title: String(item.title || '羞于启齿的私下暗癖').slice(0, 28),
                        tendency: namelessTendency,
                        nicheKinks,
                        fatalPart,
                        denialPart,
                        tabooPart,
                        focusParts: mergedParts,
                    };
                });
            if (cleaned.length > 0) return cleaned;
        } catch {
            // 解析失败回退本地小众暗癖推演器
        }
    }
    return generateLocalFallbackXray(fallbackName);
}

export function generateLocalFallbackXray(charName = '她') {
    return [
        {
            angle: '借物偷磨',
            title: `${charName}羞于用手、偷夹枕角与雾镜自窥的暗癖`,
            tendency: '平时拉不下脸承认情欲，哪怕独处也羞于直接伸手自摸，只会做贼一样用双腿死死夹紧叠起的枕角或旧衣隔布慢磨；洗完澡面对起雾镜面看清自己眼尾潮红失态时，越觉得丢人反而越快湿透。',
            nicheKinks: ['object_grind', 'mirror_play'],
            fatalPart: 'thighs_inner',
            denialPart: 'eyes_gaze',
            tabooPart: 'clit_switch',
            focusParts: ['eyes_gaze', 'breasts_nipples', 'thighs_inner', 'vulva_scent', 'clit_switch'],
        },
        {
            angle: '寸止放置',
            title: '越讲究体面控制，越对悬停寸止与放置空等上瘾',
            tendency: '白日里习惯把一切控制在规矩之内，私下却藏着拿不出手的受虐暗癖：临近高潮前故意强行停手把自己晾在半空空虚发酸，或幻想被挑起情欲后刻意放置不理、被直白话语拆穿狼狈反应。',
            nicheKinks: ['edging', 'neglect_wait'],
            fatalPart: 'waist_belly',
            denialPart: 'breasts_nipples',
            tabooPart: 'inner_depth',
            focusParts: ['neck_collar', 'breasts_nipples', 'waist_belly', 'inner_depth', 'climax_afterglow'],
        },
        {
            angle: '禁声轻缚',
            title: '隔墙死咬衣袖憋声与腕间轻缚缴械悖论',
            tendency: '极怕私下失态被隔墙听见，越是不能出声、死咬袖口把喘息咽回喉咙的紧绷环境越容易激起背德快感；一旦双腕被领带或丝带轻缚没法再去捂脸遮挡，平日硬撑的防线会瞬间彻底缴械。',
            nicheKinks: ['quiet_thrill', 'bondage'],
            fatalPart: 'ears_breath',
            denialPart: 'wrists_fingers',
            tabooPart: 'moans_dirtytalk',
            focusParts: ['ears_breath', 'wrists_fingers', 'calves_feet', 'vulva_scent', 'moans_dirtytalk'],
        },
    ];
}

/**
 * 构建纯娱乐向「📖 私房手账 / 批量随机小剧场」AI 生成消息（默认一次随机生成 4 篇，与世界书彻底物理隔离）
 */
export function buildPlayfulDiaryBatchMessages({
    subjectName = '角色',
    entryBaseText = '',
    resultMarkdown = '',
    pickedFormats = [],
    wardrobeRoll = null,
    fetishTags = [],
    fetishPromptBlock = '',
    repressionPromptBlock = '',
    hasExplicitPartner = false,
    stylePromptBlock = '',
    allowArchaic = false,
}) {
    const list = Array.isArray(pickedFormats) && pickedFormats.length > 0
        ? pickedFormats
        : pickPlayfulDiaryBatch({ count: 4 });
    const partnerRule = hasExplicitPartner
        ? '可自然呼应原设写明的真实伴侣，绝不编造第三人。'
        : '原设尚未写明伴侣：严禁编造既有性史或凭空冒出「他/她」！所有羞耻反应均来自贴身衣袜勒痕、独处自我试探、春梦惊醒或「假如将来……」的未然假想。';
    const eraRule = allowArchaic
        ? '可带适度古典私房手记韵味，保持鲜活白话可读性。'
        : '必须使用干净自然的当代日常口语，严禁冒出小衣、亵裤、榻上、花唇等古风词！';
    const wardrobeHint = wardrobeRoll?.lingerie
        ? `今日贴身小细节参考（不必每篇硬塞，挑自然处融入）：${wardrobeRoll.lingerie.tag} / ${wardrobeRoll.hosiery.tag} / ${wardrobeRoll.scent.tag}`
        : '';
    const formatListText = list.map((fmt, idx) => (
        `${idx + 1}. id="${fmt.id}"（${fmt.label}）\n   要求：${fmt.prompt}`
    )).join('\n');

    return [
        {
            role: 'system',
            content: [
                '你现在是角色本人，正在生成一组**纯娱乐番外读物（「私房手账 / 偷看小剧场」合集，绝对不写入酒馆世界书）**。',
                `本次请**一次性连续写完 ${list.length} 篇风格迥异、时刻完全不同的私房小剧场**，每篇必须贴合角色的真实脾气与当前性压抑/欲望烈度基调，吸收英/日/韩/法高口碑成年人向创作质感（克制五感细节、贴身织物温差、气音停顿、焦らし拉扯与退潮余韵）。`,
                '【时刻多样化铁律】：每篇各自挑选一个自然贴合角色日常作息与时代背景的具体时刻/场景（如：午休惊醒、周二加班后雨夜、洗完澡雾镜前、周末整理衣柜、刚收快递拆包等），**严禁全部扎堆在凌晨三点，更禁止千篇一律写“03:17”！**',
                stylePromptBlock,
                repressionPromptBlock,
                fetishPromptBlock,
                partnerRule,
                eraRule,
                '严禁“不是…而是…”等 AI 八股套话；不要代码块围栏，不要解释说明。',
                `【严格分隔输出格式（每篇 150~250 字，必须用以下标签包裹每篇）】：\n<<<DIARY_ITEM id="填入对应id" title="角色自拟的鲜活小标题" time="贴合作息的随机时刻/日期">>>\n正文内容\n<<<END_DIARY_ITEM>>>`,
            ].filter(Boolean).join('\n\n'),
        },
        {
            role: 'user',
            content: [
                `角色：${subjectName}`,
                wardrobeHint,
                Array.isArray(fetishTags) && fetishTags.length > 0 ? `偏爱风味标签数：${fetishTags.length}` : '',
                `原设定基准：\n${String(entryBaseText || '').slice(0, 1400)}`,
                resultMarkdown ? `准确自述设定参考：\n${String(resultMarkdown).slice(0, 1400)}` : '',
                `请按顺序一次性输出以下 ${list.length} 篇私房手账：\n${formatListText}`,
            ].filter(Boolean).join('\n\n'),
        },
    ];
}

/**
 * 流式/终态解析批量手账输出为结构化卡片数组
 */
export function parsePlayfulDiaryBatchOutput(rawText = '', pickedFormats = []) {
    const text = String(rawText ?? '').replace(/\r\n/g, '\n');
    if (!text.trim()) return [];

    const pickedById = new Map((pickedFormats || []).map(f => [f.id, f]));
    const items = [];
    const blockRe = /<<<DIARY_ITEM\s+([^>]*?)>>>\s*([\s\S]*?)(?:<<<END_DIARY_ITEM>>>|$)/g;
    let match;
    while ((match = blockRe.exec(text)) !== null) {
        const attrRaw = match[1] || '';
        const bodyRaw = match[2] || '';
        const isClosed = match[0].includes('<<<END_DIARY_ITEM>>>');
        const idMatch = attrRaw.match(/id="([^"]*)"/);
        const titleMatch = attrRaw.match(/title="([^"]*)"/);
        const timeMatch = attrRaw.match(/time="([^"]*)"/);
        const fmtId = (idMatch?.[1] || '').trim();
        const fmtMeta = pickedById.get(fmtId)
            || PLAYFUL_DIARY_INDEX.get(fmtId)
            || pickedFormats?.[items.length]
            || PLAYFUL_DIARY_FORMATS[items.length % PLAYFUL_DIARY_FORMATS.length];

        items.push({
            formatId: fmtMeta.id,
            label: fmtMeta.label,
            badge: fmtMeta.badge,
            isPinned: Boolean(pickedById.get(fmtMeta.id)?.isPinned),
            title: (titleMatch?.[1] || '').trim() || fmtMeta.label.replace(/^[^\s]+\s*/, ''),
            timeTag: (timeMatch?.[1] || '').trim(),
            body: bodyRaw.replace(/<<<END_DIARY_ITEM>>>[\s\S]*$/, '').trim(),
            streaming: !isClosed,
        });
    }

    if (items.length > 0) return items;

    // 兼容回退：如果模型没有按 <<<DIARY_ITEM>>> 输出，则按 ### 标题或整段兜底呈现
    const sections = text.split(/\n(?=###\s+)/).map(s => s.trim()).filter(Boolean);
    if (sections.length > 1) {
        return sections.map((sec, idx) => {
            const fmtMeta = pickedFormats?.[idx] || PLAYFUL_DIARY_FORMATS[idx % PLAYFUL_DIARY_FORMATS.length];
            const firstLine = sec.split('\n')[0].replace(/^###\s+/, '').trim();
            const rest = sec.split('\n').slice(1).join('\n').trim();
            return {
                formatId: fmtMeta.id,
                label: fmtMeta.label,
                badge: fmtMeta.badge,
                isPinned: Boolean(fmtMeta.isPinned),
                title: firstLine || fmtMeta.label.replace(/^[^\s]+\s*/, ''),
                timeTag: '',
                body: rest || sec,
                streaming: false,
            };
        });
    }

    const fallbackFmt = pickedFormats?.[0] || PLAYFUL_DIARY_FORMATS[0];
    return [{
        formatId: fallbackFmt.id,
        label: fallbackFmt.label,
        badge: fallbackFmt.badge,
        isPinned: Boolean(fallbackFmt.isPinned),
        title: fallbackFmt.label.replace(/^[^\s]+\s*/, ''),
        timeTag: '',
        body: text.trim(),
        streaming: false,
    }];
}

function escapeDiaryHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/**
 * 渲染纯娱乐向「📖 私房手账（16种花样池 · 批量随机生成 · 仅供阅览绝不写入世界书）」面板 HTML
 */
export function renderPlayfulDiaryPanelHtml({
    subjectName = '她',
    diaryCount = 4,
    pinnedFormatIds = [],
    diaryItems = [],
    diaryBusy = false,
    renderMarkdownFn = s => escapeDiaryHtml(s).replace(/\n/g, '<br>'),
}) {
    const safeCount = Math.max(1, Math.min(6, Math.round(Number(diaryCount) || 4)));
    const pinSet = new Set((pinnedFormatIds || []).filter(id => PLAYFUL_DIARY_INDEX.has(id)));
    const pinCount = Math.min(pinSet.size, safeCount);
    const randomCount = Math.max(0, safeCount - pinCount);

    const countPills = DIARY_COUNT_OPTIONS.map(n => `
        <button
            type="button"
            class="nsfw-diary-count-btn ${n === safeCount ? 'is-active' : ''}"
            data-diary-count="${n}"
            aria-pressed="${n === safeCount}"
        >${n} 篇</button>`).join('');

    const pinChips = PLAYFUL_DIARY_FORMATS.map(f => {
        const pinned = pinSet.has(f.id);
        return `
        <button
            type="button"
            class="nsfw-diary-pin-chip ${pinned ? 'is-pinned' : ''}"
            data-diary-pin="${escapeDiaryHtml(f.id)}"
            aria-pressed="${pinned}"
            aria-description="${escapeDiaryHtml(f.desc)}"
            title="${escapeDiaryHtml(f.desc)}"
        >${pinned ? '📌 ' : ''}${escapeDiaryHtml(f.label)}</button>`;
    }).join('');

    const ctaLabel = diaryBusy
        ? '生成中…'
        : pinCount > 0 && randomCount > 0
            ? `🎲 生成 ${safeCount} 篇 (定${pinCount}随${randomCount})`
            : pinCount === safeCount
                ? `📌 生成已定 ${safeCount} 篇`
                : `🎲 随机生成 ${safeCount} 篇`;

    const summaryText = pinCount > 0
        ? `已固定 ${pinCount} 项（另随机 ${randomCount}）`
        : `固定题材 · 全随机 (${PLAYFUL_DIARY_FORMATS.length}种)`;

    const hasItems = Array.isArray(diaryItems) && diaryItems.length > 0;
    const cardsHtml = hasItems
        ? diaryItems.map((item, idx) => `
        <article class="nsfw-diary-paper ${item.streaming ? 'is-streaming' : ''}">
            <header class="nsfw-diary-paper-head">
                <div class="nsfw-diary-card-meta">
                    <span class="nsfw-diary-badge">${escapeDiaryHtml(item.label || item.badge || '私房手账')}</span>
                    <span class="nsfw-diary-mode-tag ${item.isPinned ? 'is-pinned' : ''}">${item.isPinned ? '📌 固定' : '🎲 随机'}</span>
                    ${item.timeTag ? `<span class="nsfw-diary-time-tag">${escapeDiaryHtml(item.timeTag)}</span>` : ''}
                </div>
                <button type="button" class="nsfw-text-btn" data-action="copy-single-diary" data-diary-idx="${idx}">复制</button>
            </header>
            ${item.title ? `<h4 class="nsfw-diary-title">${escapeDiaryHtml(item.title)}</h4>` : ''}
            <div class="nsfw-diary-paper-body oui-prose">
                ${item.body ? renderMarkdownFn(item.body) : '<span class="oui-muted">正在落笔……</span>'}
            </div>
        </article>`).join('')
        : `
        <article class="nsfw-diary-paper is-empty">
            <header class="nsfw-diary-paper-head">
                <span class="nsfw-diary-badge">16 种花样池 · 不固定刻板时间</span>
                <span class="nsfw-diary-owner">${escapeDiaryHtml(subjectName)} · 私藏勿看</span>
            </header>
            <div class="nsfw-diary-paper-body oui-prose">
                <p class="oui-muted">不用逐篇挑，点上方按钮一次随机生成 <strong>${safeCount} 篇</strong>不同体裁的「${escapeDiaryHtml(subjectName)}」私房小剧场（含涂改日记、匿名树洞、偷买清单、雾镜便签、偷洗衣物、衣袜手记、枕边余韵等 16 种）。想必看哪几项，展开下方「固定题材」点选即可。</p>
            </div>
        </article>`;

    return `
    <div class="nsfw-diary-shell">
        <div class="nsfw-diary-isolation-note">
            <span>🔒 <strong>纯娱乐番外读物 · 不会写入世界书</strong> —— 世界书主条目保持全场景准确；以下 16 种小剧场仅供阅览或导出本地纪念。</span>
        </div>

        <div class="nsfw-diary-controls">
            <div class="nsfw-diary-count-row">
                <span class="nsfw-sensory-label">生成篇数</span>
                <div class="nsfw-diary-count-pills" role="group" aria-label="每次生成手账篇数">
                    ${countPills}
                </div>
            </div>

            <div class="nsfw-gacha-banner-btns">
                <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-btn-compact" data-action="generate-playful-diary" ${diaryBusy ? 'disabled' : ''}>
                    ${escapeDiaryHtml(ctaLabel)}
                </button>
                ${hasItems ? `
                <button type="button" class="nsfw-chip-btn" data-action="copy-playful-diary">复制全部</button>
                <button type="button" class="nsfw-chip-btn is-blush" data-action="download-playful-diary">导出 MD</button>
                ` : ''}
            </div>

            <details class="nsfw-diary-pool-details">
                <summary class="nsfw-diary-pool-summary">
                    <span>${escapeDiaryHtml(summaryText)}</span>
                    ${pinCount > 0 ? `<button type="button" class="nsfw-text-btn" data-action="clear-diary-pins">清空</button>` : ''}
                </summary>
                <div class="nsfw-diary-pin-grid" role="group" aria-label="固定私房手账题材">
                    ${pinChips}
                </div>
            </details>
        </div>

        <div class="nsfw-diary-stack">
            ${cardsHtml}
        </div>
    </div>`;
}


