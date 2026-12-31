/**
 * 世界书读写：
 * 1. 智能落盘（非第一人称 MD 原文 → 整篇替换为第一人称 MD 自述；已是第一人称 MD 原文 → 保留原文并按 `### 部位` 无缝续写/合并）；
 * 2. 另存为「单独角色世界书」（基础第一人称自述蓝灯常驻 + 按身体部位分组的绿灯触发条目）；
 * 3. 同书独立绿灯私密子条目。
 */

import { DEFAULT_TIMEOUT_MS, GROUP_TRIGGER_KEYWORDS } from './const.js';
import { createManagedTimeoutController, estimateTokens } from './llm.js';
import { GROUPS, INTIMATE_SECTION_HEADING, MODULE_INDEX, MODULES } from './modules.js';
import { classifyWorldBookEntry, detectFirstPersonMarkdown } from './prompt.js';

const LEGACY_ANCHOR = '[私密与情事表现（仅在亲密接触或情欲场景下激活）]';
const INTIMATE_HEADING_RE = /(?:^|\n)(##\s*(?:关起门后的身体与私密|关起门后的身体与情事|关起门后|我在亲密时|身体与私密|身体与情事|私密与情事)[^\n]*)/;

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

/** 列出所有世界书（兼容 TauriTavern 与原版 SillyTavern 返回结构）。 */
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

/** 读取整本世界书，返回 { name, data }。 */
export async function getWorldBook(name) {
    const data = await postJson('/api/worldinfo/get', { name });
    return { name, data };
}

/** 保存整本世界书。 */
export async function saveWorldBook(name, data) {
    await postJson('/api/worldinfo/edit', { name, data });
}

/** 条目显示名。 */
export function entryLabel(entry) {
    const comment = String(entry?.comment ?? '').trim();
    if (comment !== '') return comment;
    const keys = Array.isArray(entry?.key) ? entry.key.filter(Boolean) : [];
    if (keys.length > 0) return keys.join(' / ');
    return `条目 ${entry?.uid ?? '?'}`;
}

/**
 * 剥离条目末尾已有的私密情事章节，拿到纯净的「日常人设基底」，
 * 确保后续补写新部位时不会把旧私密段重复喂成日常背景。
 */
export function splitEntryBaseAndContinuation(content) {
    const raw = String(content ?? '');

    const legacyIdx = raw.indexOf(LEGACY_ANCHOR);
    if (legacyIdx !== -1) {
        const beforeSlice = raw.slice(0, legacyIdx);
        const headingMatch = beforeSlice.match(/\n##\s*[^\n]*(?:关起门|亲密|私密|情事)[^\n]*\s*$/);
        const cutAt = headingMatch ? beforeSlice.length - headingMatch[0].length : legacyIdx;
        return {
            baseText: raw.slice(0, cutAt).trimEnd(),
            existingContinuation: raw.slice(cutAt).trim(),
            hasExistingContinuation: true,
        };
    }

    const mdMatch = INTIMATE_HEADING_RE.exec(raw);
    if (mdMatch) {
        const cutAt = mdMatch.index;
        return {
            baseText: raw.slice(0, cutAt).trimEnd(),
            existingContinuation: raw.slice(cutAt).trim(),
            hasExistingContinuation: true,
        };
    }

    return {
        baseText: raw.trimEnd(),
        existingContinuation: '',
        hasExistingContinuation: false,
    };
}

/** 解析私密大节下的 `### 部位名` 子块列表 */
function parseH3Subsections(markdownBlock) {
    const text = String(markdownBlock ?? '').trim();
    if (!text) return [];
    const lines = text.split(/\r?\n/);
    const subs = [];
    let cur = null;

    for (const line of lines) {
        if (/^##\s+/.test(line) && !/^###/.test(line)) {
            continue;
        }
        const h3 = line.match(/^###\s+(.+)/);
        if (h3) {
            if (cur) subs.push({ title: cur.title, body: cur.lines.join('\n').trim() });
            cur = { title: h3[1].trim(), lines: [] };
            continue;
        }
        if (cur) {
            cur.lines.push(line);
        }
    }
    if (cur) subs.push({ title: cur.title, body: cur.lines.join('\n').trim() });
    return subs.filter(s => s.title && s.body);
}

/**
 * 将新生成的 `### 部位` 与条目里原本已有的 `### 部位` 无损合并：
 * - 同名部位：用最新生成的版本原地更新；
 * - 旧有其它部位：妥善保留，方便用户分批挑不同身体部位慢慢补全！
 */
export function mergeIntimateSubsections(existingContinuation, newContinuation) {
    const oldSubs = parseH3Subsections(existingContinuation);
    const newSubs = parseH3Subsections(newContinuation);

    if (newSubs.length === 0) {
        const clean = String(newContinuation ?? '').trim();
        if (!clean) return existingContinuation;
        return clean.startsWith('##') ? clean : `${INTIMATE_SECTION_HEADING}\n\n${clean}`;
    }

    const map = new Map();
    for (const sub of oldSubs) {
        map.set(sub.title, sub.body);
    }
    for (const sub of newSubs) {
        map.set(sub.title, sub.body);
    }

    // 按身体从上到下的自然顺序排好已知部位，自定义部位排在后面
    const orderRank = new Map();
    MODULES.forEach((m, idx) => {
        orderRank.set(m.name, idx);
        orderRank.set(m.short, idx);
    });

    const entries = [...map.entries()].map(([title, body], idx) => {
        let rank = orderRank.get(title);
        if (rank === undefined) {
            const hit = MODULES.find(m => title.includes(m.short) || m.name.includes(title));
            rank = hit ? orderRank.get(hit.name) : 100 + idx;
        }
        return { title, body, rank };
    });
    entries.sort((a, b) => a.rank - b.rank);

    return [
        INTIMATE_SECTION_HEADING,
        ...entries.map(item => `### ${item.title}\n${item.body}`),
    ].join('\n\n').trim();
}

/**
 * 把世界书条目摊平为列表：
 * 自动识别人物条目并排在设定条目前面，同时标注该条目是否已经是第一人称 Markdown 自述。
 */
export function listEntries(data) {
    const entries = data?.entries ?? {};
    return Object.values(entries)
        .filter(entry => entry && Number.isInteger(Number(entry.uid)))
        .map(entry => {
            const content = String(entry.content ?? '');
            const label = entryLabel(entry);
            const keys = Array.isArray(entry.key) ? entry.key.filter(Boolean) : [];
            const secondaryKeys = Array.isArray(entry.keysecondary) ? entry.keysecondary.filter(Boolean) : [];
            const split = splitEntryBaseAndContinuation(content);
            const baseForDetect = split.baseText || content;
            const cls = classifyWorldBookEntry({ label, keys, content: baseForDetect });
            const isCharacter = cls.category === 'character';
            const isFirstPersonMd = detectFirstPersonMarkdown(baseForDetect, label);
            return {
                uid: Number(entry.uid),
                label,
                content,
                baseText: split.baseText,
                existingContinuation: split.existingContinuation,
                hasContinuation: split.hasExistingContinuation,
                isCharacter,
                scanTag: cls.tag,
                scanReason: cls.reason,
                isFirstPersonMd,
                keys,
                secondaryKeys,
                constant: Boolean(entry.constant),
                selective: Boolean(entry.selective),
                disable: Boolean(entry.disable),
                order: Number(entry.order ?? 100),
                tokens: estimateTokens(content),
            };
        })
        .sort((a, b) => (
            Number(b.isCharacter) - Number(a.isCharacter)
            || a.order - b.order
            || a.label.localeCompare(b.label, 'zh')
        ));
}

/** 整篇替换指定条目的 content（用于全篇复写为第一人称 MD 自述，或取回原文备份）。 */
export async function replaceEntryContent({ worldBook, uid, content }) {
    if (!worldBook) throw new Error('请先选择世界书');
    if (!Number.isInteger(Number(uid))) throw new Error('请先选择角色条目');
    const text = String(content ?? '').trim();
    if (text === '') throw new Error('内容为空，无法写入');

    const { data } = await getWorldBook(worldBook);
    const entries = data?.entries ?? {};
    const key = String(uid);
    const entry = entries[key];
    if (!entry) throw new Error(`找不到该条目 (uid=${uid})，请刷新世界书后重试`);

    const beforeText = String(entry.content ?? '');
    entries[key] = { ...entry, content: text };
    await saveWorldBook(worldBook, data);
    return {
        mode: 'rewrite',
        uid: Number(uid),
        label: entryLabel(entry),
        before: beforeText.length,
        after: text.length,
        beforeText,
        finalContent: text,
    };
}

/**
 * 在第一人称 MD 原条目末尾无缝续写/合并所选身体部位。
 */
export async function appendToEntry({ worldBook, uid, block, mergeSubsections = true }) {
    if (!worldBook) throw new Error('请先选择世界书');
    if (!Number.isInteger(Number(uid))) throw new Error('请先选择角色条目');
    const text = String(block ?? '').trim();
    if (text === '') throw new Error('没有可写入的续写内容');

    const { data } = await getWorldBook(worldBook);
    const entries = data?.entries ?? {};
    const key = String(uid);
    const entry = entries[key];
    if (!entry) throw new Error(`找不到该条目 (uid=${uid})，请刷新世界书后重试`);

    const before = String(entry.content ?? '');
    const split = splitEntryBaseAndContinuation(before);

    const formattedTail = mergeSubsections && split.hasExistingContinuation
        ? mergeIntimateSubsections(split.existingContinuation, text)
        : (text.startsWith('##') ? text : `${INTIMATE_SECTION_HEADING}\n\n${text}`);

    const joined = split.baseText === ''
        ? formattedTail
        : `${split.baseText}\n\n${formattedTail}`;

    entries[key] = { ...entry, content: joined };
    await saveWorldBook(worldBook, data);

    return {
        mode: 'continue',
        uid: Number(uid),
        label: entryLabel(entry),
        mergedExisting: Boolean(mergeSubsections && split.hasExistingContinuation),
        before: before.length,
        after: joined.length,
        beforeText: before,
        finalContent: joined,
    };
}

/**
 * 智能写入当前条目：
 * - effectiveAction === 'rewrite' → 整篇写入复写后的第一人称 Markdown 自述；
 * - effectiveAction === 'continue' → 保留原文日常部分，将私密部位续写/合并进末尾。
 */
export async function smartWriteEntry({ worldBook, uid, content, effectiveAction = 'rewrite', mergeSubsections = true }) {
    if (effectiveAction === 'continue') {
        return appendToEntry({ worldBook, uid, block: content, mergeSubsections });
    }
    return replaceEntryContent({ worldBook, uid, content });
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
        selectiveLogic: 0,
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

/** 在同一本世界书内新增/更新「角色名 · 私密自述」绿灯触发子条目。 */
export async function upsertCompanionIntimateEntry({
    worldBook,
    sourceUid,
    characterName,
    intimateContent,
    secondaryKeys = [],
}) {
    if (!worldBook) throw new Error('请先选择世界书');
    if (!Number.isInteger(Number(sourceUid))) throw new Error('请先选择角色条目');
    const text = String(intimateContent ?? '').trim();
    if (text === '') throw new Error('没有可写入的私密自述内容');

    const { data } = await getWorldBook(worldBook);
    const entries = data?.entries ?? {};
    const source = entries[String(sourceUid)];
    if (!source) throw new Error(`找不到源条目 (uid=${sourceUid})`);

    const baseName = String(characterName || entryLabel(source)).trim() || '角色';
    const companionComment = `${baseName} · 私密自述`;
    const primaryKeys = Array.isArray(source.key) && source.key.filter(Boolean).length > 0
        ? source.key.filter(Boolean)
        : [baseName];
    const cleanSecondary = secondaryKeys.map(k => String(k).trim()).filter(Boolean);

    const existing = Object.values(entries).find(
        item => item && (
            String(item.comment ?? '').trim() === companionComment
            || String(item.comment ?? '').trim() === `${baseName} · 私密补全`
            || String(item.comment ?? '').trim() === `${baseName} · 私密档案`
        ),
    );

    if (existing) {
        const uid = Number(existing.uid);
        const beforeText = String(existing.content ?? '');
        const merged = mergeIntimateSubsections(beforeText, text);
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
            content: merged,
        };
        await saveWorldBook(worldBook, data);
        return {
            mode: 'companion-update',
            uid,
            label: companionComment,
            before: beforeText.length,
            after: merged.length,
            beforeText,
        };
    }

    const maxUid = Object.values(entries).reduce((max, item) => Math.max(max, Number(item?.uid) || 0), -1);
    const newUid = maxUid + 1;
    const formatted = text.startsWith('##') ? text : `${INTIMATE_SECTION_HEADING}\n\n${text}`;
    entries[String(newUid)] = makeWorldInfoEntry({
        uid: newUid,
        comment: companionComment,
        content: formatted,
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
        after: formatted.length,
        beforeText: '',
    };
}

/**
 * 【保留设计：生成/导出「单独角色世界书」】
 * - 条目 #0：角色的第一人称日常基础自述（若本次是全篇复写则用新复写的第一人称日常章节，否则用原条目基底），蓝灯常驻；
 * - 条目 #1..#N：将所选身体部位按 5 大自然部位分组拆为情境触发绿灯条目，全部保持纯粹的第一人称 Markdown 格式！
 */
export function buildStandaloneCharacterWorldBookData({
    characterName,
    whisper = '',
    primaryKeys = [],
    baseBioText = '',
    bioSections = [],
    partBlocks = [],
}) {
    const cleanName = String(characterName || '角色').trim();
    const keys = primaryKeys.filter(Boolean).length > 0 ? primaryKeys.filter(Boolean) : [cleanName];
    const entries = {};
    let uid = 0;

    let finalBaseMd = '';
    if (bioSections.length > 0) {
        const lines = [`# ${cleanName}`];
        if (whisper) lines.push(`> ${whisper.replace(/\n+/g, ' ')}`);
        for (const sec of bioSections) {
            lines.push(`## ${sec.heading}\n${sec.prose}`);
        }
        finalBaseMd = lines.join('\n\n').trim();
    } else if (baseBioText.trim() !== '') {
        finalBaseMd = baseBioText.trim();
    }

    if (finalBaseMd) {
        entries[String(uid)] = makeWorldInfoEntry({
            uid,
            comment: `${cleanName} · 自述总纲`,
            content: finalBaseMd,
            keys,
            constant: true,
            order: 100,
            position: 0,
        });
        uid += 1;
    }

    // 按五大身体部位分组生成绿灯情境触发条目
    for (const [gIdx, group] of GROUPS.entries()) {
        const items = partBlocks.filter(blk => {
            const meta = MODULE_INDEX.get(blk.moduleId);
            return (meta?.group ?? 'vibe') === group.id;
        });
        if (items.length === 0) continue;

        const groupMd = [
            `## ${cleanName}的自述 · ${group.label}`,
            ...items.map(item => `### ${item.partName}\n${item.prose.trim()}`),
        ].join('\n\n');

        entries[String(uid)] = makeWorldInfoEntry({
            uid,
            comment: `${cleanName} · ${group.label}`,
            content: groupMd,
            keys,
            secondaryKeys: GROUP_TRIGGER_KEYWORDS[group.id] ?? [],
            constant: false,
            order: 110 + gIdx * 5,
            position: 4,
            depth: 4,
            sticky: 2,
        });
        uid += 1;
    }

    return { entries };
}

/** 将「单独角色世界书」直接保存到宿主世界书列表。 */
export async function saveStandaloneCharacterWorldBook({
    bookName,
    characterName,
    whisper = '',
    primaryKeys = [],
    baseBioText = '',
    bioSections = [],
    partBlocks = [],
}) {
    const safeBookName = String(bookName || `${characterName}_私密自述书`)
        .trim()
        .replace(/[\\/:*?"<>|]/g, '_');
    if (!safeBookName) throw new Error('单独角色世界书名称不能为空');

    const data = buildStandaloneCharacterWorldBookData({
        characterName,
        whisper,
        primaryKeys,
        baseBioText,
        bioSections,
        partBlocks,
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
