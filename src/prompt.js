/**
 * Prompt 组装：以「选定世界书中的角色条目 → 无缝续写补全 NSFW 设定」为核心主流程，
 * 同时支持顺应原文人称/第一人称自述/整篇重铸、单模块手术级重骰、导演对话返修与 RP 试戏沙盒。
 */

import { PERSPECTIVE_MODES, VOICE_LENSES } from './const.js';
import { APPEND_ANCHOR, MODULE_INDEX, orderedModules, wordBudget } from './modules.js';
import { buildOpenUiProtocolPrompt } from './openui-lore.js';

const CHAR_BUDGET = 1600;
const ENTRY_BUDGET = 3000;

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
 * 智能解析「当前续写主角」：
 * 以用户在世界书中选定的【角色条目】为第一主角！
 * - 如果当前打开的角色卡与该世界书条目同名（或名字互相包含/命中触发词），且启用了联动，才合并角色卡详情；
 * - 如果用户在多角色世界书里选的是另一个配角/NPC 条目（甚至没打开任何角色卡），直接从该世界书条目本身提取角色名与人设，绝不串卡！
 */
export function resolveTargetSubject({ entryLabel = '', entryKeys = [], entryBaseText = '', activeCard = null, linkActiveCard = true }) {
    const cleanEntryName = String(entryLabel ?? '')
        .replace(/^[\[【(（][^\]】)）]+[\]】)）]\s*/, '')
        .replace(/\s*[·\-—:：]\s*(?:人物|角色|设定|档案|基础).*$/, '')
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
    const detectedPerspective = detectEntryPerspective(entryBaseText, cleanEntryName || cardName);

    return {
        name: cleanEntryName || cardName || '目标角色',
        entryLabel: entryLabel || cleanEntryName || cardName || '目标条目',
        linkedCard: useCard ? activeCard : null,
        cardMismatch: Boolean(activeCard && cardName && cleanEntryName && !cardMatchesEntry),
        activeCardName: cardName,
        tags: useCard ? (activeCard.tags ?? []) : [],
        detectedPerspective, // 'first' | 'third'
    };
}

/** 自动嗅探所选世界书条目原本是用第一人称「我」还是第三人称写的 */
export function detectEntryPerspective(text, charName = '') {
    const sample = String(text ?? '').trim();
    if (!sample) return 'third';
    // 去掉对白引号内容后再统计叙述人称，防止角色台词里的"我"干扰判断
    const outsideQuotes = sample.replace(/[「『“"][^」』”"]*[」』”"]/g, '');
    const firstMatches = (outsideQuotes.match(/我(?:是|的|在|会|常|从|自幼|平日|身|不)/g) || []).length
        + (/^#\s+.*\n+##\s*我/m.test(sample) ? 4 : 0);
    const thirdMatches = (outsideQuotes.match(/[她他](?:是|的|在|会|常|平日|身)/g) || []).length
        + (charName ? (outsideQuotes.split(charName).length - 1) : 0);
    return firstMatches > thirdMatches && firstMatches >= 2 ? 'first' : 'third';
}

function clip(text, budget) {
    const value = String(text ?? '').trim();
    if (value.length <= budget) return value;
    return `${value.slice(0, budget)}\n…（后文省略）…`;
}

export function findVoiceLens(lensId) {
    return VOICE_LENSES.find(item => item.id === lensId) ?? VOICE_LENSES[0];
}

export function findPerspectiveMode(modeId) {
    return PERSPECTIVE_MODES.find(item => item.id === modeId) ?? PERSPECTIVE_MODES[0];
}

/** 把模块定义中的 `以“我”的口吻` 动态适配到目标人称 */
function adaptModuleInstruction(instruction, effectivePerson, subjectName) {
    const raw = String(instruction ?? '');
    if (effectivePerson === 'first') return raw;
    return raw
        .replace(/以[“"「]我[”"」]的口吻/g, `顺应原条目的第三人称视角（以「${subjectName}」/「她(他)」为主语，严禁突兀变成第一人称“我”）`)
        .replace(/我的/g, '其')
        .replace(/我对自己/g, '其对自身')
        .replace(/我对/g, '其对')
        .replace(/我平时/g, '平日里')
        .replace(/我身上/g, '身上')
        .replace(/我心底/g, '心底')
        .replace(/我最/g, '最')
        .replace(/我方/g, '己方');
}

export const DEFAULT_SYSTEM_PROMPT = `你是一位深谙成人文学与角色心理的世界书设定师。你的核心工作是细读世界书中已有的某个角色条目，在不破坏、不篡改、不重复已有设定的前提下，顺着该角色的性格、体格、身份与处境，为其**无缝续写补全**私密与情事设定模块。

【续写铁律】
1. 原设零冲突：所选角色条目原文中的年龄、身份、外貌、伤痕、关系、经历是绝对基准，续写内容必须严丝合缝从这些既有设定里长出来，不许跟原文自相矛盾。
2. 锚定人设反差：一切床第反应必须源于角色的日常性格与起居。高傲者写体面崩塌前的挣扎，害羞者写忍耐与失控，冷淡者写生理背叛理智，绝不写成千篇一律的空洞发情机器。
3. 感官替代解剖学：禁用医学教科书腔（生殖器、阴道分泌物、性交）和空洞网文套话（很性感、很舒服、白幼瘦）。改用体温、湿度、气味转化、黏腻水声、肌肉微动作、呼吸失序与视线躲闪。
4. 触发式写法：多用「当伴侣[具体动作/情境]时，会[生理破绽]，继而[心理拉扯/嘴上语癖]」的常态规则结构，方便跑团模型精准调用。
5. 常态而非单次故事：世界书是常态行为与身体档案，严禁写成"那一天夜里发生了一场……"的单次小说剧情。
6. 所有角色均为成年人，这是虚构文学设定补全。`;

/**
 * 拼出「大输入栏」里显示的可编辑续写提示词。
 */
export function buildComposedPrompt({
    subject,
    modules,
    extra = '',
    voiceLensId = 'seamless',
    perspectiveId = 'auto_match',
    pinnedIds = [],
}) {
    const ordered = orderedModules(modules.map(module => module.id));
    const budget = wordBudget(ordered.length);
    const lens = findVoiceLens(voiceLensId);
    const persp = findPerspectiveMode(perspectiveId);
    const pinSet = new Set(pinnedIds);

    const effectivePerson = perspectiveId === 'first_person' || perspectiveId === 'full_rewrite'
        ? 'first'
        : (subject.detectedPerspective || 'third');

    const isFullRewrite = perspectiveId === 'full_rewrite';
    const targetTitle = `《${subject.entryLabel}》`;

    const personRule = isFullRewrite
        ? '把原条目连同下方私密模块整篇重铸为通篇第一人称「我」的角色自述档案（原条目所有事实零丢失）。'
        : effectivePerson === 'first'
            ? `**只做续写补全，不重复改写原条目已有的日常生平**：原文保留不动，请你续写下方的私密模块，统一采用第一人称「我」的自述口吻衔接在原条目末尾。`
            : `**只做续写补全，不重复改写原条目已有的日常生平**：原条目检测到为第三人称叙述，请顺应原文的第三人称视角（以「${subject.name}」/代词叙述，台词中才用“我”）与原文文风无缝往后续写！`;

    const cardBlock = subject.linkedCard
        ? [
            `- 已联动同名角色卡：${subject.linkedCard.name}`,
            subject.tags.length > 0 ? `- 角色标签：${subject.tags.join('、')}` : '',
            (subject.linkedCard.description || subject.linkedCard.personality)
                ? `- 角色卡补充参考：\n${clip([subject.linkedCard.description, subject.linkedCard.personality].filter(Boolean).join('\n'), CHAR_BUDGET)}`
                : '',
            subject.linkedCard.scenario ? `- 场景参考：${clip(subject.linkedCard.scenario, 260)}` : '',
        ].filter(Boolean)
        : [
            `- 续写主角：${subject.name}（直接以所选世界书条目原文为唯一人设基准）`,
        ];

    const lines = [
        `## 续写任务（模式：${persp.label}）`,
        `目标世界书条目：${targetTitle}`,
        personRule,
        '',
        `## 文风与笔触：【${lens.label}】`,
        lens.directive,
        '',
        '## 角色基准信息',
        ...cardBlock,
        '',
        `## 待续写补全的私密模块（共 ${ordered.length} 个，每块约 ${budget.range} 字，${budget.mode}密度）`,
        ...ordered.map(module => [
            `- ${module.prefix}「${module.name}」(id: ${module.id})${pinSet.has(module.id) ? ' 【已锁定：原样保留】' : ''}`,
            `  续写要求：${adaptModuleInstruction(module.instruction, effectivePerson, subject.name)}`,
            `  边界约束：${module.condition}`,
        ].join('\n')),
        extra.trim() ? `\n## 额外要求（优先级最高）\n${extra.trim()}` : '',
    ];

    return lines.filter(line => line !== '').join('\n');
}

/**
 * 组装最终发给大模型的 messages。
 */
export function buildFinalMessages({
    composed,
    entryBaseText,
    entryLabel,
    systemPrompt = '',
    protocol = 'openui',
    perspective = 'auto_match',
    pinnedStatements = [],
}) {
    const baseSys = String(systemPrompt ?? '').trim() || DEFAULT_SYSTEM_PROMPT;
    const isFullRewrite = perspective === 'full_rewrite';

    if (protocol === 'openui') {
        const openUiSys = `${baseSys}\n\n${buildOpenUiProtocolPrompt()}`;
        const pinnedNote = pinnedStatements.length > 0
            ? [
                '',
                '## 已锁定模块（必须原样保留以下语句，不要改写这些已锁定模块的正文）',
                ...pinnedStatements.map(p => p.statement),
            ].join('\n')
            : '';

        const childrenSpec = isFullRewrite
            ? 'children 中依次包含：`PsychRadar`、完整保留原文全部事实的 3-4 个 `LoreSection`、`BodyAtlas`、`DefenseLadder`、上方勾选的每个 `IntimateModule`（变量名固定为 `mod_<moduleId>`）、以及 `TriggerMatrix`。'
            : '**这是续写模式，严禁输出 `LoreSection`（不要重复改写原文已有的日常生平！）**。children 中依次包含：`PsychRadar`、`BodyAtlas`、`DefenseLadder`、上方勾选的每个 `IntimateModule`（变量名固定为 `mod_<moduleId>`）、以及最后的 `TriggerMatrix`。编译时系统会自动将生成的模块无缝续写到原条目末尾！';

        const user = [
            composed.trim(),
            '',
            `## 所选世界书角色条目《${entryLabel}》已有原文（只读上文基准：顺着它往下续写，人设细节严禁与它冲突）`,
            '<selected_character_entry>',
            clip(entryBaseText, ENTRY_BUDGET) || '（当前条目正文为空，请根据条目名与角色参考直接补全）',
            '</selected_character_entry>',
            pinnedNote,
            '',
            '## OpenUI Lang 流式输出规范（必须严格遵守）',
            '- 只输出纯正的 openui-lang 语句，不要 ``` 代码块围栏，不要任何前言或解释。',
            `- 第一行必须是 \`root = Dossier(...)\`；${childrenSpec}`,
            '- 字符串内部段落换行一律写成 `\\n\\n`，严禁在双引号字符串内直接按回车物理换行；字符串内引用词句一律用中文引号「」。',
        ].filter(Boolean).join('\n');

        return [
            { role: 'system', content: openUiSys },
            { role: 'user', content: user },
        ];
    }

    // 纯文本流式续写模式
    const formatSpec = isFullRewrite
        ? [
            '- 直接输出整篇重铸后的完整第一人称 Markdown 正文（以 `# 角色名` 开头），包含日常章节与 `## 我在亲密时` 下的各个 `[前缀]` 模块。',
            '- 不要代码块围栏、不要 JSON 包裹、不要开场白。',
        ]
        : [
            `- **只输出待追加到原条目末尾的续写部分**，不要重复抄写原条目已有的上文！`,
            `- 第一行固定输出锚点：\`${APPEND_ANCHOR}\``,
            '- 随后每个续写模块各占一段，严格以对应前缀开头（例如 `[肉体] ……`、`[防线] ……`），不要代码块围栏、不要开场白。',
        ];

    const user = [
        composed.trim(),
        '',
        `## 所选世界书角色条目《${entryLabel}》已有原文（只读上文基准：顺着它往下续写）`,
        '<selected_character_entry>',
        clip(entryBaseText, ENTRY_BUDGET) || '（当前条目正文为空）',
        '</selected_character_entry>',
        pinnedStatements.length > 0
            ? `\n## 已锁定模块（以下模块必须原样保留在续写输出中）\n${pinnedStatements.map(p => `${MODULE_INDEX.get(p.moduleId)?.prefix || ''} ${p.prose}`).join('\n\n')}`
            : '',
        '',
        '## 输出格式（必须严格遵守）',
        ...formatSpec,
    ].filter(Boolean).join('\n');

    return [
        { role: 'system', content: baseSys },
        { role: 'user', content: user },
    ];
}

/**
 * 手术级单模块重骰 / 调温（只重写某一个续写模块，其它模块与原条目纹丝不动）。
 */
export function buildModulePatchMessages({
    subject,
    moduleId,
    entryBaseText = '',
    currentContinuation = '',
    currentModuleProse = '',
    tone = 'reroll',
    customNote = '',
    voiceLensId = 'seamless',
    perspectiveId = 'auto_match',
    protocol = 'openui',
    systemPrompt = '',
}) {
    const mod = MODULE_INDEX.get(moduleId);
    if (!mod) throw new Error(`未知模块: ${moduleId}`);
    const lens = findVoiceLens(voiceLensId);
    const effectivePerson = perspectiveId === 'first_person' || perspectiveId === 'full_rewrite'
        ? 'first'
        : (subject?.detectedPerspective || 'third');

    const toneDirective = {
        reroll: '换一组更贴合角色起居细节与反差感的切入角度重新续写此块，避免与旧稿雷同。',
        intense: '在人设不崩的前提下，显著拉高感官浓度、生理破绽、体温湿度与呼吸失控的张力。',
        restraint: '强化角色的矜持架子、自尊防备、羞耻忍耐与嘴硬心软的反差梯度。',
    }[tone] || '按要求微调重写此模块。';

    const adaptedReq = adaptModuleInstruction(mod.instruction, effectivePerson, subject?.name || '该角色');
    const baseSys = String(systemPrompt ?? '').trim() || DEFAULT_SYSTEM_PROMPT;

    if (protocol === 'openui') {
        return [
            { role: 'system', content: `${baseSys}\n\n${buildOpenUiProtocolPrompt()}` },
            {
                role: 'user',
                content: [
                    `续写角色：${subject?.name || '当前角色'}（笔触：${lens.label} —— ${lens.directive}）`,
                    '角色原条目上文：',
                    '<selected_character_entry>',
                    clip(entryBaseText, 1800),
                    '</selected_character_entry>',
                    '当前已续写上下文：',
                    clip(currentContinuation, 1600),
                    '',
                    `现在**只单独重写** ${mod.prefix}「${mod.name}」(moduleId="${mod.id}") 这一块：`,
                    `- 续写要求：${adaptedReq}`,
                    `- 边界约束：${mod.condition}`,
                    currentModuleProse ? `- 旧稿参考：\n${currentModuleProse}` : '',
                    `- 调校方向：${toneDirective}`,
                    customNote ? `- 导演附加指令：${customNote}` : '',
                    '',
                    '## 输出要求',
                    '只输出**单行** openui-lang 赋值语句（不要 root，不要代码块围栏，段落换行用 \\n\\n）：',
                    `mod_${mod.id} = IntimateModule("${mod.id}", "${mod.prefix}", "${mod.name}", "触发情境简述", "重写后的续写正文")`,
                ].filter(Boolean).join('\n'),
            },
        ];
    }

    return [
        { role: 'system', content: baseSys },
        {
            role: 'user',
            content: [
                `续写角色：${subject?.name || '当前角色'}（${lens.directive}）`,
                '角色原条目上文：',
                clip(entryBaseText, 1800),
                '',
                `请只重写 ${mod.prefix}「${mod.name}」这一段：`,
                `- 要求：${adaptedReq}`,
                `- 调校方向：${toneDirective}`,
                customNote ? `- 附加指令：${customNote}` : '',
                `只输出以 ${mod.prefix} 开头的那一段续写正文，不要输出其它模块或解释。`,
            ].filter(Boolean).join('\n'),
        },
    ];
}

/**
 * W&B OpenUI 风格的「导演对话式返修」：对当前续写块输入自然语言意见，做增量精修。
 */
export function buildDirectorRefineMessages({
    subject,
    instruction,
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
                    `正在精修角色「${subject?.name || '当前角色'}」的私密续写档案。`,
                    '原条目上文基准（不可违背）：',
                    '<selected_character_entry>',
                    clip(entryBaseText, 1800) || '（无）',
                    '</selected_character_entry>',
                    '',
                    '当前 OpenUI Lang 续写代码：',
                    '<current_openui>',
                    currentOpenUiCode.trim(),
                    '</current_openui>',
                    pinnedStatements.length > 0
                        ? `\n以下已锁定模块语句禁止修改：\n${pinnedStatements.map(p => p.statement).join('\n')}`
                        : '',
                    '',
                    `## 导演返修指令（最高优先级）\n${instruction.trim()}`,
                    '',
                    '请输出返修后的完整 openui-lang 代码（以 `root = Dossier(...)` 开头，不要代码块围栏，保留未被要求修改的优秀段落）。',
                ].filter(Boolean).join('\n'),
            },
        ];
    }

    return [
        { role: 'system', content: baseSys },
        {
            role: 'user',
            content: [
                `正在精修角色「${subject?.name || '当前角色'}」的世界书续写补全内容。`,
                '原条目上文基准：',
                '<selected_character_entry>',
                clip(entryBaseText, 1800) || '（无）',
                '</selected_character_entry>',
                '',
                '当前续写草稿：',
                '<current_continuation>',
                currentMarkdown.trim(),
                '</current_continuation>',
                '',
                `## 导演返修指令（最高优先级）\n${instruction.trim()}`,
                '',
                '请直接输出修改后的完整续写正文（不要重复原条目上文，不要代码块围栏，不要解释）。',
            ].join('\n'),
        },
    ];
}

/**
 * 「亲密试戏沙盒 (RP Trigger Simulator)」：把【原条目上文 + 本次新续写模块】合体后直接试跑一段互动戏，检验续写设定好不好用！
 */
export function buildSandboxSimMessages({ subjectName, entryBaseText, continuationMarkdown, userAction }) {
    const charName = subjectName || '角色';
    const fullCombinedLore = [entryBaseText.trim(), continuationMarkdown.trim()].filter(Boolean).join('\n\n');
    return [
        {
            role: 'system',
            content: `你现在正在进行一场高质量的角色扮演试戏测试，扮演「${charName}」。
严格依据下方《角色原设定 + 新增私密续写设定》中的性格、敏感带开关、心理防线梯度与语癖做出反应！
要求：
1. 先输出 120-220 字的高张力 RP 演出（包含微动作、生理破绽与贴合人设的台词，严禁空洞套话）。
2. 换行后在最后一行用固定格式标注本次演出调用了新续写里的哪些模块：
\`[触发归因] 模块名1（具体呼应点） · 模块名2（具体呼应点）\``,
        },
        {
            role: 'user',
            content: [
                '《角色完整世界书条目（原设定 + 本次续写）》：',
                '<combined_character_entry>',
                clip(fullCombinedLore, 3800),
                '</combined_character_entry>',
                '',
                `对手（玩家）此刻对「${charName}」的动作/话语：\n「${userAction.trim()}」\n\n请开始试戏演出并附带最后一行 [触发归因]：`,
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
            // 按纯文本续写块处理
        }
    }

    if (candidate.trim() !== '') return candidate.trim();
    throw new Error(`模型没有返回可用的续写内容，原始开头：${body.slice(0, 160)}`);
}
