/**
 * 配置、多槽位密钥、多级无损原文备份与 W&B OpenUI 风格的多版本时间轴持久化。
 * 优先使用 TauriTavern 的 extension store，回退到 localStorage。
 */

import { CONFIG_KEY, DEFAULT_CONFIG, PROFILE_SECRETS_KEY, SECRET_KEY, STORE_NS } from './const.js';

const LS_PREFIX = 'nsfw-lore-gen:';
const MAX_BACKUPS = 6;
const MAX_VERSIONS = 12;

function ttStore() {
    return window.__TAURITAVERN__?.api?.extension?.store ?? null;
}

async function readStoreJson(key, fallback = null) {
    const store = ttStore();
    try {
        if (store) {
            const hit = await store.tryGetJson({ namespace: STORE_NS, key });
            return hit?.found ? hit.value : fallback;
        }
        const raw = localStorage.getItem(`${LS_PREFIX}${key}`);
        return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
        console.warn(`[nsfw-lore-gen] 读取存储 ${key} 失败`, error);
        return fallback;
    }
}

async function writeStoreJson(key, value) {
    const store = ttStore();
    try {
        if (store) {
            await store.setJson({ namespace: STORE_NS, key, value });
        } else {
            localStorage.setItem(`${LS_PREFIX}${key}`, JSON.stringify(value));
        }
    } catch (error) {
        console.warn(`[nsfw-lore-gen] 写入存储 ${key} 失败`, error);
    }
}

export async function loadConfig() {
    const saved = await readStoreJson(CONFIG_KEY, {});
    return { ...DEFAULT_CONFIG, ...(saved && typeof saved === 'object' ? saved : {}) };
}

export async function saveConfig(config) {
    await writeStoreJson(CONFIG_KEY, config);
}

export async function loadApiKey() {
    const store = ttStore();
    try {
        if (store) {
            const hit = await store.tryGetJson({ namespace: STORE_NS, key: SECRET_KEY });
            return hit?.found ? String(hit.value?.apiKey ?? '') : '';
        }
        return localStorage.getItem(`${LS_PREFIX}${SECRET_KEY}`) ?? '';
    } catch {
        return '';
    }
}

export async function saveApiKey(apiKey) {
    const store = ttStore();
    try {
        if (store) {
            await store.setJson({ namespace: STORE_NS, key: SECRET_KEY, value: { apiKey } });
        } else {
            localStorage.setItem(`${LS_PREFIX}${SECRET_KEY}`, apiKey);
        }
    } catch (error) {
        console.warn('[nsfw-lore-gen] 保存 API Key 失败', error);
    }
}

/** 多接口配置槽位的独立 API Key 映射：{ [profileId]: apiKey } */
export async function loadProfileSecrets() {
    const map = await readStoreJson(PROFILE_SECRETS_KEY, {});
    return map && typeof map === 'object' ? map : {};
}

export async function saveProfileSecret(profileId, apiKey) {
    if (!profileId) return;
    const map = await loadProfileSecrets();
    map[profileId] = String(apiKey ?? '');
    await writeStoreJson(PROFILE_SECRETS_KEY, map);
}

/** 备份/版本 key 只能用 [A-Za-z0-9_.-]，将世界书名和 uid 哈希编码。 */
function entryHash(prefix, world, uid) {
    const seed = `${world}|${uid}`;
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i += 1) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return `${prefix}-${(hash >>> 0).toString(36)}`;
}

/**
 * 写入前保存原文快照：
 * - 永远保留第一份「初始原生态原文」(pristine: true)，防止多次点写入把最早的原文顶掉！
 * - 同时维护最近 MAX_BACKUPS 条历史写入前备份。
 */
export async function saveEntryBackup({ world, uid, label, content }) {
    const legacyKey = entryHash('backup', world, uid);
    const listKey = entryHash('backups', world, uid);
    const now = Date.now();
    const record = { world, uid, label, content: String(content ?? ''), at: now };

    // 兼容旧版单槽位 key
    await writeStoreJson(legacyKey, record);

    const existing = await loadEntryBackups({ world, uid });
    // 若与上一条内容完全相同则仅刷新时间，避免重复堆积
    if (existing.length > 0 && existing[0].content === record.content) {
        return existing;
    }

    let next = [];
    if (existing.length === 0) {
        next = [{ ...record, pristine: true }];
    } else {
        const pristine = existing.find(item => item.pristine) ?? {
            ...existing[existing.length - 1],
            pristine: true,
        };
        const others = existing.filter(item => item !== pristine).slice(0, MAX_BACKUPS - 2);
        next = [record, ...others, pristine];
    }
    await writeStoreJson(listKey, next);
    return next;
}

/** 读取某条目的全部历史备份列表（最新在前，初始原生态备份在末尾带 pristine: true）。 */
export async function loadEntryBackups({ world, uid }) {
    if (!world || uid === null || uid === undefined) return [];
    const listKey = entryHash('backups', world, uid);
    const list = await readStoreJson(listKey, null);
    if (Array.isArray(list) && list.length > 0) return list;

    const legacyKey = entryHash('backup', world, uid);
    const single = await readStoreJson(legacyKey, null);
    if (single && typeof single.content === 'string') {
        return [{ ...single, pristine: true }];
    }
    return [];
}

/** 兼容旧调用：读取最近一次（或初始）备份。 */
export async function loadEntryBackup({ world, uid, preferPristine = false }) {
    const list = await loadEntryBackups({ world, uid });
    if (list.length === 0) return null;
    if (preferPristine) {
        return list.find(item => item.pristine) ?? list[list.length - 1];
    }
    return list[0];
}

/**
 * W&B OpenUI 风格的多版本生成时间轴：
 * 每次全量生成、单模块重骰、对话局部返修都会推入一个非破坏性版本节点（v1, v2, v3...）。
 */
export async function loadEntryVersions({ world, uid }) {
    if (!world || uid === null || uid === undefined) return [];
    const key = entryHash('versions', world, uid);
    const list = await readStoreJson(key, []);
    return Array.isArray(list) ? list : [];
}

export async function pushEntryVersion({ world, uid, version }) {
    if (!world || uid === null || uid === undefined) return [];
    const key = entryHash('versions', world, uid);
    const existing = await loadEntryVersions({ world, uid });
    const nextNum = (existing.reduce((max, item) => Math.max(max, Number(item.num) || 0), 0)) + 1;
    const node = {
        id: `v${nextNum}-${Date.now().toString(36)}`,
        num: nextNum,
        tag: version.tag || `v${nextNum}`,
        note: version.note || '生成草稿',
        markdown: String(version.markdown ?? ''),
        openuiCode: String(version.openuiCode ?? ''),
        modules: Array.isArray(version.modules) ? version.modules : [],
        voiceLens: version.voiceLens || 'ledger',
        at: Date.now(),
    };
    const next = [...existing, node].slice(-MAX_VERSIONS);
    await writeStoreJson(key, next);
    return next;
}

export async function clearEntryVersions({ world, uid }) {
    if (!world || uid === null || uid === undefined) return;
    const key = entryHash('versions', world, uid);
    await writeStoreJson(key, []);
}
