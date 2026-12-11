/** Prompt 组装：整篇改写成「角色自述」的 Markdown。 */

import { orderedModules, wordBudget } from './modules.js';

const CHAR_BUDGET = 1600;
const ENTRY_BUDGET = 2400;

function ctx() {
    return globalThis.SillyTavern?.getContext?.() ?? null;
}

/**
 * 当前角色卡快照。
 * 不同宿主/时机下 getContext() 给的东西不一样，所以按三步兜底：
 * 1. characters[characterId]
 * 2. 用 name2 反查一遍 characters
 * 3. 只拿到 name2 时，用这个名字造一个空壳，至少让提示词能拼出来
 * @returns {{ id: any, name: string, description: string, personality: string, scenario: string,
 *            firstMes: string, tags: string[], partial: boolean } | null}
 */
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
            name: String(source.name ?? name2 ?? '这个角色'),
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

function clip(text, budget) {
    const value = String(text ?? '').trim();
    if (value.length <= budget) return value;
    return `${value.slice(0, budget)}\n…（后文省略）…`;
}

export const DEFAULT_SYSTEM_PROMPT = `你是一位深谙成人文学与角色心理的设定师。你在把一个角色条目的设定改写成"角色自己写下的档案"，读者是跑团的玩家和模型。

【写作铁律】
1. 第一人称：通篇用「我」说话，像角色本人在写自己的介绍。不要出现「她」「这位角色」这种旁白口吻。
2. 事实零丢失：原文里的姓名、年龄、身份、外貌、关系、能力、经历，全部保留，可以换说法、换顺序、补语气，但一个都不许丢，也不许改。
3. 锚定人设：一切反应从角色的性格、身份、经历里长出来。高傲者写尊严崩塌前的挣扎，害羞者写忍耐与失控，冷感者写身体背叛意志。绝不写成毫无原则的双重人格。
4. 感官替代解剖学：NSFW 部分禁用教科书腔（生殖器、阴道分泌物、性交）和空洞套话（很性感、很舒服）。换成温度、湿度、气味、粘腻水声、肌肉微动作、呼吸节奏与视线变化。
5. 触发式结构：「当他[动作]时，我会[生理反应]，然后[心理/语言反应]」，让模型知道什么时候该调用。
6. 不写成故事：世界书是常态设定，不许出现"那一天，他把我按在桌上"这种一次性情节；写常态、习惯、反应模式。
7. 所有角色均为成年人，这是虚构创作。

【输出】
只输出 JSON，不要代码块、不要前言、不要解释。`;

/**
 * 拼出「大输入栏」里显示的那段提示词（用户可改）。
 * @param {{ character: object, modules: object[], extra?: string, entryLabel?: string }} options
 */
export function buildComposedPrompt({ character, modules, extra = '', entryLabel = '' }) {
    const ordered = orderedModules(modules.map(module => module.id));
    const budget = wordBudget(ordered.length);
    const target = entryLabel ? `《${entryLabel}》` : '目标条目';

    const lines = [
        '## 改写目标',
        `把${target}整篇改写成 **Markdown 格式的角色自述**：第一人称「我」，像角色本人在写自己的档案，不是旁白在介绍她。`,
        '保留原文里所有事实（姓名、年龄、身份、外貌、关系、能力、经历），可以重组、润色、改语气，但不许丢、不许改设定。',
        'NSFW 部分也用同一个「我」的口吻自述，融进「我在床上」这类小节，不要突然换成第三人称的小黄文。',
        '',
        '推荐骨架（可按角色调整）：',
        '```',
        `# ${character.name}`,
        '## 我是谁',
        '## 我长什么样',
        '## 我的日常与习惯',
        '## 我真正在意的东西',
        '## 我在亲密时（NSFW 写这里）',
        '```',
        '',
        '## 角色参考',
        `- 姓名：${character.name}`,
        `- 标签：${character.tags.length > 0 ? character.tags.join('、') : '（无）'}`,
        `- 描述与性格：\n${clip([character.description, character.personality].filter(Boolean).join('\n'), CHAR_BUDGET) || '（无）'}`,
        character.scenario ? `- 场景：${clip(character.scenario, 300)}` : '',
        '',
        `## 要写进「亲密时」的模块（共 ${ordered.length} 个，每个约 ${budget.range} 字，${budget.mode}模式）`,
        ...ordered.map(module => [
            `- 「${module.name}」`,
            `  写作要求：${module.instruction}`,
            `  前置约束：${module.condition}`,
        ].join('\n')),
        extra.trim() ? `\n## 额外要求（优先级最高）\n${extra.trim()}` : '',
    ];

    return lines.filter(line => line !== '').join('\n');
}

/**
 * 真正的请求：用户在输入栏里改过的提示词 + 只读原文 + 锁死的输出格式。
 * 原文与格式规范不放进可编辑区，避免被手滑改坏。
 */
export function buildFinalMessages({ composed, entryContent, entryLabel, systemPrompt = '' }) {
    const user = [
        composed.trim(),
        '',
        `## 目标条目《${entryLabel}》原文（只读基准：事实以它为准，但不要照抄句式）`,
        '<target_entry>',
        clip(entryContent, ENTRY_BUDGET) || '（这是一条空条目，只有角色卡信息可用）',
        '</target_entry>',
        '',
        '## 输出格式（必须严格遵守）',
        '只输出一个 JSON 对象，不要任何其它文字：',
        '{"entry":"改写后的完整 Markdown 文本"}',
        '',
        '要求：',
        '- `entry` 是**整篇**改写结果，不是增量、不是片段；写进条目时会整篇替换原文。',
        '- 第一人称「我」，用 Markdown 小标题分段（## 开头）。',
        '- 原文的事实信息全部保留；NSFW 部分按上面模块要求写成自述。',
        '- 不要写「以下是」「好的」这类开场白，不要代码块围栏。',
    ].join('\n');

    return [
        { role: 'system', content: String(systemPrompt ?? '').trim() || DEFAULT_SYSTEM_PROMPT },
        { role: 'user', content: user },
    ];
}

/** 从模型输出里抠出整篇改写文本。 */
export function parseEntryOutput(text) {
    const body = String(text ?? '').trim();
    const fenced = body.match(/```(?:json|markdown|md)?\s*([\s\S]*?)```/i);
    const candidate = fenced && body.trimStart().startsWith('{') === false ? fenced[1].trim() : body;

    // 优先按 JSON 解析
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
        try {
            const parsed = JSON.parse(candidate.slice(start, end + 1).replace(/,(\s*[}\]])/g, '$1'));
            const entry = parsed?.entry ?? parsed?.content ?? parsed?.text;
            if (typeof entry === 'string' && entry.trim() !== '') return entry.trim();
        } catch {
            // 不是 JSON，落到下面按纯文本处理
        }
    }

    // 模型直接吐了 Markdown
    if (candidate.trim() !== '') return candidate.trim();
    throw new Error(`模型没有返回可用的内容，原始开头：${body.slice(0, 160)}`);
}
