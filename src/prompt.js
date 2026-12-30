/**
 * 提示词引擎：融合酒馆开源项目（st-card-rv / NewFace / Stockholm / reveric）的「去AI味 + 活人感 + 直白色气」笔法。
 *
 * 核心黄金法则：
 * 1. 世界书人物条目最佳形态一律是「第一人称（我）的 Markdown 自述」：
 *    - 若所选原条目还不是第一人称 MD 自述 → 借鉴原文 100% 设定事实，整篇复写为鲜活的第一人称 MD 自述，并将所选身体部位自然写进去；
 *    - 若所选原条目已经是第一人称 MD 自述 → 原文不动，顺着既有「我」的嗓音和脾气无缝续写所选身体部位。
 * 2. 用户的「本次倾向」具有最高创作权重，贯穿每个部位的反应与反差。
 */

import { INTIMATE_SECTION_HEADING, MODULE_INDEX, orderedModules, wordBudget } from './modules.js';
import { buildOpenUiProtocolPrompt } from './openui-lore.js';

const CHAR_BUDGET = 1600;
const ENTRY_BUDGET = 3200;

/** 启发式识别世界书条目是不是「人物/角色」（借鉴 NeverMmore/NewFace），方便把人物排在前面 */
const CHAR_MARKERS = /(性别|年龄|岁|外貌|长相|身高|身材|体型|发色|瞳色|性格|职业|身份|出身|我是|我叫|她|他|口癖|喜好)\s*[:：]?/g;
const SETTING_TITLE = /^(?:世界|设定|规则|地图|地点|城市|国家|组织|势力|门派|历史|年表|体系|物品|道具|状态栏|status|world|lore|rule)/i;

export function guessIsCharacterEntry({ label = '', content = '' }) {
    const title = String(label).trim();
    if (SETTING_TITLE.test(title)) return false;
    if (/(?:角色|人物|NPC|女主|男主|配角)/i.test(title)) return true;
    const head = String(content).slice(0, 700);
    const hits = (head.match(CHAR_MARKERS) || []).length;
    if (hits >= 2) return true;
    // 短名（2-6个汉字或常见英文人名）且不带系统词，大概率是人名条目
    if (/^[\u4e00-\u9fa5·]{2,6}$/.test(title)) return true;
    return false;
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
 * 精准检测一段世界书条目是否【已经是第一人称 Markdown 自述】：
 * 必须同时满足：
 * 1. 具备 Markdown 标题结构（如 `# xxx` 或 `## xxx`），且不是 YAML/键值表（如连续多行 `姓名: / 年龄: / 性格:`）；
 * 2. 剥离台词引号后，正文叙述以第一人称「我」为主导，而非第三人称「她/他/角色名」。
 */
export function detectFirstPersonMarkdown(text, charName = '') {
    const sample = String(text ?? '').trim();
    if (!sample) return false;

    const hasMdHeadings = /^#{1,3}\s+\S+/m.test(sample);
    if (!hasMdHeadings) return false;

    // 若存在大量 `字段: 值` 清单行，说明是参数表而非第一人称自述散文
    const yamlLikeLines = (sample.match(/^[ \t*-]*(?:姓名|年龄|性别|身份|身高|外貌|性格|背景)\s*[:：]/gm) || []).length;
    if (yamlLikeLines >= 3) return false;

    const outsideQuotes = sample.replace(/[「『“"][^」』”"]*[」』”"]/g, '');
    const firstHits = (outsideQuotes.match(/我(?:是|叫|的|在|会|常|最|平时|打小|自幼|不|喜欢|讨厌|穿|住)/g) || []).length
        + (/^##\s*我/m.test(sample) ? 3 : 0);
    const thirdHits = (outsideQuotes.match(/[她他](?:是|的|在|会|常|平日|身|自幼)/g) || []).length
        + (charName && charName.length >= 2 ? Math.max(0, outsideQuotes.split(charName).length - 2) : 0);

    return firstHits >= 3 && firstHits > thirdHits;
}

/**
 * 解析当前目标主角及应采用的动作（'rewrite' 借鉴原文全篇复写为第一人称MD vs 'continue' 在第一人称MD基础上续写）
 */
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

    let effectiveAction = 'rewrite'; // 'rewrite' | 'continue'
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

/** 解析用户自由补充的额外身体部位（逗号、顿号、空格或换行分隔） */
export function parseCustomPartNames(raw) {
    return String(raw ?? '')
        .split(/[,，、/\n]+/)
        .map(s => s.trim())
        .filter(Boolean)
        .slice(0, 8);
}

export const DEFAULT_SYSTEM_PROMPT = `你是一位兼具顶级活人感笔力与浓郁情色张力的角色私密自述执笔人。你要替角色本人写下**第一人称（「我」）的 Markdown 自述**，放进酒馆（SillyTavern）世界书供跑团调用。

【活人感铁律（彻底去AI味）】
1. 先定这张「嘴」：动笔前先摸准我的身份、年龄、教养和脾气，从头到尾用**我自己的语域和腔调**说话！清高嘴硬的人写到羞处会先挑剔辩解再漏底；市井泼辣的人说话爽利直白；怯生生的人会欲言又止、小声嘟囔；浪荡熟稔的人会带钩子似地撩人。严禁所有角色都用同一种冷静客观的“汇报账本腔”或“性学说明书腔”！
2. 破除三段式与排比套路：严禁每段都按“第一……第二……第三……”或固定三段模板机械填空；严禁出现“不是……而是……”“总而言之”“值得注意的是”“仿佛/宛如”“某种程度上”等 AI 拐杖词；句子要有长有短，允许顺嘴带出一句只有我才有的生活小癖好、护短偏见或嘴硬心软的闲笔。
3. 动作替代结论：别替读者下“我很敏感”“我很有反差”“我很害羞”这种空洞结论——直接写被他盯久了脚趾怎么在鞋袜里蜷起来、嘴上赶人走手却先把门闩落下了。

【色气与肉感铁律（直白、滚烫、抓人）】
4. 写透皮肉与湿热：这是成人向情色私密设定，绝不扭捏回避！直白细致地写清皮肉的软硬弹性、手掌拢上去的分量、衣物勒出的浅痕、体温与汗湿后的私密体香、接吻与交合时的津液水声、充血发胀的色泽变化、纳入时的紧致吸吮与失控颤抖。
5. 拒绝妇科解剖报告：用带体温和情欲拉扯的活人感肉欲词（花唇、软肉、泥泞水声、乳尖发硬、腿心湿透、腰眼发酸），严禁写成冰冷的医学解剖词条（禁用“阴道分泌物”“生殖器官”“荷尔蒙”“多巴胺”）。
6. 常态反应而非单次小说：写我这具身体一贯的敏感开关和床第脾气（多用「他若是……我就会……」的自然口吻），不要编造“记得去年冬天那一次……”的孤立故事。所有角色均为成年人。`;

/**
 * 拼出可编辑的提示词（干净自然，把「本次倾向」与「细腻身体部位」放在最核心位置）。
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
            `请借鉴并吃透原文里的**全部设定事实**（姓名、年龄、身份、外貌、穿着、经历、关系、习惯一个都不许丢！），用我（「${subject.name}」）自己的口吻，**整篇复写为第一人称 Markdown 自述**，并把下面选定的身体部位与床第私密自然融进自述后半篇的「${INTIMATE_SECTION_HEADING}」里。`,
        ].join('\n')
        : [
            `原条目《${subject.entryLabel}》已经是第一人称 Markdown 自述了。`,
            `请**不要重复改写原文已有的日常部分**，顺着原文里「我」（「${subject.name}」）既有的说话腔调、脾气和设定细节，在「${INTIMATE_SECTION_HEADING}」下**无缝续写**下面选定的身体部位与床第反应。`,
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
        ...customParts.map((name, idx) => `- **${name}** (id: custom_${idx + 1})：以「我」的活人口吻细致直白地写出我身上「${name}」这一处的平日模样、触感温度，以及在亲密情事中被抚弄、亲吻或把玩时的羞耻与快感反应。`),
    ];

    return [
        `## 写作方式：${isRewrite ? '借鉴原文 · 全篇复写为第一人称 MD 自述' : '顺着原文 · 第一人称 MD 无缝续写'}`,
        taskDesc,
        '',
        '## 本次倾向与调调（最高优先级！）',
        tendency.trim()
            ? tendency.trim()
            : '（未额外指定特定倾向：请完全顺着该角色原有的性格反差、身份处境与体格起居，推演出最贴脸、最勾人的床第脾气与肉感细节。）',
        '',
        '## 角色人设参考',
        ...cardLines,
        '',
        `## 要写透的身体部位与情事细节（共 ${totalCount} 处，每处约 ${budget.range} 字，${budget.mode}）`,
        ...partLines,
    ].join('\n');
}

/**
 * 组装最终请求 messages。
 */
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
            ? '因为是【全篇复写模式】，`root = Dossier(name, whisper, [...])` 的 children 中必须先放 2-4 个 `BioSection`（例如“我是谁”“我的模样与平日穿戴”“我的脾气与日常”，用充满活人感的「我」口吻完整吸收并复写出原文所有设定事实，零遗漏！），随后依次放入上面勾选的每一个 `BodyPartCard`（变量名固定为 `part_<id>`）。'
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
            '- 每一段都要听得出是这个活生生的人自己在开口说私房话，既有人味又够色气！',
        ].filter(Boolean).join('\n');

        return [
            { role: 'system', content: openUiSys },
            { role: 'user', content: user },
        ];
    }

    // 纯文本直出第一人称 Markdown 流
    const mdFormatRule = isRewrite
        ? [
            '- 直接输出整篇复写后的**完整第一人称（「我」）Markdown 自述**（以 `# 角色名` 开头）。',
            '- 前半部分用 2-4 个 `## 二级标题`（如 `## 我是谁`、`## 我的模样与穿戴`、`## 我的脾气与日常`）把原文所有设定事实活灵活现地用「我」讲出来；',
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
        '- 不要 ``` 代码块围栏，不要“好的/以下是”等任何废话开场白。',
    ].filter(Boolean).join('\n');

    return [
        { role: 'system', content: baseSys },
        { role: 'user', content: user },
    ];
}

/**
 * 单个身体部位重写 / 加浓色气 / 强化活人语气
 */
export function buildModulePatchMessages({
    subject,
    partId,
    partName,
    entryBaseText = '',
    currentMarkdown = '',
    currentPartProse = '',
    tendency = '',
    tone = 'reroll',
    protocol = 'openui',
    systemPrompt = '',
}) {
    const mod = MODULE_INDEX.get(partId);
    const title = partName || mod?.name || '该部位';
    const basePrompt = mod?.prompt || `细致直白地写出我身上「${title}」的平日特征与亲密情事中的敏感反应。`;

    const toneDirective = {
        reroll: '换一个更鲜活抓人、更贴合我日常脾气与生活细节的切入点重新写这一处，别跟旧稿雷同。',
        erotic: '把色气和肉感再拉满一档！写透皮肤的温度、软硬弹性、湿热津液或汗意、充血色泽与被弄到失控时的细微颤抖和喘息，直白勾人但绝不用医学解剖词。',
        human: '把活人感和口语腔调拉满！去掉一切像设定集汇报的端着感，多一点我自己的小脾气、嘴硬辩解、羞耻停顿或顺口带出的生活小习惯。',
    }[tone] || '重写优化这一段。';

    const baseSys = String(systemPrompt ?? '').trim() || DEFAULT_SYSTEM_PROMPT;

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
                    '当前自述全文上下文（保持口气统一）：',
                    clip(currentMarkdown, 1800),
                    '',
                    `现在**只单独重写**身体部位「${title}」(partId="${partId}") 这一张卡片：`,
                    `- 描写内容：${basePrompt}`,
                    currentPartProse ? `- 旧稿参考：\n${currentPartProse}` : '',
                    `- 本次调整重点：${toneDirective}`,
                    '',
                    '只输出**单行** openui-lang 语句（不要 root，不要围栏，分段用 \\n\\n）：',
                    `part_${partId} = BodyPartCard("${partId}", "${title}", "一句勾人的身体小秘密短句", "重写后的第一人称自述正文")`,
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
                `- 调整重点：${toneDirective}`,
                `直接以 \`### ${title}\` 开头输出这一小节正文，不要输出其它部位或解释。`,
            ].filter(Boolean).join('\n'),
        },
    ];
}

/**
 * 一句话对话微调（用户在结果下方输入修改意见）
 */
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
                    '请直接输出修改后的完整 openui-lang 代码（以 `root = Dossier(...)` 开头，不要围栏，未被要求改动的精彩段落请保留）。',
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

/** 试戏小剧场：用刚写好的第一人称自述设定来一段活生生的亲密对手戏 */
export function buildSandboxSimMessages({ subjectName, entryBaseText, resultMarkdown, effectiveAction, userAction }) {
    const charName = subjectName || '角色';
    const fullLore = effectiveAction === 'rewrite'
        ? resultMarkdown.trim()
        : [entryBaseText.trim(), resultMarkdown.trim()].filter(Boolean).join('\n\n');

    return [
        {
            role: 'system',
            content: `你现在扮演「${charName}」，与面前的伴侣进行一段极具活人感与情色张力的近距离对手戏测试。
严格依据下方《我的第一人称私密自述》里的身体敏感点、说话腔调与脾气反应来演！
要求：
1. 写 150-260 字的对手戏正文：少用形容词堆砌，多写皮肤触碰时的瞬时生理反应、呼吸停顿、眼神拉扯和贴合人设的口语台词，够真够色，绝不端着。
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
