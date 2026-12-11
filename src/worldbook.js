/** 世界书读写：只走宿主已有的 /api/worldinfo/* 接口。 */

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

/** 条目在世界书面板里显示的名字。 */
export function entryLabel(entry) {
    const comment = String(entry?.comment ?? '').trim();
    if (comment !== '') return comment;
    const keys = Array.isArray(entry?.key) ? entry.key.filter(Boolean) : [];
    if (keys.length > 0) return keys.join(' / ');
    return `条目 ${entry?.uid ?? '?'}`;
}

/**
 * 把 entries 摊平成可选列表，按世界书面板里的 order 排。
 * @returns {Array<{ uid: number, label: string, content: string }>}
 */
export function listEntries(data) {
    const entries = data?.entries ?? {};
    return Object.values(entries)
        .filter(entry => entry && Number.isInteger(Number(entry.uid)))
        .map(entry => ({
            uid: Number(entry.uid),
            label: entryLabel(entry),
            content: String(entry.content ?? ''),
        }))
        .sort((a, b) => {
            const orderA = Number(entries[String(a.uid)]?.order ?? 100);
            const orderB = Number(entries[String(b.uid)]?.order ?? 100);
            return orderA - orderB || a.label.localeCompare(b.label, 'zh');
        });
}

/**
 * 用新文本整篇替换指定条目的 content（不改 uid、触发词、顺序等其它字段）。
 * 写入前重新读一次世界书，避免盖掉这期间在宿主里做的其它修改。
 * @returns {Promise<{ uid: number, before: number, after: number, beforeText: string }>}
 */
export async function replaceEntryContent({ worldBook, uid, content }) {
    if (!worldBook) throw new Error('没有选择世界书');
    if (!Number.isInteger(Number(uid))) throw new Error('没有选择目标条目');
    const text = String(content ?? '').trim();
    if (text === '') throw new Error('内容为空，不能写入');

    const { data } = await getWorldBook(worldBook);
    const entries = data?.entries ?? {};
    const key = String(uid);
    const entry = entries[key];
    if (!entry) throw new Error(`世界书里已经没有 uid=${uid} 的条目了，刷新后重选`);

    const beforeText = String(entry.content ?? '');
    entries[key] = { ...entry, content: text };
    await saveWorldBook(worldBook, data);
    return { uid: Number(uid), before: beforeText.length, after: text.length, beforeText };
}

/**
 * 往指定条目的 content 末尾追加一块内容，不新建条目、不覆盖原文。
 * @returns {Promise<{ uid: number, before: number, after: number }>}
 */
export async function appendToEntry({ worldBook, uid, block }) {
    if (!worldBook) throw new Error('没有选择世界书');
    if (!Number.isInteger(Number(uid))) throw new Error('没有选择目标条目');
    const text = String(block ?? '').trim();
    if (text === '') throw new Error('没有可追加的内容');

    const { data } = await getWorldBook(worldBook);
    const entries = data?.entries ?? {};
    const key = String(uid);
    const entry = entries[key];
    if (!entry) throw new Error(`世界书里已经没有 uid=${uid} 的条目了，刷新后重选`);

    const before = String(entry.content ?? '');
    const joined = before.trimEnd() === '' ? text : `${before.trimEnd()}\n\n${text}`;
    entries[key] = { ...entry, content: joined };

    await saveWorldBook(worldBook, data);
    return { uid: Number(uid), before: before.length, after: joined.length };
}
