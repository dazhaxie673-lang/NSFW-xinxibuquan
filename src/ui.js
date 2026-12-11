/** 设置面板与预览 UI —— A24 版式（黑场 / 片名巨字 / 等宽元数据）。 */

import { DEFAULT_CONFIG, EXT_ID, TIER_LABEL } from './const.js';
import { chatComplete, extractJsonArray, listModels, parseHeaders } from './llm.js';
import { DEFAULT_SYSTEM_PROMPT, buildMessages, normalizeItems, snapshotCharacter } from './prompt.js';
import { ALL_FIELDS, TIERS, fieldsOfTiers } from './schema.js';
import { loadApiKey, loadConfig, saveApiKey, saveConfig } from './store.js';
import { PANEL_CSS } from './styles.js';
import { getWorldBook, listWorldBooks, writeItems } from './worldbook.js';

const STYLE_ID = 'nsfw-gen-inline-style';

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

function toast(kind, message) {
    const fn = globalThis.toastr?.[kind];
    if (typeof fn === 'function') fn(message);
    else console.log(`[${EXT_ID}] ${message}`);
}

/** 宿主有时会静默丢掉扩展的 <link rel=stylesheet>，这里直接注入保证面板有样式。 */
function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = PANEL_CSS;
    document.head.append(style);
}

function setStatus(text, tone = '') {
    const el = $('#nsfw_gen_status');
    if (!el) return;
    el.textContent = text;
    el.dataset.tone = tone;
}

function worldLabel(id) {
    const hit = state.worldBooks.find(book => book.id === id);
    return hit ? hit.label : String(id ?? '');
}

/** 当前勾选的字段 key 列表。 */
function selectedFieldKeys() {
    return ALL_FIELDS.map(field => field.key).filter(key => $(`#nsfw_gen_field_${key}`)?.checked);
}

function syncFieldCount() {
    const countEl = $('#nsfw_gen_field_count');
    if (!countEl) return;
    const n = state.config.autoPick ? ALL_FIELDS.length : selectedFieldKeys().length;
    countEl.textContent = state.config.autoPick ? `全部 ${ALL_FIELDS.length}（自动判断）` : `${n} / ${ALL_FIELDS.length}`;
}

function syncTierButtons() {
    for (const tier of TIERS) {
        const tierKeys = tier.fields.map(field => field.key);
        const on = tierKeys.every(key => $(`#nsfw_gen_field_${key}`)?.checked);
        const label = $(`#nsfw_gen_tier_${tier.id}`)?.closest('.nsfw-tier-btn');
        if (label) label.dataset.on = String(on);
        const input = $(`#nsfw_gen_tier_${tier.id}`);
        if (input) input.checked = on;
    }
}

function readForm() {
    const config = { ...state.config };
    config.baseURL = $('#nsfw_gen_base')?.value.trim() ?? config.baseURL;
    config.model = $('#nsfw_gen_model')?.value.trim() ?? config.model;
    config.temperature = Number($('#nsfw_gen_temp')?.value ?? config.temperature);
    config.maxTokens = Number($('#nsfw_gen_maxtokens')?.value ?? config.maxTokens) || 4096;
    config.skipExisting = Boolean($('#nsfw_gen_skip')?.checked);
    config.autoPick = Boolean($('#nsfw_gen_autopick')?.checked);
    config.worldBook = $('#nsfw_gen_world')?.value ?? config.worldBook;
    config.extraRequirement = $('#nsfw_gen_extra')?.value ?? '';
    config.headers = $('#nsfw_gen_headers')?.value ?? '';
    config.systemPrompt = $('#nsfw_gen_sysprompt')?.value ?? '';
    config.fields = state.config.autoPick ? [] : selectedFieldKeys();
    config.tiers = TIERS.filter(tier => tier.fields.every(field => config.fields.includes(field.key))).map(tier => tier.id);
    return config;
}

function applyForm(config) {
    if ($('#nsfw_gen_base')) $('#nsfw_gen_base').value = config.baseURL;
    if ($('#nsfw_gen_model')) $('#nsfw_gen_model').value = config.model;
    if ($('#nsfw_gen_temp')) $('#nsfw_gen_temp').value = String(config.temperature);
    if ($('#nsfw_gen_temp_val')) $('#nsfw_gen_temp_val').textContent = String(config.temperature);
    if ($('#nsfw_gen_maxtokens')) $('#nsfw_gen_maxtokens').value = String(config.maxTokens);
    if ($('#nsfw_gen_skip')) $('#nsfw_gen_skip').checked = Boolean(config.skipExisting);
    if ($('#nsfw_gen_autopick')) $('#nsfw_gen_autopick').checked = Boolean(config.autoPick);
    if ($('#nsfw_gen_extra')) $('#nsfw_gen_extra').value = config.extraRequirement ?? '';
    if ($('#nsfw_gen_headers')) $('#nsfw_gen_headers').value = config.headers ?? '';
    if ($('#nsfw_gen_sysprompt')) $('#nsfw_gen_sysprompt').value = config.systemPrompt ?? '';

    // 字段：没有显式选择时按档位展开
    const chosen = new Set(
        Array.isArray(config.fields) && config.fields.length > 0
            ? config.fields
            : fieldsOfTiers(config.tiers ?? []).map(field => field.key),
    );
    for (const field of ALL_FIELDS) {
        const el = $(`#nsfw_gen_field_${field.key}`);
        if (el) el.checked = chosen.has(field.key);
    }
    syncTierButtons();
    syncFieldCount();
    syncAutoPickState();
}

function syncAutoPickState() {
    const auto = Boolean($('#nsfw_gen_autopick')?.checked);
    const box = $('#nsfw_gen_fields');
    if (box) box.dataset.dim = String(auto);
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
                .split(/[,，、/]/)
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
        const reason = item.reason ? `<div class="nsfw-scene-reason">${escapeHtml(item.reason)}</div>` : '';
        scene.innerHTML = `
            <input type="checkbox" class="nsfw-pick" checked aria-label="收录这条">
            <div>
                <div class="nsfw-scene-meta">SCENE ${no} — <b>${TIER_LABEL[item.tier] ?? item.tier}</b></div>
                <h3><input type="text" class="nsfw-comment" value="${escapeAttr(item.comment)}"></h3>
                ${reason}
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
    if (!config.autoPick && config.fields.length === 0) {
        toast('warning', '至少勾一个字段，或者打开「让模型判断」');
        return;
    }
    if (!config.model) {
        toast('warning', '接口设置里还差模型名');
        openSetup('nsfw_gen_setup');
        return;
    }

    const fields = config.autoPick ? ALL_FIELDS : ALL_FIELDS.filter(field => config.fields.includes(field.key));

    let headerMap = {};
    try {
        headerMap = parseHeaders(config.headers);
    } catch (error) {
        setStatus(error.message, 'error');
        openSetup('nsfw_gen_setup');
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

        const { messages, kept, skipped } = buildMessages({
            character,
            entries,
            fields,
            extraRequirement: config.extraRequirement,
            worldBookName: worldLabel(config.worldBook),
            autoPick: config.autoPick,
            skipExisting: config.skipExisting,
            systemPrompt: config.systemPrompt,
        });

        if (!messages) {
            setStatus(`这些字段都写过了（${skipped.join('、')}）`, 'warn');
            return;
        }

        setStatus(config.autoPick ? `模型判断中 · 候选 ${kept.length} 个字段` : `生成中 · ${kept.length} 个字段`, 'busy');
        const raw = await chatComplete({
            baseURL: config.baseURL,
            apiKey: state.apiKey,
            model: config.model,
            temperature: config.temperature,
            maxTokens: config.maxTokens,
            messages,
            signal: state.controller.signal,
            headers: headerMap,
        });

        const parsed = extractJsonArray(raw);
        const items = normalizeItems(parsed, kept, entries).map(item => ({ ...item, wrapTag: config.wrapTag !== false }));
        state.items = items;
        renderPreview();

        if (items.length === 0) {
            setStatus(config.autoPick ? '模型认为现有条目都够了，没有要改的' : '模型没返回可用条目', 'warn');
            return;
        }

        const missing = config.autoPick ? [] : kept.filter(field => !items.some(item => item.fieldKey === field.key));
        const note = missing.length > 0 ? `，缺 ${missing.length} 条` : '';
        setStatus(`生成 ${items.length} 条${note}${skipped.length > 0 ? `，跳过 ${skipped.length} 条已有` : ''}`, 'ok');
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
        const models = await listModels(config.baseURL, state.apiKey, parseHeaders(config.headers));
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

function openSetup(id) {
    const details = document.getElementById(id);
    if (details) details.open = true;
}

function buildFieldGroups() {
    return TIERS.map(tier => `
        <div class="nsfw-field-group">
            <div class="nsfw-field-group-head mono">${tier.label}</div>
            ${tier.fields.map(field => `
                <label class="nsfw-field-row">
                    <input id="nsfw_gen_field_${field.key}" type="checkbox" data-field="${field.key}">
                    <span>${field.comment.replace(/^\[NSFW:[^\]]+\]\s*/, '')}</span>
                </label>`).join('')}
        </div>`).join('');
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
                ${TIERS.map(tier => `<label class="nsfw-tier-btn mono" title="全选${tier.label}"><input id="nsfw_gen_tier_${tier.id}" type="checkbox" hidden>${TIER_LABEL[tier.id]}</label>`).join('')}
            </div>
        </div>

        <details class="nsfw-setup" id="nsfw_gen_fields" open>
            <summary>字段 <span class="nsfw-setup-count" id="nsfw_gen_field_count"></span></summary>
            <div class="nsfw-setup-body">
                <label class="nsfw-check nsfw-autopick">
                    <input id="nsfw_gen_autopick" type="checkbox">
                    <span>让模型自己判断要改哪些（先看已有条目，只重写不合格的）</span>
                </label>
                <div class="nsfw-field-actions">
                    <button id="nsfw_gen_fields_all" class="nsfw-mini mono" type="button">全选</button>
                    <button id="nsfw_gen_fields_none" class="nsfw-mini mono" type="button">清空</button>
                </div>
                ${buildFieldGroups()}
            </div>
        </details>

        <details class="nsfw-setup" id="nsfw_gen_setup">
            <summary>接口设置</summary>
            <div class="nsfw-setup-body">
                <label>接口 <input id="nsfw_gen_base" type="text" placeholder="https://api.example.com/v1"></label>
                <label>Key <input id="nsfw_gen_key" type="password" autocomplete="off" placeholder="sk-..."></label>
                <label class="wide">模型 <input id="nsfw_gen_model" type="text" placeholder="model-name"><button id="nsfw_gen_models" class="nsfw-mini" type="button">拉取</button></label>
                <label>温度 <input id="nsfw_gen_temp" type="range" min="0" max="1.4" step="0.05" value="0.85"><span id="nsfw_gen_temp_val" class="mono" style="font-size:9px">0.85</span></label>
                <label>上限 <input id="nsfw_gen_maxtokens" type="number" min="256" max="32000" step="256" value="4096"></label>
                <label class="nsfw-textarea-row">标头 <textarea id="nsfw_gen_headers" rows="4" spellcheck="false" placeholder='JSON 对象，例如&#10;{"HTTP-Referer": "https://example.com"}'></textarea></label>
                <div class="nsfw-field-actions"><button id="nsfw_gen_headers_fmt" class="nsfw-mini mono" type="button">格式化 JSON</button></div>
                <label class="nsfw-check"><input id="nsfw_gen_skip" type="checkbox" checked> 跳过已收录的字段</label>
            </div>
        </details>

        <details class="nsfw-setup" id="nsfw_gen_promptbox">
            <summary>提示词</summary>
            <div class="nsfw-setup-body">
                <label>附加 <textarea id="nsfw_gen_extra" rows="2" placeholder="这次想强调什么，优先级最高"></textarea></label>
                <label>系统 <textarea id="nsfw_gen_sysprompt" rows="6" placeholder="留空使用内置提示词"></textarea></label>
                <div class="nsfw-field-actions">
                    <button id="nsfw_gen_prompt_reset" class="nsfw-mini mono" type="button">填入内置提示词</button>
                </div>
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
    $('#nsfw_gen_world')?.addEventListener('change', async event => {
        state.config.worldBook = event.target.value;
        await saveConfig(state.config);
    });

    // 档位按钮 = 全选/取消这一档的字段
    for (const tier of TIERS) {
        $(`#nsfw_gen_tier_${tier.id}`)?.addEventListener('change', event => {
            const on = Boolean(event.target.checked);
            for (const field of tier.fields) {
                const el = $(`#nsfw_gen_field_${field.key}`);
                if (el) el.checked = on;
            }
            syncTierButtons();
            syncFieldCount();
        });
    }

    // 单个字段勾选后同步档位块的状态
    for (const field of ALL_FIELDS) {
        $(`#nsfw_gen_field_${field.key}`)?.addEventListener('change', () => {
            syncTierButtons();
            syncFieldCount();
        });
    }

    $('#nsfw_gen_fields_all')?.addEventListener('click', () => {
        for (const field of ALL_FIELDS) {
            const el = $(`#nsfw_gen_field_${field.key}`);
            if (el) el.checked = true;
        }
        syncTierButtons();
        syncFieldCount();
    });
    $('#nsfw_gen_fields_none')?.addEventListener('click', () => {
        for (const field of ALL_FIELDS) {
            const el = $(`#nsfw_gen_field_${field.key}`);
            if (el) el.checked = false;
        }
        syncTierButtons();
        syncFieldCount();
    });
    $('#nsfw_gen_autopick')?.addEventListener('change', () => {
        syncAutoPickState();
        syncFieldCount();
    });
    $('#nsfw_gen_headers_fmt')?.addEventListener('click', () => {
        const el = $('#nsfw_gen_headers');
        if (!el) return;
        try {
            const map = parseHeaders(el.value);
            el.value = JSON.stringify(map, null, 2);
            state.config.headers = el.value;
            void saveConfig(state.config);
            setStatus(`标头 ${Object.keys(map).length} 条，已格式化`, 'ok');
        } catch (error) {
            setStatus(error.message, 'error');
        }
    });
    $('#nsfw_gen_prompt_reset')?.addEventListener('click', () => {
        const el = $('#nsfw_gen_sysprompt');
        if (el) {
            el.value = DEFAULT_SYSTEM_PROMPT;
            setStatus('已填入内置提示词，可直接改', 'ok');
        }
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
