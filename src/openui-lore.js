/**
 * OpenUI Lang 角色第一人称自述流式引擎 (@openuidev/lang-core)：
 * 去掉花里胡哨的仪表盘雷达图和生硬表格，专注于有呼吸感、可单段重写/加色气的角色自述卡片与纯净第一人称 Markdown 双向编译。
 */

import {
    createParser,
    createStreamingParser,
    generatePrompt,
    isElementNode,
    mergeStatements,
} from './vendor/openui-runtime.js';
import { INTIMATE_SECTION_HEADING, MODULE_INDEX, MODULES } from './modules.js';

export const LORE_PROMPT_SPEC = {
    root: 'Dossier',
    componentGroups: [
        {
            name: 'First-Person Character Self-Narration Components',
            components: ['Dossier', 'BioSection', 'BodyPartCard'],
        },
    ],
    components: {
        Dossier: {
            name: 'Dossier',
            props: 'name: string, whisper: string, children: Component[]',
            description: '角色第一人称私密自述根节点。name 为角色名；whisper 为一句带着角色强烈个人脾气、自评态度与情欲张力的私下真话（15-38字，自卑者带怯意自嘲，保守者带羞恼嘴硬，放浪者带挑衅钩子，绝不要空洞文艺金句）；children 在全篇复写模式下依次放 2-4 个日常生平 BioSection 与各个所选 BodyPartCard，在续写模式下只放各个所选 BodyPartCard。',
        },
        BioSection: {
            name: 'BioSection',
            props: 'sectionId: string, heading: string, prose: string',
            description: '（仅全篇复写模式输出）角色日常基础设定的第一人称 Markdown 小节，如 heading="我是谁"、"我眼里的自己与平日穿戴"、"我的脾气与过日子的方式"。prose 必须带着角色自己的主观好恶、偏见与说话腔调把原条目全部事实揉碎讲出来（零事实遗漏，绝不写成冷冰冰的履历表，段落间用 \\n\\n）。',
        },
        BodyPartCard: {
            name: 'BodyPartCard',
            props: 'partId: string, partName: string, tease: string, prose: string',
            description: '身体部位或情事切面的第一人称私密自述卡片。partId 对应部位 ID；partName 为部位名称；tease 为一句带角色主观态度（嫌弃/害臊/嘴硬/得意）的私密吐槽或软肋短句（12-28字）；prose 必须同时做到【强烈主观自评特点 + 满格直白色气 + 真人讲话腔调】，严禁写成把“她”换成“我”的客观体检报告（分段用 \\n\\n）。',
        },
    },
    examples: [
        `root = Dossier("洛琪希", "这副不管过多少年都像没长开的矮小身材有什么好看的……可每回在旅店单人房做完那种羞死人的春梦醒来，贴身底裤总是湿得一塌糊涂。", [sec_who, part_breasts_nipples, part_vulva_scent])
sec_who = BioSection("who", "我是谁", "我叫洛琪希·米格路迪亚，是个独自四处漂泊的水圣级魔术师。虽然在同族里我早就彻底成年、独立在外闯荡好些年头了，可一到人类城镇酒馆里，总有人拿打量半大孩子的眼神看我——没办法，谁让我只有一米四五，灰布魔术袍一罩连点大人的威严都撑不起来。")
part_breasts_nipples = BodyPartCard("breasts_nipples", "胸乳与乳尖", "平平淡淡一小团我自己洗澡都懒得多看，偏偏磨着亚麻衬衣自己发硬发胀", "老实讲，我对自己胸前这两团实在没什么自信，跟酒馆里那些胸口鼓鼓囊囊的人类女性比起来简直寒酸得可怜，平时裹在灰袍底下连点起伏都看不出来，我自己脱了衣服洗澡时低头看着都想叹气。\\n\\n可气人的是它虽然只够自己手心浅浅拢住软软一小团，底下却敏感得要命。赶路出汗后亚麻衬衣内里稍微磨蹭几下，两颗浅粉乳头就会在衣服底下悄悄充血硬挺起来，又酸又麻地顶出两个小点。偶尔在旅店锁紧房门、从荒唐春梦里醒来实在熬不住的时候，我会臊红着脸把手伸进衣摆揉按两下，学着梦里被人欺负的样子拿指腹夹住发烫的乳尖轻轻一捻，喉咙里立马漏出一声「唔……嗯……」，连带着大腿根底下都会跟着一阵阵缩紧发湿。")
part_vulva_scent = BodyPartCard("vulva_scent", "私处形貌与体香", "白天还端着水圣级魔术师的架子，做场春梦就把棉质底裤浸出一片湿印", "这种羞死人的地方本来打死我都不想细讲的……因为骨架小，我腿间那处生得也窄小紧致，浅软毛发只有薄薄一撮，平时赶路出汗我都必用洁净魔术清理得干干净净，贴身棉质底裤只会勒出一道浅浅的缝隙。\\n\\n最让我抬不起头的是我明明连一次真正的性经验都没有过，这具身体到了夜深独处时却实在太没出息——有时候只不过窝在旅店木床上胡思乱想、梦见将来真有个不嫌弃我矮小的人把我抱在怀里亲吻，下面阴唇就开始发烫充血，温热黏腻的爱液止不住地往外渗，把底裤布料浸出深色湿痕黏在皮肤上，手指拉开布料时还会牵出细亮水丝。每次半夜做贼一样爬起来偷洗湿底裤，我都羞得想把整张脸埋进麻花辫里。")`,
    ],
    additionalRules: [
        '字符串内的段落换行一律用转义的 \\n\\n，严禁在双引号字符串内直接按物理回车断行。',
        '字符串内部若需引用台词或词语，一律使用中文引号「」或『』，严禁出现未转义的英文双引号 "。',
        '第一行必须先定义 root = Dossier(...) 列出全部子组件变量，随后逐行定义每个变量，以便流式画面边收边渲染。',
        'BodyPartCard 的变量名固定写为 part_<partId>（如 part_neck_collar、part_calves_feet），方便单段重写热替换。',
    ],
};

export const LORE_JSON_SCHEMA = {
    $defs: {
        Dossier: {
            type: 'object',
            properties: {
                name: { type: 'string' },
                whisper: { type: 'string' },
                children: {
                    type: 'array',
                    items: {
                        anyOf: [
                            { $ref: '#/$defs/BioSection' },
                            { $ref: '#/$defs/BodyPartCard' },
                        ],
                    },
                },
            },
            required: ['name', 'whisper', 'children'],
        },
        BioSection: {
            type: 'object',
            properties: {
                sectionId: { type: 'string' },
                heading: { type: 'string' },
                prose: { type: 'string' },
            },
            required: ['sectionId', 'heading', 'prose'],
        },
        BodyPartCard: {
            type: 'object',
            properties: {
                partId: { type: 'string' },
                partName: { type: 'string' },
                tease: { type: 'string' },
                prose: { type: 'string' },
            },
            required: ['partId', 'partName', 'tease', 'prose'],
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
    return /^(?:root|[a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(?:Dossier|BioSection|BodyPartCard)\s*\(/m.test(cleaned);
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

/** 提取结构化的日常小节与身体部位列表 */
export function extractStructuredBlocksFromAst(rootNode, fallbackMarkdown = '') {
    const bioSections = [];
    const partBlocks = [];

    if (rootNode && isElementNode(rootNode)) {
        const children = Array.isArray(rootNode.props?.children) ? rootNode.props.children.filter(isElementNode) : [];
        for (const child of children) {
            if (child.typeName === 'BioSection') {
                const heading = String(child.props?.heading ?? '').trim();
                const prose = unescapeProse(child.props?.prose ?? '');
                if (heading || prose) {
                    bioSections.push({
                        sectionId: String(child.props?.sectionId ?? `sec_${bioSections.length}`),
                        heading: heading || '我的自述',
                        prose,
                    });
                }
            } else if (child.typeName === 'BodyPartCard') {
                const partId = String(child.props?.partId ?? '').trim();
                const meta = MODULE_INDEX.get(partId);
                const partName = String(child.props?.partName ?? meta?.name ?? '私密细节').trim();
                const tease = unescapeProse(child.props?.tease ?? '');
                const prose = unescapeProse(child.props?.prose ?? '');
                if (prose) {
                    partBlocks.push({
                        moduleId: meta?.id ?? (partId || `custom_${partBlocks.length}`),
                        partName,
                        tease,
                        prose,
                    });
                }
            }
        }
    }

    if (bioSections.length === 0 && partBlocks.length === 0 && fallbackMarkdown.trim() !== '') {
        const syn = synthesizeAstFromMarkdown(fallbackMarkdown);
        if (syn) return extractStructuredBlocksFromAst(syn, '');
    }

    return { bioSections, partBlocks };
}

/**
 * 将 AST 编译为纯粹、极富活人感的第一人称 Markdown 自述文本（没有任何生硬方括号系统标签）：
 * - 全篇复写模式（含 BioSection 或 forceContinuationOnly=false 且有 BioSection）：
 *   # 角色名
 *   > 一句私下独白
 *   ## 我是谁
 *   ...
 *   ## 关起门后的身体与情事
 *   ### 脖颈与锁骨
 *   ...
 * - 续写模式（无 BioSection 或 forceContinuationOnly=true）：
 *   ## 关起门后的身体与情事
 *   ### 脖颈与锁骨
 *   ...
 */
export function compileAstToMarkdown(rootNode, { forceContinuationOnly = false } = {}) {
    if (!rootNode || !isElementNode(rootNode)) return '';
    const props = rootNode.props ?? {};
    const name = String(props.name ?? '').trim() || '我';
    const whisper = unescapeProse(props.whisper ?? '');
    const { bioSections, partBlocks } = extractStructuredBlocksFromAst(rootNode);

    const effectiveBios = forceContinuationOnly ? [] : bioSections;

    // 续写模式：干净的 Markdown 二级+三级标题结构
    if (effectiveBios.length === 0) {
        if (partBlocks.length === 0) return '';
        const lines = [INTIMATE_SECTION_HEADING];
        for (const blk of partBlocks) {
            lines.push(`### ${blk.partName}\n${blk.prose}`);
        }
        return lines.join('\n\n').trim();
    }

    // 全篇第一人称 Markdown 复写模式
    const out = [`# ${name}`];
    if (whisper) {
        out.push(`> ${whisper.replace(/\n+/g, ' ')}`);
    }
    for (const sec of effectiveBios) {
        out.push(`## ${sec.heading}\n${sec.prose}`);
    }
    if (partBlocks.length > 0) {
        const intimateLines = [INTIMATE_SECTION_HEADING];
        for (const blk of partBlocks) {
            intimateLines.push(`### ${blk.partName}\n${blk.prose}`);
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
    const match = text.match(/(##\s*(?:关起门后|我在亲密|身体与私密|身体与情事|私密)[\s\S]*)$/);
    if (match) return match[1].trim();
    return text.startsWith('##') ? text : `${INTIMATE_SECTION_HEADING}\n\n${text}`;
}

/** 从已有的 Markdown 反向解析为 AST 卡片，方便任意文本都能分卡阅读与单段重写 */
export function synthesizeAstFromMarkdown(markdown, character = null) {
    const raw = String(markdown ?? '').trim();
    if (!raw) return null;

    const lines = raw.split(/\r?\n/);
    let title = character?.name || '角色自述';
    let whisper = '';
    const h2List = [];
    let curH2 = null;
    let curH3 = null;

    const flushH3 = () => {
        if (curH3 && curH2) {
            curH2.h3s.push(curH3);
            curH3 = null;
        }
    };
    const flushH2 = () => {
        flushH3();
        if (curH2) {
            h2List.push(curH2);
            curH2 = null;
        }
    };

    for (const line of lines) {
        const h1 = line.match(/^#\s+(.+)/);
        if (h1 && !curH2 && h2List.length === 0) {
            title = h1[1].trim();
            continue;
        }
        const quote = line.match(/^>\s+(.+)/);
        if (quote && !whisper && !curH2 && h2List.length === 0) {
            whisper = quote[1].trim();
            continue;
        }
        const h2 = line.match(/^##\s+(.+)/);
        if (h2) {
            flushH2();
            curH2 = { heading: h2[1].trim(), lines: [], h3s: [] };
            continue;
        }
        const h3 = line.match(/^###\s+(.+)/);
        if (h3) {
            if (!curH2) curH2 = { heading: '关起门后的身体与私密', lines: [], h3s: [] };
            flushH3();
            curH3 = { title: h3[1].trim(), lines: [] };
            continue;
        }
        if (/^\[私密与情事表现/.test(line.trim())) {
            flushH2();
            curH2 = { heading: '关起门后的身体与私密', lines: [], h3s: [] };
            continue;
        }
        const legacyTag = line.match(/^\[([^\]]{2,10})\]\s*(.*)/);
        if (legacyTag) {
            if (!curH2) curH2 = { heading: '关起门后的身体与私密', lines: [], h3s: [] };
            flushH3();
            curH3 = { title: legacyTag[1].trim(), lines: legacyTag[2] ? [legacyTag[2]] : [] };
            continue;
        }
        if (curH3) {
            curH3.lines.push(line);
        } else if (curH2) {
            curH2.lines.push(line);
        } else if (line.trim()) {
            curH2 = { heading: '我的自述', lines: [line], h3s: [] };
        }
    }
    flushH2();

    const nameLookup = new Map();
    for (const m of MODULES) {
        nameLookup.set(m.name, m);
        nameLookup.set(m.short, m);
    }

    const children = [];
    h2List.forEach((sec, idx) => {
        const isIntimate = /关起门|亲密|情事|私密|床第|身体/.test(sec.heading) && (sec.h3s.length > 0 || h2List.length === 1);
        if (sec.h3s.length > 0 || isIntimate) {
            if (sec.h3s.length > 0) {
                sec.h3s.forEach((sub, sIdx) => {
                    const hit = nameLookup.get(sub.title)
                        ?? MODULES.find(m => sub.title.includes(m.short) || m.name.includes(sub.title));
                    const partId = hit?.id ?? `custom_${sIdx}`;
                    children.push({
                        type: 'element',
                        typeName: 'BodyPartCard',
                        componentId: `part_${partId}`,
                        partial: false,
                        props: {
                            partId,
                            partName: sub.title,
                            tease: '',
                            prose: sub.lines.join('\n').trim(),
                        },
                    });
                });
            } else {
                const body = sec.lines.join('\n').trim();
                if (body) {
                    children.push({
                        type: 'element',
                        typeName: 'BodyPartCard',
                        componentId: `part_custom_${idx}`,
                        partial: false,
                        props: {
                            partId: `custom_${idx}`,
                            partName: sec.heading,
                            tease: '',
                            prose: body,
                        },
                    });
                }
            }
        } else {
            const body = sec.lines.join('\n').trim();
            if (body) {
                children.push({
                    type: 'element',
                    typeName: 'BioSection',
                    componentId: `sec_${idx}`,
                    partial: false,
                    props: {
                        sectionId: `sec_${idx}`,
                        heading: sec.heading,
                        prose: body,
                    },
                });
            }
        }
    });

    return {
        type: 'element',
        typeName: 'Dossier',
        componentId: 'root',
        partial: false,
        props: {
            name: title,
            whisper,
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
        if (child?.typeName === 'BodyPartCard' && pinSet.has(child.props?.partId)) {
            const { partId, partName, tease, prose } = child.props;
            out.push({
                moduleId: partId,
                statementId: `part_${partId}`,
                statement: `part_${partId} = BodyPartCard("${escapeOpenUiString(partId)}", "${escapeOpenUiString(partName)}", "${escapeOpenUiString(tease || '')}", "${escapeOpenUiString(prose)}")`,
                partName,
                prose: unescapeProse(prose),
            });
        }
    }
    return out;
}
