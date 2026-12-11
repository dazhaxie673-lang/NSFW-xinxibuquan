/** 配置与密钥持久化。优先用 TauriTavern 的 extension store，退回 localStorage。 */

import { CONFIG_KEY, DEFAULT_CONFIG, SECRET_KEY, STORE_NS } from './const.js';

const LS_CONFIG = 'nsfw-lore-gen:config';
const LS_SECRET = 'nsfw-lore-gen:apiKey';

function ttStore() {
    return window.__TAURITAVERN__?.api?.extension?.store ?? null;
}

export async function loadConfig() {
    const store = ttStore();
    try {
        if (store) {
            const hit = await store.tryGetJson({ namespace: STORE_NS, key: CONFIG_KEY });
            return { ...DEFAULT_CONFIG, ...(hit?.found ? hit.value : {}) };
        }
        const raw = localStorage.getItem(LS_CONFIG);
        return { ...DEFAULT_CONFIG, ...(raw ? JSON.parse(raw) : {}) };
    } catch (error) {
        console.warn('[nsfw-lore-gen] 读取配置失败，使用默认值', error);
        return { ...DEFAULT_CONFIG };
    }
}

export async function saveConfig(config) {
    const store = ttStore();
    try {
        if (store) {
            await store.setJson({ namespace: STORE_NS, key: CONFIG_KEY, value: config });
        } else {
            localStorage.setItem(LS_CONFIG, JSON.stringify(config));
        }
    } catch (error) {
        console.warn('[nsfw-lore-gen] 保存配置失败', error);
    }
}

export async function loadApiKey() {
    const store = ttStore();
    try {
        if (store) {
            const hit = await store.tryGetJson({ namespace: STORE_NS, key: SECRET_KEY });
            return hit?.found ? String(hit.value?.apiKey ?? '') : '';
        }
        return localStorage.getItem(LS_SECRET) ?? '';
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
            localStorage.setItem(LS_SECRET, apiKey);
        }
    } catch (error) {
        console.warn('[nsfw-lore-gen] 保存 API Key 失败', error);
    }
}

/** 备份 key 只能用 [A-Za-z0-9_.-]，所以世界书名和 uid 先哈希。 */
function backupKey(world, uid) {
    const seed = `${world}|${uid}`;
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i += 1) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return `backup-${(hash >>> 0).toString(36)}`;
}

/** 覆盖前把原文存一份，方便反悔。 */
export async function saveEntryBackup({ world, uid, label, content }) {
    const key = backupKey(world, uid);
    const value = { world, uid, label, content, at: Date.now() };
    const store = ttStore();
    try {
        if (store) await store.setJson({ namespace: STORE_NS, key, value });
        else localStorage.setItem(`nsfw-lore-gen:${key}`, JSON.stringify(value));
    } catch (error) {
        console.warn('[nsfw-lore-gen] 备份原文失败', error);
    }
}

/** 读回备份；没有就返回 null。 */
export async function loadEntryBackup({ world, uid }) {
    const key = backupKey(world, uid);
    const store = ttStore();
    try {
        if (store) {
            const hit = await store.tryGetJson({ namespace: STORE_NS, key });
            return hit?.found ? hit.value : null;
        }
        const raw = localStorage.getItem(`nsfw-lore-gen:${key}`);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}
