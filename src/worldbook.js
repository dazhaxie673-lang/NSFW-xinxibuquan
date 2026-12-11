/** 世界书读写：只走宿主已有的 /api/worldinfo/* 接口。 */

import { ENTRY_TEMPLATE, TIER_ORDER } from './const.js';

function headers() {
    const ctx = globalThis.SillyTavern?.getContext?.();
    return ctx?.getRequestHeaders?.() ?? { 'Content-Type': 'application/json' };
}

async function postJson(path, body) {
    const response = await fetch(path, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify(body),
        cache: 'no-cache',
    });
    if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(`${path} 失败 (${response.status}) ${text.slice(0, 160)}`);
    }
    return response;
}

/**
 * 列出数据目录里的所有世界书。
 * TauriTavern 返回的是 [{ file_id, name, extensions }]，原版 SillyTavern 返回 { world_names: [...] }。
 * 读写的 key 一律用 file_id（文件主名），name 只用来显示。
 * @returns {Promise<Array<{ id: string, label: string }>>}
 */
export async function listWorldBooks() {
    const response = await postJson('/api/worldinfo/list', {});
    const data = await response.json().catch(() => null);
    const raw = Array.isArray(data)
        ? data
        : Array.isArray(data?.world_names)
            ? data.world_names
            : [];

    const seen = new Set();
    const out = [];
    for (const item of raw) {
        let id = '';
        let label = '';
        if (typeof item === 'string') {
            id = label = item.trim();
        } else if (item && typeof item === 'object') {
            id = String(item.file_id ?? item.fileId ?? item.name ?? '').trim();
            label = String(item.name ?? item.file_name ?? id).trim();
        }
        if (id === '' || seen.has(id)) continue;
        seen.add(id);
        out.push({ id, label: label || id });
    }
    return out;
}

/** 读取整本世界书，返回 { name, data }，data.entries 是 { uid: entry }。 */
export async function getWorldBook(name) {
    const response = await postJson('/api/worldinfo/get', { name });
    const data = await response.json();
    return { name, data };
}

/** 整本覆盖写入。调用前请重新 getWorldBook 拿最新快照，避免盖掉别人的修改。 */
export async function saveWorldBook(name, data) {
    await postJson('/api/worldinfo/edit', { name, data });
}

/** 从 comment 里取指纹，例如 "[NSFW:轻] 敏感带 (erogenous_zones)" -> "erogenous_zones"。 */
export function fingerprintOf(comment) {
    const match = String(comment ?? '').match(/\(([a-z0-9_]+)\)\s*$/i);
    return match ? match[1].toLowerCase() : '';
}

/** 在现有条目里找同一 field_key 的条目。 */
export function findEntryByFieldKey(entries, fieldKey) {
    for (const entry of Object.values(entries ?? {})) {
        if (fingerprintOf(entry?.comment) === fieldKey) return entry;
    }
    return null;
}

/** 已存在哪些字段（用于"跳过已有"）。 */
export function existingFieldKeys(entries) {
    const out = new Set();
    for (const entry of Object.values(entries ?? {})) {
        const key = fingerprintOf(entry?.comment);
        if (key) out.add(key);
    }
    return out;
}

export function nextUid(entries) {
    const nums = Object.keys(entries ?? {})
        .map(Number)
        .filter(Number.isInteger);
    return nums.length > 0 ? Math.max(...nums) + 1 : 0;
}

/** 把一条生成结果变成完整的 WorldInfoEntry。 */
export function buildEntry(item, uid, charName) {
    const order = TIER_ORDER[item.tier] ?? 100;
    const content = item.wrapTag
        ? `<nsfw_trait char="${charName}" type="${item.comment}">\n${item.content}\n</nsfw_trait>`
        : item.content;
    return {
        ...structuredClone(ENTRY_TEMPLATE),
        uid,
        key: item.keys.length > 0 ? item.keys : ['NSFW', charName],
        comment: `${item.comment} (${item.fieldKey})`,
        content,
        constant: Boolean(item.constant),
        selective: false,
        order,
        position: Number.isInteger(item.position) ? item.position : 4,
        depth: Number.isInteger(item.depth) ? item.depth : 4,
        disable: false,
        probability: 100,
        useProbability: true,
    };
}

/**
 * 写入：先拉最新快照，再合并，再整本写回。
 * 返回 { added: [], updated: [] }。
 */
export async function writeItems({ worldBook, items, charName, overwrite = true }) {
    if (!worldBook) throw new Error('没有选择世界书');
    if (items.length === 0) throw new Error('没有勾选任何条目');

    const { data } = await getWorldBook(worldBook);
    data.entries = data.entries ?? {};

    const added = [];
    const updated = [];

    for (const item of items) {
        const existing = findEntryByFieldKey(data.entries, item.fieldKey);
        if (existing) {
            if (!overwrite) continue;
            const uid = Number(existing.uid ?? 0);
            const merged = buildEntry(item, uid, charName);
            // 保留用户在世界书里手改过的其它属性（触发概率、分组、递归开关等）
            data.entries[String(uid)] = { ...existing, ...merged, uid };
            updated.push(item.fieldKey);
        } else {
            const uid = nextUid(data.entries);
            data.entries[String(uid)] = buildEntry(item, uid, charName);
            added.push(item.fieldKey);
        }
    }

    await saveWorldBook(worldBook, data);
    return { added, updated };
}
