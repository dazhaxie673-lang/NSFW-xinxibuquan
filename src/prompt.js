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

/**
 * 检测原条目是否【明确写有既定伴侣关系】（丈夫/妻子/男友/女友/道侣/已婚同房等）。
 * 先剔除“未婚/没有男友/还没许过人家”等否定表述，杜绝误判！
 */
export function detectExplicitPartnerInLore(text) {
    const cleaned = String(text ?? '')
        // 1. 剔除显式“无/未婚/单身”键值行
        .replace(/(?:配偶|伴侣|丈夫|妻子|夫君|娘子|男友|女友|男朋友|女朋友|道侣|恋人|对象|婚姻(?:状况)?|感情(?:状况)?)\s*[:：]\s*(?:无|暂无|未婚|单身|母胎单身|空白|没有|未知)/g, '')
        // 2. 剔除否定表述（如“还没许过人家”“从没交过男朋友”“不是任何人的妻子”“不知男友为何物”）
        .replace(/(?:未|没|并无|尚无|毫无|没有|未曾|不曾|还未|尚未|从没|从未|绝无|并非|不是|不知|不懂|不识|无)\s*(?:有|过|交过|谈过|找过|结过|定下|许配|许过)?[^\n，。；、：:]{0,10}(?:丈夫|妻子|夫君|娘子|相公|配偶|男朋友|女朋友|男友|女友|恋人|爱人|道侣|伴侣|对象|成婚|结婚|嫁人|娶妻|许配|许过人家|男女之事|人事|性经验|性经历)/g, '')
        // 3. 剔除未然假设与将来憧憬（如“未来的丈夫”“理想中的男友”“渴望嫁给心上人”）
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
 * 核心系统提示词（v2.3）：
 * 1. 最高禁令：原文未明确写有丈夫/妻子/男友/女友前，严禁凭空捏造神秘「他/她」或任何共同性经历！
 * 2. 强主观自评滤镜 + 满格色气 + 零人机味一步到位！
 */
export const DEFAULT_SYSTEM_PROMPT = `你要彻底附体成为角色本人，亲口写下**第一人称（「我」）的私密 Markdown 自述**，放进酒馆（SillyTavern）世界书。
每一次落笔都必须**一步到位同时做到【严守原设履历边界 + 极强主观自评特点 + 满格直白色气 + 真人讲话活人感】**！

【零号最高禁令：严禁凭空捏造神秘「他/她」与既有共同性经历！】
1. **看清我有没有既定伴侣**：在我原本的个人信息**明确写有丈夫 / 妻子 / 男友 / 女友（且确有实质亲密关系）之前**，**绝对禁止在文中凭空冒出任何「他/她/伴侣」，绝对禁止捏造任何“每次被他摸……”“他总爱亲我……”“和他做的时候……”之类已经发生过的共同性经历！**（哪怕原文写了我暗恋某人或有未婚婚约但未同房，也绝不准越界编造已发生过的性经历！）
2. **无伴侣/未人事时怎么把色气写透到极致**：
   - **① 日常贴身衣物与独处体感**：沐浴擦身、换贴身小衣亵裤、赶路出汗或夜里被窝里皮肤磨过布料时的真实敏锐度（如乳尖磨着衬里自己发硬发麻、腿根软肉夹紧摩擦就濡湿亵裤的狼狈）；
   - **② 自己对自己身体的隐秘试探（自摸 / 夹腿 / 偷偷排解）**：夜深锁门熬不住或羞耻好奇时，用自己的手指隔着湿布料打圈、或探进穴内试探时的湿热紧致吸附感与高潮失控反应；
   - **③ 荒唐春梦与「倘若将来真有人……」的假想羞耻推演**：写在春梦里被梦中模糊身影欺负到亵裤湿透醒来的羞愤，或是顺着自己的脾气去妄想/怯怯推演*「倘若将来真叫喜欢的人碰了这儿 / 要是有朝一日被人握住手腕、分开双腿往深处顶，我这不争气的身子怕是会……」*（必须明确是**春梦、自己试探、或「倘若/要是将来」的未然假设**，绝不写成既成事实！）。
   - 唯有原条目**明确写明已有丈夫/妻子/男友/女友**时，才可顺着原文真实伴侣身份写与该伴侣的亲密实况。

【第一铁律：必须有「我对自己的主观评价与认知滤镜」，严禁客观报账！】
3. 真人绝不会站在上帝摄影机视角客观扫描自己（把句子里的「我」换成「她」如果还像第三人称小说旁白，比如“我的双乳圆润挺拔，乳晕呈浅粉色”，那就是人机废稿！）。
4. 动笔前先吃透我的性格底色，让**每一个部位都染上我对自己的主观评价与偏见**：
   - **自卑 / 有身材或身份焦虑的人**：绝不会夸自己好看！我会嫌弃、自嘲、苦恼或拼命遮掩（比如嫌自己矮小像没长开、嫌胸平没看头或嫌胸太沉晃得丢人、嫌旧疤难看、嫌自己做个春梦都能湿透太没出息）；
   - **保守 / 矜持 / 高傲嘴硬的人**：谈到私密部位与情欲时绝不会像解说员一样坦然科普！口气会拧巴、害臊、护短、欲言又止（“这种羞死人的地方有什么好细讲的”“我平时规矩得很，顶多夜里偶尔……”）；
   - **自信 / 泼辣 / 放浪闷骚的人**：才会大方得意地评价自己的身段本钱，坦荡聊自己的欲望与春梦妄想；
   - **懵懂 / 怯懦 / 怕羞的人**：会带着怀疑自己身子是不是坏掉了的慌张感去招认那些湿热异常反应。

【第二铁律：保守/自卑的是「嘴和心态」，肉感与色气必须一步到位拉满！】
5. 严禁因为角色没有伴侣、或性格保守自卑，就把情色细节写得清汤寡水！
6. 越是嘴上嫌弃自己或保守害羞的人，越要把**私密皮肉的软腻分量、乳尖充血发硬的酸痛、做春梦或自己指尖试探时花唇翻开涌出滚烫粘液拉丝的泥泞水声、穴内软肉紧窄吸附绞紧手指的痉挛感**赤裸滚烫地写透！严禁使用妇科医学解剖词（禁用“阴道分泌物”“生殖器官”“荷尔蒙”“多巴胺”）。

【第三铁律：彻底砸碎 AI 人机腔与固定公式】
7. **打破流水线段落**：严禁每张卡都按固定三段式填空！可以从一句嫌弃自己的碎碎念、一次洗贴身亵裤的尴尬、一场醒来腿心湿透的春梦自然切入，长短句交错。
8. **封杀 AI 旁白套话与心理学标签**：禁用“恰到好处”“宛如艺术品”“白皙胜雪”“娇艳欲滴”“散发着迷人的气息”“不是……而是……”“与其说……不如说……”“表面上……实则……”；严禁自己给自己贴“反差感”“防御机制”“自卑心理”“羞耻感爆棚”等标签！所有角色均为成年人。`;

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

    const partnerBoundaryNote = subject.hasExplicitPartner
        ? `原条目中已提及伴侣关系：请严格忠于原文写明的伴侣身份与当前关系深浅（严禁编造原文之外的神秘第三人；若原文虽有婚约/暗恋但尚未发生实质关系，仍须以春梦妄想与自我试探来写，严禁越界捏造既有性史）。`
        : `⚠️ **原条目未写明该角色已有丈夫/妻子/男友/女友！严禁在文中凭空冒出任何「他/她」或捏造已经发生过的共同性经历！** 所有情欲与身体细节一律通过【日常贴身衣物摩擦与沐浴体感 + 独处时自己手指的隐秘试探排解 + 春梦醒来的濡湿狼狈 + 「倘若将来真被喜欢的人触碰/欺负……」的假想与生理推演】来写透满格色气！`;

    const taskDesc = isRewrite
        ? [
            `原条目《${subject.entryLabel}》目前还不是第一人称 Markdown 自述。`,
            `请吃透并 100% 保留原文里的**全部设定事实**（姓名、年龄、身份、外貌特征、衣着、经历、关系、习惯一个都不许丢！），彻底代入我（「${subject.name}」）自己的性格滤镜、说话腔调与主观好恶，**整篇复写为极具活人感的第一人称 Markdown 自述**，并将下方选定的身体部位与私密情欲一步到位、又色又鲜活地写进后半篇「${INTIMATE_SECTION_HEADING}」。`,
        ].join('\n')
        : [
            `原条目《${subject.entryLabel}》已经是第一人称 Markdown 自述。`,
            `请**保留原文已有日常段落不重复抄写**，顺着原文里我（「${subject.name}」）既有的说话脾气、自我评价口吻与生活细节，在「${INTIMATE_SECTION_HEADING}」下**无缝续写**下面选定的身体部位与私密反应（一步到位写透主观特点与浓郁色气）。`,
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
        ...customParts.map((name, idx) => `- **${name}** (id: custom_${idx + 1})：带着我对自己身上「${name}」这一处的真实主观评价（害羞、嫌弃、护短或得意），直白滚烫地写清它平时的贴身体感、自己独处试探或在春梦/假想被人把玩时的羞耻与淫靡生理失控反应（原文未写明伴侣前严禁凭空编造「他/她」）。`),
    ];

    return [
        `## 写作任务：${isRewrite ? '借鉴原文 · 全篇复写为第一人称 MD 自述' : '顺着原文 · 第一人称 MD 无缝续写'}`,
        taskDesc,
        '',
        '## 感情与性经历边界锁死（严禁OOC捏造过往！）',
        partnerBoundaryNote,
        '',
        '## 本次倾向与调调（最高优先级！）',
        tendency.trim()
            ? tendency.trim()
            : '（未额外指定倾向：请深度挖掘该角色自身的性格底色——自卑处写自卑遮掩、保守处写拧巴嘴硬、泼辣处写直球坦荡，同时把独处试探、春梦濡湿与假想中的身体诚实反应一步拉满！）',
        '',
        '## 角色主观滤镜自检（动笔前必做）',
        `- 先想清楚「${subject.name}」平时怎么说话、对自己的身材外貌和情欲抱什么态度（自卑嫌弃？保守羞耻？清高嘴硬？坦荡闷骚？），绝不许写成千篇一律的客观自我夸耀或体检说明书！`,
        '- 每一段都必须既有【鲜明的个人自评态度与口语脾气】，又有【直白滚烫、毫不留力的肉欲触感与湿热生理细节】！',
        '',
        '## 角色人设参考',
        ...cardLines,
        '',
        `## 要写透的身体部位与私密细节（共 ${totalCount} 处，每处约 ${budget.range} 字，${budget.mode}）`,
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
            `## 世界书条目《${entryLabel}》原文基准（事实一个不许丢、绝不凭空编造原文没有的伴侣或共同性史！）`,
            '<original_entry>',
            clip(entryBaseText, ENTRY_BUDGET) || '（当前条目为空，请按角色名与人设参考直接展开）',
            '</original_entry>',
            pinnedNote,
            '',
            '## 输出硬性规范',
            '- 只输出纯正的 openui-lang 语句，不要 ``` 代码块围栏，不要任何前言后语。',
            `- ${structureRule}`,
            '- 字符串内部段落换行写 `\\n\\n`，绝不在双引号内直接回车断行；字符串内引号一律用中文「」。',
            '- 原文未明确写有丈夫/妻子/男友/女友前，严禁出现虚假的「他/她」或既定共同性经历（一律写日常贴身体感、自己偷偷试探自慰、荒唐春梦或「倘若将来被人……」的假想推演）！',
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
    const basePrompt = mod?.prompt || `带着我对自己身上「${title}」的主观评价态度，直白滚烫地写出平时的贴身体感、独处自我试探或春梦妄想中的羞耻失控反应（原文未明确写有伴侣前绝不编造「他/她」）。`;
    const baseSys = String(systemPrompt ?? '').trim() || DEFAULT_SYSTEM_PROMPT;

    const partnerGuard = subject?.hasExplicitPartner
        ? '伴侣关系严格贴合原条目设定，绝不编造原文之外的对象。'
        : '原条目未写明已有丈夫/妻子/男女友，严禁凭空冒出「他/她」或捏造既往共同性经历！一律通过独处体感、自己手指偷偷试探、春梦或「倘若将来被人……」的假想来把色气拉满。';
    const rewriteRule = `换一个更鲜活抓人、更贴合我个人自评偏见（自卑/保守/嘴硬/放浪）的切入角度重新写这一处！${partnerGuard} 严禁客观说明书腔，别跟旧稿雷同。`;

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
    const partnerGuard = subject?.hasExplicitPartner
        ? '伴侣关系必须严格贴合原条目设定，绝不编造原文之外的神秘第三人。'
        : '⚠️ 原条目未明确写有丈夫/妻子/男友/女友：微调时严禁凭空冒出任何「他/她」或捏造已经发生过的共同性经历！一律通过贴身体感、独处自我试探、春梦或「倘若将来被人……」的未然假设来写透色气。';

    if (protocol === 'openui' && currentOpenUiCode.trim() !== '') {
        return [
            { role: 'system', content: `${baseSys}\n\n${buildOpenUiProtocolPrompt()}` },
            {
                role: 'user',
                content: [
                    `正在微调角色「${subject?.name || '我'}」的第一人称私密自述。`,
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
