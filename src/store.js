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
