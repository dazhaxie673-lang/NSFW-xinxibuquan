/** 入口：等宿主就绪后挂载面板。 */

import { EXT_ID } from './src/const.js';
import { mountPanel } from './src/ui.js';

async function waitHostReady() {
    if (window.__TAURITAVERN__?.ready) {
        await window.__TAURITAVERN__.ready;
        return;
    }
    if (window.__TAURITAVERN_MAIN_READY__) {
        await window.__TAURITAVERN_MAIN_READY__;
        return;
    }
    // 普通 SillyTavern：等 APP_READY
    const ctx = globalThis.SillyTavern?.getContext?.();
    const readyType = ctx?.eventTypes?.APP_READY;
    if (!ctx?.eventSource?.once || !readyType) return;
    await new Promise(resolve => ctx.eventSource.once(readyType, resolve));
}

async function init() {
    if (window.__NSFW_LORE_GEN_ACTIVE__) return;
    window.__NSFW_LORE_GEN_ACTIVE__ = true;

    await waitHostReady();
    await mountPanel();
    console.debug(`[${EXT_ID}] 已激活`);
}

init().catch(error => console.error(`[${EXT_ID}] 激活失败`, error));
