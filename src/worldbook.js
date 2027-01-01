/**
 * 世界书读写与分层破防工程引擎 (v3.0)：
 * 1. 智能落盘（非第一人称 MD 原文 → 整篇替换为第一人称 MD 自述；已是第一人称 MD 原文 → 保留原文并无损合并破防因果链与 `### 部位`）；
 * 2. 新增「分层破防递进绿灯组 (stage_gated)」：彻底解决酒馆首回合碰手秒发情与常驻预算爆炸——将私密档案拆为浅层擦边/褪衣贴肤/深处灭顶三级 `scanDepth=2` 绿灯条目，并自动挂载 `@D0` 现实感限制器与防速通导演术；
 * 3. 另存为「单独角色世界书」与「同书独立绿灯子条目」；
 * 4. 严格遵守酒馆世界书机械规范：自动切分全角逗号/分号关键词、绿灯默认 `scanDepth=2`、默认开启双递归隔离 (`preventRecursion=true` & `excludeRecursion=true`)。
 */

import { DEFAULT_TIMEOUT_MS, GROUP_TRIGGER_KEYWORDS } from './const.js';
import { createManagedTimeoutController, estimateTokens } from './llm.js';
import { GROUPS, INTIMATE_SECTION_HEADING, MODULE_INDEX, MODULES } from './modules.js';
import { COLLAPSE_CHAIN_HEADING, buildAntiSpeedrunDirectorEntryText } from './narrative-lenses.js';
import { classifyWorldBookEntry, detectFirstPersonMarkdown } from './prompt.js';

const LEGACY_ANCHOR = '[私密与情事表现（仅在亲密接触或情欲场景下激活）]';
const CONTINUATION_HEADING_RE = /(?:^|\n)(##\s*(?:防线失守与破防因果链|破防因果链|关起门后的身体与私密|关起门后的身体与情事|关起门后|我在亲密时|身体与私密|身体与情事|私密与情事)[^\n]*)/;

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
 * 剥离条目末尾已有的破防因果链与私密章节，拿到纯净的「日常人设基底」
 */
export function splitEntryBaseAndContinuation(content) {
    const raw = String(content ?? '');

    const legacyIdx = raw.indexOf(LEGACY_ANCHOR);
    if (legacyIdx !== -1) {
        const beforeSlice = raw.slice(0, legacyIdx);
        const headingMatch = beforeSlice.match(/\n##\s*[^\n]*(?:防线失守|破防因果|关起门|亲密|私密|情事)[^\n]*\s*$/);
        const cutAt = headingMatch ? beforeSlice.length - headingMatch[0].length : legacyIdx;
        return {
            baseText: raw.slice(0, cutAt).trimEnd(),
            existingContinuation: raw.slice(cutAt).trim(),
            hasExistingContinuation: true,
        };
    }

    const mdMatch = CONTINUATION_HEADING_RE.exec(raw);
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

/** 提取单独的 `## 防线失守与破防因果链` 段落（如有） */
function extractCollapseSectionText(markdownBlock) {
    const text = String(markdownBlock ?? '').trim();
    const m = text.match(/(##\s*(?:防线失守与破防因果链|破防因果链)[^\n]*\n[\s\S]*?)(?=\n##\s+|$)/);
    return m ? m[1].trim() : '';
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
            if (cur) {
                subs.push({ title: cur.title, body: cur.lines.join('\n').trim() });
                cur = null;
            }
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
 * 将新生成的破防因果链 + `### 部位` 与条目里原本已有的段落无损合并
 */
export function mergeIntimateSubsections(existingContinuation, newContinuation) {
    const oldCollapse = extractCollapseSectionText(existingContinuation);
    const newCollapse = extractCollapseSectionText(newContinuation);
    const activeCollapse = newCollapse || oldCollapse;

    const oldSubs = parseH3Subsections(existingContinuation);
    const newSubs = parseH3Subsections(newContinuation);

    if (newSubs.length === 0 && !newCollapse) {
        const clean = String(newContinuation ?? '').trim();
        if (!clean) return existingContinuation;
        return clean.startsWith('##') ? clean : `${INTIMATE_SECTION_HEADING}\n\n${clean}`;
    }

    const map = new Map();
    for (const sub of oldSubs) map.set(sub.title, sub.body);
    for (const sub of newSubs) map.set(sub.title, sub.body);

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

    const out = [];
    if (activeCollapse) out.push(activeCollapse);
    if (entries.length > 0) {
        out.push([
            INTIMATE_SECTION_HEADING,
            ...entries.map(item => `### ${item.title}\n${item.body}`),
        ].join('\n\n'));
    }
    return out.join('\n\n').trim();
}

/**
 * 把世界书条目摊平为列表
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

/** 整篇替换指定条目的 content */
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

/** 在第一人称 MD 原条目末尾无缝续写/合并 */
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

export async function smartWriteEntry({ worldBook, uid, content, effectiveAction = 'rewrite', mergeSubsections = true }) {
    if (effectiveAction === 'continue') {
        return appendToEntry({ worldBook, uid, block: content, mergeSubsections });
    }
    return replaceEntryContent({ worldBook, uid, content });
}

/** 规范化清洗触发词数组：自动按英文/中文逗号、顿号、分号切分并去重，彻底杜绝酒馆全角逗号死词隐患 */
export function normalizeTriggerKeyList(rawList = []) {
    const arr = Array.isArray(rawList) ? rawList : [rawList];
    const seen = new Set();
    const out = [];
    for (const item of arr) {
        const parts = String(item ?? '').split(/[,，;；、]+/).map(s => s.trim()).filter(Boolean);
        for (const p of parts) {
            if (!seen.has(p)) {
                seen.add(p);
                out.push(p);
            }
        }
    }
    return out;
}

/** 标准 SillyTavern / TauriTavern WorldInfo 单条目工厂（遵循双递归防爆与绿灯 scanDepth=2 规范） */
export function makeWorldInfoEntry({
    uid,
    comment,
    content,
    keys = [],
    secondaryKeys = [],
    constant = false,
    disable = false,
    order = 100,
    position = 1,
    depth = 4,
    role = null,
    scanDepth = undefined,
    sticky = 0,
    cooldown = 0,
}) {
    const cleanPrimary = normalizeTriggerKeyList(keys);
    const cleanSecondary = normalizeTriggerKeyList(secondaryKeys);
    const effectiveScanDepth = scanDepth !== undefined ? scanDepth : (constant ? null : 2);
    const effectiveRole = position === 4 ? (role ?? 0) : null;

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
        disable: Boolean(disable),
        excludeRecursion: true,
        preventRecursion: true,
        delayUntilRecursion: false,
        probability: 100,
        useProbability: true,
        depth,
        group: '',
        groupOverride: false,
        groupWeight: 100,
        scanDepth: effectiveScanDepth,
        caseSensitive: null,
        matchWholeWords: null,
        useGroupScoring: null,
        automationId: '',
        role: effectiveRole,
        sticky,
        cooldown,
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
        ? normalizeTriggerKeyList(source.key)
        : [baseName];
    const cleanSecondary = normalizeTriggerKeyList(secondaryKeys);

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
            keysecondary: cleanSecondary.length > 0 ? cleanSecondary : normalizeTriggerKeyList(existing.keysecondary ?? []),
            selective: cleanSecondary.length > 0,
            selectiveLogic: 0,
            constant: false,
            disable: false,
            excludeRecursion: true,
            preventRecursion: true,
            scanDepth: existing.scanDepth ?? 2,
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
        position: 1,
        depth: 4,
        scanDepth: 2,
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
 * v3.1 将「{{pick::...}} 每日贴身衣橱香氛盲盒」或「@D2 三时态感官微物理护栏」一键幂等写入当前世界书
 */
export async function upsertPlayfulAddonEntry({
    worldBook,
    sourceUid,
    comment,
    content,
    secondaryKeys = [],
    position = 4,
    depth = 2,
    probability = 100,
    sticky = 3,
}) {
    if (!worldBook) throw new Error('请先选择世界书');
    const { data } = await getWorldBook(worldBook);
    const entries = data?.entries ?? {};
    const source = sourceUid !== null && sourceUid !== undefined ? entries[String(sourceUid)] : null;
    const primaryKeys = source && Array.isArray(source.key) && source.key.filter(Boolean).length > 0
        ? normalizeTriggerKeyList(source.key)
        : [String(comment || '角色').split('·')[0].trim()];
    const cleanSecondary = normalizeTriggerKeyList(secondaryKeys);
    const targetComment = String(comment || '').trim();

    const existing = Object.values(entries).find(e => e && String(e.comment ?? '').trim() === targetComment);
    const maxUid = Object.values(entries).reduce((max, item) => Math.max(max, Number(item?.uid) || 0), -1);
    const uid = existing ? Number(existing.uid) : maxUid + 1;
    const baseOrder = Number(source?.order ?? 100);

    const built = makeWorldInfoEntry({
        uid,
        comment: targetComment,
        content: String(content ?? '').trim(),
        keys: primaryKeys,
        secondaryKeys: cleanSecondary,
        constant: false,
        order: baseOrder + 12,
        position,
        depth,
        role: position === 4 ? 0 : null,
        scanDepth: 2,
        sticky,
    });
    built.probability = Math.max(1, Math.min(100, Number(probability) || 100));
    built.useProbability = true;
    entries[String(uid)] = built;

    await saveWorldBook(worldBook, data);
    return {
        uid,
        label: targetComment,
        updated: Boolean(existing),
    };
}

/**
 * v3.1 将勾选的「🥚 低概率突发窘境/暗癖小彩蛋」作为 `useProbability: true, probability: N%` 绿灯条目批量写入世界书
 */
export async function upsertProbabilityEasterEggEntries({
    worldBook,
    sourceUid,
    characterName = '角色',
    eggs = [],
}) {
    if (!worldBook) throw new Error('请先选择世界书');
    const activeEggs = (Array.isArray(eggs) ? eggs : []).filter(e => e && e.enabled !== false && e.title && e.ruleText);
    if (activeEggs.length === 0) throw new Error('请至少勾选 1 枚要写入的彩蛋');

    const { data } = await getWorldBook(worldBook);
    const entries = data?.entries ?? {};
    const source = sourceUid !== null && sourceUid !== undefined ? entries[String(sourceUid)] : null;
    const baseName = String(characterName || (source ? entryLabel(source) : '角色')).trim() || '角色';
    const primaryKeys = source && Array.isArray(source.key) && source.key.filter(Boolean).length > 0
        ? normalizeTriggerKeyList(source.key)
        : [baseName];

    let maxUid = Object.values(entries).reduce((max, item) => Math.max(max, Number(item?.uid) || 0), -1);
    const baseOrder = Number(source?.order ?? 100);
    let writtenCount = 0;

    for (const [idx, egg] of activeEggs.entries()) {
        const prob = Math.max(5, Math.min(100, Math.round(Number(egg.probability) || 20)));
        const prefixMatch = `${baseName} · ${egg.title}`;
        const fullComment = `【彩蛋·${prob}%概率撞见】${prefixMatch}`;
        const existing = Object.values(entries).find(
            e => e && String(e.comment ?? '').includes(prefixMatch),
        );
        const uid = existing ? Number(existing.uid) : (++maxUid);
        const built = makeWorldInfoEntry({
            uid,
            comment: fullComment,
            content: String(egg.ruleText).trim(),
            keys: primaryKeys,
            secondaryKeys: normalizeTriggerKeyList(egg.triggers || ['靠近', '坐下', '裙摆', '脱鞋']),
            constant: false,
            order: baseOrder + 16 + idx,
            position: 4,
            depth: 2,
            role: 0,
            scanDepth: 2,
            sticky: 4,
        });
        built.probability = prob;
        built.useProbability = true;
        entries[String(uid)] = built;
        writtenCount += 1;
    }

    await saveWorldBook(worldBook, data);
    return { count: writtenCount, characterName: baseName };
}

/**
 * v3.0 杀手锏落盘方式：「分层破防递进绿灯组 (stage_gated)」
 * - 若是全篇复写模式：把干净的第一人称日常 BioSection 更新回源角色条目（不含露骨私密段，日常聊天零泄底、极省常驻预算！）；
 * - 将四阶破防链与身体部位按亲密深度拆成 3 条 `scanDepth=2` 绿灯子条目：
 *   1. `角色名 · 破防一阶·浅层试探与耳颈破绽`（眼神/靠近/手腕/脖颈/耳根触发）
 *   2. `角色名 · 破防二阶·褪衣贴肤与胸腰腿足`（拥抱/解开/内衣/胸/腰/腿/袜/足触发）
 *   3. `角色名 · 破防三阶·私密深处与事后反扑`（底裤/抚摸/阴蒂/小穴/高潮/喘息/事后触发）
 * - 可选自动附挂 1 条 `@D0` (`position=4, depth=0, role=0`) `角色名 · 现实感限制器与防速通导演术`！
 */
export async function upsertStageGatedEntries({
    worldBook,
    sourceUid,
    characterName,
    whisper = '',
    bioSections = [],
    collapseSteps = [],
    partBlocks = [],
    zoneRatings = {},
    effectiveAction = 'rewrite',
    injectPacingDirector = true,
}) {
    if (!worldBook) throw new Error('请先选择世界书');
    if (!Number.isInteger(Number(sourceUid))) throw new Error('请先选择角色条目');

    const { data } = await getWorldBook(worldBook);
    const entries = data?.entries ?? {};
    const source = entries[String(sourceUid)];
    if (!source) throw new Error(`找不到源条目 (uid=${sourceUid})`);

    const baseName = String(characterName || entryLabel(source)).trim() || '角色';
    const primaryKeys = Array.isArray(source.key) && source.key.filter(Boolean).length > 0
        ? normalizeTriggerKeyList(source.key)
        : [baseName];
    const beforeSourceText = String(source.content ?? '');

    // 若本次包含复写后的第一人称日常章节，将源条目更新为干净的第一人称日常人设（剥除旧尾缀防止常驻泄底）
    if (effectiveAction === 'rewrite' && bioSections.length > 0) {
        const cleanDailyMd = [
            `# ${baseName}`,
            whisper ? `> ${whisper.replace(/\n+/g, ' ')}` : '',
            ...bioSections.map(sec => `## ${sec.heading}\n${sec.prose}`),
        ].filter(Boolean).join('\n\n').trim();
        entries[String(sourceUid)] = {
            ...source,
            content: cleanDailyMd,
        };
    }

    const stage1Parts = partBlocks.filter(b => ['upper'].includes(MODULE_INDEX.get(b.moduleId)?.group));
    const stage2Parts = partBlocks.filter(b => ['torso', 'lower'].includes(MODULE_INDEX.get(b.moduleId)?.group));
    const stage3Parts = partBlocks.filter(b => ['secret', 'vibe'].includes(MODULE_INDEX.get(b.moduleId)?.group) || !MODULE_INDEX.has(b.moduleId));

    const fmtSteps = list => list.length
        ? `${COLLAPSE_CHAIN_HEADING}\n${list.map(s => `- **【${s.phase}】**${s.trigger ? `（扳机：${s.trigger}）` : ''}：${s.reaction}`).join('\n')}`
        : '';
    const fmtParts = list => list.length
        ? list.map(p => `### ${p.partName}\n${p.prose.trim()}`).join('\n\n')
        : '';

    const stageSpecs = [
        {
            comment: `${baseName} · 破防一阶·浅层试探与耳颈破绽`,
            secondaryKeys: [...GROUP_TRIGGER_KEYWORDS.upper, '靠近', '贴近', '视线', '害羞', '手背'],
            body: [
                fmtSteps(collapseSteps.slice(0, 2)),
                stage1Parts.length ? `## ${baseName}的近距表层敏感点\n\n${fmtParts(stage1Parts)}` : '',
            ].filter(Boolean).join('\n\n'),
            orderOffset: 2,
            sticky: 2,
        },
        {
            comment: `${baseName} · 破防二阶·褪衣贴肤与胸腰腿足`,
            secondaryKeys: [...GROUP_TRIGGER_KEYWORDS.torso, ...GROUP_TRIGGER_KEYWORDS.lower],
            body: [
                fmtSteps(collapseSteps.slice(2, 3)),
                stage2Parts.length ? `## ${baseName}的躯干与腿足敏感反应\n\n${fmtParts(stage2Parts)}` : '',
            ].filter(Boolean).join('\n\n'),
            orderOffset: 4,
            sticky: 3,
        },
        {
            comment: `${baseName} · 破防三阶·私密深处与事后反扑`,
            secondaryKeys: [...GROUP_TRIGGER_KEYWORDS.secret, ...GROUP_TRIGGER_KEYWORDS.vibe],
            body: [
                fmtSteps(collapseSteps.slice(3, 4)),
                stage3Parts.length ? `## ${baseName}的私密深处与失控余韵\n\n${fmtParts(stage3Parts)}` : '',
            ].filter(Boolean).join('\n\n'),
            orderOffset: 6,
            sticky: 3,
        },
    ].filter(spec => spec.body.trim() !== '');

    let maxUid = Object.values(entries).reduce((max, item) => Math.max(max, Number(item?.uid) || 0), -1);
    let upsertedCount = 0;

    const upsertByComment = (comment, factory) => {
        const hit = Object.values(entries).find(e => e && String(e.comment ?? '').trim() === comment);
        if (hit) {
            const uid = Number(hit.uid);
            entries[String(uid)] = { ...factory(uid), uid };
        } else {
            maxUid += 1;
            entries[String(maxUid)] = factory(maxUid);
        }
        upsertedCount += 1;
    };

    const baseOrder = Number(source.order ?? 100);
    for (const spec of stageSpecs) {
        upsertByComment(spec.comment, uid => makeWorldInfoEntry({
            uid,
            comment: spec.comment,
            content: spec.body,
            keys: primaryKeys,
            secondaryKeys: spec.secondaryKeys,
            constant: false,
            order: baseOrder + spec.orderOffset,
            position: 1,
            depth: 4,
            scanDepth: 2,
            sticky: spec.sticky,
        }));
    }

    if (injectPacingDirector) {
        const dirComment = `${baseName} · 现实感限制器与防速通导演术`;
        const dirText = buildAntiSpeedrunDirectorEntryText({
            characterName: baseName,
            zoneRatings,
            collapseSteps,
        });
        const allIntimateTriggers = [
            ...GROUP_TRIGGER_KEYWORDS.upper.slice(0, 6),
            ...GROUP_TRIGGER_KEYWORDS.torso.slice(0, 6),
            ...GROUP_TRIGGER_KEYWORDS.secret.slice(0, 6),
        ];
        upsertByComment(dirComment, uid => makeWorldInfoEntry({
            uid,
            comment: dirComment,
            content: dirText,
            keys: primaryKeys,
            secondaryKeys: allIntimateTriggers,
            constant: false,
            order: baseOrder + 10,
            position: 4,
            depth: 0,
            role: 0,
            scanDepth: 2,
            sticky: 3,
        }));
    }

    await saveWorldBook(worldBook, data);
    return {
        mode: 'stage_gated',
        uid: Number(sourceUid),
        label: baseName,
        stageCount: upsertedCount,
        beforeText: beforeSourceText,
    };
}

/**
 * 生成/导出「单独角色世界书」（v3.0 升级：含自述总纲 + 四阶破防因果链 + 五大部位绿灯组 + @D0 防速通现实感限制器）
 */
export function buildStandaloneCharacterWorldBookData({
    characterName,
    whisper = '',
    primaryKeys = [],
    baseBioText = '',
    bioSections = [],
    collapseSteps = [],
    partBlocks = [],
    zoneRatings = {},
    injectPacingDirector = true,
}) {
    const cleanName = String(characterName || '角色').trim();
    const keys = normalizeTriggerKeyList(primaryKeys);
    const effectiveKeys = keys.length > 0 ? keys : [cleanName];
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
            keys: effectiveKeys,
            constant: true,
            order: 95,
            position: 1,
        });
        uid += 1;
    }

    if (collapseSteps.length > 0) {
        const collapseMd = [
            COLLAPSE_CHAIN_HEADING,
            ...collapseSteps.map(s => `- **【${s.phase}】**${s.trigger ? `（扳机：${s.trigger}）` : ''}：${s.reaction}`),
        ].join('\n');
        entries[String(uid)] = makeWorldInfoEntry({
            uid,
            comment: `${cleanName} · 四阶防线失守与破防因果链`,
            content: collapseMd,
            keys: effectiveKeys,
            constant: true,
            order: 98,
            position: 1,
        });
        uid += 1;
    }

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
            keys: effectiveKeys,
            secondaryKeys: GROUP_TRIGGER_KEYWORDS[group.id] ?? [],
            constant: false,
            order: 110 + gIdx * 5,
            position: 1,
            depth: 4,
            scanDepth: 2,
            sticky: 2,
        });
        uid += 1;
    }

    if (injectPacingDirector) {
        entries[String(uid)] = makeWorldInfoEntry({
            uid,
            comment: `${cleanName} · 现实感限制器与防速通导演术`,
            content: buildAntiSpeedrunDirectorEntryText({
                characterName: cleanName,
                zoneRatings,
                collapseSteps,
            }),
            keys: effectiveKeys,
            constant: true,
            order: 195,
            position: 4,
            depth: 0,
            role: 0,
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
    collapseSteps = [],
    partBlocks = [],
    zoneRatings = {},
    injectPacingDirector = true,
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
        collapseSteps,
        partBlocks,
        zoneRatings,
        injectPacingDirector,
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
