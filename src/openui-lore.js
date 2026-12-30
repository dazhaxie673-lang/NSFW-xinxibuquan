/**
 * OpenUI Lang 角色续写补全规范、流式 AST 解析器与双向编译器。
 * 核心引擎由 @openuidev/lang-core (thesysdev/openui) 驱动。
 *
 * 设计核心：
 * - 默认是「选定世界书角色条目后的续写补全」（ContinuationDossier），不重复输出原条目已有的生平，省一半以上耗时与 Token！
 * - 同时支持「整篇重铸模式」（含 LoreSection）以及从现有条目拆解模块导出「单独角色世界书」。
 */

import {
    createParser,
    createStreamingParser,
    generatePrompt,
    isElementNode,
    mergeStatements,
} from './vendor/openui-runtime.js';
import { APPEND_ANCHOR, MODULE_INDEX, MODULES } from './modules.js';

export const LORE_PROMPT_SPEC = {
    root: 'Dossier',
    componentGroups: [
        {
            name: 'Root & Continuation Modules',
            components: ['Dossier', 'IntimateModule', 'LoreSection'],
        },
        {
            name: 'Generative Psych & Sensory Visualizers',
            components: ['PsychRadar', 'Axis', 'BodyAtlas', 'Zone', 'DefenseLadder', 'Stage', 'TriggerMatrix', 'Rule'],
        },
    ],
    components: {
        Dossier: {
            name: 'Dossier',
            props: 'name: string, epithet: string, archetype: string, confession: string, children: Component[]',
            description: '角色私密补全档案根节点。name 为所选角色条目的角色名；epithet 为一句贴合原设的角色侧写（12-24字）；archetype 为亲密反差类型标签；confession 为角色心底最怕被点破的一句私密真话；children 在默认续写模式下依次放 PsychRadar、BodyAtlas、DefenseLadder、各个所选 IntimateModule 与 TriggerMatrix（仅在整篇重铸模式下才额外加入 LoreSection）。',
        },
        PsychRadar: {
            name: 'PsychRadar',
            props: 'axes: Axis[]',
            description: '从原条目人设推演出的六维心理与情欲张力剖面（固定 6 个 Axis：自尊防线、情欲底色、感官敏锐、主导倾向、占有浓度、破防反差）。',
        },
        Axis: {
            name: 'Axis',
            props: 'label: string, score: number, note: string',
            description: '单个维度评分（0-100 整数）及贴合人设的成因短注（12-24字）。',
        },
        BodyAtlas: {
            name: 'BodyAtlas',
            props: 'zones: Zone[]',
            description: '角色身体敏感带与反应开关交互地图（从角色职业/起居习惯推演 3-5 个最具反差的部位）。',
        },
        Zone: {
            name: 'Zone',
            props: 'part: string, heat: number, trigger: string, reaction: string, origin: string',
            description: '单个敏感部位：part 部位名，heat 敏感度(0-100)，trigger 最吃哪套手法，reaction 按中时的生理破绽，origin 日常成因或初次发现契机。',
        },
        DefenseLadder: {
            name: 'DefenseLadder',
            props: 'stages: Stage[]',
            description: '亲密时从日常架子到防线失守的三阶递进（3 个 Stage：初段矜持/抗拒 → 中段松动/半推半就 → 末段沉沦/事后反差）。',
        },
        Stage: {
            name: 'Stage',
            props: 'phase: string, demeanor: string, giveaway: string, quote: string',
            description: '单阶表现：phase 阶段名，demeanor 表面姿态，giveaway 藏不住的生理破绽，quote 该阶段脱口而出的一句角色原话台词。',
        },
        IntimateModule: {
            name: 'IntimateModule',
            props: 'moduleId: string, prefix: string, title: string, triggerWhen: string, prose: string',
            description: '待续写进角色条目的具体 NSFW 补全模块卡片。moduleId 必须严格对应所选模块 ID（如 body_detail, erogenous, psychology 等），prefix 为如 "[肉体]"，title 为模块中文名，triggerWhen 为跑团中调用该块的触发情境（10-22字），prose 为严格按模块要求与目标人称撰写的续写正文（段落间用 \\n\\n）。',
        },
        LoreSection: {
            name: 'LoreSection',
            props: 'sectionId: string, heading: string, prose: string',
            description: '（仅整篇重铸模式使用）基础生平自述章节，日常续写模式下无需输出此组件。',
        },
        TriggerMatrix: {
            name: 'TriggerMatrix',
            props: 'rules: Rule[]',
            description: '跑团即时调用的「刺激 → 生理 → 心理/语癖」条件触发状态表（3-5 条最具该角色辨识度的触发规则）。',
        },
        Rule: {
            name: 'Rule',
            props: 'stimulus: string, bodyResponse: string, mindResponse: string',
            description: '单条触发式反应：stimulus 当伴侣做什么动作/话语时；bodyResponse 即时生理微动作；mindResponse 心理拉扯或嘴上原话。',
        },
    },
    examples: [
        `root = Dossier("沈青芜", "指尖常染苦艾香的坐堂女医", "冷面自持 · 破防后失声抓腕", "替人诊了半辈子脉，偏偏管不住自己腕子上的跳动。", [radar, atlas, ladder, mod_body_detail, mod_psychology, matrix])
radar = PsychRadar([ax1, ax2, ax3, ax4, ax5, ax6])
ax1 = Axis("自尊防线", 88, "坐堂问诊惯了，最怕失了医家体统")
ax2 = Axis("情欲底色", 64, "气血尚足但常年压抑，夜深才觉空落")
ax3 = Axis("感官敏锐", 82, "常年敛神听脉，皮肤对温度轻重极挑剔")
ax4 = Axis("主导倾向", 42, "嘴上爱端规矩，真被按住反而手足无措")
ax5 = Axis("占有浓度", 71, "嘴里从不认账，却闻不得对方染别家脂粉")
ax6 = Axis("破防反差", 91, "越是端着冷脸，鼻音漏出来时越收不住")
atlas = BodyAtlas([z1, z2, z3])
z1 = Zone("右腕寸关脉口", 94, "指腹贴着脉门慢摩", "整条小臂发麻，指尖蜷紧抓不住银针", "平日只许搭别人的脉，被反扣住脉门便像被拿住了命门")
z2 = Zone("耳后碎发根", 86, "温热鼻息隔半寸拂过", "肩胛骨猛地绷紧，呼吸漏半拍", "雨夜替人挑刺时被凑近低语，当场差点抖落镊子")
z3 = Zone("腰窝旧烫痕", 79, "掌心覆上去捂热", "腰肢发软往后躲，喉间溢鼻音", "幼时煎药溅伤留的浅印，平日擦身都刻意绕开")
ladder = DefenseLadder([st1, st2, st3])
st1 = Stage("初段 · 端着医家架子", "蹙眉偏头，拿医理规矩压人，手抵着对方胸口不肯卸力", "耳廓先红透，抵着对方的指尖其实一点力气都没使上", "胡闹……铺子只隔着一道木闩，你先把手放开。")
st2 = Stage("中段 · 半推半就失守", "借口怕弄皱药方或吹灭烛火，眼神闪躲只求吹灯", "呼吸彻底乱了章法，膝盖虚软夹紧，攥着衣襟不放", "把灯吹了……不许盯着我看，也不许问。")
st3 = Stage("末段 · 彻底沉沦反差", "素日的冷淡荡然无存，额头抵着对方颈窝小声急喘", "嗓子哑得不成调，手指死死扣住对方手腕怕人抽身", "别退出去……再抱一会儿，就一会儿。")
mod_body_detail = IntimateModule("body_detail", "[肉体]", "肉体特征", "宽衣解带、沐浴擦身或近距离肌肤相亲时", "骨架偏窄，常年捣药提秤练出了一双紧实匀称的小臂……")
mod_psychology = IntimateModule("psychology", "[防线]", "心理防线", "亲密推进受阻、试探底线或哄劝卸下矜持时", "自幼跟着师父学医知礼，总觉得白日里端坐堂前的人不该在榻上失态……")
matrix = TriggerMatrix([r1, r2])
r1 = Rule("扣住右腕脉门低声调笑时", "脉搏骤乱、手指蜷缩发软，耳根一路红到锁骨", "冷着脸说对方脉象浮躁该喝苦药，实则半步也不往后退")
r2 = Rule("情动高处故意停下逼开口讨要时", "眼尾泛红水光，腰臀难耐地轻颤贴近", "死咬下唇撑不过三息，把脸埋进肩窝用气音骂人混账")`,
    ],
    additionalRules: [
        '所有字符串内的分段换行必须使用转义的 \\n\\n，严禁在双引号字符串内直接按物理回车换行。',
        '字符串内部若需引用词语，一律用中文引号「」或『』，严禁在字符串内出现未转义的英文双引号 "。',
        '第一行必须先定义 root = Dossier(...) 并列出全部子组件引用，随后逐行定义各子组件变量，确保流式渲染器边收边画。',
        'IntimateModule 的变量名固定命名为 mod_<moduleId>（如 mod_body_detail、mod_psychology），便于单模块无损热替换。',
    ],
};

export const LORE_JSON_SCHEMA = {
    $defs: {
        Dossier: {
            type: 'object',
            properties: {
                name: { type: 'string' },
                epithet: { type: 'string' },
                archetype: { type: 'string' },
                confession: { type: 'string' },
                children: {
                    type: 'array',
                    items: {
                        anyOf: [
                            { $ref: '#/$defs/PsychRadar' },
                            { $ref: '#/$defs/LoreSection' },
                            { $ref: '#/$defs/BodyAtlas' },
                            { $ref: '#/$defs/DefenseLadder' },
                            { $ref: '#/$defs/IntimateModule' },
                            { $ref: '#/$defs/TriggerMatrix' },
                        ],
                    },
                },
            },
            required: ['name', 'epithet', 'archetype', 'confession', 'children'],
        },
        PsychRadar: {
            type: 'object',
            properties: { axes: { type: 'array', items: { $ref: '#/$defs/Axis' } } },
            required: ['axes'],
        },
        Axis: {
            type: 'object',
            properties: {
                label: { type: 'string' },
                score: { type: 'number' },
                note: { type: 'string' },
            },
            required: ['label', 'score', 'note'],
        },
        LoreSection: {
            type: 'object',
            properties: {
                sectionId: { type: 'string' },
                heading: { type: 'string' },
                prose: { type: 'string' },
            },
            required: ['sectionId', 'heading', 'prose'],
        },
        BodyAtlas: {
            type: 'object',
            properties: { zones: { type: 'array', items: { $ref: '#/$defs/Zone' } } },
            required: ['zones'],
        },
        Zone: {
            type: 'object',
            properties: {
                part: { type: 'string' },
                heat: { type: 'number' },
                trigger: { type: 'string' },
                reaction: { type: 'string' },
                origin: { type: 'string' },
            },
            required: ['part', 'heat', 'trigger', 'reaction', 'origin'],
        },
        DefenseLadder: {
            type: 'object',
            properties: { stages: { type: 'array', items: { $ref: '#/$defs/Stage' } } },
            required: ['stages'],
        },
        Stage: {
            type: 'object',
            properties: {
                phase: { type: 'string' },
                demeanor: { type: 'string' },
                giveaway: { type: 'string' },
                quote: { type: 'string' },
            },
            required: ['phase', 'demeanor', 'giveaway', 'quote'],
        },
        IntimateModule: {
            type: 'object',
            properties: {
                moduleId: { type: 'string' },
                prefix: { type: 'string' },
                title: { type: 'string' },
                triggerWhen: { type: 'string' },
                prose: { type: 'string' },
            },
            required: ['moduleId', 'prefix', 'title', 'triggerWhen', 'prose'],
        },
        TriggerMatrix: {
            type: 'object',
            properties: { rules: { type: 'array', items: { $ref: '#/$defs/Rule' } } },
            required: ['rules'],
        },
        Rule: {
            type: 'object',
            properties: {
                stimulus: { type: 'string' },
                bodyResponse: { type: 'string' },
                mindResponse: { type: 'string' },
            },
            required: ['stimulus', 'bodyResponse', 'mindResponse'],
        },
    },
};

export function buildOpenUiProtocolPrompt() {
    return generatePrompt(LORE_PROMPT_SPEC);
}

export function cleanOpenUiFence(raw) {
    let text = String(raw ?? '').trim();
    if (text.startsWith('```')) {
        text = text.replace(/^```[a-zA-Z0-9_-]*\s*/, '').replace(/\s*```$/, '');
    }
    return text.trim();
}

export function looksLikeOpenUiLang(raw) {
    const cleaned = cleanOpenUiFence(raw);
    return /^(?:root|[a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(?:Dossier|LoreSection|IntimateModule|PsychRadar|BodyAtlas|DefenseLadder|TriggerMatrix)\s*\(/m.test(cleaned);
}

export function parseOpenUiDossier(code) {
    const parser = createParser(LORE_JSON_SCHEMA, 'Dossier');
    return parser.parse(cleanOpenUiFence(code));
}

export function createOpenUiStreamSession() {
    const sp = createStreamingParser(LORE_JSON_SCHEMA, 'Dossier');
    return {
        feed(rawSoFar, isComplete = false) {
            const cleaned = cleanOpenUiFence(rawSoFar);
            return sp.set(cleaned, isComplete);
        },
    };
}

export function patchOpenUiProgram(baseCode, patchCode) {
    const baseClean = cleanOpenUiFence(baseCode);
    const patchClean = cleanOpenUiFence(patchCode);
    if (!baseClean) return patchClean;
    return mergeStatements(baseClean, patchClean);
}

function unescapeProse(text) {
    return String(text ?? '')
        .replace(/\\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

function escapeOpenUiString(text) {
    return String(text ?? '')
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '”')
        .replace(/\r?\n/g, '\\n');
}

/**
 * 从 AST 提取结构化的模块列表与触发规则文本（直接供「单独角色世界书」按组拆分多条目使用！）。
 */
export function extractStructuredBlocksFromAst(rootNode, fallbackMarkdown = '') {
    const moduleBlocks = [];
    const ruleLines = [];

    if (rootNode && isElementNode(rootNode)) {
        const children = Array.isArray(rootNode.props?.children) ? rootNode.props.children.filter(isElementNode) : [];
        for (const child of children) {
            if (child.typeName === 'IntimateModule') {
                const moduleId = String(child.props?.moduleId ?? '').trim();
                const meta = MODULE_INDEX.get(moduleId);
                const rawPrefix = String(child.props?.prefix ?? meta?.prefix ?? `[${child.props?.title || '私密'}]`).trim();
                const prefix = rawPrefix.startsWith('[') ? rawPrefix : `[${rawPrefix}]`;
                const prose = unescapeProse(child.props?.prose ?? '');
                if (prose) {
                    moduleBlocks.push({
                        moduleId: meta?.id ?? moduleId,
                        prefix,
                        title: String(child.props?.title ?? meta?.name ?? '私密'),
                        prose,
                    });
                }
            } else if (child.typeName === 'TriggerMatrix') {
                const rules = Array.isArray(child.props?.rules) ? child.props.rules.filter(isElementNode) : [];
                for (const r of rules) {
                    const stim = unescapeProse(r.props?.stimulus ?? '');
                    const body = unescapeProse(r.props?.bodyResponse ?? '');
                    const mind = unescapeProse(r.props?.mindResponse ?? '');
                    if (stim && (body || mind)) {
                        ruleLines.push(`- ${stim}：${[body, mind].filter(Boolean).join('；')}`);
                    }
                }
            }
        }
    }

    // 若是纯文本模式，从文本里的 [肉体] 等前缀自动拆解模块块
    if (moduleBlocks.length === 0 && fallbackMarkdown.trim() !== '') {
        const prefixMap = new Map(MODULES.map(m => [m.prefix, m]));
        const cleaned = fallbackMarkdown.replace(APPEND_ANCHOR, '').replace(/^##\s*[^\n]+\n*/m, '').trim();
        const chunks = cleaned.split(/\n*(?=\[[^\]\n]{1,10}\])/).map(c => c.trim()).filter(Boolean);
        chunks.forEach((chunk, idx) => {
            const m = chunk.match(/^(\[[^\]\n]{1,10}\])\s*([\s\S]*)$/);
            if (m) {
                if (m[1] === '[触发反应速查]') {
                    ruleLines.push(...m[2].split(/\r?\n/).map(l => l.trim()).filter(Boolean));
                    return;
                }
                const meta = prefixMap.get(m[1]);
                moduleBlocks.push({
                    moduleId: meta?.id ?? `custom_${idx}`,
                    prefix: m[1],
                    title: meta?.name ?? m[1].slice(1, -1),
                    prose: m[2].trim(),
                });
            } else {
                moduleBlocks.push({
                    moduleId: 'body_detail',
                    prefix: '[私密]',
                    title: '私密补全',
                    prose: chunk,
                });
            }
        });
    }

    return {
        moduleBlocks,
        triggerSummaryText: ruleLines.join('\n'),
    };
}

/**
 * 把 OpenUI Dossier AST 编译为世界书写入文本：
 * - 若 AST 里不含 LoreSection（默认「续写模式」），只编译出纯净的 `[私密与情事表现...]` + 各续写模块块，可直接无缝追加到原条目末尾！
 * - 若 AST 里包含 LoreSection（「整篇重铸模式」），编译出 `# 角色名` 完整自述全文。
 */
export function compileAstToMarkdown(rootNode, { includeTriggerRules = true, forceContinuationOnly = false } = {}) {
    if (!rootNode || !isElementNode(rootNode)) return '';
    const props = rootNode.props ?? {};
    const name = String(props.name ?? '').trim() || '角色';
    const confession = unescapeProse(props.confession ?? '');
    const children = Array.isArray(props.children) ? props.children.filter(isElementNode) : [];

    const loreSections = forceContinuationOnly ? [] : children.filter(c => c.typeName === 'LoreSection');
    const { moduleBlocks, triggerSummaryText } = extractStructuredBlocksFromAst(rootNode);

    // 默认续写补全输出：干净利落的锚点 + 模块块，不含多余寒暄，直接可接在原条目末尾！
    if (loreSections.length === 0) {
        const lines = [APPEND_ANCHOR];
        for (const blk of moduleBlocks) {
            lines.push(`${blk.prefix} ${blk.prose}`);
        }
        if (includeTriggerRules && triggerSummaryText) {
            lines.push(`[触发反应速查]\n${triggerSummaryText}`);
        }
        return lines.length > 1 ? lines.join('\n\n').trim() : '';
    }

    // 整篇重铸模式
    const out = [`# ${name}`];
    if (confession) {
        out.push(`> ${confession.replace(/\n+/g, ' ')}`);
    }
    for (const sec of loreSections) {
        const heading = String(sec.props?.heading ?? '').trim();
        const prose = unescapeProse(sec.props?.prose ?? '');
        if (!heading && !prose) continue;
        out.push(`## ${heading || '自述'}\n${prose}`);
    }
    if (moduleBlocks.length > 0 || (includeTriggerRules && triggerSummaryText)) {
        const intimateLines = ['## 我在亲密时', APPEND_ANCHOR];
        for (const blk of moduleBlocks) {
            intimateLines.push(`${blk.prefix} ${blk.prose}`);
        }
        if (includeTriggerRules && triggerSummaryText) {
            intimateLines.push(`[触发反应速查]\n${triggerSummaryText}`);
        }
        out.push(intimateLines.join('\n\n'));
    }
    return out.join('\n\n').trim();
}

export function extractIntimateSection(markdown, rootNode = null) {
    if (rootNode && isElementNode(rootNode)) {
        const compiled = compileAstToMarkdown(rootNode, { forceContinuationOnly: true });
        if (compiled) return compiled;
    }
    const text = String(markdown ?? '').trim();
    const anchorIdx = text.indexOf(APPEND_ANCHOR);
    if (anchorIdx !== -1) return text.slice(anchorIdx).trim();
    const match = text.match(/(##\s*我在(?:亲密|床上)[\s\S]*)$/);
    if (match) return match[1].trim();
    return text.startsWith('[') ? `${APPEND_ANCHOR}\n\n${text}` : `${APPEND_ANCHOR}\n\n${text}`;
}

export function synthesizeAstFromMarkdown(markdown, character = null) {
    const raw = String(markdown ?? '').trim();
    if (!raw) return null;

    const lines = raw.split(/\r?\n/);
    let title = character?.name || '角色续写补全';
    let confession = '';
    const sections = [];
    let current = null;

    for (const line of lines) {
        const h1 = line.match(/^#\s+(.+)/);
        if (h1 && sections.length === 0 && !current) {
            title = h1[1].trim();
            continue;
        }
        const quote = line.match(/^>\s+(.+)/);
        if (quote && !confession && sections.length === 0 && !current) {
            confession = quote[1].trim();
            continue;
        }
        const h2 = line.match(/^##\s+(.+)/);
        if (h2) {
            if (current) sections.push(current);
            current = { heading: h2[1].trim(), lines: [] };
            continue;
        }
        if (!current) {
            if (line.trim()) current = { heading: '私密续写补全', lines: [line] };
        } else {
            current.lines.push(line);
        }
    }
    if (current) sections.push(current);

    const children = [];
    const prefixMap = new Map(MODULES.map(m => [m.prefix, m]));

    sections.forEach((sec, idx) => {
        const body = sec.lines.join('\n').trim();
        const looksIntimate = /亲密|床上|情事|私密/.test(sec.heading) || body.includes(APPEND_ANCHOR) || /^\[[^\]\n]{1,10}\]/m.test(body);
        if (looksIntimate) {
            const blocks = body
                .replace(APPEND_ANCHOR, '')
                .trim()
                .split(/\n*(?=\[[^\]\n]{1,10}\])/)
                .map(b => b.trim())
                .filter(Boolean);

            blocks.forEach((blk, bIdx) => {
                const m = blk.match(/^(\[[^\]\n]{1,10}\])\s*([\s\S]*)$/);
                if (m) {
                    const pfx = m[1];
                    const content = m[2].trim();
                    if (pfx === '[触发反应速查]') {
                        const rules = content
                            .split(/\r?\n/)
                            .map(l => l.replace(/^[-*]\s*/, '').trim())
                            .filter(Boolean)
                            .map((l, rIdx) => {
                                const [stim, rest = ''] = l.split(/：|:/);
                                const [bodyResp = '', mindResp = ''] = rest.split(/；|;/);
                                return {
                                    type: 'element',
                                    typeName: 'Rule',
                                    componentId: `rule_${rIdx}`,
                                    partial: false,
                                    props: {
                                        stimulus: stim || l,
                                        bodyResponse: bodyResp || rest,
                                        mindResponse: mindResp || '',
                                    },
                                };
                            });
                        if (rules.length > 0) {
                            children.push({
                                type: 'element',
                                typeName: 'TriggerMatrix',
                                componentId: 'matrix_synth',
                                partial: false,
                                props: { rules },
                            });
                        }
                        return;
                    }
                    const modMeta = prefixMap.get(pfx);
                    children.push({
                        type: 'element',
                        typeName: 'IntimateModule',
                        componentId: modMeta ? `mod_${modMeta.id}` : `mod_custom_${bIdx}`,
                        partial: false,
                        props: {
                            moduleId: modMeta?.id ?? `custom_${bIdx}`,
                            prefix: pfx,
                            title: modMeta?.name ?? pfx.slice(1, -1),
                            triggerWhen: modMeta?.intent ?? '亲密互动场景触发',
                            prose: content,
                        },
                    });
                } else {
                    children.push({
                        type: 'element',
                        typeName: 'IntimateModule',
                        componentId: `mod_raw_${bIdx}`,
                        partial: false,
                        props: {
                            moduleId: `raw_${bIdx}`,
                            prefix: '[私密]',
                            title: sec.heading,
                            triggerWhen: '亲密接触时激活',
                            prose: blk,
                        },
                    });
                }
            });
        } else {
            children.push({
                type: 'element',
                typeName: 'LoreSection',
                componentId: `sec_${idx}`,
                partial: false,
                props: {
                    sectionId: `sec_${idx}`,
                    heading: sec.heading,
                    prose: body,
                },
            });
        }
    });

    return {
        type: 'element',
        typeName: 'Dossier',
        componentId: 'root',
        partial: false,
        props: {
            name: title,
            epithet: character?.tags?.slice(0, 3).join(' · ') || '世界书角色条目续写补全',
            archetype: '续写补全视图',
            confession,
            children,
        },
    };
}

export function updateNodeProseInAst(rootNode, targetComponentId, newProse) {
    if (!rootNode || !Array.isArray(rootNode.props?.children)) return rootNode;
    for (const child of rootNode.props.children) {
        if (child?.componentId === targetComponentId && child.props) {
            child.props.prose = newProse;
            break;
        }
    }
    return rootNode;
}

export function extractPinnedModuleStatements(rootNode, pinnedIds = []) {
    if (!rootNode || !Array.isArray(rootNode.props?.children) || pinnedIds.length === 0) return [];
    const pinSet = new Set(pinnedIds);
    const out = [];
    for (const child of rootNode.props.children) {
        if (child?.typeName === 'IntimateModule' && pinSet.has(child.props?.moduleId)) {
            const { moduleId, prefix, title, triggerWhen, prose } = child.props;
            out.push({
                moduleId,
                statementId: `mod_${moduleId}`,
                statement: `mod_${moduleId} = IntimateModule("${escapeOpenUiString(moduleId)}", "${escapeOpenUiString(prefix)}", "${escapeOpenUiString(title)}", "${escapeOpenUiString(triggerWhen)}", "${escapeOpenUiString(prose)}")`,
                prose: unescapeProse(prose),
            });
        }
    }
    return out;
}
