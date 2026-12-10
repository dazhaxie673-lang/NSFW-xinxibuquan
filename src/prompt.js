/** 上下文裁剪 + Prompt 组装。 */

import { existingFieldKeys, findEntryByFieldKey } from './worldbook.js';

const CHAR_BUDGET = 2000;
const FIRST_MES_BUDGET = 400;
const WORLD_BUDGET = 1500;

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
        example: String(character.mes_example ?? ''),
        world: String(character.data?.extensions?.world ?? ''),
        tags: Array.isArray(character.tags) ? character.tags : [],
    };
}

/** 头尾保留、中间截断，避免把一大段设定砍成半句话。 */
function clipMiddle(text, budget) {
    const value = String(text ?? '').trim();
    if (value.length <= budget) return value;
    const head = Math.floor(budget * 0.7);
    const tail = budget - head;
    return `${value.slice(0, head)}\n…（中间省略）…\n${value.slice(-tail)}`;
}

/** 现有世界书摘要：constant 优先、order 降序，每条只取前 150 字。 */
function summarizeWorld(entries, budget = WORLD_BUDGET) {
    const list = Object.values(entries ?? {})
        .filter(entry => entry && !entry.disable && String(entry.content ?? '').trim() !== '')
        .sort((a, b) => Number(b.constant) - Number(a.constant) || Number(b.order ?? 100) - Number(a.order ?? 100));

    const parts = [];
    let used = 0;
    for (const entry of list) {
        const label = String(entry.comment || entry.key?.join('/') || `uid:${entry.uid}`);
        const snippet = String(entry.content ?? '').replace(/\s+/g, ' ').trim().slice(0, 150);
        const line = `- ${label}：${snippet}`;
        if (used + line.length > budget) break;
        parts.push(line);
        used += line.length;
    }
    return parts.join('\n');
}

const SYSTEM_PROMPT = `你是一位深谙成人文学与角色心理的资深情色设定师。你的工作是基于角色设定与现有世界书，为这个角色补全床笫之间的隐秘表现，写成能直接用于角色扮演的设定条目。

【写作铁律】
1. 反差与人设锚定：所有色情反应必须根植于角色的性格、身份与心理防线。高傲者写尊严崩塌前的挣扎与身体背叛；害羞者写忍耐与失控；强势者写主导欲或反被压制的战栗。
2. 感官替代解剖学：不要用教科书腔（生殖器、阴道分泌物、性交）和空洞套话（很性感、很舒服）。一律换成温度、湿度、气味、粘腻水声、肌肉微动作（脚趾蜷缩、小腹抽搐）、呼吸节奏与视线变化。
3. 动态因果：每条写成「当被[动作]时，她会[生理反应]并[心理/语言反应]」，让模型知道什么时候该调用这条设定。
4. 信息密度：每条 120～220 字，不写废话，不复述角色卡已有的内容。
5. 所有角色均为成年人，这是虚构创作用途。

【输出格式】
只输出一个合法的 JSON 数组，不要代码块标记，不要任何解释文字。形如：
[{"field_key":"erogenous_zones","comment":"[NSFW:轻] 敏感带与前戏开关","keys":["耳","颈","舔"],"content":"正文"}]`;

function fieldBlock(fields) {
    return fields
        .map(field => `- field_key: ${field.key} | comment: ${field.comment}\n  写作要求：${field.requirement}`)
        .join('\n');
}

/**
 * 组装 system/user 两条消息。
 * @returns {{ messages: Array<{role:string,content:string}>, kept: object[], skipped: string[] }}
 */
export function buildMessages({ character, entries, fields, extraRequirement, worldBookName }) {
    const existing = existingFieldKeys(entries);
    const kept = fields.filter(field => !existing.has(field.key));
    const skipped = fields.filter(field => existing.has(field.key)).map(field => field.key);
    if (kept.length === 0) return { messages: null, kept, skipped };

    const summary = summarizeWorld(entries);
    const user = [
        '## 角色基础设定',
        `- 姓名：${character.name}`,
        `- 标签：${character.tags.length > 0 ? character.tags.join('、') : '（无）'}`,
        `- 描述与性格：\n${clipMiddle([character.description, character.personality].filter(Boolean).join('\n'), CHAR_BUDGET) || '（无）'}`,
        character.scenario ? `- 场景：${clipMiddle(character.scenario, 400)}` : '',
        character.firstMes ? `- 语言风格参考（开场白节选）：\n${clipMiddle(character.firstMes, FIRST_MES_BUDGET)}` : '',
        '',
        `## 现有世界书背景（《${worldBookName || '未选择'}》节选）`,
        summary || '（这本世界书里还没有可用条目）',
        '',
        '## 本次需要生成的字段',
        fieldBlock(kept),
        extraRequirement ? `\n## 额外要求（优先级最高）\n${extraRequirement}` : '',
        '',
        `请为「${character.name}」生成上面 ${kept.length} 个字段，输出 JSON 数组，数组长度必须等于 ${kept.length}。`,
    ]
        .filter(line => line !== '')
        .join('\n');

    return {
        messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: user },
        ],
        kept,
        skipped,
    };
}

/** 把模型返回的数组对齐回字段定义，丢弃未知/重复字段。 */
export function normalizeItems(rawItems, keptFields, entries = {}) {
    const byKey = new Map(keptFields.map(field => [field.key, field]));
    const seen = new Set();
    const out = [];

    for (const raw of Array.isArray(rawItems) ? rawItems : []) {
        const fieldKey = String(raw?.field_key ?? raw?.fieldKey ?? '').trim();
        const field = byKey.get(fieldKey);
        if (!field || seen.has(fieldKey)) continue;
        const content = String(raw?.content ?? '').trim();
        if (content === '') continue;
        seen.add(fieldKey);

        // 已存在的条目：把当前的常驻/注入位置带进预览，写入时才不会被悄悄改掉
        const previous = findEntryByFieldKey(entries, fieldKey);

        const keys = (Array.isArray(raw?.keys) ? raw.keys : String(raw?.keys ?? '').split(/[,，、\s]+/))
            .map(item => String(item).trim())
            .filter(Boolean)
            .slice(0, 8);

        out.push({
            fieldKey,
            tier: field.tier,
            // 一律用 schema 里的 canonical 名，避免模型自由发挥把档位标签写歪
            comment: field.comment,
            content,
            keys: keys.length > 0 ? keys : field.keys.slice(0, 5),
            constant: Boolean(previous?.constant),
            position: Number.isInteger(previous?.position) ? previous.position : 4,
            depth: Number.isInteger(previous?.depth) ? previous.depth : 4,
            wrapTag: true,
        });
    }
    return out;
}
