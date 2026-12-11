/** 设置面板与预览 UI —— A24 版式。 */

import { DEFAULT_CONFIG, EXT_ID } from './const.js';
import { chatComplete, listModels, parseHeaders } from './llm.js';
import { GROUPS, MODULES, MODULE_INDEX, orderedModules, wordBudget } from './modules.js';
import { buildComposedPrompt, buildFinalMessages, parseEntryOutput, snapshotCharacter } from './prompt.js';
import { getWorldBook, listEntries, listWorldBooks, replaceEntryContent } from './worldbook.js';
import { loadApiKey, loadConfig, loadEntryBackup, saveApiKey, saveConfig, saveEntryBackup } from './store.js';
import { PANEL_CSS } from './styles.js';

const STYLE_ID = 'nsfw-gen-inline-style';

const state = {
    config: { ...DEFAULT_CONFIG },
    apiKey: '',
    worldBooks: [],
    entries: [],
    entryUid: null,
    entryContent: '',
    entryLabel: '',
    result: '',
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

function escapeHtml(text) {
    return String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(text) {
    return escapeHtml(text).replace(/"/g, '&quot;');
}

// ── 角色 / 世界书 / 条目 ────────────────────────────

function renderCharacter() {
    const character = snapshotCharacter();
    const nameEl = $('#nsfw_gen_name');
    const subEl = $('#nsfw_gen_char');
    if (nameEl) nameEl.textContent = character ? character.name : '未选角色';
    if (subEl) {
        if (character) {
            subEl.textContent = [
                character.tags.join(' · '),
                character.partial ? '只读到名字' : '取材自当前角色卡',
            ].filter(Boolean).join(' · ');
            subEl.classList.remove('empty');
        } else {
            subEl.textContent = '先打开一张角色卡';
            subEl.classList.add('empty');
        }
    }
}

function renderWorldOptions() {
    const select = $('#nsfw_gen_world');
    if (!select) return;
    select.innerHTML = '';
    if (state.worldBooks.length === 0) {
        select.append(new Option('（没有找到世界书）', ''));
        return;
    }
    select.append(new Option('— 选一本世界书 —', ''));
    for (const book of [...state.worldBooks].sort((a, b) => a.label.localeCompare(b.label, 'zh'))) {
        select.append(new Option(book.label, book.id));
    }
    const saved = String(state.config.worldBook ?? '');
    select.value = state.worldBooks.some(book => book.id === saved) ? saved : '';
}

function renderEntryOptions() {
    const select = $('#nsfw_gen_entry');
    if (!select) return;
    select.innerHTML = '';
    if (state.entries.length === 0) {
        select.append(new Option('（这本世界书里没有条目）', ''));
        return;
    }
    select.append(new Option('— 选一条要改写的条目 —', ''));
    for (const entry of state.entries) {
        const preview = entry.content.replace(/\s+/g, ' ').trim().slice(0, 18);
        select.append(new Option(preview ? `${entry.label} · ${preview}…` : entry.label, String(entry.uid)));
    }
    const saved = state.entryUid === null ? '' : String(state.entryUid);
    select.value = state.entries.some(entry => String(entry.uid) === saved) ? saved : '';
}

function renderOriginal() {
    const el = $('#nsfw_gen_orig');
    if (!el) return;
    if (state.entryUid === null) {
        el.textContent = '选一条条目后，这里显示它的原文。';
        el.dataset.empty = 'true';
        return;
    }
    el.dataset.empty = 'false';
    el.textContent = state.entryContent.trim() || '（这条条目现在是空的）';
}

// ── 模块与提示词 ────────────────────────────────────

function selectedModuleIds() {
    return orderedModules(MODULES.filter(module => $(`#nsfw_gen_mod_${module.id}`)?.checked).map(module => module.id))
        .map(module => module.id);
}

function syncModuleCount() {
    const countEl = $('#nsfw_gen_mod_count');
    if (!countEl) return;
    const ids = selectedModuleIds();
    const budget = wordBudget(ids.length);
    countEl.textContent = ids.length === 0 ? '0 块' : `${ids.length} 块 · ${budget.mode} ${budget.range} 字`;
}

function refreshComposedPrompt({ force = false } = {}) {
    const textarea = $('#nsfw_gen_prompt');
    if (!textarea) return;
    const character = snapshotCharacter() ?? { name: '这个角色', description: '', personality: '', scenario: '', tags: [], partial: true };
    const ids = selectedModuleIds();
    if (ids.length === 0) {
        textarea.value = '（先勾至少一个模块）';
        updatePromptLen();
        return;
    }
    if (!force && textarea.dataset.dirty === 'true') return;
    textarea.value = buildComposedPrompt({
        character,
        modules: ids.map(id => MODULE_INDEX.get(id)),
        entryLabel: state.entryLabel,
    });
    textarea.dataset.dirty = 'false';
    if (character.partial) {
        setStatus('没读到角色卡正文，只用名字拼了提示词；打开角色卡再点「重拼提示词」', 'warn');
    }
}

function updatePromptLen() {
    const el = $('#nsfw_gen_prompt_len');
    const ta = $('#nsfw_gen_prompt');
    if (el && ta) el.textContent = `${ta.value.length} 字`;
}

function buildModuleGroups() {
    return GROUPS.map(group => {
        const modules = MODULES.filter(module => module.group === group.id);
        return `
        <div class="nsfw-field-group">
            <div class="nsfw-field-group-head mono">${group.label}</div>
            ${modules.map(module => `
                <label class="nsfw-field-row" title="${escapeAttr(module.instruction)}">
                    <input id="nsfw_gen_mod_${module.id}" type="checkbox" data-module="${module.id}">
                    <span>${module.name}</span>
                </label>`).join('')}
        </div>`;
    }).join('');
}

// ── 结果 ────────────────────────────────────────────

function renderResult() {
    const box = $('#nsfw_gen_result');
    if (box) {
        box.value = state.result;
        box.dataset.empty = state.result === '' ? 'true' : 'false';
    }
    const writeBtn = $('#nsfw_gen_append');
    if (writeBtn) writeBtn.disabled = state.busy || state.result.trim() === '';
}

function setBusy(busy, label = '') {
    state.busy = busy;
    const generate = $('#nsfw_gen_generate');
    const writeBtn = $('#nsfw_gen_append');
    if (generate) {
        generate.textContent = busy ? `取消 ${label}` : '生成';
        generate.classList.toggle('nsfw-danger', busy);
    }
    if (writeBtn) writeBtn.disabled = busy || state.result.trim() === '';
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

// ── 数据加载 ────────────────────────────────────────

async function refreshWorldBooks() {
    try {
        state.worldBooks = await listWorldBooks();
        renderWorldOptions();
        setStatus(`世界书 ${state.worldBooks.length} 本`, 'ok');
    } catch (error) {
        setStatus(`读取世界书失败：${error.message}`, 'error');
    }
}

async function loadEntries(worldId) {
    state.entries = [];
    state.entryUid = null;
    state.entryContent = '';
    state.entryLabel = '';
    state.result = '';
    renderResult();
    if (!worldId) {
        renderEntryOptions();
        renderOriginal();
        return;
    }
    setStatus('读取条目…', 'busy');
    const { data } = await getWorldBook(worldId);
    state.entries = listEntries(data);
    renderEntryOptions();
    renderOriginal();

    const saved = Number(state.config.entryUid);
    const hit = state.entries.find(entry => entry.uid === saved);
    if (hit) selectEntry(hit.uid);
    else setStatus(`这本世界书有 ${state.entries.length} 条，选一条要改写的`, 'ok');
}

function selectEntry(uid) {
    const entry = state.entries.find(item => item.uid === uid);
    if (!entry) return;
    state.entryUid = entry.uid;
    state.entryLabel = entry.label;
    state.entryContent = entry.content;
    const select = $('#nsfw_gen_entry');
    if (select) select.value = String(uid);
    renderOriginal();
    refreshComposedPrompt({ force: true });
    updatePromptLen();
}

function readForm() {
    const config = { ...state.config };
    config.baseURL = $('#nsfw_gen_base')?.value.trim() ?? config.baseURL;
    config.model = $('#nsfw_gen_model')?.value.trim() ?? config.model;
    config.temperature = Number($('#nsfw_gen_temp')?.value ?? config.temperature);
    config.maxTokens = Number($('#nsfw_gen_maxtokens')?.value ?? config.maxTokens) || 4096;
    config.headers = $('#nsfw_gen_headers')?.value ?? '';
    config.systemPrompt = $('#nsfw_gen_sysprompt')?.value ?? '';
    config.worldBook = $('#nsfw_gen_world')?.value ?? config.worldBook;
    config.entryUid = state.entryUid;
    config.modules = selectedModuleIds();
    return config;
}

// ── 生成 / 写入 ─────────────────────────────────────

async function onGenerate() {
    if (state.busy) {
        state.controller?.abort();
        return;
    }

    const character = snapshotCharacter();
    if (!character) {
        toast('warning', '先选中一张角色卡');
        return;
    }
    if (!$('#nsfw_gen_world')?.value) {
        toast('warning', '先选一本世界书');
        return;
    }
    if (state.entryUid === null) {
        toast('warning', '先选一条要改写的条目');
        return;
    }
    const ids = selectedModuleIds();
    if (ids.length === 0) {
        toast('warning', '至少勾一个模块');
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
    if (!config.model) {
        toast('warning', '接口设置里还差模型名');
        openSetup('nsfw_gen_setup');
        return;
    }

    let headerMap = {};
    try {
        headerMap = parseHeaders(config.headers);
    } catch (error) {
        setStatus(error.message, 'error');
        openSetup('nsfw_gen_setup');
        return;
    }

    const composed = $('#nsfw_gen_prompt')?.value?.trim() ?? '';
    if (composed === '') {
        toast('warning', '提示词是空的');
        return;
    }

    const messages = buildFinalMessages({
        composed,
        entryContent: state.entryContent,
        entryLabel: state.entryLabel,
        systemPrompt: config.systemPrompt,
    });

    state.controller = new AbortController();
    setBusy(true, '0s');
    setStatus(`改写中 · ${ids.length} 个模块`, 'busy');

    try {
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

        const entry = parseEntryOutput(raw);
        state.result = entry;
        renderResult();
        const grew = entry.length - state.entryContent.length;
        setStatus(`改写完成 · ${entry.length} 字（原文 ${state.entryContent.length} 字，${grew >= 0 ? '+' : ''}${grew}）`, 'ok');
        openSetup('nsfw_gen_result_box');
    } catch (error) {
        if (error?.name === 'AbortError') setStatus('已取消', 'warn');
        else if (error instanceof TypeError && /fetch/i.test(error.message)) setStatus('请求失败：接口可能不允许浏览器跨域（CORS）', 'error');
        else setStatus(error.message, 'error');
    } finally {
        setBusy(false);
        state.controller = null;
    }
}

async function onWriteEntry() {
    if (state.busy) return;
    const worldId = $('#nsfw_gen_world')?.value;
    if (!worldId) {
        toast('warning', '先选世界书');
        return;
    }
    if (state.entryUid === null) {
        toast('warning', '先选目标条目');
        return;
    }
    const content = ($('#nsfw_gen_result')?.value ?? '').trim();
    if (content === '') {
        toast('warning', '没有内容可写');
        return;
    }

    setBusy(true, '写入');
    setStatus('写入条目…', 'busy');
    try {
        await saveEntryBackup({
            world: worldId,
            uid: state.entryUid,
            label: state.entryLabel,
            content: state.entryContent,
        });
        const result = await replaceEntryContent({ worldBook: worldId, uid: state.entryUid, content });
        state.entryContent = content;
        state.result = '';
        renderResult();
        renderOriginal();
        setStatus(`已写入 · 条目从 ${result.before} 字变成 ${result.after} 字（原文已备份）`, 'ok');
        toast('success', `已改写《${state.entryLabel}》`);
    } catch (error) {
        setStatus(`写入失败：${error.message}`, 'error');
        toast('error', `写入失败：${error.message}`);
    } finally {
        setBusy(false);
    }
}

async function onRestore() {
    const worldId = $('#nsfw_gen_world')?.value;
    if (!worldId || state.entryUid === null) {
        toast('warning', '先选条目');
        return;
    }
    const backup = await loadEntryBackup({ world: worldId, uid: state.entryUid });
    if (!backup || typeof backup.content !== 'string') {
        toast('warning', '没有找到这条条目的备份');
        return;
    }
    const box = $('#nsfw_gen_result');
    if (box) {
        box.value = backup.content;
        box.dataset.empty = 'false';
    }
    const when = new Date(Number(backup.at) || Date.now()).toLocaleString();
    setStatus(`已把 ${when} 的原文填进结果框，确认无误再点写入`, 'warn');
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

// ── 面板 ────────────────────────────────────────────

function buildPanelHtml() {
    return `
    <div class="inline-drawer nsfw-a24" id="nsfw_gen_panel">
        <div class="nsfw-top mono"><span>TAURITAVERN 出品</span><span>世界书补全</span></div>

        <h1 class="nsfw-name" id="nsfw_gen_name">未选角色</h1>
        <div class="nsfw-sub"><small id="nsfw_gen_char" class="empty">先打开一张角色卡</small></div>

        <div class="nsfw-door">
            <select id="nsfw_gen_world" aria-label="目标世界书"></select>
            <button id="nsfw_gen_refresh" class="mono nsfw-tier-btn" title="刷新世界书" aria-label="刷新世界书">↻</button>
        </div>
        <div class="nsfw-door nsfw-door-entry">
            <select id="nsfw_gen_entry" aria-label="目标条目"></select>
        </div>

        <details class="nsfw-setup" id="nsfw_gen_orig_box">
            <summary>目标条目原文</summary>
            <div class="nsfw-orig" id="nsfw_gen_orig" data-empty="true">选一条条目后，这里显示它的原文。</div>
        </details>

        <details class="nsfw-setup" id="nsfw_gen_mods">
            <summary>模块 <span class="nsfw-setup-count" id="nsfw_gen_mod_count">0 块</span></summary>
            <div class="nsfw-setup-body">
                <div class="nsfw-field-actions">
                    <button id="nsfw_gen_mods_none" class="nsfw-mini mono" type="button">清空</button>
                    <button id="nsfw_gen_prompt_reset" class="nsfw-mini mono" type="button">重拼提示词</button>
                </div>
                ${buildModuleGroups()}
            </div>
        </details>

        <div class="nsfw-sec"><span>提示词（可改）</span><span id="nsfw_gen_prompt_len">0 字</span></div>
        <textarea id="nsfw_gen_prompt" class="nsfw-prompt" rows="10" spellcheck="false"></textarea>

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
                <label class="nsfw-textarea-row">系统 <textarea id="nsfw_gen_sysprompt" rows="5" placeholder="留空使用内置提示词"></textarea></label>
                <div class="nsfw-field-actions"><button id="nsfw_gen_sysprompt_default" class="nsfw-mini mono" type="button">填入内置</button></div>
            </div>
        </details>

        <div id="nsfw_gen_status" class="nsfw-status"></div>

        <details class="nsfw-setup" id="nsfw_gen_result_box">
            <summary>改写后的条目 <span class="nsfw-setup-count" id="nsfw_gen_result_len">0 字</span></summary>
            <div class="nsfw-setup-body">
                <textarea id="nsfw_gen_result" class="nsfw-prompt nsfw-result" rows="12" spellcheck="false" placeholder="生成后这里出现整篇改写结果，可以直接改"></textarea>
                <div class="nsfw-field-actions">
                    <button id="nsfw_gen_restore" class="nsfw-mini mono" type="button">取回原文备份</button>
                </div>
            </div>
        </details>

        <div class="nsfw-foot">
            <button id="nsfw_gen_clear" class="ghost mono" type="button">清空</button>
            <button id="nsfw_gen_generate" class="mono" type="button">生成</button>
            <button id="nsfw_gen_append" class="solid mono" type="button" disabled>写入</button>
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
    wrapper.innerHTML = buildPanelHtml();
    host.append(wrapper.firstElementChild);

    renderCharacter();
    renderOriginal();
    renderResult();

    if ($('#nsfw_gen_base')) $('#nsfw_gen_base').value = state.config.baseURL;
    if ($('#nsfw_gen_model')) $('#nsfw_gen_model').value = state.config.model;
    if ($('#nsfw_gen_temp')) $('#nsfw_gen_temp').value = String(state.config.temperature);
    if ($('#nsfw_gen_temp_val')) $('#nsfw_gen_temp_val').textContent = String(state.config.temperature);
    if ($('#nsfw_gen_maxtokens')) $('#nsfw_gen_maxtokens').value = String(state.config.maxTokens);
    if ($('#nsfw_gen_headers')) $('#nsfw_gen_headers').value = state.config.headers ?? '';
    if ($('#nsfw_gen_sysprompt')) $('#nsfw_gen_sysprompt').value = state.config.systemPrompt ?? '';
    if ($('#nsfw_gen_key')) $('#nsfw_gen_key').value = state.apiKey;

    const savedModules = new Set(Array.isArray(state.config.modules) ? state.config.modules : []);
    for (const module of MODULES) {
        const el = $(`#nsfw_gen_mod_${module.id}`);
        if (el) el.checked = savedModules.has(module.id);
    }
    syncModuleCount();

    $('#nsfw_gen_refresh')?.addEventListener('click', async () => {
        await refreshWorldBooks();
        const worldId = $('#nsfw_gen_world')?.value;
        if (worldId) await loadEntries(worldId);
    });
    $('#nsfw_gen_world')?.addEventListener('change', async event => {
        state.config.worldBook = event.target.value;
        await saveConfig(state.config);
        await loadEntries(event.target.value);
    });
    $('#nsfw_gen_entry')?.addEventListener('change', async event => {
        const uid = Number(event.target.value);
        if (!Number.isInteger(uid)) return;
        selectEntry(uid);
        state.config.entryUid = uid;
        await saveConfig(state.config);
    });

    for (const module of MODULES) {
        $(`#nsfw_gen_mod_${module.id}`)?.addEventListener('change', async () => {
            syncModuleCount();
            refreshComposedPrompt({ force: true });
            updatePromptLen();
            await saveConfig(readForm());
        });
    }
    $('#nsfw_gen_mods_none')?.addEventListener('click', async () => {
        for (const module of MODULES) {
            const el = $(`#nsfw_gen_mod_${module.id}`);
            if (el) el.checked = false;
        }
        syncModuleCount();
        refreshComposedPrompt({ force: true });
        updatePromptLen();
        await saveConfig(readForm());
    });
    $('#nsfw_gen_prompt_reset')?.addEventListener('click', () => {
        refreshComposedPrompt({ force: true });
        updatePromptLen();
        setStatus('已按当前勾选重拼提示词', 'ok');
    });

    // 打开模块面板或等宿主 ready 时再拼一次，防止面板比角色卡先加载
    document.getElementById('nsfw_gen_mods')?.addEventListener('toggle', () => {
        renderCharacter();
        refreshComposedPrompt({ force: true });
        updatePromptLen();
    });
    document.getElementById('nsfw_gen_orig_box')?.addEventListener('toggle', renderCharacter);

    const promptEl = $('#nsfw_gen_prompt');
    promptEl?.addEventListener('input', () => {
        promptEl.dataset.dirty = 'true';
        updatePromptLen();
    });

    const resultEl = $('#nsfw_gen_result');
    resultEl?.addEventListener('input', () => {
        const len = $('#nsfw_gen_result_len');
        if (len) len.textContent = `${resultEl.value.length} 字`;
    });

    $('#nsfw_gen_generate')?.addEventListener('click', () => void onGenerate());
    $('#nsfw_gen_append')?.addEventListener('click', () => void onWriteEntry());
    $('#nsfw_gen_restore')?.addEventListener('click', () => void onRestore());
    $('#nsfw_gen_clear')?.addEventListener('click', () => {
        state.result = '';
        renderResult();
        setStatus('', '');
    });

    $('#nsfw_gen_models')?.addEventListener('click', () => void onFetchModels());
    $('#nsfw_gen_headers_fmt')?.addEventListener('click', () => {
        const el = $('#nsfw_gen_headers');
        if (!el) return;
        try {
            const map = parseHeaders(el.value);
            el.value = JSON.stringify(map, null, 2);
            setStatus(`标头 ${Object.keys(map).length} 条，已格式化`, 'ok');
        } catch (error) {
            setStatus(error.message, 'error');
        }
    });
    $('#nsfw_gen_sysprompt_default')?.addEventListener('click', async () => {
        const el = $('#nsfw_gen_sysprompt');
        if (!el) return;
        const { DEFAULT_SYSTEM_PROMPT } = await import('./prompt.js');
        el.value = DEFAULT_SYSTEM_PROMPT;
        setStatus('已填入内置系统提示词，可直接改', 'ok');
    });
    $('#nsfw_gen_key')?.addEventListener('change', async event => {
        state.apiKey = event.target.value.trim();
        await saveApiKey(state.apiKey);
        setStatus('Key 已保存到本机', 'ok');
    });
    $('#nsfw_gen_temp')?.addEventListener('input', event => {
        const val = $('#nsfw_gen_temp_val');
        if (val) val.textContent = event.target.value;
    });

    const ctx = globalThis.SillyTavern?.getContext?.();
    if (ctx?.eventSource?.on && ctx?.eventTypes) {
        const onSwitch = () => {
            renderCharacter();
            refreshComposedPrompt({ force: true });
            updatePromptLen();
        };
        for (const name of ['CHAT_CHANGED', 'CHARACTER_EDITED', 'CHARACTER_SELECTED', 'APP_READY']) {
            const type = ctx.eventTypes[name];
            if (type) ctx.eventSource.on(type, onSwitch);
        }
    }

    await refreshWorldBooks();
    const worldId = $('#nsfw_gen_world')?.value;
    if (worldId) await loadEntries(worldId);
    refreshComposedPrompt({ force: true });
    updatePromptLen();
}
