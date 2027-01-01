/**
 * 提示词、整体文风调度与全书人物识别引擎 (v2.4 AIRP 精选融合版)：
 * 1. 彻底根治“一股子古风味”：吸收 TRANS-AM / 双人成行 / MieMie / Ny / v0.91 等酒馆顶流 AIRP 预设的「时代用词校准、自由间接活人感、反回避色色协议、服饰勒痕张力、人声对白化与高压去八股禁词网」；
 * 2. 支持「默认通用（现代白话） / 让模型自己选文风 / 选择其他（14+ 款精选文风 + 自定义 + 预设导入）」三模式联动；
 * 3. 严守零号伴侣履历边界：未明确写有丈夫/妻子/男友/女友前，绝不凭空编造「他/她」或既往共同性经历。
 */

import { INTIMATE_SECTION_HEADING, MODULE_INDEX, MODULES, orderedModules, wordBudget } from './modules.js';
import { buildOpenUiProtocolPrompt } from './openui-lore.js';
import { SENSORY_TAG_INDEX, resolveActiveProseStyle } from './prose-styles.js';
import {
    COLLAPSE_CHAIN_HEADING,
    ORGAN_REGISTER_INDEX,
    ORGAN_REGISTERS,
    WORLDBOOK_ACCURACY_GUARDRAIL,
    buildCollapseChainPromptBlock,
    buildRelationalAndChatContextPrompt,
    buildRelationalTemplateHint,
    buildSensitivityHierarchyPrompt,
} from './narrative-lenses.js';
import {
    DEFAULT_WILLPOWER_STATE,
    WILLPOWER_STATE_INDEX,
    WILLPOWER_SURFACE_INNER_STATES,
    buildWardrobeGachaPromptBlock,
} from './wardrobe-gacha.js';
import {
    DEFAULT_REPRESSION_LEVEL,
    buildFetishPromptBlock,
    buildRepressionPromptBlock,
} from './kink-presets.js';

const CHAR_BUDGET = 1600;
const ENTRY_BUDGET = 3200;

/* ── 全书「人物角色」vs「世界观/其他事物」多特征识别器 ── */

const EXPLICIT_CHAR_PREFIX_RE = /^(?:[\[【(（]\s*)?(?:角色|人物|NPC|女主|男主|配角|同伴|伴侣|攻略对象)\s*[\]】)）:：\-—·]/i;

const SYSTEM_OR_META_TITLE_RE = /(?:状态栏|status|system|prompt|规范|文风|去ai味|指令|变量|mvu|gvu|ginitvar|gschema|cot|总结|摘要|记忆|目录|说明|必读|初始化|正则|脚本|作者|开场|前言|盲盒|抽签|彩蛋|护栏|限制器|破防[一二三]阶)/i;
const PLACE_TITLE_RE = /(?:世界观|大陆|帝国|王国|公国|联邦|城市|王城|主城|城南|城北|小镇|村落|山脉|森林|迷宫|地下城|遗迹|海域|岛屿|地理|地图|版图|区域|地点|街道|建筑|宅邸|寝宫|房间|宿舍|教室)/i;
const FACTION_OR_RACE_TITLE_RE = /(?:势力|组织|宗门|门派|公会|教会|教廷|学院|军团|舰队编制|家族史|种族|魔族|龙族|精灵族|生态|图鉴|魔物|怪物|异兽)/i;
const RULE_OR_ITEM_TITLE_RE = /(?:规则|法则|行规|宵禁|律法|历史|年表|纪元|传说|体系|境界|等级|魔法体系|魔术体系|剑术|流派|功法|技能|招式|物品|道具|武器|法宝|装备|药剂|货币|设定集)/i;

const PERSONAL_TRAIT_MARKERS = /(性别|年龄|\d+\s*岁|[一二三四五六七八九十两]+\s*岁|身高|体重|三围|外貌|长相|容貌|发色|瞳色|身材|体型|性格|脾气|口癖|喜好|讨厌|身份|职业|出身|衣着|穿搭|穿着|我叫|我是)/g;
const PRONOUN_BIO_MARKERS = /(她|他|我)(?:是|叫|今年|自幼|打小|平日|常年|身穿|留着|生得|性情|性格|总是|习惯|喜欢|讨厌)/g;
const CODE_OR_VAR_MARKERS = /(?:<status>|{{setvar|{{getvar|{{pick::|<GlobalUpdateVariable|_.assign|JSON\.stringify|```(?:json|yaml|js|xml)|^\s*\|\s*属性\s*\|)/im;

/**
 * 深度本地判定单条世界书条目属于「人物角色 (character)」还是「世界观/其他事物 (world)」
 */
export function classifyWorldBookEntry({ label = '', keys = [], content = '' }) {
    const title = String(label ?? '').trim();
    const body = String(content ?? '').trim();
    const head = body.slice(0, 900);

    if (EXPLICIT_CHAR_PREFIX_RE.test(title)) {
        return { category: 'character', tag: '人物', reason: '标题明确标注角色前缀' };
    }

    if (SYSTEM_OR_META_TITLE_RE.test(title) || CODE_OR_VAR_MARKERS.test(head)) {
        return { category: 'world', tag: '系统/规范', reason: '系统状态栏、变量或文风指令' };
    }

    if (/^(?:[\[【(（]\s*)?(?:世界|设定|规则|地图|地点|区域|建筑|势力|组织|门派|历史|体系|物品|道具|武器|种族|魔物|剧情|事件)\s*[\]】)）:：\-—·]/i.test(title)) {
        return { category: 'world', tag: '世界观设定', reason: '标题标注为世界观/设定条目' };
    }

    const traitHits = (head.match(PERSONAL_TRAIT_MARKERS) || []).length;
    const pronounHits = (head.match(PRONOUN_BIO_MARKERS) || []).length;

    if (PLACE_TITLE_RE.test(title) && traitHits < 4) {
        return { category: 'world', tag: '地点/地理', reason: '地理、建筑或区域环境设定' };
    }
    if (FACTION_OR_RACE_TITLE_RE.test(title) && traitHits < 4) {
        return { category: 'world', tag: '势力/种族', reason: '组织势力、群体或物种设定' };
    }
    if (RULE_OR_ITEM_TITLE_RE.test(title) && traitHits < 4) {
        return { category: 'world', tag: '规则/事物', reason: '规则体系、历史或器物设定' };
    }

    if (traitHits >= 3 || (traitHits >= 2 && pronounHits >= 2) || pronounHits >= 3) {
        return { category: 'character', tag: '人物', reason: '含姓名、体貌与性格生平描写' };
    }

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
            // 解析失败自动由本地分类兜底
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

/**
 * 检测原条目是否【明确写有既定伴侣关系】（丈夫/妻子/男友/女友/道侣/已婚同居等）。
 */
export function detectExplicitPartnerInLore(text) {
    const cleaned = String(text ?? '')
        .replace(/(?:配偶|伴侣|丈夫|妻子|夫君|娘子|男友|女友|男朋友|女朋友|道侣|恋人|对象|婚姻(?:状况)?|感情(?:状况)?)\s*[:：]\s*(?:无|暂无|未婚|单身|母胎单身|空白|没有|未知)/g, '')
        .replace(/(?:未|没|并无|尚无|毫无|没有|未曾|不曾|还未|尚未|从没|从未|绝无|并非|不是|不知|不懂|不识|无)\s*(?:有|过|交过|谈过|找过|结过|定下|许配|许过)?[^\n，。；、：:]{0,10}(?:丈夫|妻子|夫君|娘子|相公|配偶|男朋友|女朋友|男友|女友|恋人|爱人|道侣|伴侣|对象|成婚|结婚|嫁人|娶妻|许配|许过人家|男女之事|人事|性经验|性经历)/g, '')
        .replace(/(?:未来|将来|日后|以后|有朝一日|理想中?|梦想|渴望|期盼|盼着|希望|若是|若能|倘若|如果|假如)[^\n，。；、]{0,10}(?:丈夫|妻子|夫君|娘子|相公|配偶|男朋友|女朋友|男友|女友|恋人|爱人|道侣|伴侣|嫁给|娶)/g, '')
        .replace(/未婚|单身|独身|母胎单身|处子|处女|清白之身|未经人事|守身如玉/g, '');

    const kvPartnerRe = /(?:^|[\n；;])\s*[*-]*\s*(?:丈夫|妻子|夫君|娘子|相公|配偶|男朋友|女朋友|男友|女友|道侣|现役男友|现役女友)\s*[:：]\s*(?!(?:无|暂无|未婚|单身|没有|空|未知)(?:[\s，。；]|$))\S+/;
    const relPartnerRe = /(?:她是|我是|他是|作为|身为|{{user}}|我的|她的|他的|已有|与|和|跟|同)[^\n，。；]{0,14}?(?:丈夫|妻子|夫君|娘子|相公|配偶|男朋友|女朋友|男友|女友|道侣|情郎|情夫)/;
    const statusPartnerRe = /(?:已婚|已成婚|成婚[一二三四五六七八九十百千万\d多两]+年|结婚[一二三四五六七八九十百千万\d多两]+年|新婚|夫妻恩爱|老夫老妻|同居[一二三四五六七八九十\d多两]*年?的?(?:男友|女友|男朋友|女朋友|恋人|伴侣)|同房多年|结发夫妻|已为人妻|已为人妇|嫁作人妇|嫁给了|娶了)/;

    return kvPartnerRe.test(cleaned) || relPartnerRe.test(cleaned) || statusPartnerRe.test(cleaned);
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
    const combinedCanon = [
        entryBaseText,
        useCard ? activeCard.description : '',
        useCard ? activeCard.personality : '',
    ].filter(Boolean).join('\n');
    const hasExplicitPartner = detectExplicitPartnerInLore(combinedCanon);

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
        hasExplicitPartner,
        combinedCanon,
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

function formatSensoryFocusLines(sensoryTags = []) {
    if (!Array.isArray(sensoryTags) || sensoryTags.length === 0) return [];
    return sensoryTags
        .map(id => SENSORY_TAG_INDEX.get(id)?.prompt)
        .filter(Boolean);
}

/**
 * 核心系统提示词（v3.5 · 千人千面反同质化 × 性压抑烈度联动 × 零号伴侣边界锁 × 去古风去八股）：
 * 不再把所有角色强行推入同一套“高发情春梦湿透内裤”模具，而是严格服从人物原本性格与【性压抑与欲望烈度】分级。
 */
export const DEFAULT_SYSTEM_PROMPT = `你要彻底成为所附世界书人物条目中的本人，以**第一人称（「我」）写下私密 Markdown 自述**，存入酒馆（SillyTavern）世界书。
每一次落笔必须同时做到【千人千面极具个人辨识度 + 性欲烈度严丝合缝匹配所选压抑等级 + 严守感情履历边界 + 精准时代用词】！

【零号最高禁令：严禁凭空捏造神秘「他/她」与既有共同性经历！】
1. **看清原设感情履历**：在原本的人物条目**明确写有丈夫 / 妻子 / 男友 / 女友（且确有实质亲密关系）之前**，**绝对禁止在文中凭空冒出任何「他/她/伴侣」，绝对禁止捏造“每次被他摸……”“和他做的时候……”之类已经发生过的共同性经历！**
2. **无伴侣时的情欲切入方式（严格匹配当前【性压抑与欲望烈度】！）**：
   - 若为**平淡自然 / 轻度克制**：重点写日常穿衣洗浴的真实触觉、贴身布料包裹感、偶尔生理期或特定氛围下的温和微热与清醒克制的边界感，**严禁硬塞夸张的半夜饥渴自摸与湿透床单戏码**；
   - 若为**中度压抑 / 重度压抑 / 极度渴求**：通过贴身衣物勒痕摩擦、独处隐秘试探排解、春梦余温，以及*「倘若将来真叫喜欢的人碰了这儿 / 要是有朝一日关起门彻底放开……」*的未然推演（高渴求档可写主动索取的强烈渴望），把张力一步写透！
   - 唯有原条目**明确写明已有丈夫/妻子/男友/女友**时，才可顺着原文真实伴侣关系写双人亲密实况。

【第一铁律：千人千面 · 彻底拒绝同质化套路与段间复读！】
3. **遮住名字光看语气就必须认得出是谁**：
   - 先从原条目提炼此人独有的说话节奏、词库习惯与自我评价偏见：冷淡寡言者多用克制短句、自卑敏感者处处挑刺遮掩、骄傲要强者护短别扭、平和知性者从容坦然、直球旺盛者大方索求；**绝对禁止把所有不同性格的人物都写成同一种“嘴硬心软傲娇网文女主腔”**！
   - **严禁段间同构复读**：同一篇自述里的不同身体部位，必须从**完全不同的日常场景、服饰动作、感官维度（温度/布料阻力/声音/镜面视线/痛痒阈值）与心理切面**错位切入！严禁每个部位都套用“平时遮得严实 → 夜深做春梦自摸湿透 → 嘴硬找借口”的三段式流水线！

【第二铁律：时代用词精准校准 · 彻底杀灭无脑古风腔！】
4. **默认采用干净自然的当代现代白话**：只要人物不是明确设定在中国古代/武侠/修仙背景，一律使用当代自然口语；**严禁在现代、校园、都市、科幻、二次元日轻或西幻人物嘴里蹦出「小衣、亵裤、肚兜、罗裙、榻上、卧榻、铜镜、男女之事、未经人事、云雨、巫山、床第、甚是、偏生、羞煞、一炷香」等中式古风话本词！**
5. **封杀含糊代称与恶俗比喻**：严禁使用「那里、下面、分身、禁地、花唇、花心、花径、花核、春水、玉液、琼浆、茱萸、菊花、菊穴、甬道、物什、娇躯、玉足、雪乳、青葱玉指、水蜜桃臀、黑森林」，也禁用「荷尔蒙、多巴胺、神经信号、检测到、宕机」等机器词！器官与体液点名直说，服从所选【器官语域锁】。

【第三铁律：30/30/30/10 张力配比 × 活人细节】
6. **30% 主观性格滤镜 + 30% 五感与衣着温差 + 30% 呼吸停顿与带引号鲜活人声 + 10% 物理动作**：保留不对称的真实生活肌理（职业薄茧、熬夜淡青、久穿浅粉勒印）；写香气只用自然大白话点出 1~2 股贴肤味，严禁报「前调/中调/后调」；喘息、低语或索求一律写成带引号的真实人声，禁止拿旁白一句“发出呻吟”敷衍。

【第四铁律：高压去 AI 八股禁词令】
7. **绝对禁止否定对比句**：严禁出现「不是……而是……」「没有……反而……」「不像……而是……」「与其说……不如说……」「表面上……实则……」。
8. **绝对禁止网文陈词滥调**：严禁出现「嘴角勾起一抹弧度、眼底闪过一丝、像石子投入湖面、泛起层层涟漪、空气仿佛凝固、身体比大脑先一步、指节泛白、眸色暗沉、几不可察、不容置疑、像受惊的小兽、防线崩塌、溃不成军、理智断了弦、恰到好处、宛如艺术品」。所有角色均为成年人。`;

const REWRITE_MODE_TEMPLATE_BLOCKS = {
    auto: '【改写模式：智能判断】先审视所附原人物条目的当前人称与格式：若尚非第一人称（「我」）的 Markdown 自述，则完整吸收原文全部设定事实（零遗漏），代入人物本人视角整篇复写为第一人称自述；若原文已是第一人称 Markdown 自述，则保留既有日常段落不重复抄写，顺着既有口吻无缝续写私密篇。',
    rewrite: '【改写模式：全篇复写】无论所附原人物条目当前是什么格式，完整吸收并保留原文全部设定事实（身份、外貌、穿搭、经历、人际关系一个不丢），彻底代入人物本人的性格滤镜整篇复写为第一人称（「我」）的 Markdown 自述。',
    continue: '【改写模式：末尾续写】原封不动保留所附原人物条目的既有上文，不重复抄写日常生平；直接代入人物本人的第一人称（「我」）口吻，在「## 关起门后的身体与私密」下无缝续写私密身体与反应章节。',
};

/**
 * 构建无角色名的「思考与写作提示词模板」（v3.5 模块化槽位实时拼接引擎）：
 * - 模板内不写任何具体角色名字、不塞原条目正文，纯粹定义「怎么思考、怎么写」；
 * - 界面上每一个选项背后都对应一段独立提示词，勾选后自动拼接到本模板的对应预设位置；
 * - 实际生成时，将本模板与原世界书人物条目一并发送给 AI。
 */
export function buildComposedPrompt({
    subject = null,
    rewriteMode = '',
    modules = [],
    customParts = [],
    tendency = '',
    pinnedIds = [],
    styleConfig = {},
    repressionLevel = DEFAULT_REPRESSION_LEVEL,
    sensoryTags = [],
    fetishTags = [],
    organRegister = 'natural_colloquial',
    willpowerState = DEFAULT_WILLPOWER_STATE,
    useWardrobeGachaInGen = false,
    wardrobeRoll = null,
    zoneRatings = {},
    includeCollapseChain = true,
    useChatMemory = false,
    contrastEntry = null,
} = {}) {
    const ordered = orderedModules(modules.map(m => (typeof m === 'string' ? m : m.id)));
    const totalCount = ordered.length + customParts.length;
    const budget = wordBudget(Math.max(1, totalCount));
    const pinSet = new Set(pinnedIds);

    const resolvedRewriteMode = REWRITE_MODE_TEMPLATE_BLOCKS[rewriteMode]
        ? rewriteMode
        : (subject?.effectiveAction === 'continue' ? 'continue' : (rewriteMode || 'auto'));
    const rewriteRuleLine = REWRITE_MODE_TEMPLATE_BLOCKS[resolvedRewriteMode] || REWRITE_MODE_TEMPLATE_BLOCKS.auto;

    // 预设槽位二：文风（templateMode: true 保证无角色绑定）+ 器官语域锁
    const styleInfo = resolveActiveProseStyle({
        ...styleConfig,
        templateMode: true,
    });
    const registerMeta = ORGAN_REGISTER_INDEX.get(organRegister) || ORGAN_REGISTERS[0];
    const registerLine = styleInfo.allowArchaic && organRegister === 'natural_colloquial'
        ? '【器官与动作语域锁：顺应当前古典文风保持直白具体，严禁拿“一阵云雨”敷衍跳过生理细节】'
        : registerMeta.prompt;

    // 预设槽位三：性压抑与欲望烈度（随人设 或 Lv.1 平淡自然 ~ Lv.5 极度渴求）
    const repressionBlock = buildRepressionPromptBlock(repressionLevel);

    // 预设槽位四：常规性癖与小众暗癖（勾选哪项就在此处拼接哪项的提示词）
    const fetishBlock = buildFetishPromptBlock(fetishTags, { templateMode: true });

    // 预设槽位五：表里反差 + 描写侧重 + 盲盒穿搭 + 实况/对照思考提示 + 补充倾向
    const willMeta = WILLPOWER_STATE_INDEX.get(willpowerState) || WILLPOWER_SURFACE_INNER_STATES[0];
    const willpowerLine = willMeta.prompt
        ? willMeta.prompt
        : '【表里心理张力：随人设自定】不套固定反差模板——顺着人物原本性格决定心口合一、冷静克制、别扭护短或坦荡直球的分寸。';
    const sensoryLines = formatSensoryFocusLines(sensoryTags);
    const gachaBlock = buildWardrobeGachaPromptBlock(wardrobeRoll, { enabled: useWardrobeGachaInGen });
    const relationalHint = buildRelationalTemplateHint({
        useChatMemory,
        hasContrastPeer: Boolean(contrastEntry),
    });

    // 预设槽位六：四阶破防链 + 死穴梯度 + 所选身体部位提示词
    const hierarchyBlock = buildSensitivityHierarchyPrompt(zoneRatings, ordered.map(m => m.id));
    const collapseBlock = buildCollapseChainPromptBlock(includeCollapseChain);

    const tierTagFor = id => {
        const t = zoneRatings?.[id];
        if (t === 'fatal') return ' 【🔥致命死穴：最高强度破防点】';
        if (t === 'denial') return ' 【⚡嘴硬破绽：嘴硬与生理反应错位点】';
        if (t === 'taboo') return ' 【🔒羞耻禁区：高压底线与背德反扑点】';
        return '';
    };

    const partLines = [
        ...ordered.map(m => `- **${m.name}** (id: ${m.id})${pinSet.has(m.id) ? ' 【已锁定：保留原稿】' : ''}${tierTagFor(m.id)}：${m.prompt}`),
        ...customParts.map((name, idx) => `- **${name}** (id: custom_${idx + 1})：带入本人对「${name}」这一处的主观评价偏见，结合当前文风与【性压抑与欲望烈度】，写清日常衣着摩擦或洗浴触感，以及动情时的真实生理与心理反应（无既定伴侣时不编造「他/她」）。`),
    ];

    const slotFiveExtras = [
        willpowerLine,
        ...sensoryLines,
        gachaBlock,
        relationalHint,
        tendency.trim() ? `【本次补充倾向】：${tendency.trim()}` : '',
    ].filter(Boolean).join('\n');

    const slotSixBlocks = [
        collapseBlock,
        hierarchyBlock,
        partLines.length > 0
            ? [`### 待展开的身体部位清单（共 ${totalCount} 处，每处约 ${budget.range} 字，${budget.mode}）`, ...partLines].join('\n')
            : '（当前未勾选具体部位，请至少勾选 1 处身体部位）',
    ].filter(Boolean).join('\n\n');

    return [
        '# 第一人称私密自述 · 思考与写作提示词模板',
        '',
        '## 一、人物拆解与反雷同思考法',
        rewriteRuleLine,
        '- **【三步差异化思考】**：阅读随附的原世界书人物条目后，先在脑内完成三步定位再落笔：',
        '  1. **核验伴侣边界**：原条目未明确写有丈夫/妻子/男女友等实质伴侣前，严禁凭空捏造「他/她」或既往共同性史；确有伴侣则严格忠于原文关系深浅。',
        '  2. **提取个人说话指纹**：顺着人物自身的职业、阅历与脾气调整句式长短、用词粗细与自我评价偏见（冷淡、自卑、高傲、平和或直球各不相同，严禁把所有人都写成同一种傲娇网文腔）。',
        '  3. **错位切入防雷同**：各部位必须从不同日常情境、衣着触感与心理切面落笔，严禁每段复读“白天正经 → 半夜春梦湿透 → 嘴硬不认”的同质化套路。',
        '',
        '## 二、文风与器官语域',
        styleInfo.promptBlock,
        registerLine,
        '',
        '## 三、性压抑与欲望烈度',
        repressionBlock,
        '',
        '## 四、性癖与小众暗癖',
        fetishBlock || '（未勾选特定性癖/暗癖：不强行硬贴标签，顺应人物原本生活习惯与性格弱点自然推导）',
        '',
        '## 五、表里反差与描写侧重',
        slotFiveExtras,
        '',
        '## 六、身体部位与破防梯度',
        slotSixBlocks,
        '',
        '## 七、世界书全场景准确性禁令',
        WORLDBOOK_ACCURACY_GUARDRAIL,
    ].join('\n');
}

export const buildPromptTemplate = buildComposedPrompt;

export function buildFinalMessages({
    composed,
    entryBaseText,
    entryLabel,
    subject = null,
    effectiveAction = 'rewrite',
    systemPrompt = '',
    protocol = 'openui',
    pinnedStatements = [],
    styleInfo = null,
    includeCollapseChain = true,
    useChatMemory = false,
    chatDigest = '',
    contrastEntry = null,
}) {
    const baseSys = [
        String(systemPrompt ?? '').trim() || DEFAULT_SYSTEM_PROMPT,
        WORLDBOOK_ACCURACY_GUARDRAIL,
        styleInfo?.promptBlock || '',
    ].filter(Boolean).join('\n\n');
    const isRewrite = effectiveAction === 'rewrite';
    const hasExplicitPartner = subject ? Boolean(subject.hasExplicitPartner) : detectExplicitPartnerInLore(entryBaseText);

    const linkedCardBlock = subject?.linkedCard
        ? [
            '### 附：同名角色卡补充设定（与原条目合并参考）',
            subject.tags?.length > 0 ? `- 角色标签：${subject.tags.join('、')}` : '',
            (subject.linkedCard.description || subject.linkedCard.personality)
                ? clip([subject.linkedCard.description, subject.linkedCard.personality].filter(Boolean).join('\n'), CHAR_BUDGET)
                : '',
            subject.linkedCard.scenario ? `- 情境参考：${clip(subject.linkedCard.scenario, 260)}` : '',
        ].filter(Boolean).join('\n')
        : '';

    const liveContextBlock = buildRelationalAndChatContextPrompt({
        subjectName: subject?.name || entryLabel || '',
        useChatMemory,
        chatDigest,
        contrastEntry,
    });

    const partnerAuditLine = hasExplicitPartner
        ? '已检出原设定包含明确伴侣关系：请严格忠于原文伴侣身份与当前关系深浅（严禁编造第三人；若仅为婚约/暗恋未同房，仍按未然假想与独处体感落笔）。'
        : '⚠️ 原设定未写明既定伴侣：严禁在文中凭空冒出任何「他/她」或捏造既往共同性经历！';

    const entryPayloadBlock = [
        '## 待处理的原世界书人物条目（以此处人物事实与履历为唯一基准）',
        `- 条目标题：《${entryLabel}》`,
        `- 本次执行模式：${isRewrite ? '【全篇复写模式】吸收原条目全部设定事实，代入该人物本人整篇复写为第一人称（「我」）Markdown 自述' : '【无缝续写模式】保留原条目已有第一人称日常段落不重复抄写，顺着既有语气无缝续写私密章节'}`,
        `- 感情履历核验：${partnerAuditLine}`,
        '<character_worldbook_entry>',
        clip(entryBaseText, ENTRY_BUDGET) || '（当前条目正文为空，请依据条目标题与补充设定展开）',
        '</character_worldbook_entry>',
        linkedCardBlock,
        liveContextBlock,
    ].filter(Boolean).join('\n\n');

    if (protocol === 'openui') {
        const openUiSys = `${baseSys}\n\n${buildOpenUiProtocolPrompt()}`;
        const pinnedNote = pinnedStatements.length > 0
            ? [
                '',
                '## 已锁定的部位段落（必须原样保留以下语句，不要改写）',
                ...pinnedStatements.map(p => p.statement),
            ].join('\n')
            : '';

        const collapseClause = includeCollapseChain
            ? '接着必须放入 4 个 `CollapseStep`（`step_armor`、`step_crack`、`step_excuse`、`step_aftermath`，注意破防节奏与主动/被动表现必须契合模板中的【性压抑与欲望烈度】！），然后再'
            : '随后';

        const structureRule = isRewrite
            ? `因为是【全篇复写模式】，\`root = Dossier(name, whisper, [...])\` 的 children 中必须先放 2-4 个 \`BioSection\`（带着我自己的主观好恶和所选文风完整复写出原条目全部设定事实，零遗漏！），${collapseClause}依次放入模板勾选的每一个 \`BodyPartCard\`（变量名固定为 \`part_<id>\`）。`
            : `因为原条目已经是第一人称 MD 自述，本次是【无缝续写模式】，**严禁输出 \`BioSection\`（不要重复抄写原文已有的日常生平！）**。\`root = Dossier(name, whisper, [...])\` 的 children 中${includeCollapseChain ? '先放 4 个 `CollapseStep`（`step_armor`、`step_crack`、`step_excuse`、`step_aftermath`），再' : '只'}依次放入模板勾选的每一个 \`BodyPartCard\`（变量名固定为 \`part_<id>\`）。`;

        const archaicGuard = styleInfo?.allowArchaic
            ? '- 当前人物与文风允许适度古典韵味，但仍须保持流畅白话基底，严禁晦涩文言或网文套话。'
            : '- **严禁古风串味**：除非原条目本身明确写有古装名词，否则绝对禁止出现「小衣、亵裤、肚兜、榻上、铜镜、男女之事、花唇、春水、玉液、茱萸、甬道、菊穴」等古风话本词！';

        const user = [
            '<thinking_and_writing_template>',
            composed.trim(),
            '</thinking_and_writing_template>',
            '',
            entryPayloadBlock,
            pinnedNote,
            '',
            '## 输出硬性规范',
            '- 只输出纯正的 openui-lang 语句，不要 ``` 代码块围栏，不要任何前言后语。',
            `- ${structureRule}`,
            '- 字符串内部段落换行写 `\\n\\n`，绝不在双引号内直接回车断行；字符串内引号一律用中文「」。',
            archaicGuard,
            '- **反同质化硬约束**：严格按模板中的【性压抑与欲望烈度】拉开欲望强弱与主动度差距（平淡自然绝不乱写饥渴湿透，极度渴求写出强烈反扑与主动索取），各部位切入场景严禁雷同复读！',
            '- **严守世界书全场景准确性**：严禁使用 `~~删除线~~` 排版符号，严禁锁死在单一即时时间点，严禁对着第二人称「你」写信喊话！',
            '- 禁用「不是……而是……」等否定对比句与一切网文八股套话！',
        ].filter(Boolean).join('\n');

        return [
            { role: 'system', content: openUiSys },
            { role: 'user', content: user },
        ];
    }

    const collapseMdRule = includeCollapseChain
        ? `- 在私密身体部位之前，先输出 \`${COLLAPSE_CHAIN_HEADING}\` 小节（用 4 条 \`- **【第一阶 · 人前伪装壳】**（扳机：…）：…\` 列表写清四阶破防因果链，烈度贴合所选性压抑等级）；`
        : '';

    const mdFormatRule = isRewrite
        ? [
            '- 直接输出整篇复写后的**完整第一人称（「我」）Markdown 自述**（以 `# 角色名` 开头）。',
            '- 前半部分用 2-4 个 `## 二级标题` 把原条目所有设定事实带着我自己的主观口吻讲出来；',
            collapseMdRule,
            `- 后半部分以 \`${INTIMATE_SECTION_HEADING}\` 开启私密篇，下面每个所选身体部位各用一个 \`### 部位名\` 三级标题展开！`,
        ].filter(Boolean)
        : [
            '- **只输出待续写到原文末尾的私密章节**，不要重复抄写原文已有的上文！',
            collapseMdRule,
            `- 以 \`${INTIMATE_SECTION_HEADING}\` 开启私密部位章节，下面每个所选身体部位各用一个 \`### 部位名\` 三级标题展开第一人称「我」的自述。`,
        ].filter(Boolean);

    const user = [
        '<thinking_and_writing_template>',
        composed.trim(),
        '</thinking_and_writing_template>',
        '',
        entryPayloadBlock,
        pinnedStatements.length > 0
            ? `\n## 已锁定部位（必须原样保留）\n${pinnedStatements.map(p => `### ${p.partName}\n${p.prose}`).join('\n\n')}`
            : '',
        '',
        '## Markdown 输出要求',
        ...mdFormatRule,
        '- 不要 ``` 代码块围栏，不要任何废话开场白；严格执行模板中的性压抑烈度、选项拼接指令与世界书全场景准确性规范，拒绝段间套路复读。',
    ].filter(Boolean).join('\n');

    return [
        { role: 'system', content: baseSys },
        { role: 'user', content: user },
    ];
}

/**
 * 单个身体部位重新落笔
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
    styleConfig = {},
    repressionLevel = DEFAULT_REPRESSION_LEVEL,
    sensoryTags = [],
    fetishTags = [],
    organRegister = 'natural_colloquial',
    zoneRatings = {},
}) {
    const mod = MODULE_INDEX.get(partId);
    const title = partName || mod?.name || '该部位';
    const basePrompt = mod?.prompt || `带着我对自己身上「${title}」的主观评价态度，结合当前文风与【性压抑与欲望烈度】，写清平时的衣物摩擦/洗浴体感与动情时的真实反应（原文未明确写有伴侣前绝不编造「他/她」）。`;

    const styleInfo = resolveActiveProseStyle({
        ...styleConfig,
        entryText: subject?.combinedCanon || entryBaseText,
        entryLabel: subject?.entryLabel || subject?.name || '',
    });
    const registerMeta = ORGAN_REGISTER_INDEX.get(organRegister) || ORGAN_REGISTERS[0];

    const baseSys = [
        String(systemPrompt ?? '').trim() || DEFAULT_SYSTEM_PROMPT,
        WORLDBOOK_ACCURACY_GUARDRAIL,
        styleInfo.promptBlock,
        styleInfo.allowArchaic && organRegister === 'natural_colloquial' ? '' : registerMeta.prompt,
    ].filter(Boolean).join('\n\n');

    const partnerGuard = subject?.hasExplicitPartner
        ? '伴侣关系严格贴合原条目设定，绝不编造原文之外的对象。'
        : '原条目未写明已有丈夫/妻子/男女友，严禁凭空冒出「他/她」或捏造既往共同性经历！';

    const tier = zoneRatings?.[partId];
    const tierNote = tier === 'fatal'
        ? '🔥 该部位被标定为我的【头号致命死穴】：必须写出一旦被精准触及防线最快失守的最高敏感梯度！'
        : tier === 'denial'
            ? '⚡ 该部位被标定为我的【嘴硬破绽区】：重点写出嘴上找借口硬撑、生理反应却当场拆台的反差！'
            : tier === 'taboo'
                ? '🔒 该部位被标定为我的【羞耻禁区】：重点写出平时羞于触碰的底线防备与越界后的背德感！'
                : '';

    const sensoryNote = [
        buildRepressionPromptBlock(repressionLevel),
        formatSensoryFocusLines(sensoryTags).join('\n'),
        buildFetishPromptBlock(fetishTags, { hasExplicitPartner: Boolean(subject?.hasExplicitPartner) }),
    ].filter(Boolean).join('\n');
    const rewriteRule = `严格遵循当前选定的【${styleInfo.badgeLabel}】、上方【性压抑与欲望烈度】及世界书全场景准确性规范（严禁使用 ~~删除线~~ 或锁死单一时间点），换一个与旧稿截然不同的生活瞬间与感官切口重写！${tierNote} ${partnerGuard} 严禁客观说明书腔与网文八股。`;

    if (protocol === 'openui') {
        return [
            { role: 'system', content: `${baseSys}\n\n${buildOpenUiProtocolPrompt()}` },
            {
                role: 'user',
                content: [
                    `角色：「${subject?.name || '我'}」`,
                    tendency.trim() ? `本次倾向：${tendency.trim()}` : '',
                    sensoryNote,
                    '原条目参考：',
                    clip(entryBaseText, 1600),
                    '当前自述全文上下文（保持我的说话脾气与文风统一）：',
                    clip(currentMarkdown, 1800),
                    '',
                    `现在**只单独重写**身体部位「${title}」(partId="${partId}") 这一张卡片：`,
                    `- 描写内容：${basePrompt}`,
                    currentPartProse ? `- 旧稿参考（必须彻底换一个切入场景与句式，严禁换汤不换药复述旧稿）：\n${currentPartProse}` : '',
                    `- 重写要求：${rewriteRule}`,
                    '',
                    '只输出**单行** openui-lang 语句（不要 root，不要围栏，分段用 \\n\\n）：',
                    `part_${partId} = BodyPartCard("${partId}", "${title}", "一句带我主观脾气与当前压抑烈度语感的私密短句", "重写后的第一人称自述正文")`,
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
                sensoryNote,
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
    styleConfig = {},
}) {
    const styleInfo = resolveActiveProseStyle({
        ...styleConfig,
        entryText: subject?.combinedCanon || entryBaseText,
        entryLabel: subject?.entryLabel || subject?.name || '',
    });
    const baseSys = [
        String(systemPrompt ?? '').trim() || DEFAULT_SYSTEM_PROMPT,
        styleInfo.promptBlock,
    ].filter(Boolean).join('\n\n');

    const partnerGuard = subject?.hasExplicitPartner
        ? '伴侣关系必须严格贴合原条目设定，绝不编造原文之外的神秘第三人。'
        : '⚠️ 原条目未明确写有丈夫/妻子/男友/女友：微调时严禁凭空冒出任何「他/她」或捏造已经发生过的共同性经历！一律通过贴身体感、独处自我试探、春梦或「倘若将来被人……」的未然假设来写透色气。';

    if (protocol === 'openui' && currentOpenUiCode.trim() !== '') {
        return [
            { role: 'system', content: `${baseSys}\n\n${buildOpenUiProtocolPrompt()}` },
            {
                role: 'user',
                content: [
                    `正在微调角色「${subject?.name || '我'}」的第一人称私密自述（当前文风：${styleInfo.badgeLabel}）。`,
                    tendency.trim() ? `本次倾向基调：${tendency.trim()}` : '',
                    partnerGuard,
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
                    '请直接输出修改后的完整 openui-lang 代码（以 `root = Dossier(...)` 开头，不要围栏，保持强烈主观角色口吻、契合所选文风且满格色气）。',
                ].filter(Boolean).join('\n'),
            },
        ];
    }

    return [
        { role: 'system', content: baseSys },
        {
            role: 'user',
            content: [
                `正在微调角色「${subject?.name || '我'}」的第一人称 Markdown 自述（当前文风：${styleInfo.badgeLabel}）。`,
                partnerGuard,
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

/**
 * 一键按新选定的整体文风改写当前成稿（保留全部人设事实与部位结构，彻底切换行文风味）
 */
export function buildStyleRestyleMessages({
    subject,
    styleConfig = {},
    tendency = '',
    currentMarkdown = '',
    currentOpenUiCode = '',
    entryBaseText = '',
    protocol = 'openui',
    pinnedStatements = [],
    systemPrompt = '',
}) {
    const styleInfo = resolveActiveProseStyle({
        ...styleConfig,
        entryText: subject?.combinedCanon || entryBaseText,
        entryLabel: subject?.entryLabel || subject?.name || '',
    });

    const instruction = [
        `请在不丢失任何设定事实、不删减任何已有身体部位卡片、且严守伴侣履历边界的前提下，将整篇自述的语言风格、句式节奏、器物用词与感官侧重**彻底改写为【${styleInfo.badgeLabel}】**！`,
        styleInfo.allowArchaic
            ? '采用流畅现代白话配适度古典器物意韵，杜绝晦涩酸腐。'
            : '顺手把旧稿里任何残留的古风话本词（如小衣、亵裤、榻上、花唇、春水、甬道、男女之事等）与 AI 八股词（如不是…而是…、泛起涟漪、指节泛白等）一并清洗为贴合角色时代的鲜活自然表达！',
    ].join('\n');

    return buildDirectorRefineMessages({
        subject,
        instruction,
        tendency,
        currentMarkdown,
        currentOpenUiCode,
        entryBaseText,
        protocol,
        pinnedStatements,
        systemPrompt,
        styleConfig,
    });
}

/**
 * 一键针对体检雷达抓出的「古风串味词 / AI网文八股词 / 越界伴侣词」执行精准洗稿净化
 */
export function buildHygienePolishMessages({
    subject,
    issuesSummary = '',
    styleConfig = {},
    tendency = '',
    currentMarkdown = '',
    currentOpenUiCode = '',
    entryBaseText = '',
    protocol = 'openui',
    pinnedStatements = [],
    systemPrompt = '',
}) {
    const instruction = [
        '【精准洗稿净化任务】：当前草稿中检出了以下破坏世界书准确性或沉浸感的问题词句，请逐处彻底改写清洗，同时保持原有身体部位结构、角色主观脾气与浓郁色气不缩水：',
        issuesSummary,
        '- 移除一切 `~~删除线涂改~~` 符号与锁死单一即时时间点（如“凌晨三点刚醒”）的小剧场外壳，改写为全时间线通用的常态准确自述；',
        '- 把所有时代错位的古风艳情套词替换为符合该角色实际时代的贴身衣物与自然现代口语；',
        '- 把所有 AI 否定对比句（「不是…而是…」）与网文八股陈词替换为具体可感的动作、触感与人物即兴碎念；',
        !subject?.hasExplicitPartner ? '- 清除一切凭空冒出的「他/她」既定性经历表述，改为独处体感、自我试探、春梦或「倘若将来……」的未然假想。' : '',
    ].filter(Boolean).join('\n');

    return buildDirectorRefineMessages({
        subject,
        instruction,
        tendency,
        currentMarkdown,
        currentOpenUiCode,
        entryBaseText,
        protocol,
        pinnedStatements,
        systemPrompt,
        styleConfig,
    });
}

export const SIM_SCENE_PRESETS = [
    {
        id: 'dim_lamp',
        label: '🌙 关灯微光',
        prompt: '【实景物理：关灯微光近身场】室内大灯已关，仅剩屏幕或门缝漏进的一线微光；暗处视觉受限使听觉（布料摩擦、压抑吞咽、细微水声）与温热呼吸触感被放大数倍。',
    },
    {
        id: 'fog_mirror',
        label: '🪞 雾镜前',
        prompt: '【实景物理：起雾穿衣镜反射场】身处蒙着半散白雾的落地镜/洗漱镜旁；哪怕她偏头不敢直视对方，余光也会在镜中撞见自己泛红眼尾与半褪凌乱的衣袜，镜面贴靠时留湿热掌印与雾气晕痕。',
    },
    {
        id: 'rain_damp',
        label: '🌧️ 雨湿微凉',
        prompt: '【实景物理：夜雨微潮温差场】刚淋过夜雨进屋，发梢衣摆与鞋袜前掌带着微凉潮气贴肤显出轮廓（未换擦前绝不凭空变干），微凉脚趾或指尖贴上滚烫掌心时激起强烈温差战栗。',
    },
    {
        id: 'thin_wall',
        label: '🧱 薄墙隔音',
        prompt: '【实景物理：薄墙怕人听见憋声场】一门或薄墙外随时可能有人走动，隔音极差！她哪怕生理上腿根发软渗水，也必须死死咬唇或捂嘴压住喘息鼻音，越憋声身体紧绷颤抖越剧烈！',
    },
];

export const SIM_SCENE_INDEX = new Map(SIM_SCENE_PRESETS.map(s => [s.id, s]));

/**
 * v3.1 多轮递进「破防追击」对手戏沙盒消息构建器：
 * 融合四阶破防链、死穴梯度、意愿表里四态、实景光学/声学物理、盲盒贴身穿搭与跨楼层「衣袜半褪牵绊 + 体表留痕总账」。
 */
export function buildMultiTurnSimMessages({
    subjectName,
    entryBaseText = '',
    resultMarkdown = '',
    effectiveAction = 'rewrite',
    userAction,
    history = [],
    currentDefense = 100,
    currentBetrayal = 0,
    zoneRatings = {},
    styleConfig = {},
    simScene = 'dim_lamp',
    wardrobeRoll = null,
    repressionLevel = DEFAULT_REPRESSION_LEVEL,
    willpowerState = DEFAULT_WILLPOWER_STATE,
    fetishTags = [],
    garmentState = '',
    traceState = '',
}) {
    const charName = subjectName || '角色';
    const hasDraft = String(resultMarkdown || '').trim().length > 0;
    const fullLore = !hasDraft
        ? String(entryBaseText || '').trim()
        : (effectiveAction === 'rewrite'
            ? resultMarkdown.trim()
            : [entryBaseText.trim(), resultMarkdown.trim()].filter(Boolean).join('\n\n'));

    const styleInfo = resolveActiveProseStyle({
        ...styleConfig,
        entryText: `${entryBaseText}\n${resultMarkdown}`,
        entryLabel: charName,
    });
    const sceneMeta = SIM_SCENE_INDEX.get(simScene) || SIM_SCENE_PRESETS[0];
    const willMeta = WILLPOWER_STATE_INDEX.get(willpowerState) || WILLPOWER_SURFACE_INNER_STATES[0];
    const repressionBlock = buildRepressionPromptBlock(repressionLevel);
    const fetishBlock = buildFetishPromptBlock(fetishTags, { hasExplicitPartner: detectExplicitPartnerInLore(fullLore) });

    const fatalList = [];
    const denialList = [];
    const tabooList = [];
    for (const [id, tier] of Object.entries(zoneRatings || {})) {
        const mod = MODULE_INDEX.get(id);
        if (!mod) continue;
        if (tier === 'fatal') fatalList.push(mod.name);
        else if (tier === 'denial') denialList.push(mod.name);
        else if (tier === 'taboo') tabooList.push(mod.name);
    }

    const wardrobeContext = wardrobeRoll?.lingerie
        ? [
            '【当前贴身衣橱 · 鞋袜叠穿 · 香氛与微时态实况】：',
            `- 贴身内衣：${wardrobeRoll.lingerie.tag}（${wardrobeRoll.lingerie.detail}）`,
            `- 鞋袜叠穿：${wardrobeRoll.hosiery.tag}（${wardrobeRoll.hosiery.detail}）`,
            `- 香氛肌理：${wardrobeRoll.scent.tag}（${wardrobeRoll.scent.detail}）`,
            `- 近身微时态：${wardrobeRoll.microTense.tag}（${wardrobeRoll.microTense.detail}）`,
        ].join('\n')
        : '';

    const sys = [
        `你现在扮演「${charName}」，进行一场多轮递进式「破防追击」近距离对手戏实测。`,
        '严格依据角色设定与私密自述中的主观性格偏见、性压抑与欲望烈度、四阶破防因果链、死穴梯度与说话腔调演出！',
        styleInfo.promptBlock,
        repressionBlock,
        willMeta.prompt || '【表里心理张力：随人设自由发挥（完全按角色原本性格决定克制、嘴硬、直球或反差节奏）】',
        fetishBlock,
        sceneMeta.prompt,
        wardrobeContext,
        '',
        '【防速通 · 衣袜半褪牵绊 · 体表留痕连续性铁律】：',
        `- 当前回合前，心理防线余量 **${currentDefense}%**，生理失守度 **${currentBetrayal}%**。`,
        `- 当前衣袜穿戴/牵绊实况：**${garmentState || wardrobeRoll?.hosiery?.tag || '日常穿戴完整'}**（未完全脱掉的衣裙、内衣与长袜必须保留真实阻隔、勒感与滑落牵绊，绝不凭空消失，既已真空或脱下也绝不重复再脱！）。`,
        `- 当前体表留痕与沾染实况：**${traceState || '干爽无留痕'}**（浅粉勒痕、汗潮、镜面掌印、唾液与湿润渗液在真正擦净前必须跨楼保留连贯！）。`,
        '- 单轮单节拍：心理防线 > 50% 时严禁一回合直接瘫软高潮投降！先演她拿伪装壳/嘴硬硬撑而耳根、呼吸、衣袜微颤悄悄拆台；唯有连续追击或命中【🔥致命死穴】才大幅破防！',
        fatalList.length ? `- 🔥 她的致命死穴：${fatalList.join('、')}` : '',
        denialList.length ? `- ⚡ 她的嘴硬破绽区：${denialList.join('、')}` : '',
        tabooList.length ? `- 🔒 她的羞耻禁区：${tabooList.join('、')}` : '',
        '- 正文写 150-260 字，喘息与嘴硬台词必须用带引号的鲜活口语写出，楼尾切在极具拉扯感的未完成悬空处。',
        '- 正文结束后，必须在最末尾单独附带一行 `<sim_meta>` JSON（严禁省略，用于驱动破防仪表盘、衣袜残留账本与追击按钮）：',
        '  `<sim_meta>{"defense":0到100新防线整数,"betrayal":0到100新生理失守整数,"stage":"当前破防阶段短名","echo":"本轮呼应部位或破绽","garment":"本轮后最新衣袜半褪/阻隔实况(18字内)","trace":"本轮后最新体表红痕/汗湿/湿润残留(18字内)","next":["追击动作1(14-24字)","追击动作2","追击动作3"]}</sim_meta>`',
    ].filter(Boolean).join('\n');

    const msgs = [
        { role: 'system', content: sys },
        {
            role: 'user',
            content: [
                '《角色人设与私密自述基准》：',
                '<character_self_lore>',
                clip(fullLore, 3800) || `角色名：${charName}`,
                '</character_self_lore>',
                '',
                history.length === 0
                    ? `【第 1 轮试探】对方此刻对你的动作或话语：\n「${userAction.trim()}」`
                    : `以上是角色基准。下面进入连续对手戏，请紧接上文继续扮演「${charName}」。`,
            ].join('\n'),
        },
    ];

    if (history.length > 0) {
        for (const turn of history.slice(-6)) {
            msgs.push({ role: 'user', content: `对方动作/话语：「${turn.userAction}」` });
            msgs.push({ role: 'assistant', content: turn.rawReply || turn.prose });
        }
        msgs.push({
            role: 'user',
            content: `【第 ${history.length + 1} 轮追击（防线 ${currentDefense}% / 失守 ${currentBetrayal}% / 衣袜：${garmentState || '穿戴中'} / 留痕：${traceState || '微热'}）】对方紧接着对你的动作或话语：\n「${userAction.trim()}」`,
        });
    }

    return msgs;
}

/** 兼容旧单轮调用签名 */
export function buildSandboxSimMessages(opts) {
    return buildMultiTurnSimMessages(opts);
}

/**
 * 解析多轮试戏输出（流式途中安全剥离未闭合的 `<sim_meta>`，完成后提取防线数值、衣袜牵绊、体表留痕与 3 条动态追击建议）
 */
export function parseSimTurnOutput(rawText, {
    prevDefense = 100,
    prevBetrayal = 0,
    prevGarment = '日常穿戴完整',
    prevTrace = '干爽无留痕',
} = {}) {
    const raw = String(rawText ?? '');
    const metaStart = raw.indexOf('<sim_meta>');
    const cleanProse = (metaStart !== -1 ? raw.slice(0, metaStart) : raw.replace(/<sim_meta[\s\S]*$/i, '')).trim();

    let defense = Math.max(0, prevDefense - 22);
    let betrayal = Math.min(100, prevBetrayal + 24);
    let stage = defense > 65 ? '第二阶 · 生理拆台' : defense > 30 ? '第三阶 · 半推半就' : '第四阶 · 濒临失守';
    let echo = '';
    let garment = prevGarment;
    let trace = prevTrace;
    let nextMoves = [];

    const metaMatch = raw.match(/<sim_meta>\s*([\s\S]*?)\s*<\/sim_meta>/i);
    if (metaMatch) {
        try {
            const parsed = JSON.parse(metaMatch[1]);
            if (Number.isFinite(Number(parsed.defense))) {
                defense = Math.max(0, Math.min(100, Math.round(Number(parsed.defense))));
            }
            if (Number.isFinite(Number(parsed.betrayal))) {
                betrayal = Math.max(0, Math.min(100, Math.round(Number(parsed.betrayal))));
            }
            if (parsed.stage) stage = String(parsed.stage).slice(0, 24);
            if (parsed.echo) echo = String(parsed.echo).slice(0, 48);
            if (parsed.garment) garment = String(parsed.garment).trim().slice(0, 36);
            if (parsed.trace) trace = String(parsed.trace).trim().slice(0, 36);
            if (Array.isArray(parsed.next)) {
                nextMoves = parsed.next.map(s => String(s ?? '').trim()).filter(Boolean).slice(0, 3);
            }
        } catch {
            // JSON 残缺时使用启发式回退
        }
    } else {
        const legacyEcho = cleanProse.match(/（呼应部位[:：]([^）]+)）/);
        if (legacyEcho) echo = legacyEcho[1].trim();
    }

    return {
        prose: cleanProse,
        defense,
        betrayal,
        stage,
        echo,
        garment,
        trace,
        nextMoves,
    };
}

/**
 * 「✨ 将试戏中撞出的鲜活新破绽淬炼补入自述」：从多轮试戏实录中提炼一张第一人称 `BodyPartCard` 补丁
 */
export function buildExtractSimTellMessages({
    subject,
    simHistory = [],
    entryBaseText = '',
    currentMarkdown = '',
    styleConfig = {},
}) {
    const charName = subject?.name || '我';
    const styleInfo = resolveActiveProseStyle({
        ...styleConfig,
        entryText: subject?.combinedCanon || entryBaseText,
        entryLabel: charName,
    });

    const transcript = simHistory
        .slice(-4)
        .map((t, i) => `[第${i + 1}轮]\n对方：${t.userAction}\n${charName}反应：${t.prose}`)
        .join('\n\n');

    const moduleHint = MODULES.map(m => `${m.id}(${m.name})`).join(', ');
    const partnerRule = subject?.hasExplicitPartner
        ? '可自然呼应伴侣互动细节。'
        : '⚠️ 原设未写明既定伴侣：提炼回世界书自述时，必须把刚才试戏中暴露的敏感反应转化为「我自己的常态身体软肋与未然假想（要是真被人这样欺负……）」，严禁使用 ~~删除线~~，也绝不把临时试戏写成过去既定性史！';

    return [
        {
            role: 'system',
            content: `${DEFAULT_SYSTEM_PROMPT}\n\n${WORLDBOOK_ACCURACY_GUARDRAIL}\n\n${styleInfo.promptBlock}\n\n${buildOpenUiProtocolPrompt()}`,
        },
        {
            role: 'user',
            content: [
                `角色：「${charName}」`,
                '刚刚在破防试戏沙盒中演出了以下高张力对手戏：',
                '<sandbox_transcript>',
                clip(transcript, 2400),
                '</sandbox_transcript>',
                '',
                '当前已有的第一人称自述草稿：',
                clip(currentMarkdown, 1800),
                '',
                '任务：请从刚才试戏中角色**最新暴露的最抓人的一处身体/声音/小动作破绽**，淬炼成 **1 张第一人称 `BodyPartCard`** 补入她的自述档案！',
                `- 如果该反应恰好对应某个标准部位（可选 ID：${moduleHint}），就用该标准 \`partId\` 并融合深化；如果是全新的独特癖好/小动作切面，可用 \`custom_sim\` 作为 \`partId\` 并起一个带感的 4-7 字 \`partName\`。`,
                `- ${partnerRule}`,
                '- 只输出**单行** openui-lang 语句（不要 root，不要代码块围栏，段落换行用 `\\n\\n`）：',
                'part_<partId> = BodyPartCard("<partId>", "<部位或癖好名>", "<一句主观嘴硬或羞耻引子>", "<120-200字第一人称自述正文>")',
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
