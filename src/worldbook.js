/** 世界书读写：支持原条目无缝续写、同书绿灯私密子条目，以及一键生成/导出「单独角色世界书」。 */

import { DEFAULT_TIMEOUT_MS, GROUP_TRIGGER_KEYWORDS } from './const.js';
import { createManagedTimeoutController, estimateTokens } from './llm.js';
import { APPEND_ANCHOR, GROUPS, MODULE_INDEX } from './modules.js';

function headers() {
    const ctx = globalThis.SillyTavern?.getContext?.();
    return ctx?.getRequestHeaders?.() ?? { 'Content-Type': 'application/json' };
}

async function postJson(path, body) {
    if (typeof globalThis.__NSFW_LORE_MOCK_WORLDINFO__ === 'function') {
        return globalThis.__NSFW_LORE_MOCK_WORLDINFO__(path, body);
    }
    const guard = createManagedTimeoutController({ timeoutMs: DEFAULT_TIMEOUT_MS });
    try {
        const response = await fetch(path, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify(body),
            cache: 'no-cache',
            signal: guard.signal,
        });
        if (!response.ok) {
            const text = await response.text().catch(() => '');
            throw new Error(`${path} 失败 (${response.status}) ${text.slice(0, 160)}`);
        }
        return await response.json();
    } finally {
        guard.cleanup();
    }
}

/**
 * 列出数据目录里的所有世界书。
 * TauriTavern 返回 [{ file_id, name, extensions }]，原版 SillyTavern 返回 { world_names: [...] }。
 */
export async function listWorldBooks() {
    const data = await postJson('/api/worldinfo/list', {});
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
    const data = await postJson('/api/worldinfo/get', { name });
    return { name, data };
}

/** 整本覆盖或新建写入。 */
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

/** 剥离条目末尾此前已经续写过的私密块，拿到纯净的「原条目基底」，防止二次续写时把旧续写当成原文！ */
export function splitEntryBaseAndContinuation(content) {
    const raw = String(content ?? '');
    const anchorIdx = raw.indexOf(APPEND_ANCHOR);
    if (anchorIdx !== -1) {
        // 看看锚点上一行是不是 "## 我在亲密时" 或 "## 私密补全"
        const beforeSlice = raw.slice(0, anchorIdx);
        const headingMatch = beforeSlice.match(/\n##\s*[^\n]*(?:亲密|私密|情事)[^\n]*\s*$/);
        const cutAt = headingMatch ? beforeSlice.length - headingMatch[0].length : anchorIdx;
        return {
            baseText: raw.slice(0, cutAt).trimEnd(),
            existingContinuation: raw.slice(cutAt).trim(),
            hasExistingContinuation: true,
        };
    }
    const secIdx = raw.search(/\n##\s*(?:我在亲密时|私密与情事补全|私密续写)[^\n]*/);
    if (secIdx !== -1) {
        return {
            baseText: raw.slice(0, secIdx).trimEnd(),
            existingContinuation: raw.slice(secIdx).trim(),
            hasExistingContinuation: true,
        };
    }
    return {
        baseText: raw.trimEnd(),
        existingContinuation: '',
        hasExistingContinuation: false,
    };
}

/**
 * 把 entries 摊平成可选列表，带常驻/触发状态、是否已含续写段与预估 Token 数。
 */
export function listEntries(data) {
    const entries = data?.entries ?? {};
    return Object.values(entries)
        .filter(entry => entry && Number.isInteger(Number(entry.uid)))
        .map(entry => {
            const content = String(entry.content ?? '');
            const keys = Array.isArray(entry.key) ? entry.key.filter(Boolean) : [];
            const secondaryKeys = Array.isArray(entry.keysecondary) ? entry.keysecondary.filter(Boolean) : [];
            const split = splitEntryBaseAndContinuation(content);
            return {
                uid: Number(entry.uid),
                label: entryLabel(entry),
                content,
                baseText: split.baseText,
                hasContinuation: split.hasExistingContinuation,
                keys,
                secondaryKeys,
                constant: Boolean(entry.constant),
                selective: Boolean(entry.selective),
                disable: Boolean(entry.disable),
                order: Number(entry.order ?? 100),
                tokens: estimateTokens(content),
            };
        })
        .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, 'zh'));
}

/**
 * 【主模式：续写进原条目】
 * 原条目基底正文（baseText）一个字不动，将续写内容无缝追加在末尾；
 * 若该条目此前已经用本工具续写过私密块，默认智能原地替换旧续写块（也可传 keepOldContinuation: true 纯往后叠）。
 */
export async function appendToEntry({ worldBook, uid, block, keepOldContinuation = false }) {
    if (!worldBook) throw new Error('没有选择世界书');
    if (!Number.isInteger(Number(uid))) throw new Error('没有选择目标角色条目');
    const text = String(block ?? '').trim();
    if (text === '') throw new Error('没有可续写的内容');

    const { data } = await getWorldBook(worldBook);
    const entries = data?.entries ?? {};
    const key = String(uid);
    const entry = entries[key];
    if (!entry) throw new Error(`世界书里已经没有 uid=${uid} 的条目了，请刷新后重选`);

    const before = String(entry.content ?? '');
    const split = splitEntryBaseAndContinuation(before);
    const anchorWrapped = text.includes(APPEND_ANCHOR) ? text : `${APPEND_ANCHOR}\n\n${text}`;
    const base = keepOldContinuation ? before.trimEnd() : split.baseText;
    const joined = base === '' ? anchorWrapped : `${base}\n\n${anchorWrapped}`;

    entries[key] = { ...entry, content: joined };
    await saveWorldBook(worldBook, data);

    return {
        mode: 'append',
        uid: Number(uid),
        label: entryLabel(entry),
        replacedOldTail: !keepOldContinuation && split.hasExistingContinuation,
        before: before.length,
        after: joined.length,
        beforeText: before,
        finalContent: joined,
    };
}

/**
 * 整篇替换指定条目的 content（供「整篇重铸」或「恢复原文备份」使用）。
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
    if (!entry) throw new Error(`世界书里已经没有 uid=${uid} 的条目了，请刷新后重选`);

    const beforeText = String(entry.content ?? '');
    entries[key] = { ...entry, content: text };
    await saveWorldBook(worldBook, data);
    return {
        mode: 'replace',
        uid: Number(uid),
        label: entryLabel(entry),
        before: beforeText.length,
        after: text.length,
        beforeText,
        finalContent: text,
    };
}

/** 标准 SillyTavern / TauriTavern WorldInfo 单条目工厂 */
function makeWorldInfoEntry({
    uid,
    comment,
    content,
    keys = [],
    secondaryKeys = [],
    constant = false,
    order = 100,
    position = 0,
    depth = 4,
    sticky = 0,
}) {
    const cleanPrimary = keys.map(k => String(k).trim()).filter(Boolean);
    const cleanSecondary = secondaryKeys.map(k => String(k).trim()).filter(Boolean);
    return {
        uid,
        key: cleanPrimary,
        keysecondary: cleanSecondary,
        comment,
        content,
        constant: Boolean(constant),
        vectorized: false,
        selective: !constant && cleanSecondary.length > 0,
        selectiveLogic: 0, // AND_ANY
        addMemo: true,
        order,
        position,
        disable: false,
        excludeRecursion: false,
        preventRecursion: true,
        delayUntilRecursion: false,
        probability: 100,
        useProbability: true,
        depth,
        group: '',
        groupOverride: false,
        groupWeight: 100,
        scanDepth: null,
        caseSensitive: null,
        matchWholeWords: null,
        useGroupScoring: null,
        automationId: '',
        role: null,
        sticky,
        cooldown: 0,
        delay: 0,
    };
}

/**
 * 【同书拆分绿灯子条目】在当前世界书中新建/更新一条「角色名 · 私密补全」关键词触发条目。
 */
export async function upsertCompanionIntimateEntry({
    worldBook,
    sourceUid,
    characterName,
    intimateContent,
    secondaryKeys = [],
}) {
    if (!worldBook) throw new Error('没有选择世界书');
    if (!Number.isInteger(Number(sourceUid))) throw new Error('没有选择基准角色条目');
    const text = String(intimateContent ?? '').trim();
    if (text === '') throw new Error('没有可写入的续写内容');

    const { data } = await getWorldBook(worldBook);
    const entries = data?.entries ?? {};
    const source = entries[String(sourceUid)];
    if (!source) throw new Error(`世界书里已经没有 uid=${sourceUid} 的条目了，请刷新后重选`);

    const baseName = String(characterName || entryLabel(source)).trim() || '角色';
    const companionComment = `${baseName} · 私密补全`;
    const primaryKeys = Array.isArray(source.key) && source.key.filter(Boolean).length > 0
        ? source.key.filter(Boolean)
        : [baseName];
    const cleanSecondary = secondaryKeys.map(k => String(k).trim()).filter(Boolean);

    const existing = Object.values(entries).find(
        item => item && (
            String(item.comment ?? '').trim() === companionComment
            || String(item.comment ?? '').trim() === `${baseName} · 私密档案`
        ),
    );

    if (existing) {
        const uid = Number(existing.uid);
        const beforeText = String(existing.content ?? '');
        entries[String(uid)] = {
            ...existing,
            comment: companionComment,
            key: primaryKeys,
            keysecondary: cleanSecondary.length > 0 ? cleanSecondary : existing.keysecondary ?? [],
            selective: cleanSecondary.length > 0,
            selectiveLogic: 0,
            constant: false,
            disable: false,
            sticky: existing.sticky ?? 2,
            content: text,
        };
        await saveWorldBook(worldBook, data);
        return {
            mode: 'companion-update',
            uid,
            label: companionComment,
            before: beforeText.length,
            after: text.length,
            beforeText,
        };
    }

    const maxUid = Object.values(entries).reduce((max, item) => Math.max(max, Number(item?.uid) || 0), -1);
    const newUid = maxUid + 1;
    entries[String(newUid)] = makeWorldInfoEntry({
        uid: newUid,
        comment: companionComment,
        content: text,
        keys: primaryKeys,
        secondaryKeys: cleanSecondary,
        constant: false,
        order: Number(source.order ?? 100) + 1,
        position: source.position ?? 0,
        depth: source.depth ?? 4,
        sticky: 2,
    });

    await saveWorldBook(worldBook, data);
    return {
        mode: 'companion-create',
        uid: newUid,
        label: companionComment,
        before: 0,
        after: text.length,
        beforeText: '',
    };
}

/**
 * 【保留设计：生成/导出「单独角色世界书」】
 * 把选定角色的原条目（作为常驻总纲条目 #0）与本次续写出的各个模块（按五大分组自动拆成带专属情境触发词的绿灯条目 #1..#N）
 * 组装成一本完整的独立角色专属世界书数据结构，既可直接写入宿主世界书列表，也可一键下载为 `.json`！
 */
export function buildStandaloneCharacterWorldBookData({
    characterName,
    primaryKeys = [],
    baseBioText = '',
    moduleBlocks = [],
    triggerSummaryText = '',
}) {
    const cleanName = String(characterName || '角色').trim();
    const keys = primaryKeys.filter(Boolean).length > 0 ? primaryKeys.filter(Boolean) : [cleanName];
    const entries = {};
    let uid = 0;

    // Entry 0: 角色基础人设（原条目正文，蓝灯常驻）
    if (baseBioText.trim() !== '') {
        entries[String(uid)] = makeWorldInfoEntry({
            uid,
            comment: `${cleanName} · 基础人设总纲`,
            content: baseBioText.trim(),
            keys,
            constant: true,
            order: 100,
            position: 0,
        });
        uid += 1;
    }

    // 按五大分组聚合本次生成的模块，每组生成一条精准情境触发的绿灯条目！
    for (const [gIdx, group] of GROUPS.entries()) {
        const items = moduleBlocks.filter(blk => {
            const meta = MODULE_INDEX.get(blk.moduleId);
            return (meta?.group ?? 'kink') === group.id;
        });
        if (items.length === 0) continue;

        const groupText = [
            `[${cleanName} · ${group.label}（仅在相关亲密或情感互动情境下激活）]`,
            ...items.map(item => `${item.prefix} ${item.prose.trim()}`),
        ].join('\n\n');

        entries[String(uid)] = makeWorldInfoEntry({
            uid,
            comment: `${cleanName} · ${group.label}`,
            content: groupText,
            keys,
            secondaryKeys: GROUP_TRIGGER_KEYWORDS[group.id] ?? [],
            constant: false,
            order: 110 + gIdx * 5,
            position: 4, // At Depth 贴近最新对话轮次注入，反应更灵敏
            depth: 4,
            sticky: 2,
        });
        uid += 1;
    }

    // 若有触发状态机速查表，单独作为一条高频互动响应条目
    if (triggerSummaryText.trim() !== '') {
        entries[String(uid)] = makeWorldInfoEntry({
            uid,
            comment: `${cleanName} · 亲密触发反应速查`,
            content: `[${cleanName} · 条件触发反应]\n${triggerSummaryText.trim()}`,
            keys,
            secondaryKeys: ['吻', '抱', '碰', '摸', '喘', '耳', '腕', '腰', '床', '靠近'],
            constant: false,
            order: 145,
            position: 4,
            depth: 3,
            sticky: 2,
        });
    }

    return { entries };
}

/** 将「单独角色世界书」直接写入 SillyTavern / TauriTavern 宿主（新建或更新同名专属世界书）。 */
export async function saveStandaloneCharacterWorldBook({
    bookName,
    characterName,
    primaryKeys = [],
    baseBioText = '',
    moduleBlocks = [],
    triggerSummaryText = '',
}) {
    const safeBookName = String(bookName || `${characterName}_私密设定集`)
        .trim()
        .replace(/[\\/:*?"<>|]/g, '_');
    if (!safeBookName) throw new Error('单独角色世界书名称不能为空');

    const data = buildStandaloneCharacterWorldBookData({
        characterName,
        primaryKeys,
        baseBioText,
        moduleBlocks,
        triggerSummaryText,
    });
    const entryCount = Object.keys(data.entries).length;
    if (entryCount === 0) throw new Error('没有可写入角色世界书的条目');

    await saveWorldBook(safeBookName, data);
    return {
        mode: 'standalone_book',
        bookName: safeBookName,
        entryCount,
        data,
    };
}
