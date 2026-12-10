/** 设置面板与预览 UI。 */

import { DEFAULT_CONFIG, EXT_ID, TIER_LABEL } from './const.js';
import { chatComplete, extractJsonArray, listModels } from './llm.js';
import { buildMessages, normalizeItems, snapshotCharacter } from './prompt.js';
import { TIERS, fieldsOfTiers } from './schema.js';
import { loadApiKey, loadConfig, saveApiKey, saveConfig } from './store.js';
import { getWorldBook, listWorldBooks, writeItems } from './worldbook.js';

const state = {
    config: { ...DEFAULT_CONFIG },
    apiKey: '',
    worldBooks: [],
    items: [],
    busy: false,
    controller: null,
    startedAt: 0,
    ticker: null,
};

function toast(kind, message) {
    const fn = globalThis.toastr?.[kind];
    if (typeof fn === 'function') fn(message);
    else console.log(`[${EXT_ID}] ${message}`);
}

function $(selector) {
    return document.querySelector(selector);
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
}

function renderWorldOptions(config) {
    const select = $('#nsfw_gen_world');
    if (!select) return;
    select.innerHTML = '';
    if (state.worldBooks.length === 0) {
        select.append(new Option('（没有找到世界书）', ''));
        return;
    }
    for (const name of state.worldBooks) {
        select.append(new Option(name, name));
    }
    const preferred = config.worldBook || snapshotCharacter()?.world || '';
    if (preferred && state.worldBooks.includes(preferred)) select.value = preferred;
}

function renderCharacter() {
    const el = $('#nsfw_gen_char');
    if (!el) return;
    const character = snapshotCharacter();
    el.textContent = character ? `当前角色：${character.name}` : '当前没有选中角色（先打开一张角色卡）';
    el.dataset.tone = character ? 'ok' : 'warn';
}

function collectItems() {
    const cards = document.querySelectorAll('#nsfw_gen_preview .nsfw-card');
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

function renderPreview() {
    const host = $('#nsfw_gen_preview');
    if (!host) return;
    host.innerHTML = '';

    if (state.items.length === 0) {
        host.innerHTML = '<div class="nsfw-empty">还没有生成结果。</div>';
        const writeBtn = $('#nsfw_gen_write');
        if (writeBtn) writeBtn.disabled = true;
        return;
    }

    state.items.forEach((item, idx) => {
        const card = document.createElement('div');
        card.className = 'nsfw-card';
        card.dataset.idx = String(idx);
        card.innerHTML = `
            <div class="nsfw-card-head">
                <label class="checkbox_label"><input type="checkbox" class="nsfw-pick" checked></label>
                <input type="text" class="nsfw-comment" value="${escapeAttr(item.comment)}">
                <span class="nsfw-tier" data-tier="${item.tier}">${TIER_LABEL[item.tier] ?? item.tier}</span>
            </div>
            <input type="text" class="nsfw-keys" value="${escapeAttr(item.keys.join(', '))}" placeholder="触发词，用逗号分隔">
            <textarea class="nsfw-content" rows="6">${escapeHtml(item.content)}</textarea>
            <div class="nsfw-card-foot">
                <label class="checkbox_label"><input type="checkbox" class="nsfw-constant" ${item.constant ? 'checked' : ''}> 常驻（蓝灯）</label>
                <label class="nsfw-depth-label">depth <input type="number" class="nsfw-depth" min="0" max="20" value="${item.depth}"></label>
            </div>`;
        host.append(card);
    });

    const writeBtn = $('#nsfw_gen_write');
    if (writeBtn) writeBtn.disabled = state.busy;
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

function setBusy(busy, label = '') {
    state.busy = busy;
    const generate = $('#nsfw_gen_generate');
    const write = $('#nsfw_gen_write');
    if (generate) {
        generate.textContent = busy ? `取消（${label}）` : '生成';
        generate.classList.toggle('nsfw-danger', busy);
    }
    if (write) write.disabled = busy || state.items.length === 0;
    if (busy) {
        state.startedAt = Date.now();
        clearInterval(state.ticker);
        state.ticker = setInterval(() => {
            if (!state.busy) return;
            const seconds = Math.round((Date.now() - state.startedAt) / 1000);
            setStatus(`请求中… ${seconds}s`, 'busy');
        }, 1000);
    } else {
        clearInterval(state.ticker);
        state.ticker = null;
    }
}

async function refreshWorldBooks() {
    try {
        state.worldBooks = await listWorldBooks();
        renderWorldOptions(state.config);
        setStatus(`已加载 ${state.worldBooks.length} 本世界书`, 'ok');
    } catch (error) {
        setStatus(`读取世界书列表失败：${error.message}`, 'error');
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

    // 用户可能填完 Key 直接点生成（没触发 change），这里补一次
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
        toast('warning', '至少勾选一个档位');
        return;
    }
    if (!config.model) {
        toast('warning', '先填模型名');
        return;
    }

    state.controller = new AbortController();
    setBusy(true, '0s');
    setStatus('读取世界书中…', 'busy');

    try {
        const { data } = await getWorldBook(config.worldBook);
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
            setStatus(`所选档位的字段都已经存在（${skipped.join('、')}），无需生成`, 'warn');
            return;
        }

        setStatus(`请求模型中…（${kept.length} 个字段）`, 'busy');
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
        const note = missing.length > 0 ? `，缺 ${missing.length} 个字段` : '';
        setStatus(`生成 ${items.length} 条${note}${skipped.length > 0 ? `，跳过已有 ${skipped.length} 条` : ''}`, items.length > 0 ? 'ok' : 'warn');
    } catch (error) {
        if (error?.name === 'AbortError') {
            setStatus('已取消', 'warn');
        } else if (error instanceof TypeError && /fetch/i.test(error.message)) {
            setStatus('请求失败：可能是该接口不支持浏览器跨域（CORS）', 'error');
        } else {
            setStatus(error.message, 'error');
        }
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
        toast('warning', '没有勾选任何条目');
        return;
    }

    setBusy(true, '写入');
    setStatus('写入世界书…', 'busy');
    try {
        const result = await writeItems({
            worldBook: config.worldBook,
            items: picked,
            charName: character.name,
            overwrite: true,
        });
        state.items = [];
        renderPreview();
        setStatus(`写入完成：新增 ${result.added.length} 条，更新 ${result.updated.length} 条`, 'ok');
        toast('success', `已写入《${config.worldBook}》`);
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
            setStatus(`拿到 ${models.length} 个模型，可从输入框下拉选`, 'ok');
        } else {
            setStatus('这个接口没有返回模型列表，手动填即可', 'warn');
        }
    } catch (error) {
        setStatus(`拉取模型失败：${error.message}`, 'warn');
    }
}

function buildPanelHtml(config) {
    return `
    <div class="inline-drawer nsfw-gen">
        <div class="inline-drawer-toggle inline-drawer-header">
            <b>NSFW 世界书补全</b>
            <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
        </div>
        <div class="inline-drawer-content">
            <div id="nsfw_gen_char" class="nsfw-char"></div>

            <div class="nsfw-field">
                <span>目标世界书</span>
                <div class="nsfw-inline">
                    <select id="nsfw_gen_world"></select>
                    <button id="nsfw_gen_refresh" class="menu_button menu_button_icon" title="刷新列表">
                        <i class="fa-solid fa-rotate"></i>
                    </button>
                </div>
            </div>

            <div class="nsfw-sub">自定义 API</div>
            <div class="nsfw-field">
                <span>Base URL</span>
                <input id="nsfw_gen_base" type="text" placeholder="https://api.example.com/v1">
            </div>
            <div class="nsfw-field">
                <span>API Key</span>
                <input id="nsfw_gen_key" type="password" autocomplete="off" placeholder="sk-...（只存在本机数据目录）">
            </div>
            <div class="nsfw-field">
                <span>模型</span>
                <div class="nsfw-inline">
                    <input id="nsfw_gen_model" type="text" placeholder="模型名">
                    <button id="nsfw_gen_models" class="menu_button" title="从 /models 拉取">拉取</button>
                </div>
            </div>
            <div class="nsfw-field">
                <span>Temperature <b id="nsfw_gen_temp_val">0.85</b></span>
                <input id="nsfw_gen_temp" type="range" min="0" max="1.4" step="0.05" value="0.85">
            </div>
            <div class="nsfw-field">
                <span>输出上限 tokens</span>
                <input id="nsfw_gen_maxtokens" type="number" min="256" max="32000" step="256">
            </div>

            <div class="nsfw-sub">档位</div>
            <div class="nsfw-tiers">
                ${TIERS.map(tier => `<label class="checkbox_label"><input id="nsfw_gen_tier_${tier.id}" type="checkbox"> ${tier.label}</label>`).join('')}
            </div>
            <label class="checkbox_label"><input id="nsfw_gen_skip" type="checkbox"> 跳过世界书里已存在的字段</label>

            <div class="nsfw-field">
                <span>额外要求（可选，优先级最高）</span>
                <textarea id="nsfw_gen_extra" rows="2" placeholder="例如：她其实有隐藏的足控；语气要更冷淡"></textarea>
            </div>

            <div class="nsfw-actions">
                <button id="nsfw_gen_generate" class="menu_button">生成</button>
                <button id="nsfw_gen_clear" class="menu_button">清空预览</button>
            </div>

            <div id="nsfw_gen_status" class="nsfw-status"></div>
            <div id="nsfw_gen_preview" class="nsfw-preview"></div>

            <div class="nsfw-actions">
                <button id="nsfw_gen_write" class="menu_button" disabled>写入选中条目</button>
            </div>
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

    state.config = await loadConfig();
    state.apiKey = await loadApiKey();

    const wrapper = document.createElement('div');
    wrapper.id = 'nsfw_gen_panel';
    wrapper.innerHTML = buildPanelHtml(state.config);
    host.append(wrapper);

    applyForm(state.config);
    renderCharacter();
    renderPreview();

    if ($('#nsfw_gen_key')) $('#nsfw_gen_key').value = state.apiKey;
    if ($('#nsfw_gen_maxtokens')) $('#nsfw_gen_maxtokens').value = String(state.config.maxTokens);

    $('#nsfw_gen_refresh')?.addEventListener('click', () => void refreshWorldBooks());
    $('#nsfw_gen_generate')?.addEventListener('click', () => void onGenerate());
    $('#nsfw_gen_write')?.addEventListener('click', () => void onWrite());
    $('#nsfw_gen_models')?.addEventListener('click', () => void onFetchModels());
    $('#nsfw_gen_clear')?.addEventListener('click', () => {
        state.items = [];
        renderPreview();
        setStatus('预览已清空', '');
    });
    $('#nsfw_gen_temp')?.addEventListener('input', event => {
        if ($('#nsfw_gen_temp_val')) $('#nsfw_gen_temp_val').textContent = event.target.value;
    });
    $('#nsfw_gen_key')?.addEventListener('change', async event => {
        state.apiKey = event.target.value.trim();
        await saveApiKey(state.apiKey);
        setStatus('API Key 已保存到本机', 'ok');
    });

    // 切角色卡 / 切换聊天：刷新角色指示并清掉不属于新角色的预览
    const ctx = globalThis.SillyTavern?.getContext?.();
    if (ctx?.eventSource?.on && ctx?.eventTypes) {
        const onSwitch = () => {
            renderCharacter();
            if (state.items.length > 0) {
                state.items = [];
                renderPreview();
                setStatus('角色或聊天已切换，预览已清空', 'warn');
            }
        };
        for (const name of ['CHAT_CHANGED', 'CHARACTER_EDITED', 'CHARACTER_SELECTED']) {
            const type = ctx.eventTypes[name];
            if (type) ctx.eventSource.on(type, onSwitch);
        }
    }

    await refreshWorldBooks();
    const character = snapshotCharacter();
    if (character?.world && !state.config.worldBook) {
        state.config.worldBook = character.world;
        renderWorldOptions(state.config);
    }
}
