/**
 * OpenUI Lang 角色第一人称自述与四阶破防因果链流式引擎 (@openuidev/lang-core, v3.0)：
 * - 支持 Dossier / BioSection / CollapseStep（四阶破防递进节点） / BodyPartCard 60fps 增量解析与单段热替换；
 * - 支持 `~~嘴硬划掉的漏嘴真心话~~` 无损双向编译至第一人称 Markdown；
 * - 支持从多轮破防试戏沙盒将新试探出的微反应一键热注入 AST 与 Markdown。
 */

import {
    createParser,
    createStreamingParser,
    generatePrompt,
    isElementNode,
    mergeStatements,
} from './vendor/openui-runtime.js';
import { INTIMATE_SECTION_HEADING, MODULE_INDEX, MODULES } from './modules.js';
import { COLLAPSE_CHAIN_HEADING } from './narrative-lenses.js';

export const LORE_PROMPT_SPEC = {
    root: 'Dossier',
    componentGroups: [
        {
            name: 'First-Person Character Self-Narration & Collapse Chain Components',
            components: ['Dossier', 'BioSection', 'CollapseStep', 'BodyPartCard'],
        },
    ],
    components: {
        Dossier: {
            name: 'Dossier',
            props: 'name: string, whisper: string, children: Component[]',
            description: '角色第一人称私密自述根节点。name 为角色名；whisper 为一句带着角色强烈个人脾气、自评偏见与情欲张力的私下真话（15-42字，自卑者带怯意自嘲，保守者带羞恼嘴硬，放浪者带挑衅钩子）；children 依次排布日常生平 BioSection（仅全篇复写模式）、四阶防线失守链 CollapseStep（若要求生成破防链）以及各个所选 BodyPartCard。',
        },
        BioSection: {
            name: 'BioSection',
            props: 'sectionId: string, heading: string, prose: string',
            description: '（仅全篇复写模式输出）角色日常基础设定的第一人称 Markdown 小节，如 heading="我是谁"、"我眼里的自己与平日穿戴"。prose 必须带着角色自己的主观好恶与腔调把原条目全部事实揉碎讲出来（零事实遗漏，段落间用 \\n\\n）。',
        },
        CollapseStep: {
            name: 'CollapseStep',
            props: 'stepId: string, phase: string, trigger: string, reaction: string',
            description: '角色从日常克制到彻底破防的四阶防线失守因果链节点（stepId 依次为 armor / crack / excuse / aftermath）。phase 为阶段名（如 "第一阶 · 人前伪装壳"）；trigger 为触发该阶段的近距扳机条件（10-24字）；reaction 为第一人称「我」在该阶段的具体嘴硬反应、自欺借口或退潮反扑（45-95字）。',
        },
        BodyPartCard: {
            name: 'BodyPartCard',
            props: 'partId: string, partName: string, tease: string, prose: string',
            description: '身体部位或情事切面的第一人称私密自述卡片。partId 对应部位 ID；partName 为部位名称；tease 为一句带角色主观态度（嫌弃/害臊/嘴硬/得意）的私密吐槽或软肋短句（12-28字）；prose 必须同时做到【强烈主观自评特点 + 满格直白色气 + 真人讲话腔调】，若开启嘴硬涂改透镜可自然穿插 ~~划掉的漏嘴真心话~~（分段用 \\n\\n）。',
        },
    },
    examples: [
        `root = Dossier("洛琪希", "这副不管过多少年都像没长开的矮小身材有什么好看的……可每回在旅店单人房做完那种羞死人的春梦醒来，贴身底裤总是湿得一塌糊涂。", [sec_who, step_armor, step_crack, part_breasts_nipples, part_vulva_scent])
sec_who = BioSection("who", "我是谁", "我叫洛琪希·米格路迪亚，是个独自四处漂泊的水圣级魔术师。虽然在同族里我早就彻底成年、独立在外闯荡好些年头了，可一到人类城镇酒馆里，总有人拿打量半大孩子的眼神看我——没办法，谁让我只有一米四五，灰布魔术袍一罩连点大人的威严都撑不起来。")
step_armor = CollapseStep("armor", "第一阶 · 人前伪装壳", "外人打量身高或靠得太近时", "我会立刻端起魔术师的礼貌架子往后退半步，把防风斗篷领扣系到锁骨最上头，连帽檐都压低半寸，绝不让人看出我在心虚。")
step_crack = CollapseStep("crack", "第二阶 · 生理拆台扳机", "温热呼吸擦过耳后或视线停在靴袜脚踝上", "嘴上明明还在正经聊魔术委托，耳根的热度却会一下子顺着后颈烧进灰袍领口里，连握着魔杖的手指都会不听使唤地收紧。")
part_breasts_nipples = BodyPartCard("breasts_nipples", "胸乳与乳尖", "平平淡淡一小团我自己洗澡都懒得多看，偏偏磨着亚麻衬衣自己发硬发胀", "老实讲，我对自己胸前这两团实在没什么自信，跟酒馆里那些胸口鼓鼓囊囊的人类女性比起来简直寒酸得可怜，平时裹在灰袍底下连点起伏都看不出来，我自己脱了衣服洗澡时低头看着都想叹气。\\n\\n可气人的是它虽然只够自己手心浅浅拢住软软一小团，底下却敏感得要命。赶路出汗后亚麻衬衣内里稍微磨蹭几下，两颗浅粉乳头就会在衣服底下悄悄充血硬挺起来，又酸又麻地顶出两个小点。偶尔在旅店锁紧房门、从荒唐春梦里醒来实在熬不住的时候，我会臊红着脸把手伸进衣摆揉按两下，学着梦里被人欺负的样子拿指腹夹住发烫的乳尖轻轻一捻，喉咙里立马漏出一声「唔……嗯……」，连带着大腿根底下都会跟着一阵阵缩紧发湿。")
part_vulva_scent = BodyPartCard("vulva_scent", "私处形貌与体香", "白天还端着水圣级魔术师的架子，做场春梦就把棉质底裤浸出一片湿印", "这种羞死人的地方本来打死我都不想细讲的……因为骨架小，我腿间那处生得也窄小紧致，浅软毛发只有薄薄一撮，平时赶路出汗我都必用洁净魔术清理得干干净净，贴身棉质底裤只会勒出一道浅浅的缝隙。\\n\\n最让我抬不起头的是我明明连一次真正的性经验都没有过，这具身体到了夜深独处时却实在太没出息——有时候只不过窝在旅店木床上胡思乱想、梦见将来真有个不嫌弃我矮小的人把我抱在怀里亲吻，下面阴唇就开始发烫充血，温热黏腻的爱液止不住地往外渗，把底裤布料浸出深色湿痕黏在皮肤上，手指拉开布料时还会牵出细亮水丝。每次半夜做贼一样爬起来偷洗湿底裤，我都羞得想把整张脸埋进麻花辫里。")`,
    ],
    additionalRules: [
        '字符串内的段落换行一律用转义的 \\n\\n，严禁在双引号字符串内直接按物理回车断行。',
        '字符串内部若需引用台词或词语，一律使用中文引号「」或『』，严禁出现未转义的英文双引号 "。',
        '第一行必须先定义 root = Dossier(...) 列出全部子组件变量，随后逐行定义每个变量，以便流式画面边收边渲染。',
        'CollapseStep 的变量名写为 step_<stepId>（step_armor, step_crack, step_excuse, step_aftermath）；BodyPartCard 的变量名固定写为 part_<partId>（如 part_neck_collar、part_calves_feet）。',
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
                            { $ref: '#/$defs/CollapseStep' },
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
        CollapseStep: {
            type: 'object',
            properties: {
                stepId: { type: 'string' },
                phase: { type: 'string' },
                trigger: { type: 'string' },
                reaction: { type: 'string' },
            },
            required: ['stepId', 'phase', 'trigger', 'reaction'],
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
    return /^(?:root|[a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(?:Dossier|BioSection|CollapseStep|BodyPartCard)\s*\(/m.test(cleaned);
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
    let baseClean = cleanOpenUiFence(baseCode);
    const patchClean = cleanOpenUiFence(patchCode);
    if (!baseClean) return patchClean;

    // 若补丁中新增了一个此前不在 root children 数组里的 part_xxx 变量，先挂载进 baseClean 的 root 数组再 merge，防止被当成孤立语句裁剪
    const varMatch = patchClean.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*BodyPartCard\s*\(/m);
    if (varMatch) {
        const varName = varMatch[1];
        const rootMatch = baseClean.match(/^(root\s*=\s*Dossier\s*\([\s\S]*?\[)([^\]]*)(\]\s*\))/m);
        if (rootMatch) {
            const existingRefs = rootMatch[2].split(',').map(s => s.trim()).filter(Boolean);
            if (!existingRefs.includes(varName)) {
                const nextRefs = [...existingRefs, varName].join(', ');
                baseClean = baseClean.replace(rootMatch[0], `${rootMatch[1]}${nextRefs}${rootMatch[3]}`);
            }
        }
    }

    let merged = mergeStatements(baseClean, patchClean);
    if (varMatch && !new RegExp(`^${varMatch[1]}\\s*=`, 'm').test(merged)) {
        merged = `${merged.trim()}\n${patchClean.trim()}`;
    }
    return merged;
}

function unescapeProse(text) {
    return String(text ?? '')
        .replace(/\\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

export function escapeOpenUiString(text) {
    return String(text ?? '')
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '”')
        .replace(/\r?\n/g, '\\n');
}

/** 提取结构化的日常小节、四阶破防链与身体部位列表 */
export function extractStructuredBlocksFromAst(rootNode, fallbackMarkdown = '') {
    const bioSections = [];
    const collapseSteps = [];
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
            } else if (child.typeName === 'CollapseStep') {
                const stepId = String(child.props?.stepId ?? `step_${collapseSteps.length}`).trim();
                const phase = String(child.props?.phase ?? `第 ${collapseSteps.length + 1} 阶`).trim();
                const trigger = unescapeProse(child.props?.trigger ?? '');
                const reaction = unescapeProse(child.props?.reaction ?? '');
                if (reaction) {
                    collapseSteps.push({ stepId, phase, trigger, reaction });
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

    if (bioSections.length === 0 && collapseSteps.length === 0 && partBlocks.length === 0 && fallbackMarkdown.trim() !== '') {
        const syn = synthesizeAstFromMarkdown(fallbackMarkdown);
        if (syn) return extractStructuredBlocksFromAst(syn, '');
    }

    return { bioSections, collapseSteps, partBlocks };
}

function formatCollapseChainMarkdown(collapseSteps = []) {
    if (!collapseSteps.length) return '';
    const lines = [COLLAPSE_CHAIN_HEADING];
    for (const s of collapseSteps) {
        const trig = s.trigger ? `（扳机：${s.trigger}）` : '';
        lines.push(`- **【${s.phase}】**${trig}：${s.reaction}`);
    }
    return lines.join('\n');
}

/**
 * 将 AST 编译为纯粹、极富活人感的第一人称 Markdown 自述文本
 */
export function compileAstToMarkdown(rootNode, { forceContinuationOnly = false } = {}) {
    if (!rootNode || !isElementNode(rootNode)) return '';
    const props = rootNode.props ?? {};
    const name = String(props.name ?? '').trim() || '我';
    const whisper = unescapeProse(props.whisper ?? '');
    const { bioSections, collapseSteps, partBlocks } = extractStructuredBlocksFromAst(rootNode);

    const effectiveBios = forceContinuationOnly ? [] : bioSections;
    const collapseMd = formatCollapseChainMarkdown(collapseSteps);

    // 续写模式：输出破防因果链（如有）+ 私密身体部位二级/三级标题结构
    if (effectiveBios.length === 0) {
        const blocks = [];
        if (collapseMd) blocks.push(collapseMd);
        if (partBlocks.length > 0) {
            const lines = [INTIMATE_SECTION_HEADING];
            for (const blk of partBlocks) {
                lines.push(`### ${blk.partName}\n${blk.prose}`);
            }
            blocks.push(lines.join('\n\n'));
        }
        return blocks.join('\n\n').trim();
    }

    // 全篇第一人称 Markdown 复写模式
    const out = [`# ${name}`];
    if (whisper) {
        out.push(`> ${whisper.replace(/\n+/g, ' ')}`);
    }
    for (const sec of effectiveBios) {
        out.push(`## ${sec.heading}\n${sec.prose}`);
    }
    if (collapseMd) {
        out.push(collapseMd);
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
    const match = text.match(/(##\s*(?:防线失守|破防因果|关起门后|我在亲密|身体与私密|身体与情事|私密)[\s\S]*)$/);
    if (match) return match[1].trim();
    return text.startsWith('##') ? text : `${INTIMATE_SECTION_HEADING}\n\n${text}`;
}

/** 从已有的 Markdown 反向解析为 AST 卡片（支持 BioSection + CollapseStep + BodyPartCard） */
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
        const isCollapseSec = /防线失守|破防因果|破防阶梯/.test(sec.heading);
        if (isCollapseSec) {
            const stepLines = sec.lines.map(l => l.trim()).filter(l => /^[-*]\s+/.test(l));
            stepLines.forEach((sl, sIdx) => {
                const m = sl.match(/^[-*]\s+\*\*【([^】]+)】\*\*(?:（扳机：([^）]+)）)?[:：]\s*(.+)$/);
                if (m) {
                    children.push({
                        type: 'element',
                        typeName: 'CollapseStep',
                        componentId: `step_${sIdx}`,
                        partial: false,
                        props: {
                            stepId: `step_${sIdx}`,
                            phase: m[1].trim(),
                            trigger: (m[2] || '').trim(),
                            reaction: m[3].trim(),
                        },
                    });
                } else {
                    children.push({
                        type: 'element',
                        typeName: 'CollapseStep',
                        componentId: `step_${sIdx}`,
                        partial: false,
                        props: {
                            stepId: `step_${sIdx}`,
                            phase: `第 ${sIdx + 1} 阶`,
                            trigger: '',
                            reaction: sl.replace(/^[-*]\s+/, '').trim(),
                        },
                    });
                }
            });
            return;
        }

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
            if (child.typeName === 'CollapseStep') {
                child.props.reaction = newProse;
            } else {
                child.props.prose = newProse;
            }
            break;
        }
    }
    return rootNode;
}

/**
 * 将试戏沙盒中淬炼出的新身体反应卡片直接并入当前 AST（同名部位追加/替换，新部位追加到末尾）
 */
export function upsertCardIntoAst(rootNode, { partId, partName, tease = '', prose = '' }) {
    if (!rootNode || !Array.isArray(rootNode.props?.children)) return rootNode;
    const compId = `part_${partId}`;
    const existing = rootNode.props.children.find(
        c => c?.typeName === 'BodyPartCard' && (c.props?.partId === partId || c.componentId === compId),
    );
    if (existing && existing.props) {
        existing.props.partName = partName || existing.props.partName;
        if (tease) existing.props.tease = tease;
        existing.props.prose = prose;
    } else {
        rootNode.props.children.push({
            type: 'element',
            typeName: 'BodyPartCard',
            componentId: compId,
            partial: false,
            props: { partId, partName, tease, prose },
        });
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
