/**
 * v3.0 反套路叙事核心引擎：
 * 1. 六种「不可靠自白叙事透镜」(Narrative Confession Lenses) —— 打破老实巴交的百科式第一人称招供，引入嘴硬划掉真话 (~~...~~)、凌晨三点春梦余温备忘、被戳穿破防招供、身体死穴黑匣子、未寄出假想投射；
 * 2. 敏感度死穴分级矩阵 (Sensitivity Hierarchy Tiers) —— 拒绝 18 个部位平摊用力，区分「🔥致命死穴 / ⚡嘴硬破绽 / 🔒羞耻禁区」；
 * 3. 四阶「防线失守与破防因果链」(4-Stage Defense Collapse Chain) —— 解决酒馆 RP 第一回合碰一下手就秒发情崩人设的顽疾；
 * 4. 「AI 灵魂X光暗癖推演器」+「实况聊天记忆萃取」+「同书双角色暗涌对比视角」。
 */

import { MODULES } from './modules.js';

/**
 * 世界书常态准确性护栏（严防小剧场时间点、删除线符号与第二人称“你”污染酒馆世界书！）
 */
export const WORLDBOOK_ACCURACY_GUARDRAIL = `【世界书全场景准确性铁律（严禁小剧场外壳与符号污染！）】
- 本篇自述将直接存入酒馆（SillyTavern）世界书，在白天/深夜、初识/熟稔等**任何剧情场景**下都可能被触发读取：
  1. **必须是常态化、全时间线通用的准确设定**：用我（「我」）一贯的真实脾气与主观好恶（自卑嫌弃、保守嘴硬、骄傲护短或坦荡直球）准确交代我的身体特征、日常穿戴质感、敏感死穴与「怎么碰我 → 触发怎样的生理反应与嘴硬表现」的常态规律；**绝对禁止锁死在“此刻是凌晨三点我刚醒来底裤正湿着”“你现在把我逼到墙角了”等单一时间点小剧场**！
  2. **绝对禁止特殊排版污染**：世界书正文中**严禁使用 Markdown 删除线 \`~~...~~\`** 搞划掉吐槽（嘴硬与生理拆台请直接用正常的自然语言写清楚），杜绝模型在正常聊天正文里模仿乱飙删除线！
  3. **绝对禁止第二人称书信喊话**：世界书里严禁对着「你」写信或对话，避免模型在提示词中产生指代错乱。`;

/**
 * 4 款纯娱乐阅览向「📖 私房手账 / 偷看日记」体裁：
 * 物理隔离于世界书写入流程之外——仅供玩家偷看、把玩或导出本地纪念小读物，绝不写入世界书！
 */
export const PLAYFUL_DIARY_FORMATS = [
    {
        id: 'denial_diary',
        label: '📝 嘴硬涂改日记',
        badge: '带锁笔记本 · 涂改漏嘴页',
        desc: '一边一本正经找借口洗白自己，一边不小心写漏嘴又慌张拿笔划掉（~~...~~）的私密日记。',
        prompt: `你现在是角色本人，正在自己带锁的私密日记本上写一页**绝对不给外人看的深夜私房日记**（纯娱乐番外读物，不进世界书）。
- 我死要面子又羞耻心重，一边试图用「只是衣服布料太糙」「只是屋里太闷」给自己找借口洗白，一边频繁写漏嘴，然后慌张用 Markdown 删除线 \`~~被划掉的漏嘴真心话~~\` 涂掉！
- 全篇穿插 **4~6 处 \`~~划掉的羞耻生理实话~~\`**，后面紧跟欲盖弥彰的嘴硬找补（如：「今天画室空调坏了才出汗的，~~才不是因为午休梦见被人吻锁骨直接把棉质底裤湿透了~~……总之明天绝不穿那条裙子了！」），把活人反差感和色气拉满！`,
    },
    {
        id: 'insomnia_memo',
        label: '🌙 凌晨3:17春梦备忘',
        badge: '手机私密备忘录 · 03:17',
        desc: '刚从荒唐春梦或偷偷排解里湿透惊醒的凌晨三点，呼吸未平、抓过手机语无伦次记下的余温备忘。',
        prompt: `你现在是角色本人，时间锁死在**凌晨 03:17**——刚刚从一场荒唐过火的春梦（或熬不住躲在被窝偷偷排解的高潮余韵）里惊醒不到三分钟，抓过手机在加密备忘录里胡乱记下这一页（纯娱乐番外读物）。
- 用此时此刻尚未退潮的潮热呼吸、发软发颤的腰腿、湿黏贴在皮肤上的底裤与「完了天亮还要装作若无其事见人」的羞耻懊恼，写出极具临场余温感的私密碎片记录！`,
    },
    {
        id: 'unsent_letter',
        label: '✉️ 抽屉底未寄出私信',
        badge: '锁在抽屉最底层的废稿信',
        desc: '深夜独处对着不敢点破的“你”写下的羞耻幻想与身体坦白，写完羞得团起来锁进抽屉底。',
        prompt: `你现在是角色本人，深夜锁好门后对着心里那个不敢点破的「你」（若原设无伴侣则为春梦假想中的心上人；若有伴侣则直指伴侣），写下一封**永远不敢寄出去、写完立刻锁进抽屉最底层的私密信**（纯娱乐番外读物）。
- 允许带着羞怯、试探或幽怨直接称呼「你」，坦白那些白天当面打死也不肯承认的身体软肋、偷穿衣袜的小心思与渴望被怎么欺负的滚烫念头。`,
    },
    {
        id: 'secret_checkup',
        label: '🗂️ 私房身体自检小档案',
        badge: '个人秘密观察手卡',
        desc: '背着所有人偷偷记录自己最近内衣勒痕、排卵期敏感度变化与独处失控次数的私密观察手账。',
        prompt: `你现在是角色本人，背着所有人偷偷在本子上做一页**「个人身体敏感度与失控记录小档案」**（纯娱乐番外读物）。
- 用我自己的性格口吻（自卑吐槽、严肃记账又破功害臊、或得意点评），分段记录【近期贴身衣袜勒痕与麻烦部位】、【最扛不住的致命死穴实测】与【本月春梦/独处没忍住的丢人次数与检讨】，既像私房小档案又充满活人羞耻感！`,
    },
];

export const PLAYFUL_DIARY_INDEX = new Map(PLAYFUL_DIARY_FORMATS.map(d => [d.id, d]));

/**
 * 4 套「直白器官与情色语域锁」（提炼自酒馆写卡工程 adult-events §7）：
 * 彻底消灭“那里/下面/私处/分身/花径”式含糊萎缩代称，且防止同一篇里医学词、日系黄油词、市井粗口随机乱窜
 */
export const ORGAN_REGISTERS = [
    {
        id: 'natural_colloquial',
        label: '现代自然直白（默认）',
        short: '自然直白',
        desc: '贴合角色教养的当代直白口语（胸、乳头、乳晕、大腿根、阴蒂、阴唇、小穴、内壁、爱液/水），零含糊代称、零古风串味。',
        prompt: `【器官与动作语域锁：现代自然直白口语】
- 器官、体液与动作点名直说（胸、乳肉、乳头、乳晕、锁骨窝、大腿根、阴蒂、阴唇、小穴、穴口、内壁、后穴、爱液/水），禁止用「那里、下面、私密处、禁地、分身」含糊绕弯，也禁止混入妇科报告词或古风艳词。`,
    },
    {
        id: 'jp_acg_eroge',
        label: '日系黄油 / Eroge 官能语域',
        short: '日系Eroge',
        desc: '纯正二次元/Galgame/日系同人色情语域（蜜穴、膣内、膣壁、子宫口、阴核、爱液、潮吹、绝顶、雌穴），镜头特写感极强。',
        prompt: `【器官与动作语域锁：日系 ACG / Eroge 官能语域】
- 统一采用地道日系色情中文借词体系（乳首、蜜穴、雌穴、膣口、膣内、膣壁褶皱、子宫口、阴核、爱液、淫丝、绝顶、潮吹、余韵痉挛），保持整篇语域高度纯粹统一，打出强烈的日系 CG 特写与湿润粘膜感！`,
    },
    {
        id: 'raw_vulgar',
        label: '民间粗野直白（高冲击糙话）',
        short: '粗野直球',
        desc: '去一切文雅遮羞布的市井糙话（奶子、奶头、逼、骚逼、嫩肉、骚水、屁眼），适合放浪直球或极度羞耻的反差破防自骂。',
        prompt: `【器官与动作语域锁：民间粗野直球语域（宁糙勿雅）】
- 撕掉一切文雅修饰，直接采用最具肉体冲击力的直白俗语（奶子、奶头、大屁股、逼、嫩逼、逼口、肉缝、骚水、淫水、屁眼）；哪怕角色平时再端庄，私下崩溃自骂或失控招供时吐出的直白粗口反而形成致命反差！`,
    },
    {
        id: 'clinical_cold',
        label: '冷静临床 / 解剖去羞耻语域',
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
 * 拼装「实况聊天记忆」与「同书双角色暗涌对比」附加上下文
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
            '## 实况聊天对手戏记忆注入（把刚刚发生的暧昧与生理破绽融进自述！）',
            `以下是「${subjectName}」最近在酒馆聊天中真实发生过的对手戏片段。请从中提炼她最新暴露的微表情、嘴硬破绽、擦边接触后的身体余温或未消退的羞耻在意感，自然揉进她的第一人称自述中（严禁生硬复述聊天流水账，要化成她自己事后的懊恼回味或身体记忆）：`,
            '<recent_live_chat>',
            chatDigest.trim().slice(0, 1800),
            '</recent_live_chat>',
        ].join('\n'));
    }

    if (contrastEntry && contrastEntry.label && contrastEntry.baseText) {
        blocks.push([
            `## 同书他人暗中参照与私密对比视角（对照角色：《${contrastEntry.label}》）`,
            `同一本世界书中还存在另一位角色「${contrastEntry.label}」。请在日常自述或身体部位评价中，用 1-2 处极其自然的顺嘴碎念带出我对「${contrastEntry.label}」的主观私下参照——例如：`,
            '- 暗自拿自己的身材/胸臀/成熟度或坦率程度跟对方做比较（羡慕、自卑、吃味、嫌弃或前辈架子）；',
            '- 或是同处一屋/同院/同队时，夜里独处做春梦或偷偷排解时生怕被「' + contrastEntry.label + '」隔墙察觉的心虚与紧绷感！',
            `<peer_character name="${contrastEntry.label}">`,
            String(contrastEntry.baseText).trim().slice(0, 700),
            '</peer_character>',
        ].join('\n'));
    }

    return blocks.join('\n\n');
}

/**
 * 「⚡ AI 灵魂X光暗癖推演器」：拒绝俗套标签，从角色职业惯性、自卑伤口与控制悖论推演 3 组高锐度反直觉倾向（严格产出适合世界书常态设定的准确因果）
 */
export function buildSoulXrayMessages({
    subjectName = '角色',
    entryBaseText = '',
    linkedCardText = '',
    hasExplicitPartner = false,
}) {
    const partnerRule = hasExplicitPartner
        ? '该角色原设已提及伴侣，推演可围绕伴侣间的隐秘权力反转或私下癖好展开。'
        : '该角色原设未写明伴侣，3 组推演必须严格围绕【独处贴身衣物癖好、职业/日常反噬、自我试探与春梦假想】展开，绝不编造既有性伴侣！';

    return [
        {
            role: 'system',
            content: `你是顶尖角色心理与情色张力架构师「灵魂X光机」。请穿透角色表面的日常人设，从以下三个反直觉维度各推演出 1 组极具锐度、因果严密、准确适合写入世界书常态设定的私密倾向方案（共 3 组）：
1. **职业/日常惯性反噬**（白天最引以为傲的专业习惯、制服束缚或洁癖规矩，在私下如何反过来成为催情扳机）；
2. **自卑/创伤软肋转化**（她最想遮掩、最不自信的一处身体特征或性格怯懦，如何恰恰成为一碰就溃堤的致命敏感源）；
3. **失控边界与感官悖论**（越怕隔墙有耳/越讲究体面控制，越对某种特定感官刺激如蒙眼、衣袜半褪束缚、咬唇憋声毫无抵抗力）。

${partnerRule}
全部使用干净现代自然白话。只输出纯 JSON 对象（不要代码块围栏），格式严格如下：
{
  "hypotheses": [
    {
      "angle": "4-6字锐利切口名",
      "title": "10-18字抓人命题",
      "tendency": "55-95字可直接喂给世界书生成器的具体常态倾向指令（写清心理因果、身体破绽与色气反差）",
      "fatalPart": "从 18 个标准部位 ID 中选 1 个作为🔥致命死穴 (如 neck_collar, ears_breath, wrists_fingers, breasts_nipples, waist_belly, calves_feet, thighs_inner, vulva_scent, clit_switch)",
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
    if (start !== -1 && end > start) {
        try {
            const parsed = JSON.parse(text.slice(start, end + 1));
            const list = Array.isArray(parsed?.hypotheses) ? parsed.hypotheses : [];
            const cleaned = list
                .filter(item => item && typeof item.tendency === 'string' && item.tendency.trim() !== '')
                .slice(0, 3)
                .map(item => {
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

                    return {
                        angle: String(item.angle || '反直觉推演').slice(0, 12),
                        title: String(item.title || `${fallbackName}的隐秘破绽`).slice(0, 28),
                        tendency: item.tendency.trim(),
                        fatalPart,
                        denialPart,
                        tabooPart,
                        focusParts: mergedParts,
                    };
                });
            if (cleaned.length > 0) return cleaned;
        } catch {
            // 解析失败回退本地高张力推演器
        }
    }
    return generateLocalFallbackXray(fallbackName);
}

export function generateLocalFallbackXray(charName = '她') {
    return [
        {
            angle: '日常束缚反噬',
            title: `${charName}严实衣领与袜口下的勒痕饥渴`,
            tendency: '白天越靠扣紧领口、规矩坐姿和整洁衣袜维持体面，夜里脱衣看见文胸下围与袜口压出的浅红勒痕就越容易起反应；嘴上找借口说只是布料太紧，指尖擦过勒痕边缘却会直接腿软湿透底裤。',
            fatalPart: 'neck_collar',
            denialPart: 'breasts_nipples',
            tabooPart: 'calves_feet',
            focusParts: ['neck_collar', 'breasts_nipples', 'calves_feet', 'vulva_scent', 'moans_dirtytalk'],
        },
        {
            angle: '自卑软肋转化',
            title: '越羞于见人的部位越是一碰就垮的死穴',
            tendency: '平时对自己身材某处总带着别扭或自卑心理拼命遮掩，生怕被人多看一眼；偏偏春梦醒来或独自躲在被窝试探时，越是想象那处自卑软肋被人耐着性子握在掌心反复摩挲亲吻，羞耻感就越快炸成失控高潮。',
            fatalPart: 'breasts_nipples',
            denialPart: 'eyes_gaze',
            tabooPart: 'inner_depth',
            focusParts: ['eyes_gaze', 'breasts_nipples', 'waist_belly', 'vulva_scent', 'inner_depth', 'climax_afterglow'],
        },
        {
            angle: '隔墙禁声悖论',
            title: '极度怕漏声被听见却越憋越湿的憋闷失控',
            tendency: '极度害怕私下失态或隔墙漏出半点动静，独处排解时必关灯咬紧枕角手背强迫自己绝对静音；但越是死死压抑喉咙里的气音，小腹与内壁就越往死里痉挛收缩，稍微一点热气贴近耳后就会彻底溃堤。',
            fatalPart: 'ears_breath',
            denialPart: 'wrists_fingers',
            tabooPart: 'clit_switch',
            focusParts: ['ears_breath', 'wrists_fingers', 'thighs_inner', 'clit_switch', 'moans_dirtytalk', 'climax_afterglow'],
        },
    ];
}

/**
 * 构建纯娱乐向「📖 私房手账 / 偷看日记」AI 生成消息（与世界书彻底物理隔离，仅供阅览欣赏）
 */
export function buildPlayfulDiaryMessages({
    subjectName = '角色',
    entryBaseText = '',
    resultMarkdown = '',
    diaryFormatId = 'denial_diary',
    wardrobeRoll = null,
    hasExplicitPartner = false,
    stylePromptBlock = '',
    allowArchaic = false,
}) {
    const fmt = PLAYFUL_DIARY_INDEX.get(diaryFormatId) || PLAYFUL_DIARY_FORMATS[0];
    const partnerRule = hasExplicitPartner
        ? '可自然呼应原设写明的真实伴侣，绝不编造第三人。'
        : '原设尚未写明伴侣：严禁编造既有性史！所有羞耻反应均来自贴身衣袜勒痕、独处自我试探、春梦惊醒或对未来心上人的假想。';
    const eraRule = allowArchaic
        ? '可带适度古典私房手记韵味，保持鲜活白话可读性。'
        : '必须使用干净自然的当代日常口语，严禁冒出小衣、亵裤、榻上、花唇等古风词！';
    const wardrobeHint = wardrobeRoll?.lingerie
        ? `今日贴身小细节参考：${wardrobeRoll.lingerie.tag} / ${wardrobeRoll.hosiery.tag} / ${wardrobeRoll.scent.tag}`
        : '';

    return [
        {
            role: 'system',
            content: [
                fmt.prompt,
                stylePromptBlock,
                partnerRule,
                eraRule,
                '篇幅 280~450 字，直接输出这篇私房手账/日记正文（可用简短日期/时间小标题开头，不要代码块围栏，不要解释说明，严禁“不是…而是…”等 AI 八股套话）。',
            ].filter(Boolean).join('\n\n'),
        },
        {
            role: 'user',
            content: [
                `角色：${subjectName}`,
                wardrobeHint,
                `原设定基准：\n${String(entryBaseText || '').slice(0, 1600)}`,
                resultMarkdown ? `准确自述设定参考：\n${String(resultMarkdown).slice(0, 1600)}` : '',
                `请以「${subjectName}」本人的口吻写下这页【${fmt.label}】：`,
            ].filter(Boolean).join('\n\n'),
        },
    ];
}

function escapeDiaryHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/**
 * 渲染纯娱乐向「📖 私房手账（仅供玩家阅览 · 绝不写入世界书）」面板 HTML
 */
export function renderPlayfulDiaryPanelHtml({
    subjectName = '她',
    diaryFormatId = 'denial_diary',
    diaryText = '',
    diaryBusy = false,
    bodyHtml = '',
}) {
    const activeFmt = PLAYFUL_DIARY_INDEX.get(diaryFormatId) || PLAYFUL_DIARY_FORMATS[0];
    const pills = PLAYFUL_DIARY_FORMATS.map(f => {
        const active = f.id === activeFmt.id;
        return `
        <button
            type="button"
            class="nsfw-will-pill ${active ? 'is-active' : ''}"
            data-diary-format="${escapeDiaryHtml(f.id)}"
            aria-pressed="${active}"
            title="${escapeDiaryHtml(f.desc)}"
        >${escapeDiaryHtml(f.label)}</button>`;
    }).join('');

    const hasContent = Boolean(String(diaryText || '').trim());

    return `
    <div class="nsfw-diary-shell">
        <div class="nsfw-diary-isolation-note">
            <span>🔒 <strong>纯娱乐番外读物 · 不会写入世界书</strong> —— 世界书主条目保持干净准确；嘴硬划掉真话、凌晨春梦备忘等小剧场收纳在此仅供偷看把玩。</span>
        </div>

        <div class="nsfw-diary-controls">
            <div class="nsfw-will-wrap" role="group" aria-label="选择私房手账娱乐体裁">
                ${pills}
            </div>
            <div class="nsfw-help-note">${escapeDiaryHtml(activeFmt.desc)}</div>
            <div class="nsfw-gacha-banner-btns">
                <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-btn-compact" data-action="generate-playful-diary" ${diaryBusy ? 'disabled' : ''}>
                    ${diaryBusy ? '✍️ 正在偷写私房手账…' : `✨ 偷看一页「${escapeDiaryHtml(subjectName)}」的${escapeDiaryHtml(activeFmt.label.replace(/^[^\s]+\s*/, ''))}`}
                </button>
                ${hasContent ? `
                <button type="button" class="nsfw-chip-btn" data-action="copy-playful-diary">📋 复制手账</button>
                <button type="button" class="nsfw-chip-btn is-blush" data-action="download-playful-diary">💾 存为本地纪念 (.md)</button>
                ` : ''}
            </div>
        </div>

        <article class="nsfw-diary-paper">
            <header class="nsfw-diary-paper-head">
                <span class="nsfw-diary-badge">${escapeDiaryHtml(activeFmt.badge)}</span>
                <span class="nsfw-diary-owner">${escapeDiaryHtml(subjectName)} · 私藏勿看</span>
            </header>
            <div class="nsfw-diary-paper-body oui-prose">
                ${hasContent
                    ? bodyHtml
                    : `<p class="oui-muted">点上方按钮，让「${escapeDiaryHtml(subjectName)}」背着人偷偷写下一页带个人小脾气的私房日记或秘密自检手卡吧（仅供娱乐阅读，绝不污染你的世界书条目）。</p>`}
            </div>
        </article>
    </div>`;
}

