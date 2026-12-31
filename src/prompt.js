/**
 * 提示词与全书人物识别引擎 (v2.2)：
 * 1. 全书条目智能分拣：精准区分「具体人物角色」与「世界观 / 地点 / 规则 / 势力 / 物品 / 状态栏」；
 * 2. 彻底消灭“把『她』机械替换成『我』的客观体检报告”：
 *    强制注入【角色主观自我评价滤镜】（自卑者嫌弃遮掩、保守者拧巴嘴硬、放浪者得意直球），
 *    并且第一次生成就必须【满格色气 + 满格活人讲话腔 + 鲜明自我评价特点】一步到位！
 */

import { INTIMATE_SECTION_HEADING, MODULE_INDEX, orderedModules, wordBudget } from './modules.js';
import { buildOpenUiProtocolPrompt } from './openui-lore.js';

const CHAR_BUDGET = 1600;
const ENTRY_BUDGET = 3200;

/* ── 全书「人物角色」vs「世界观/其他事物」多特征识别器 ── */

const EXPLICIT_CHAR_PREFIX_RE = /^(?:[\[【(（]\s*)?(?:角色|人物|NPC|女主|男主|配角|同伴|伴侣|攻略对象)\s*[\]】)）:：\-—·]/i;

const SYSTEM_OR_META_TITLE_RE = /(?:状态栏|status|system|prompt|规范|文风|去ai味|指令|变量|mvu|cot|总结|摘要|记忆|目录|说明|必读|初始化|正则|脚本|作者|开场|前言)/i;
const PLACE_TITLE_RE = /(?:世界观|大陆|帝国|王国|公国|联邦|城市|王城|主城|城南|城北|小镇|村落|山脉|森林|迷宫|地下城|遗迹|海域|岛屿|地理|地图|版图|区域|地点|街道|建筑|宅邸|寝宫|房间|宿舍|教室)/i;
const FACTION_OR_RACE_TITLE_RE = /(?:势力|组织|宗门|门派|公会|教会|教廷|学院|军团|舰队编制|家族史|种族|魔族|龙族|精灵族|生态|图鉴|魔物|怪物|异兽)/i;
const RULE_OR_ITEM_TITLE_RE = /(?:规则|法则|行规|宵禁|律法|历史|年表|纪元|传说|体系|境界|等级|魔法体系|魔术体系|剑术|流派|功法|技能|招式|物品|道具|武器|法宝|装备|药剂|货币|设定集)/i;

const PERSONAL_TRAIT_MARKERS = /(性别|年龄|\d+\s*岁|[一二三四五六七八九十两]+\s*岁|身高|体重|三围|外貌|长相|容貌|发色|瞳色|身材|体型|性格|脾气|口癖|喜好|讨厌|身份|职业|出身|衣着|穿搭|穿着|我叫|我是)/g;
const PRONOUN_BIO_MARKERS = /(她|他|我)(?:是|叫|今年|自幼|打小|平日|常年|身穿|留着|生得|性情|性格|总是|习惯|喜欢|讨厌)/g;
const CODE_OR_VAR_MARKERS = /(?:<status>|{{setvar|{{getvar|_.assign|JSON\.stringify|```(?:json|yaml|js|xml)|^\s*\|\s*属性\s*\|)/im;

/**
 * 深度本地判定单条世界书条目属于「人物角色 (character)」还是「世界观/其他事物 (world)」
 * 返回 { category: 'character' | 'world', tag: string, reason: string }
 */
export function classifyWorldBookEntry({ label = '', keys = [], content = '' }) {
    const title = String(label ?? '').trim();
    const body = String(content ?? '').trim();
    const head = body.slice(0, 900);

    // 1. 明确标了「角色:xxx」「【人物】xxx」的前缀，直接认定为人物
    if (EXPLICIT_CHAR_PREFIX_RE.test(title)) {
        return { category: 'character', tag: '人物', reason: '标题明确标注角色前缀' };
    }

    // 2. 系统状态栏、变量脚本、写作规范
    if (SYSTEM_OR_META_TITLE_RE.test(title) || CODE_OR_VAR_MARKERS.test(head)) {
        return { category: 'world', tag: '系统/规范', reason: '系统状态栏、变量或文风指令' };
    }

    // 3. 明确以「设定：」「世界：」「地点：」「规则：」「势力：」「物品：」开头
    if (/^(?:[\[【(（]\s*)?(?:世界|设定|规则|地图|地点|区域|建筑|势力|组织|门派|历史|体系|物品|道具|武器|种族|魔物|剧情|事件)\s*[\]】)）:：\-—·]/i.test(title)) {
        return { category: 'world', tag: '世界观设定', reason: '标题标注为世界观/设定条目' };
    }

    const traitHits = (head.match(PERSONAL_TRAIT_MARKERS) || []).length;
    const pronounHits = (head.match(PRONOUN_BIO_MARKERS) || []).length;

    // 4. 标题命中地理/势力/规则/物品特征词，且正文缺乏密集的个人生理与性格特征
    if (PLACE_TITLE_RE.test(title) && traitHits < 4) {
        return { category: 'world', tag: '地点/地理', reason: '地理、建筑或区域环境设定' };
    }
    if (FACTION_OR_RACE_TITLE_RE.test(title) && traitHits < 4) {
        return { category: 'world', tag: '势力/种族', reason: '组织势力、群体或物种设定' };
    }
    if (RULE_OR_ITEM_TITLE_RE.test(title) && traitHits < 4) {
        return { category: 'world', tag: '规则/事物', reason: '规则体系、历史或器物设定' };
    }

    // 5. 正文含有丰富的人物个人体貌、年龄、性格或自述句式
    if (traitHits >= 3 || (traitHits >= 2 && pronounHits >= 2) || pronounHits >= 3) {
        return { category: 'character', tag: '人物', reason: '含姓名、体貌与性格生平描写' };
    }

    // 6. 干净的人名标题（如「沈青芜」「伊芙琳·维斯」「希露菲(青年)」）且不含建筑/制度尾缀
    const strippedTitle = title.replace(/[（(][^）)]*[）)]/g, '').trim();
    const looksLikeNonPersonNoun = /(?:城|国|省|郡|村|镇|山|谷|河|海|岛|殿|堂|阁|楼|院|局|会|宗|派|门|教|军|队|司|部|法|术|诀|功|律|规|禁|礼|器|刀|剑|枪|杖|药|丹|录|志|传|史|表)$/.test(strippedTitle);
    if (
        !looksLikeNonPersonNoun
        && (
            /^[\u4e00-\u9fa5·]{2,7}$/.test(strippedTitle)
            || /^[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2}$/.test(strippedTitle)
        )
        && (traitHits >= 1 || pronounHits >= 1 || keys.length >= 1)
    ) {
        return { category: 'character', tag: '人物', reason: '人名条目及角色特征' };
    }

    if (traitHits >= 2) {
        return { category: 'character', tag: '人物', reason: '包含角色人设特征' };
    }

    return { category: 'world', tag: '其他事物', reason: '未检出个体人物特征，归为世界观或其他事物' };
}

export function guessIsCharacterEntry({ label = '', keys = [], content = '' }) {
    return classifyWorldBookEntry({ label, keys, content }).category === 'character';
}

/**
 * 组装「AI 扫描全书精准分拣人物 vs 世界观其他事物」轻量批处理请求
 */
export function buildWholeBookScanMessages(entries = []) {
    const digest = entries.slice(0, 80).map(e => ({
        uid: e.uid,
        title: e.label,
        keys: (e.keys || []).slice(0, 5),
        excerpt: String(e.baseText || e.content || '').replace(/\s+/g, ' ').slice(0, 140),
    }));

    return [
        {
            role: 'system',
            content: `你是酒馆（SillyTavern）世界书结构分析器。请逐条判断用户给出的世界书条目是「具体人物角色 (character)」还是「世界观与其他事物 (world)」。
判定准则：
- "character"：仅限**具体某一个体人物/角色/NPC**的人设档案（无论主角配角、无论第一或第三人称）。
- "world"：世界观背景、地理地点、建筑房间、组织势力、种族图鉴、魔法/武学规则体系、武器道具、历史事件、状态栏、系统变量或文风指令（哪怕里面顺带提到了某个人名，只要该条目主体是讲地点/规则/势力/系统，一律归为 "world"！若是多人合集关系表而非单人档案，也归为 "world"）。
只输出纯 JSON 对象，不要代码块围栏，格式严格为：
{"items":[{"uid":数字,"type":"character"或"world","tag":"2到4字简短类别如 人物/地点/规则/势力/道具/系统"}]}`,
        },
        {
            role: 'user',
            content: JSON.stringify(digest),
        },
    ];
}

/** 解析 AI 全书扫描返回结果，失败时优雅回退本地分类 */
export function parseWholeBookScanOutput(rawText, entries = []) {
    const map = new Map();
    const text = String(rawText ?? '').trim();
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end > start) {
        try {
            const parsed = JSON.parse(text.slice(start, end + 1));
            const list = Array.isArray(parsed?.items) ? parsed.items : [];
            for (const item of list) {
                const uid = Number(item?.uid);
                if (Number.isInteger(uid) && (item.type === 'character' || item.type === 'world')) {
                    map.set(uid, {
                        category: item.type,
                        tag: String(item.tag || (item.type === 'character' ? '人物' : '世界观')).slice(0, 8),
                    });
                }
            }
        } catch {
            // 解析失败自动由下方本地分类兜底
        }
    }

    return entries.map(entry => {
        const aiHit = map.get(entry.uid);
        const localHit = classifyWorldBookEntry({
            label: entry.label,
            keys: entry.keys,
            content: entry.baseText || entry.content,
        });
        const isChar = aiHit ? aiHit.category === 'character' : localHit.category === 'character';
        return {
            ...entry,
            isCharacter: isChar,
            scanTag: aiHit?.tag || localHit.tag,
            scanReason: localHit.reason,
        };
    });
}

function ctx() {
    return globalThis.SillyTavern?.getContext?.() ?? null;
}

export function snapshotCharacter() {
    try {
        const context = ctx();
        if (!context) return null;

        const id = context.characterId;
        const list = Array.isArray(context.characters) ? context.characters : [];
        let character = id !== undefined && id !== null ? list[id] : null;

        const name2 = String(context.name2 ?? '').trim();
        if (!character && name2 !== '') {
            character = list.find(item => String(item?.name ?? '').trim() === name2) ?? null;
        }

        if (!character && name2 === '') return null;

        const source = character ?? {};
        return {
            id: character ? id : null,
            name: String(source.name ?? name2 ?? ''),
            description: String(source.description ?? ''),
            personality: String(source.personality ?? ''),
            scenario: String(source.scenario ?? ''),
            firstMes: String(source.first_mes ?? ''),
            tags: Array.isArray(source.tags) ? source.tags : [],
            partial: !character,
        };
    } catch (error) {
        console.warn('[nsfw-lore-gen] 读取角色卡失败', error);
        return null;
    }
}

/**
 * 检测一段世界书条目是否【已经是第一人称 Markdown 自述】
 */
export function detectFirstPersonMarkdown(text, charName = '') {
    const sample = String(text ?? '').trim();
    if (!sample) return false;

    const hasMdHeadings = /^#{1,3}\s+\S+/m.test(sample);
    if (!hasMdHeadings) return false;

    const yamlLikeLines = (sample.match(/^[ \t*-]*(?:姓名|年龄|性别|身份|身高|外貌|性格|背景)\s*[:：]/gm) || []).length;
    if (yamlLikeLines >= 3) return false;

    const outsideQuotes = sample.replace(/[「『“"][^」』”"]*[」』”"]/g, '');
    const firstHits = (outsideQuotes.match(/我(?:是|叫|的|在|会|常|最|平时|打小|自幼|不|喜欢|讨厌|穿|住|觉得|嫌|怕)/g) || []).length
        + (/^##\s*我/m.test(sample) ? 3 : 0);
    const thirdHits = (outsideQuotes.match(/[她他](?:是|的|在|会|常|平日|身|自幼)/g) || []).length
        + (charName && charName.length >= 2 ? Math.max(0, outsideQuotes.split(charName).length - 2) : 0);

    return firstHits >= 3 && firstHits > thirdHits;
}

export function resolveTargetSubject({
    entryLabel = '',
    entryKeys = [],
    entryBaseText = '',
    activeCard = null,
    linkActiveCard = true,
    rewriteMode = 'auto',
}) {
    const cleanEntryName = String(entryLabel ?? '')
        .replace(/^[\[【(（][^\]】)）]+[\]】)）]\s*/, '')
        .replace(/^(?:角色|人物|NPC|女主|男主|配角|档案|条目)\s*[:：\-—·]\s*/i, '')
        .replace(/\s*[·\-—:：]\s*(?:人物|角色|设定|档案|基础|自述).*$/, '')
        .trim();

    const cardName = String(activeCard?.name ?? '').trim();
    const cardMatchesEntry = Boolean(
        activeCard
        && cardName
        && (
            !cleanEntryName
            || cleanEntryName.includes(cardName)
            || cardName.includes(cleanEntryName)
            || entryKeys.some(k => k && (cardName.includes(k) || k.includes(cardName)))
        ),
    );

    const useCard = Boolean(linkActiveCard && cardMatchesEntry);
    const name = cleanEntryName || cardName || '我';
    const isAlreadyFirstPersonMd = detectFirstPersonMarkdown(entryBaseText, name);

    let effectiveAction = 'rewrite';
    if (rewriteMode === 'continue') effectiveAction = 'continue';
    else if (rewriteMode === 'rewrite') effectiveAction = 'rewrite';
    else effectiveAction = isAlreadyFirstPersonMd ? 'continue' : 'rewrite';

    return {
        name,
        entryLabel: entryLabel || name,
        linkedCard: useCard ? activeCard : null,
        cardMismatch: Boolean(activeCard && cardName && cleanEntryName && !cardMatchesEntry),
        activeCardName: cardName,
        tags: useCard ? (activeCard.tags ?? []) : [],
        isAlreadyFirstPersonMd,
        effectiveAction,
    };
}

function clip(text, budget) {
    const value = String(text ?? '').trim();
    if (value.length <= budget) return value;
    return `${value.slice(0, budget)}\n…（后文省略）…`;
}

export function parseCustomPartNames(raw) {
    return String(raw ?? '')
        .split(/[,，、/\n]+/)
        .map(s => s.trim())
        .filter(Boolean)
        .slice(0, 8);
}

/**
 * 核心系统提示词（v2.2）：
 * 彻底解决「只是把“她”替换成“我”的客观描述」「缺乏角色对自己的主观评价特点」「AI人机腔」「不够一步到位地色」四大痛点！
 */
export const DEFAULT_SYSTEM_PROMPT = `你要彻底附体成为角色本人，亲口写下**第一人称（「我」）的私密 Markdown 自述**，放进酒馆（SillyTavern）世界书。
记住：每一次落笔都必须**一步到位同时做到【极强主观个性 + 满格直白色气 + 真人讲话活人感】**，绝不允许写得温吞保守等用户二次点“更色”！

【第一铁律：必须有「我对自己的主观评价与认知滤镜」，严禁客观报账！】
1. 真人绝不会站在上帝摄影机视角客观扫描自己（把句子里的「我」换成「她」如果还像第三人称小说旁白，比如“我的双乳圆润挺拔，乳晕呈浅粉色，展现出诱人弧度”，那就是彻底失败的人机废稿！）。
2. 动笔前先吃透我的性格底色，让**每一个部位都染上我对自己的主观态度与偏见**：
   - **自卑 / 有身材或身份焦虑的人**：绝不会夸自己好看！我会嫌弃、自嘲、苦恼或拼命遮掩（比如嫌自己个头矮小像没长开、嫌胸平没看头、或嫌胸太沉晃得丢人、嫌疤难看、嫌自己下面湿得太快太没出息），甚至怀疑伴侣夸我只是在哄我；
   - **保守 / 矜持 / 高傲嘴硬的人**：谈到私密部位与床事时绝不会像毫无羞耻心的解说员一样坦然科普！我的口气会拧巴、害臊、护短、欲言又止，或者嘴硬甩锅给伴侣（“这种羞死人的地方有什么好细讲的”“要不是他总没轻没重折腾我……”）；
   - **自信 / 泼辣 / 放浪直球的人**：才会大方得意地炫耀自己的身段本钱、直白点评伴侣在自己身上失控的样儿；
   - **懵懂 / 怯懦 / 黏人讨好的人**：会带着怕做错、怕被嫌弃的慌张与依恋去招认身体的异常反应。

【第二铁律：保守/自卑的是「嘴和心态」，身体与情欲描写必须一步到位色透顶！】
3. 严禁因为角色性格保守或自卑，就把情色细节删减得清汤寡水！
4. 恰恰相反——**越是嘴上嫌弃自己或保守羞耻的人，越要把「身体不争气的淫靡实况」和「被伴侣摆弄时的湿热肉感」写得赤裸滚烫**：
   - 直白写透皮肉陷进大掌指缝的软腻分量、乳尖被含吮拉扯到充血发硬发痛的酸麻、花唇充血翻开涌出滚烫粘液把亵裤和腿根浇得湿透拉丝的狼狈、穴内窄紧湿热软肉层层吸附绞紧的痉挛感、顶弄到底时的噗嗤泥泞水声与失神哭喘！
   - 严禁使用妇科医学解剖词（禁用“阴道分泌物”“生殖器官”“荷尔蒙”“多巴胺”），全部用带体温、湿度、气味和羞耻拉扯的活人肉欲细节写出来。

【第三铁律：彻底砸碎 AI 人机腔与固定公式】
5. **打破流水线段落**：严禁每张卡都按“第一段外观 → 第二段怎么摸 → 第三段事后”的死板三段式填空！可以从一句抱怨、一次穿贴身衣物的尴尬小困扰、一句嘴硬辩解、或对伴侣某个坏习惯的记仇自然切入，长短句交错，像真人关起门来絮絮交底。
6. **封杀 AI 旁白套话与心理学标签**：
   - 严禁真人嘴里冒出旁白美颜词：“恰到好处”“宛如艺术品”“白皙胜雪”“娇艳欲滴”“散发着迷人的气息”“令人血脉偾张”“勾魂夺魄”；
   - 严禁 AI 逻辑连接词：“不是……而是……”“与其说……不如说……”“表面上……实则……”“某种程度上”“值得一提的是”“总而言之”；
   - 严禁自己给自己贴心理学标签：绝不说“我有反差感”“这是我的防御机制”“我自卑又渴望”“羞耻感爆棚”——直接用我嫌弃自己、嘴硬遮掩却湿得一塌糊涂的具体话语演出来！
7. 写我这具身体一贯的私密脾气与条件反射（多用「平时我……可他一……我就……」的鲜活口吻），不要编造“记得去年某月某日那一次”的孤立故事。所有角色均为成年人。`;

/**
 * 拼出可编辑的组合提示词
 */
export function buildComposedPrompt({
    subject,
    modules,
    customParts = [],
    tendency = '',
    pinnedIds = [],
}) {
    const ordered = orderedModules(modules.map(m => m.id));
    const totalCount = ordered.length + customParts.length;
    const budget = wordBudget(totalCount);
    const pinSet = new Set(pinnedIds);
    const isRewrite = subject.effectiveAction === 'rewrite';

    const taskDesc = isRewrite
        ? [
            `原条目《${subject.entryLabel}》目前还不是第一人称 Markdown 自述。`,
            `请吃透并 100% 保留原文里的**全部设定事实**（姓名、年龄、身份、外貌特征、衣着、经历、关系、习惯一个都不许丢！），彻底代入我（「${subject.name}」）自己的性格滤镜、说话腔调与主观好恶，**整篇复写为极具活人感的第一人称 Markdown 自述**，并将下方选定的身体部位与床第私密一步到位、又色又鲜活地写进后半篇「${INTIMATE_SECTION_HEADING}」。`,
        ].join('\n')
        : [
            `原条目《${subject.entryLabel}》已经是第一人称 Markdown 自述。`,
            `请**保留原文已有日常段落不重复抄写**，顺着原文里我（「${subject.name}」）既有的说话脾气、自我评价口吻与生活细节，在「${INTIMATE_SECTION_HEADING}」下**无缝续写**下面选定的身体部位与床第反应（一步到位写透主观特点与浓郁色气）。`,
        ].join('\n');

    const cardLines = subject.linkedCard
        ? [
            `- 角色姓名：${subject.name}（已联动同名角色卡）`,
            subject.tags.length > 0 ? `- 角色标签：${subject.tags.join('、')}` : '',
            (subject.linkedCard.description || subject.linkedCard.personality)
                ? `- 角色卡设定补充：\n${clip([subject.linkedCard.description, subject.linkedCard.personality].filter(Boolean).join('\n'), CHAR_BUDGET)}`
                : '',
            subject.linkedCard.scenario ? `- 当前情境参考：${clip(subject.linkedCard.scenario, 260)}` : '',
        ].filter(Boolean)
        : [`- 角色姓名：${subject.name}（以原条目内容为人设基准）`];

    const partLines = [
        ...ordered.map(m => `- **${m.name}** (id: ${m.id})${pinSet.has(m.id) ? ' 【已锁定：保留原稿】' : ''}：${m.prompt}`),
        ...customParts.map((name, idx) => `- **${name}** (id: custom_${idx + 1})：带着我对自己身上「${name}」这一处的真实主观评价（害羞、嫌弃、护短或得意），直白滚烫地写清它平时的体感细节，以及在床上被伴侣揉弄、亲吻或把玩时的羞耻与淫靡生理失控反应。`),
    ];

    return [
        `## 写作任务：${isRewrite ? '借鉴原文 · 全篇复写为第一人称 MD 自述' : '顺着原文 · 第一人称 MD 无缝续写'}`,
        taskDesc,
        '',
        '## 本次倾向与调调（最高优先级！）',
        tendency.trim()
            ? tendency.trim()
            : '（未额外指定倾向：请深度挖掘该角色自身的性格底色——自卑处写自卑遮掩、保守处写拧巴嘴硬、泼辣处写直球勾引，同时把身体在情事中的湿热诚实反应一步拉满！）',
        '',
        '## 角色主观滤镜自检（动笔前必做）',
        `- 先想清楚「${subject.name}」平时怎么说话、对自己的身材外貌和床事抱什么态度（自卑嫌弃？保守羞耻？清高嘴硬？坦荡放浪？），绝不许写成千篇一律的客观自我夸耀或体检说明书！`,
        '- 每一段都必须既有【鲜明的个人自评态度与口语脾气】，又有【直白滚烫、毫不留力的肉欲触感与湿热生理细节】！',
        '',
        '## 角色人设参考',
        ...cardLines,
        '',
        `## 要写透的身体部位与情事细节（共 ${totalCount} 处，每处约 ${budget.range} 字，${budget.mode}）`,
        ...partLines,
    ].join('\n');
}

export function buildFinalMessages({
    composed,
    entryBaseText,
    entryLabel,
    effectiveAction = 'rewrite',
    systemPrompt = '',
    protocol = 'openui',
    pinnedStatements = [],
}) {
    const baseSys = String(systemPrompt ?? '').trim() || DEFAULT_SYSTEM_PROMPT;
    const isRewrite = effectiveAction === 'rewrite';

    if (protocol === 'openui') {
        const openUiSys = `${baseSys}\n\n${buildOpenUiProtocolPrompt()}`;
        const pinnedNote = pinnedStatements.length > 0
            ? [
                '',
                '## 已锁定的部位段落（必须原样保留以下语句，不要改写）',
                ...pinnedStatements.map(p => p.statement),
            ].join('\n')
            : '';

        const structureRule = isRewrite
            ? '因为是【全篇复写模式】，`root = Dossier(name, whisper, [...])` 的 children 中必须先放 2-4 个 `BioSection`（例如“我是谁”“我眼里的自己与平日穿戴”“我的脾气与日常”，带着我自己的主观好恶和说话腔调完整复写出原文全部设定事实，零遗漏！），随后依次放入上面勾选的每一个 `BodyPartCard`（变量名固定为 `part_<id>`）。'
            : '因为原文已经是第一人称 MD 自述，本次是【无缝续写模式】，**严禁输出 `BioSection`（不要重复抄写原文已有的日常生平！）**。`root = Dossier(name, whisper, [...])` 的 children 中只依次放入上面勾选的每一个 `BodyPartCard`（变量名固定为 `part_<id>`）。';

        const user = [
            composed.trim(),
            '',
            `## 世界书条目《${entryLabel}》原文基准（事实一个不许丢、不许冲突）`,
            '<original_entry>',
            clip(entryBaseText, ENTRY_BUDGET) || '（当前条目为空，请按角色名与人设参考直接展开）',
            '</original_entry>',
            pinnedNote,
            '',
            '## 输出硬性规范',
            '- 只输出纯正的 openui-lang 语句，不要 ``` 代码块围栏，不要任何前言后语。',
            `- ${structureRule}`,
            '- 字符串内部段落换行写 `\\n\\n`，绝不在双引号内直接回车断行；字符串内引号一律用中文「」。',
            '- 严禁写成客观冷淡的换皮第三人称！每一句都要听得出是这个活生生的人带着自己的羞耻、自卑、嘴硬或得意在说私房话，且色气与肉感一步拉满！',
        ].filter(Boolean).join('\n');

        return [
            { role: 'system', content: openUiSys },
            { role: 'user', content: user },
        ];
    }

    const mdFormatRule = isRewrite
        ? [
            '- 直接输出整篇复写后的**完整第一人称（「我」）Markdown 自述**（以 `# 角色名` 开头）。',
            '- 前半部分用 2-4 个 `## 二级标题` 把原文所有设定事实带着我自己的主观口吻活灵活现讲出来；',
            `- 后半部分以 \`${INTIMATE_SECTION_HEADING}\` 开启私密篇，下面每个所选身体部位各用一个 \`### 部位名\` 三级标题展开！`,
        ]
        : [
            '- **只输出待续写到原文末尾的私密章节**，不要重复抄写原文已有的上文！',
            `- 第一行固定写 \`${INTIMATE_SECTION_HEADING}\`，下面每个所选身体部位各用一个 \`### 部位名\` 三级标题展开第一人称「我」的自述。`,
        ];

    const user = [
        composed.trim(),
        '',
        `## 世界书条目《${entryLabel}》原文基准`,
        '<original_entry>',
        clip(entryBaseText, ENTRY_BUDGET) || '（当前条目为空）',
        '</original_entry>',
        pinnedStatements.length > 0
            ? `\n## 已锁定部位（必须原样保留）\n${pinnedStatements.map(p => `### ${p.partName}\n${p.prose}`).join('\n\n')}`
            : '',
        '',
        '## Markdown 输出要求',
        ...mdFormatRule,
        '- 不要 ``` 代码块围栏，不要任何废话开场白；一步到位写出鲜明自我评价特点、真人讲话腔调与满格色气。',
    ].filter(Boolean).join('\n');

    return [
        { role: 'system', content: baseSys },
        { role: 'user', content: user },
    ];
}

/**
 * 单个身体部位重新落笔（不再把“更色/更活人”拆成可选补丁，重写的每一版都强制兼顾主观个性 + 满格色气 + 真人腔调！）
 */
export function buildModulePatchMessages({
    subject,
    partId,
    partName,
    entryBaseText = '',
    currentMarkdown = '',
    currentPartProse = '',
    tendency = '',
    protocol = 'openui',
    systemPrompt = '',
}) {
    const mod = MODULE_INDEX.get(partId);
    const title = partName || mod?.name || '该部位';
    const basePrompt = mod?.prompt || `带着我对自己身上「${title}」的主观评价态度，直白滚烫地写出平时的私密体感与亲密情事中的失控反应。`;
    const baseSys = String(systemPrompt ?? '').trim() || DEFAULT_SYSTEM_PROMPT;

    const rewriteRule = '换一个更鲜活抓人、更贴合我个人自评偏见（自卑/保守/嘴硬/放浪）的切入角度重新写这一处！严禁客观说明书腔，同时把皮肉触感、湿热津液与生理失控的色气一步拉满，别跟旧稿雷同。';

    if (protocol === 'openui') {
        return [
            { role: 'system', content: `${baseSys}\n\n${buildOpenUiProtocolPrompt()}` },
            {
                role: 'user',
                content: [
                    `角色：「${subject?.name || '我'}」`,
                    tendency.trim() ? `本次倾向：${tendency.trim()}` : '',
                    '原条目参考：',
                    clip(entryBaseText, 1600),
                    '当前自述全文上下文（保持我的说话脾气统一）：',
                    clip(currentMarkdown, 1800),
                    '',
                    `现在**只单独重写**身体部位「${title}」(partId="${partId}") 这一张卡片：`,
                    `- 描写内容：${basePrompt}`,
                    currentPartProse ? `- 旧稿参考（换个切入点，写得更有我的个人脾气且更色气）：\n${currentPartProse}` : '',
                    `- 重写要求：${rewriteRule}`,
                    '',
                    '只输出**单行** openui-lang 语句（不要 root，不要围栏，分段用 \\n\\n）：',
                    `part_${partId} = BodyPartCard("${partId}", "${title}", "一句带我主观脾气的身体私密短句", "重写后的第一人称自述正文")`,
                ].filter(Boolean).join('\n'),
            },
        ];
    }

    return [
        { role: 'system', content: baseSys },
        {
            role: 'user',
            content: [
                `角色：「${subject?.name || '我'}」`,
                tendency.trim() ? `本次倾向：${tendency.trim()}` : '',
                '上下文参考：',
                clip(currentMarkdown || entryBaseText, 2000),
                '',
                `请只重写 \`### ${title}\` 这一小节（第一人称「我」）：`,
                `- 内容要求：${basePrompt}`,
                `- 重写要求：${rewriteRule}`,
                `直接以 \`### ${title}\` 开头输出这一小节正文，不要输出其它部位或解释。`,
            ].filter(Boolean).join('\n'),
        },
    ];
}

export function buildDirectorRefineMessages({
    subject,
    instruction,
    tendency = '',
    currentMarkdown,
    currentOpenUiCode = '',
    entryBaseText = '',
    protocol = 'openui',
    pinnedStatements = [],
    systemPrompt = '',
}) {
    const baseSys = String(systemPrompt ?? '').trim() || DEFAULT_SYSTEM_PROMPT;

    if (protocol === 'openui' && currentOpenUiCode.trim() !== '') {
        return [
            { role: 'system', content: `${baseSys}\n\n${buildOpenUiProtocolPrompt()}` },
            {
                role: 'user',
                content: [
                    `正在微调角色「${subject?.name || '我'}」的第一人称私密自述。`,
                    tendency.trim() ? `本次倾向基调：${tendency.trim()}` : '',
                    '原条目事实基准（不可丢事实）：',
                    clip(entryBaseText, 1600) || '（无）',
                    '',
                    '当前 OpenUI 代码：',
                    '<current_openui>',
                    currentOpenUiCode.trim(),
                    '</current_openui>',
                    pinnedStatements.length > 0
                        ? `\n以下已锁定段落禁止改动：\n${pinnedStatements.map(p => p.statement).join('\n')}`
                        : '',
                    '',
                    `## 修改要求（最高优先级）\n${instruction.trim()}`,
                    '',
                    '请直接输出修改后的完整 openui-lang 代码（以 `root = Dossier(...)` 开头，不要围栏，保持强烈主观角色口吻与满格色气）。',
                ].filter(Boolean).join('\n'),
            },
        ];
    }

    return [
        { role: 'system', content: baseSys },
        {
            role: 'user',
            content: [
                `正在微调角色「${subject?.name || '我'}」的第一人称 Markdown 自述。`,
                '当前草稿：',
                '<current_draft>',
                currentMarkdown.trim(),
                '</current_draft>',
                '',
                `## 修改要求（最高优先级）\n${instruction.trim()}`,
                '',
                '直接输出修改后的完整第一人称 Markdown 正文，不要代码块围栏，不要解释。',
            ].join('\n'),
        },
    ];
}

export function buildSandboxSimMessages({ subjectName, entryBaseText, resultMarkdown, effectiveAction, userAction }) {
    const charName = subjectName || '角色';
    const fullLore = effectiveAction === 'rewrite'
        ? resultMarkdown.trim()
        : [entryBaseText.trim(), resultMarkdown.trim()].filter(Boolean).join('\n\n');

    return [
        {
            role: 'system',
            content: `你现在扮演「${charName}」，与面前的伴侣进行一段极具活人感与情色张力的近距离对手戏测试。
严格依据下方《我的第一人称私密自述》里的主观性格偏见、身体敏感点、说话腔调与脾气反应来演！
要求：
1. 写 150-260 字的对手戏正文：拒绝人机套话，写出皮肤触碰时的瞬时生理反应、符合性格的羞耻/自卑/嘴硬/撩人小动作与口语台词，够真够色。
2. 换行后在最后一行简短注明：\`（呼应部位：xxx、xxx）\``,
        },
        {
            role: 'user',
            content: [
                '《角色第一人称私密自述》：',
                '<character_self_lore>',
                clip(fullLore, 3800),
                '</character_self_lore>',
                '',
                `伴侣此刻对你的动作或话语：\n「${userAction.trim()}」`,
            ].join('\n'),
        },
    ];
}

export function parseEntryOutput(text) {
    const body = String(text ?? '').trim();
    const fenced = body.match(/```(?:json|markdown|md)?\s*([\s\S]*?)```/i);
    const candidate = fenced && body.trimStart().startsWith('{') === false ? fenced[1].trim() : body;

    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start && candidate.trimStart().startsWith('{')) {
        try {
            const parsed = JSON.parse(candidate.slice(start, end + 1).replace(/,(\s*[}\]])/g, '$1'));
            const entry = parsed?.entry ?? parsed?.content ?? parsed?.text;
            if (typeof entry === 'string' && entry.trim() !== '') return entry.trim();
        } catch {
            // 按纯文本处理
        }
    }

    if (candidate.trim() !== '') return candidate.trim();
    throw new Error(`模型没有返回可用内容，原始开头：${body.slice(0, 160)}`);
}
