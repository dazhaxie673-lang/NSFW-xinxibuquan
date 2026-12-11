/** 设置面板与预览 UI —— A24 版式（黑场 / 片名巨字 / 等宽元数据）。 */

import { DEFAULT_CONFIG, EXT_ID, TIER_LABEL } from './const.js';
import { chatComplete, extractJsonArray, listModels } from './llm.js';
import { buildMessages, normalizeItems, snapshotCharacter } from './prompt.js';
import { TIERS, fieldsOfTiers } from './schema.js';
import { PANEL_CSS } from './styles.js';
import { loadApiKey, loadConfig, saveApiKey, saveConfig } from './store.js';
import { existingFieldKeys, getWorldBook, listWorldBooks, writeItems } from './worldbook.js';

const state = {
    config: { ...DEFAULT_CONFIG },
    apiKey: '',
    worldBooks: [],
    items: [],
    resolvedWorld: '',
    busy: false,
    controller: null,
    startedAt: 0,
    ticker: null,
};

const $ = selector => document.querySelector(selector);
const STYLE_ID = 'nsfw-gen-inline-style';

/**
 * 宿主有时会静默丢掉扩展的 <link rel=stylesheet>（加载超时/缓存/路径失败），
 * 面板就会变成一排裸控件。这里自己抓一份 CSS 注入 <style>，跟 manifest 里的
 * 样式表互为兜底，重复加载也不会互相影响。
 */
function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = PANEL_CSS;
    document.head.append(style);
}

function toast(kind, message) {
    const fn = globalThis.toastr?.[kind];
    if (typeof fn === 'function') fn(message);
    else console.log(`[${EXT_ID}] ${message}`);
}

function worldLabel(id) {
    const hit = state.worldBooks.find(book => book.id === id);
    return hit ? hit.label : String(id ?? '');
}

function setStatus(text, tone = '') {
    const el = $('#nsfw_gen_status');
    if (!el) return;
    el.textContent = text;
    el.dataset.tone = tone;
}

function readForm() {
    const config = { ...state.config };
    config.baseURL = $('#nsfw_gen_base')?.value.trim() ?? config.baseURL;
    config.model = $('#nsfw_gen_model')?.value.trim() ?? config.model;
    config.temperature = Number($('#nsfw_gen_temp')?.value ?? config.temperature);
    config.maxTokens = Number($('#nsfw_gen_maxtokens')?.value ?? config.maxTokens) || 4096;
    config.skipExisting = Boolean($('#nsfw_gen_skip')?.checked);
    config.worldBook = $('#nsfw_gen_world')?.value ?? config.worldBook;
    config.extraRequirement = $('#nsfw_gen_extra')?.value ?? '';
    config.tiers = TIERS.filter(tier => $(`#nsfw_gen_tier_${tier.id}`)?.checked).map(tier => tier.id);
    return config;
}

function syncTierButtons() {
    for (const tier of TIERS) {
        const input = $(`#nsfw_gen_tier_${tier.id}`);
        const label = input?.closest('.nsfw-tier-btn');
        if (label) label.dataset.on = String(Boolean(input.checked));
    }
}

function applyForm(config) {
    if ($('#nsfw_gen_base')) $('#nsfw_gen_base').value = config.baseURL;
    if ($('#nsfw_gen_model')) $('#nsfw_gen_model').value = config.model;
    if ($('#nsfw_gen_temp')) $('#nsfw_gen_temp').value = String(config.temperature);
    if ($('#nsfw_gen_temp_val')) $('#nsfw_gen_temp_val').textContent = String(config.temperature);
    if ($('#nsfw_gen_maxtokens')) $('#nsfw_gen_maxtokens').value = String(config.maxTokens);
    if ($('#nsfw_gen_skip')) $('#nsfw_gen_skip').checked = Boolean(config.skipExisting);
    if ($('#nsfw_gen_extra')) $('#nsfw_gen_extra').value = config.extraRequirement ?? '';
    for (const tier of TIERS) {
        const el = $(`#nsfw_gen_tier_${tier.id}`);
        if (el) el.checked = (config.tiers ?? []).includes(tier.id);
    }
    syncTierButtons();
}

function renderWorldOptions(config) {
    const select = $('#nsfw_gen_world');
    if (!select) return;
    select.innerHTML = '';

    if (state.worldBooks.length === 0) {
        select.append(new Option('（没有找到世界书）', ''));
        return;
    }

    // 完全自选：只认用户自己选过的那本，绝不回落到角色卡绑定的世界书
    select.append(new Option('— 选一本世界书 —', ''));
    const sorted = [...state.worldBooks].sort((a, b) => a.label.localeCompare(b.label, 'zh'));
    for (const book of sorted) select.append(new Option(book.label, book.id));

    const saved = String(config.worldBook ?? '');
    select.value = state.worldBooks.some(book => book.id === saved) ? saved : '';
}

function renderCharacter() {
    const character = snapshotCharacter();
    const nameEl = $('#nsfw_gen_name');
    const subEl = $('#nsfw_gen_char');
    if (nameEl) nameEl.textContent = character ? character.name : '未选角色';
    if (subEl) {
        if (character) {
            const bits = [character.tags.join(' · '), character.world ? `收录于 ${character.world}` : ''].filter(Boolean);
            subEl.textContent = bits.join(' · ') || '已选中角色';
            subEl.classList.remove('empty');
        } else {
            subEl.textContent = '先打开一张角色卡';
            subEl.classList.add('empty');
        }
    }
}

function collectItems() {
    const cards = document.querySelectorAll('#nsfw_gen_preview .nsfw-scene');
    const picked = [];
    for (const card of cards) {
        const idx = Number(card.dataset.idx);
        const item = state.items[idx];
        if (!item) continue;
        if (!card.querySelector('.nsfw-pick')?.checked) continue;
        picked.push({
            ...item,
            comment: card.querySelector('.nsfw-comment')?.value.trim() || item.comment,
            keys: String(card.querySelector('.nsfw-keys')?.value ?? '')
                .split(/[,，、]/)
                .map(part => part.trim())
                .filter(Boolean),
            content: card.querySelector('.nsfw-content')?.value.trim() || item.content,
            constant: Boolean(card.querySelector('.nsfw-constant')?.checked),
            depth: Number(card.querySelector('.nsfw-depth')?.value ?? item.depth) || item.depth,
        });
    }
    return picked;
}

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function escapeAttr(text) {
    return escapeHtml(text).replace(/"/g, '&quot;');
}

function renderPreview() {
    const host = $('#nsfw_gen_preview');
    if (!host) return;
    host.innerHTML = '';

    if (state.items.length === 0) {
        host.innerHTML = '<div class="nsfw-empty">还没有生成结果。</div>';
        const writeBtn = $('#nsfw_gen_write');
        if (writeBtn) writeBtn.disabled = true;
        const count = $('#nsfw_gen_count');
        if (count) count.textContent = '0 待收录';
        return;
    }

    state.items.forEach((item, idx) => {
        const scene = document.createElement('div');
        scene.className = 'nsfw-scene';
        scene.dataset.idx = String(idx);
        const no = String(idx + 1).padStart(3, '0');
        scene.innerHTML = `
            <input type="checkbox" class="nsfw-pick" checked aria-label="收录这条">
            <div>
                <div class="nsfw-scene-meta">SCENE ${no} — <b>${TIER_LABEL[item.tier] ?? item.tier}</b></div>
                <h3><input type="text" class="nsfw-comment" value="${escapeAttr(item.comment)}"></h3>
                <textarea class="nsfw-content">${escapeHtml(item.content)}</textarea>
                <div class="nsfw-scene-foot">
                    <input type="text" class="nsfw-keys" value="${escapeAttr(item.keys.join(' / '))}" placeholder="触发词">
                    <label>DEPTH <input type="number" class="nsfw-depth" min="0" max="20" value="${item.depth}"></label>
                    <label><input type="checkbox" class="nsfw-constant" ${item.constant ? 'checked' : ''}> 蓝灯</label>
                </div>
            </div>`;
        host.append(scene);
    });

    const count = $('#nsfw_gen_count');
    if (count) count.textContent = `${state.items.length} 待收录`;
    const writeBtn = $('#nsfw_gen_write');
    if (writeBtn) writeBtn.disabled = state.busy;
}

function setBusy(busy, label = '') {
    state.busy = busy;
    const generate = $('#nsfw_gen_generate');
    const write = $('#nsfw_gen_write');
    if (generate) {
        generate.textContent = busy ? `取消 ${label}` : '重新生成';
        generate.classList.toggle('nsfw-danger', busy);
    }
    if (write) write.disabled = busy || state.items.length === 0;
    if (busy) {
        state.startedAt = Date.now();
        clearInterval(state.ticker);
        state.ticker = setInterval(() => {
            if (!state.busy) return;
            setStatus(`请求中 ${Math.round((Date.now() - state.startedAt) / 1000)}s`, 'busy');
        }, 1000);
    } else {
        clearInterval(state.ticker);
        state.ticker = null;
    }
}

/**
 * 有些书的文件名和内部 name 不一样：先用 file_id 读，读不到再拿显示名试一次。
 * 返回真正能读到条目的那个 key，写入时复用它。
 */
async function resolveWorldBook(id) {
    const label = worldLabel(id);
    const first = await getWorldBook(id).catch(() => null);
    const firstCount = Object.keys(first?.data?.entries ?? {}).length;
    if (firstCount > 0 || label === id) return id;

    const second = await getWorldBook(label).catch(() => null);
    const secondCount = Object.keys(second?.data?.entries ?? {}).length;
    return secondCount > 0 ? label : id;
}

async function refreshWorldBooks() {
    try {
        state.worldBooks = await listWorldBooks();
        renderWorldOptions(state.config);
        setStatus(`世界书 ${state.worldBooks.length} 本`, 'ok');
    } catch (error) {
        setStatus(`读取世界书失败：${error.message}`, 'error');
    }
}

async function onGenerate() {
    if (state.busy) {
        state.controller?.abort();
        return;
    }

    const character = snapshotCharacter();
    if (!character) {
        toast('warning', '先选中一张角色卡再生成');
        return;
    }

    const config = readForm();
    state.config = config;
    await saveConfig(config);

    const keyInput = $('#nsfw_gen_key');
    if (keyInput && keyInput.value.trim() !== state.apiKey) {
        state.apiKey = keyInput.value.trim();
        await saveApiKey(state.apiKey);
    }

    if (!config.worldBook) {
        toast('warning', '先选一本世界书');
        return;
    }
    if (config.tiers.length === 0) {
        toast('warning', '至少勾一个档位');
        return;
    }
    if (!config.model) {
        toast('warning', '接口设置里还差模型名');
        openSetup();
        return;
    }

    state.controller = new AbortController();
    setBusy(true, '0s');
    setStatus('读取世界书…', 'busy');

    try {
        const worldId = await resolveWorldBook(config.worldBook);
        state.resolvedWorld = worldId;
        const { data } = await getWorldBook(worldId);
        const entries = data?.entries ?? {};
        const fields = fieldsOfTiers(config.tiers);
        const { messages, kept, skipped } = buildMessages({
            character,
            entries,
            fields,
            extraRequirement: config.extraRequirement,
            worldBookName: config.worldBook,
        });

        if (!messages) {
            setStatus(`这些字段都写过了（${skipped.join('、')}）`, 'warn');
            return;
        }

        setStatus(`生成中 · ${kept.length} 个字段`, 'busy');
        const raw = await chatComplete({
            baseURL: config.baseURL,
            apiKey: state.apiKey,
            model: config.model,
            temperature: config.temperature,
            maxTokens: config.maxTokens,
            messages,
            signal: state.controller.signal,
        });

        const parsed = extractJsonArray(raw);
        const items = normalizeItems(parsed, kept, entries).map(item => ({ ...item, wrapTag: config.wrapTag !== false }));
        state.items = items;
        renderPreview();

        const missing = kept.filter(field => !items.some(item => item.fieldKey === field.key));
        const note = missing.length > 0 ? `，缺 ${missing.length} 条` : '';
        setStatus(`生成 ${items.length} 条${note}${skipped.length > 0 ? `，跳过 ${skipped.length} 条已有` : ''}`, items.length > 0 ? 'ok' : 'warn');
    } catch (error) {
        if (error?.name === 'AbortError') setStatus('已取消', 'warn');
        else if (error instanceof TypeError && /fetch/i.test(error.message)) setStatus('请求失败：接口可能不允许浏览器跨域（CORS）', 'error');
        else setStatus(error.message, 'error');
    } finally {
        setBusy(false);
        state.controller = null;
    }
}

async function onWrite() {
    const character = snapshotCharacter();
    if (!character) {
        toast('warning', '先选中一张角色卡');
        return;
    }
    const config = readForm();
    state.config = config;
    await saveConfig(config);

    const picked = collectItems();
    if (picked.length === 0) {
        toast('warning', '没有勾选任何一条');
        return;
    }

    setBusy(true, '写入');
    setStatus('写入世界书…', 'busy');
    try {
        const result = await writeItems({
            worldBook: state.resolvedWorld || config.worldBook,
            items: picked,
            charName: character.name,
            overwrite: true,
        });
        state.items = [];
        renderPreview();
        setStatus(`收录完成：新增 ${result.added.length} · 更新 ${result.updated.length}`, 'ok');
        toast('success', `已收录进《${worldLabel(config.worldBook)}》`);
    } catch (error) {
        setStatus(`写入失败：${error.message}`, 'error');
        toast('error', `写入失败：${error.message}`);
    } finally {
        setBusy(false);
    }
}

async function onFetchModels() {
    const config = readForm();
    try {
        setStatus('拉取模型列表…', 'busy');
        const models = await listModels(config.baseURL, state.apiKey);
        const modelInput = $('#nsfw_gen_model');
        if (models.length > 0 && modelInput) {
            const listId = 'nsfw_gen_model_list';
            let datalist = document.getElementById(listId);
            if (!datalist) {
                datalist = document.createElement('datalist');
                datalist.id = listId;
                modelInput.after(datalist);
                modelInput.setAttribute('list', listId);
            }
            datalist.innerHTML = models.map(id => `<option value="${escapeAttr(id)}"></option>`).join('');
            setStatus(`拿到 ${models.length} 个模型`, 'ok');
        } else {
            setStatus('接口没有返回模型列表，手填即可', 'warn');
        }
    } catch (error) {
        setStatus(`拉取失败：${error.message}`, 'warn');
    }
}

function openSetup() {
    const details = document.getElementById('nsfw_gen_setup');
    if (details) details.open = true;
}

function buildPanelHtml(config) {
    return `
    <div class="inline-drawer nsfw-a24" id="nsfw_gen_panel">
        <div class="nsfw-top mono"><span>TAURITAVERN 出品</span><span>世界书补全</span></div>

        <h1 class="nsfw-name" id="nsfw_gen_name">未选角色</h1>
        <div class="nsfw-sub"><small id="nsfw_gen_char" class="empty">先打开一张角色卡</small></div>

        <div class="nsfw-door">
            <select id="nsfw_gen_world" aria-label="目标世界书"></select>
            <button id="nsfw_gen_refresh" class="mono nsfw-tier-btn" title="刷新世界书列表" aria-label="刷新世界书列表">↻</button>
            <div class="nsfw-tier-group">
                ${TIERS.map(tier => `<label class="nsfw-tier-btn mono" title="${tier.label}"><input id="nsfw_gen_tier_${tier.id}" type="checkbox" hidden>${TIER_LABEL[tier.id]}</label>`).join('')}
            </div>
        </div>

        <details class="nsfw-setup" id="nsfw_gen_setup">
            <summary>接口设置</summary>
            <div class="nsfw-setup-body">
                <label>接口 <input id="nsfw_gen_base" type="text" placeholder="https://api.example.com/v1"></label>
                <label>Key <input id="nsfw_gen_key" type="password" autocomplete="off" placeholder="sk-..."></label>
                <label class="wide">模型 <input id="nsfw_gen_model" type="text" placeholder="model-name"><button id="nsfw_gen_models" class="nsfw-mini" type="button">拉取</button></label>
                <label>温度 <input id="nsfw_gen_temp" type="range" min="0" max="1.4" step="0.05" value="0.85"><span id="nsfw_gen_temp_val" class="mono" style="font-size:9px">0.85</span></label>
                <label>上限 <input id="nsfw_gen_maxtokens" type="number" min="256" max="32000" step="256" value="4096"></label>
                <label class="nsfw-check"><input id="nsfw_gen_skip" type="checkbox" checked> 跳过已收录的字段</label>
                <label>附加 <textarea id="nsfw_gen_extra" rows="2" placeholder="可写一句额外要求，优先级最高"></textarea></label>
            </div>
        </details>

        <div class="nsfw-sec"><span>PREVIEW 待收录</span><span id="nsfw_gen_count">0 待收录</span></div>
        <div id="nsfw_gen_status" class="nsfw-status"></div>
        <div id="nsfw_gen_preview" class="nsfw-preview"></div>

        <div class="nsfw-foot">
            <button id="nsfw_gen_clear" class="ghost mono" type="button">清空</button>
            <button id="nsfw_gen_generate" class="mono" type="button">生成</button>
            <button id="nsfw_gen_write" class="solid mono" type="button" disabled>收录</button>
        </div>
    </div>`;
}

export async function mountPanel() {
    const host = document.getElementById('extensions_settings') ?? document.getElementById('extensions_settings2');
    if (!host) {
        console.warn(`[${EXT_ID}] 找不到设置容器 #extensions_settings`);
        return;
    }
    if (document.getElementById('nsfw_gen_panel')) return;

    ensureStyles();
    state.config = await loadConfig();
    state.apiKey = await loadApiKey();

    const wrapper = document.createElement('div');
    wrapper.innerHTML = buildPanelHtml(state.config);
    const panel = wrapper.firstElementChild;
    host.append(panel);

    applyForm(state.config);
    renderCharacter();
    renderPreview();

    if ($('#nsfw_gen_key')) $('#nsfw_gen_key').value = state.apiKey;

    $('#nsfw_gen_refresh')?.addEventListener('click', () => void refreshWorldBooks());
    $('#nsfw_gen_generate')?.addEventListener('click', () => void onGenerate());
    $('#nsfw_gen_write')?.addEventListener('click', () => void onWrite());
    $('#nsfw_gen_models')?.addEventListener('click', () => void onFetchModels());
    $('#nsfw_gen_clear')?.addEventListener('click', () => {
        state.items = [];
        renderPreview();
        setStatus('', '');
    });
    $('#nsfw_gen_temp')?.addEventListener('input', event => {
        const val = $('#nsfw_gen_temp_val');
        if (val) val.textContent = event.target.value;
    });
    $('#nsfw_gen_key')?.addEventListener('change', async event => {
        state.apiKey = event.target.value.trim();
        await saveApiKey(state.apiKey);
        setStatus('Key 已保存到本机', 'ok');
    });
    for (const tier of TIERS) {
        $(`#nsfw_gen_tier_${tier.id}`)?.addEventListener('change', syncTierButtons);
    }
    $('#nsfw_gen_world')?.addEventListener('change', async event => {
        state.config.worldBook = event.target.value;
        await saveConfig(state.config);
    });

    const ctx = globalThis.SillyTavern?.getContext?.();
    if (ctx?.eventSource?.on && ctx?.eventTypes) {
        const onSwitch = () => {
            renderCharacter();
            if (state.items.length > 0) {
                state.items = [];
                renderPreview();
                setStatus('角色或聊天已切换，清空了待收录', 'warn');
            }
        };
        for (const name of ['CHAT_CHANGED', 'CHARACTER_EDITED', 'CHARACTER_SELECTED']) {
            const type = ctx.eventTypes[name];
            if (type) ctx.eventSource.on(type, onSwitch);
        }
    }

    await refreshWorldBooks();
}
