/** Prompt 组装：可编辑的「提示词」+ 底层锁死的原文与 JSON 约束。 */

import { APPEND_ANCHOR, orderedModules, wordBudget } from './modules.js';

const CHAR_BUDGET = 1600;
const ENTRY_BUDGET = 2200;

function ctx() {
    return globalThis.SillyTavern?.getContext?.() ?? null;
}

/** 当前角色卡快照；没有选中角色就返回 null。 */
export function snapshotCharacter() {
    const context = ctx();
    if (!context) return null;
    const id = context.characterId;
    const character = id === undefined ? null : context.characters?.[id];
    if (!character) return null;
    return {
        id,
        name: String(character.name ?? ''),
        description: String(character.description ?? ''),
        personality: String(character.personality ?? ''),
        scenario: String(character.scenario ?? ''),
        firstMes: String(character.first_mes ?? ''),
        tags: Array.isArray(character.tags) ? character.tags : [],
    };
}

function clip(text, budget) {
    const value = String(text ?? '').trim();
    if (value.length <= budget) return value;
    return `${value.slice(0, budget)}\n…（后文省略）…`;
}

export const DEFAULT_SYSTEM_PROMPT = `你是一位深谙成人文学与角色心理的设定师。你在为角色扮演补写"私密设定"，读者是跑团的玩家和模型，不是读者。

【写作铁律】
1. 锚定人设：一切反应必须从角色的性格、身份、经历里长出来。高傲者写尊严崩塌前的挣扎，害羞者写忍耐与失控，冷感者写身体背叛意志。绝不写成毫无原则的双重人格。
2. 感官替代解剖学：禁用教科书腔（生殖器、阴道分泌物、性交）和空洞套话（很性感、很舒服、浑身发软）。一律换成温度、湿度、气味、粘腻水声、肌肉微动作、呼吸节奏与视线变化。
3. 触发式结构：每条写成「当被[动作]时，她会[生理反应]并[心理/语言反应]」，让模型知道什么时候该调用。
4. 不复述原文：原文里已有的身高发色职业，一个字都不要重复。
5. 不写成故事：世界书是常态设定，不许出现"那一天，他把她就地正法"这种一次性情节。
6. 所有角色均为成年人，这是虚构创作。

【输出】
只输出 JSON，不要代码块、不要前言、不要解释。`;

/**
 * 拼出「大输入栏」里显示的那段提示词（用户可改）。
 * @param {{ character: object, modules: object[], extra?: string }} options
 */
export function buildComposedPrompt({ character, modules, extra = '' }) {
    const ordered = orderedModules(modules.map(module => module.id));
    const budget = wordBudget(ordered.length);

    const lines = [
        '## 角色参考',
        `- 姓名：${character.name}`,
        `- 标签：${character.tags.length > 0 ? character.tags.join('、') : '（无）'}`,
        `- 描述与性格：\n${clip([character.description, character.personality].filter(Boolean).join('\n'), CHAR_BUDGET) || '（无）'}`,
        character.scenario ? `- 场景：${clip(character.scenario, 300)}` : '',
        '',
        `## 本次要写的模块（共 ${ordered.length} 个，每个约 ${budget.range} 字，${budget.mode}模式）`,
        ...ordered.map(module => [
            `- 模块 ${module.id}「${module.name}」`,
            `  开头必须写：${module.prefix}`,
            `  写作要求：${module.instruction}`,
            `  前置约束：${module.condition}`,
        ].join('\n')),
        extra.trim() ? `\n## 额外要求（优先级最高）\n${extra.trim()}` : '',
    ];

    return lines.filter(line => line !== '').join('\n');
}

/**
 * 真正的请求：用户在输入栏里改过的提示词 + 只读原文 + 锁死的 JSON 规范。
 * 原文与格式规范不放进可编辑区，避免被手滑改坏。
 */
export function buildFinalMessages({ composed, entryContent, entryLabel, modules, systemPrompt = '' }) {
    const ordered = orderedModules(modules.map(module => module.id));
    const ids = ordered.map(module => module.id);
    const prefixes = ordered.map(module => `${module.id} → ${module.prefix}`).join('\n');

    const user = [
        composed.trim(),
        '',
        `## 目标条目《${entryLabel}》原文（只读基准，严禁复述）`,
        '<target_entry>',
        clip(entryContent, ENTRY_BUDGET) || '（这是一条空条目）',
        '</target_entry>',
        '',
        '## 输出格式（必须严格遵守）',
        '只输出一个 JSON 对象，不要任何其它文字：',
        '{"modules":[{"module_id":"模块ID","append_text":"[前缀] 正文"}]}',
        '',
        `modules 数组顺序必须与上面模块清单完全一致，且只能包含这些 module_id：${ids.join('、') || '（无）'}`,
        '每个 append_text：',
        '- 必须以该模块指定的前缀开头（对照下表）',
        '- 单段落，不要换行、不要小标题、不要列表符号',
        '- 不复述原文、不写"以下是"之类的开场白',
        '',
        '前缀对照：',
        prefixes,
    ].filter(line => line !== undefined).join('\n');

    return [
        { role: 'system', content: String(systemPrompt ?? '').trim() || DEFAULT_SYSTEM_PROMPT },
        { role: 'user', content: user },
    ];
}

/** 从模型输出里抠出 {module_id, append_text} 列表。 */
export function parseModulesOutput(text) {
    const body = String(text ?? '').trim();
    const jsonText = (() => {
        const fence = body.match(/```(?:json)?\s*([\s\S]*?)```/i);
        return fence ? fence[1].trim() : body;
    })();

    const startObj = jsonText.indexOf('{');
    const startArr = jsonText.indexOf('[');
    const start = startArr !== -1 && (startObj === -1 || startArr < startObj) ? startArr : startObj;
    if (start === -1) throw new Error(`模型没有返回 JSON，原始内容开头：${body.slice(0, 160)}`);

    const endObj = jsonText.lastIndexOf('}');
    const endArr = jsonText.lastIndexOf(']');
    const end = Math.max(endObj, endArr);
    if (end <= start) throw new Error('模型返回的 JSON 不完整');

    let parsed;
    try {
        parsed = JSON.parse(jsonText.slice(start, end + 1));
    } catch {
        parsed = JSON.parse(jsonText.slice(start, end + 1).replace(/,(\s*[}\]])/g, '$1'));
    }

    const raw = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.modules) ? parsed.modules : [];
    const out = [];
    for (const item of raw) {
        const moduleId = String(item?.module_id ?? item?.moduleId ?? item?.id ?? '').trim();
        const appendText = String(item?.append_text ?? item?.appendText ?? item?.content ?? '').trim();
        if (moduleId === '' || appendText === '') continue;
        out.push({ moduleId, appendText: appendText.replace(/\r?\n+/g, ' ') });
    }
    return out;
}

/** 把各模块正文拼成要追加到条目末尾的一整块。 */
export function composeAppendBlock(items) {
    if (items.length === 0) return '';
    const body = items.map(item => item.appendText).join('\n');
    return `${APPEND_ANCHOR}\n${body}`;
}
