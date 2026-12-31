/**
 * 私密自述补全 · 移动端优先温润交互界面 (v2.2)
 * - 新增「扫描全书自动分拣人物 vs 世界观其他事物」+「一键批量续写所选人物」；
 * - 去掉小条目的「向下拉继续看」浮签与卡片内多余的「更色一点/更有活人味」按钮，插件整体保持限高底部淡出 + 底部动作按钮永久固定不隐藏；
 * - 接入 src/fonts.js 防系统默认字体劫持引擎（剥离 local() + 私有族名 + 国内高速镜像竞速 + 支持直接导入手机本地 .ttf/.woff2 字体文件）。
 */

import {
    DEFAULT_CONFIG,
    DEFAULT_INTIMATE_TRIGGER_KEYS,
    DEFAULT_TIMEOUT_MINUTES,
    EXT_ID,
    FONT_PRESETS,
    REWRITE_MODES,
    WRITE_MODES,
} from './const.js';
import {
    bootAntiHijackWebFonts,
    getCustomFontName,
    importCustomFontFile,
} from './fonts.js';
import {
    canUseHostGenerator,
    chatStream,
    listModels,
    parseHeaders,
    pingEndpoint,
} from './llm.js';
import { GROUPS, MODULES, MODULE_INDEX, orderedModules } from './modules.js';
import {
    compileAstToMarkdown,
    createOpenUiStreamSession,
    extractIntimateSection,
    extractPinnedModuleStatements,
    extractStructuredBlocksFromAst,
    looksLikeOpenUiLang,
    parseOpenUiDossier,
    patchOpenUiProgram,
    synthesizeAstFromMarkdown,
    updateNodeProseInAst,
} from './openui-lore.js';
import { getNameLengthTier, renderOpenUiDossierHtml, renderSafeMarkdown } from './openui-renderer.js';
import {
    DEFAULT_SYSTEM_PROMPT,
    buildComposedPrompt,
    buildDirectorRefineMessages,
    buildFinalMessages,
    buildHygienePolishMessages,
    buildModulePatchMessages,
    buildSandboxSimMessages,
    buildStyleRestyleMessages,
    buildWholeBookScanMessages,
    parseCustomPartNames,
    parseEntryOutput,
    parseWholeBookScanOutput,
    resolveTargetSubject,
    snapshotCharacter,
} from './prompt.js';
import {
    BUILTIN_PROSE_STYLES,
    BUILTIN_PROSE_STYLE_INDEX,
    PROSE_STYLE_GROUPS,
    PROSE_STYLE_MODES,
    SENSORY_FOCUS_TAGS,
    SENSORY_TAG_INDEX,
    extractStylesFromAirpPresetJson,
    resolveActiveProseStyle,
} from './prose-styles.js';
import {
    auditProseHygiene,
    renderDiffViewHtml,
    renderHygieneStripHtml,
} from './auditor.js';
import {
    buildStandaloneCharacterWorldBookData,
    getWorldBook,
    listEntries,
    listWorldBooks,
    replaceEntryContent,
    saveStandaloneCharacterWorldBook,
    smartWriteEntry,
    upsertCompanionIntimateEntry,
} from './worldbook.js';
import {
    loadApiKey,
    loadConfig,
    loadEntryBackups,
    loadEntryVersions,
    loadProfileSecrets,
    pushEntryVersion,
    saveApiKey,
    saveConfig,
    saveEntryBackup,
    saveProfileSecret,
} from './store.js';
import { PANEL_CSS } from './styles.js';

const STYLE_ID = 'nsfw-gen-inline-style';
const STUDIO_ID = 'nsfw_gen_studio_dialog';
const TENDENCY_DIALOG_ID = 'nsfw_tendency_dialog';
const CUSTOM_FONT_INPUT_ID = 'nsfw_custom_font_file_input';
const AIRP_PRESET_INPUT_ID = 'nsfw_airp_preset_file_input';

const SIM_ACTIONS = [
    '从背后贴近，温热鼻息拂过她的后颈与耳廓，手指轻轻拢住手腕',
    '握住她的脚踝放到膝上，指腹顺着足弓与脚趾慢慢摩挲试探',
    '在亲密半途故意停下动作盯着她的眼睛，逼她自己开口说想要',
    '事后替她拢好凌乱衣领，指尖故意碰了碰锁骨上刚留下的红痕',
];

const state = {
    config: { ...DEFAULT_CONFIG },
    apiKey: '',
    profileSecrets: {},
    worldBooks: [],
    entries: [],
    /** 全书扫描面板开关与覆盖状态 */
    scanOpen: false,
    scanBusy: false,
    scanSource: 'local', // 'local' | 'ai'
    manualCharOverrides: new Map(), // uid -> boolean (true=人物, false=世界观)
    batchSelectedUids: new Set(),
    batchProgress: new Map(), // uid -> { state: 'pending'|'running'|'done'|'error', text: string }
    batchModePending: false, // 倾向弹窗确认后是走单人还是批量
    entryUid: null,
    entryContent: '',
    entryBaseText: '',
    existingContinuation: '',
    entryLabel: '',
    entryKeys: [],
    entryConstant: false,
    promptDirty: false,
    composedPromptText: '',
    result: '',
    openuiCode: '',
    ast: null,
    versions: [],
    activeVersionId: '',
    backups: [],
    activeTab: 'cards',
    mobileView: 'setup',
    simInput: SIM_ACTIONS[0],
    simOutput: '',
    simBusy: false,
    busy: false,
    statusText: '',
    statusTone: '',
    controller: null,
    startedAt: 0,
    ticker: null,
    rafPending: false,
    wakeLock: null,
};

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));

function toast(kind, message) {
    const fn = globalThis.toastr?.[kind];
    if (typeof fn === 'function') fn(message);
    else console.log(`[${EXT_ID}:${kind}] ${message}`);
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

function getBoxTextTier(text) {
    const len = Array.from(String(text ?? '').trim()).length;
    if (len <= 11) return 'short';
    if (len <= 18) return 'mid';
    if (len <= 26) return 'long';
    return 'xlong';
}

/** 确保扩展样式表始终排在 head 末尾，压过酒馆主题后续动态注入的全局字体覆盖 */
function ensureStyles() {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
        style = document.createElement('style');
        style.id = STYLE_ID;
    }
    style.textContent = PANEL_CSS;
    document.head.append(style);
    void bootAntiHijackWebFonts();
}

function sanitizeLoadedConfig(raw) {
    const cfg = { ...DEFAULT_CONFIG, ...(raw && typeof raw === 'object' ? raw : {}) };
    const validModules = Array.isArray(cfg.modules)
        ? cfg.modules.filter(id => MODULE_INDEX.has(id))
        : [];
    cfg.modules = validModules.length > 0 ? validModules : [...DEFAULT_CONFIG.modules];

    cfg.pinnedModules = Array.isArray(cfg.pinnedModules)
        ? cfg.pinnedModules.filter(id => MODULE_INDEX.has(id))
        : [];

    if (!REWRITE_MODES.some(m => m.id === cfg.rewriteMode)) {
        cfg.rewriteMode = 'auto';
    }
    if (!PROSE_STYLE_MODES.some(m => m.id === cfg.proseStyleMode)) {
        cfg.proseStyleMode = 'universal';
    }
    cfg.importedStyles = Array.isArray(cfg.importedStyles)
        ? cfg.importedStyles.filter(s => s && typeof s.id === 'string' && typeof s.label === 'string' && typeof s.prompt === 'string').slice(0, 120)
        : [];
    const hasStyleId = BUILTIN_PROSE_STYLE_INDEX.has(cfg.proseStyleId)
        || cfg.importedStyles.some(s => s.id === cfg.proseStyleId);
    if (!hasStyleId) {
        cfg.proseStyleId = 'modern_daily';
    }
    cfg.customProseStyle = String(cfg.customProseStyle ?? '');
    cfg.sensoryTags = Array.isArray(cfg.sensoryTags)
        ? cfg.sensoryTags.filter(id => SENSORY_TAG_INDEX.has(id))
        : [];

    if (!WRITE_MODES.some(m => m.id === cfg.writeMode)) {
        cfg.writeMode = 'smart_entry';
    }
    if (!['darkroom', 'manuscript'].includes(cfg.theme)) {
        cfg.theme = 'darkroom';
    }
    if (!FONT_PRESETS.some(f => f.id === cfg.fontPreset)) {
        cfg.fontPreset = 'wenkai';
    }
    const mins = Number(cfg.timeoutMinutes);
    cfg.timeoutMinutes = Number.isFinite(mins) && mins >= 1 ? Math.min(120, Math.round(mins)) : DEFAULT_TIMEOUT_MINUTES;
    cfg.tendency = String(cfg.tendency ?? '');
    cfg.customParts = String(cfg.customParts ?? '');
    return cfg;
}

async function acquireWakeLock() {
    try {
        if (navigator.wakeLock?.request && !state.wakeLock) {
            state.wakeLock = await navigator.wakeLock.request('screen');
            state.wakeLock.addEventListener('release', () => {
                state.wakeLock = null;
            });
        }
    } catch {
        // ignore
    }
}

async function releaseWakeLock() {
    try {
        if (state.wakeLock) {
            await state.wakeLock.release();
            state.wakeLock = null;
        }
    } catch {
        state.wakeLock = null;
    }
}

function getTimeoutMs() {
    const mins = Math.max(1, Math.min(120, Number(state.config.timeoutMinutes) || DEFAULT_TIMEOUT_MINUTES));
    return mins * 60 * 1000;
}

function currentSubject() {
    return resolveTargetSubject({
        entryLabel: state.entryLabel,
        entryKeys: state.entryKeys,
        entryBaseText: state.entryBaseText || state.entryContent,
        activeCard: snapshotCharacter(),
        linkActiveCard: Boolean(state.config.linkActiveCard),
        rewriteMode: state.config.rewriteMode || 'auto',
    });
}

function currentStyleConfig() {
    return {
        proseStyleMode: state.config.proseStyleMode || 'universal',
        proseStyleId: state.config.proseStyleId || 'modern_daily',
        customProseStyle: state.config.customProseStyle || '',
        importedStyles: state.config.importedStyles || [],
    };
}

function currentResolvedStyle(subject = null) {
    const sub = subject ?? currentSubject();
    return resolveActiveProseStyle({
        ...currentStyleConfig(),
        entryText: sub.combinedCanon || state.entryBaseText || state.entryContent || '',
        entryLabel: sub.entryLabel || sub.name || '',
    });
}

function selectedModuleObjects() {
    return orderedModules(state.config.modules || []);
}

function setStatus(text, tone = '') {
    state.statusText = text;
    state.statusTone = tone;
    for (const el of $$('[data-role="status-bar"]')) {
        el.textContent = text;
        el.dataset.tone = tone;
        el.hidden = !text;
    }
    scheduleFadeRefresh();
}

function applyTheme(theme) {
    const next = theme === 'manuscript' ? 'manuscript' : 'darkroom';
    state.config.theme = next;
    for (const root of [$('#nsfw_gen_panel'), document.getElementById(STUDIO_ID), document.getElementById(TENDENCY_DIALOG_ID)]) {
        if (root) root.dataset.nsfwTheme = next;
    }
    for (const btn of $$('[data-action="toggle-theme"]')) {
        btn.textContent = next === 'darkroom' ? '信笺' : '绯夜';
        btn.title = next === 'darkroom' ? '切换为暖白信笺浅色主题' : '切换为绯夜暗色主题';
    }
}

function refreshFontSelectOptions() {
    const customName = getCustomFontName();
    const html = FONT_PRESETS.map(f => {
        const label = f.id === 'custom' && customName
            ? `字体：${customName}`
            : `字体：${f.label}`;
        return `<option value="${f.id}">${escapeHtml(label)}</option>`;
    }).join('');
    for (const sel of $$('[data-bind="fontPreset"]')) {
        sel.innerHTML = html;
        sel.value = state.config.fontPreset || 'wenkai';
    }
    for (const btn of $$('[data-action="pick-local-font"]')) {
        btn.hidden = state.config.fontPreset !== 'custom';
    }
}

function applyFontPreset(presetId) {
    const hit = FONT_PRESETS.find(f => f.id === presetId) ?? FONT_PRESETS[0];
    state.config.fontPreset = hit.id;
    for (const root of [$('#nsfw_gen_panel'), document.getElementById(STUDIO_ID), document.getElementById(TENDENCY_DIALOG_ID)]) {
        if (root) root.dataset.nsfwFont = hit.id;
    }
    refreshFontSelectOptions();
    scheduleFadeRefresh();
}

async function persistConfig() {
    await saveConfig(state.config);
}

/** 更新主滚动容器边缘的柔和淡出遮罩（没有任何浮动小标签干扰阅读） */
function updateSingleFadeScroller(scroller) {
    if (!scroller) return;
    const { scrollTop, scrollHeight, clientHeight } = scroller;
    const overflow = scrollHeight - clientHeight > 8;
    const hasMoreTop = overflow && scrollTop > 6;
    const hasMoreBottom = overflow && (scrollTop + clientHeight < scrollHeight - 8);

    scroller.classList.toggle('has-more-top', hasMoreTop);
    scroller.classList.toggle('has-more-bottom', hasMoreBottom);
}

let fadeRafId = 0;
function scheduleFadeRefresh() {
    if (fadeRafId) return;
    fadeRafId = requestAnimationFrame(() => {
        fadeRafId = 0;
        for (const scroller of $$('.nsfw-fade-scroller')) {
            if (!scroller.dataset.fadeBound) {
                scroller.dataset.fadeBound = '1';
                scroller.addEventListener('scroll', () => updateSingleFadeScroller(scroller), { passive: true });
            }
            updateSingleFadeScroller(scroller);
        }
    });
}

function buildFontSelectHtml() {
    const opts = FONT_PRESETS.map(f => `<option value="${f.id}">字体：${escapeHtml(f.label)}</option>`).join('');
    return `
    <div class="nsfw-font-bar">
        <select class="nsfw-font-select" data-bind="fontPreset" aria-label="选择字体风格">${opts}</select>
        <button type="button" class="nsfw-chip-btn" data-action="pick-local-font" title="从手机导入 .ttf / .woff2 字体文件" hidden>选字体文件</button>
    </div>`;
}

function buildBodyPartsPickerHtml() {
    return GROUPS.map(group => {
        const mods = MODULES.filter(m => m.group === group.id);
        const pills = mods.map(m => `
            <button type="button" class="nsfw-part-pill" data-part-toggle="${m.id}" title="${escapeAttr(m.name)}">
                <span class="nsfw-pill-dot"></span>
                <span>${escapeHtml(m.short)}</span>
            </button>
        `).join('');
        return `
        <div class="nsfw-part-group" data-group-id="${group.id}">
            <div class="nsfw-group-head">
                <span class="nsfw-group-title">${escapeHtml(group.label)}</span>
                <button type="button" class="nsfw-text-btn" data-group-toggle="${group.id}">整组</button>
            </div>
            <div class="nsfw-pill-wrap">${pills}</div>
        </div>`;
    }).join('');
}

/** 获取应用手动修正后的全书分拣结果 */
function getEffectiveClassifiedEntries() {
    return state.entries.map(entry => {
        const override = state.manualCharOverrides.has(entry.uid)
            ? state.manualCharOverrides.get(entry.uid)
            : entry.isCharacter;
        return {
            ...entry,
            effectiveIsChar: Boolean(override),
        };
    });
}

/** 渲染全书扫描分拣面板（自动区分人物 vs 世界观其他事物 + 一键批量续写） */
function renderBookScanPanel() {
    const panels = $$('[data-role="book-scan-panel"]');
    if (panels.length === 0) return;

    for (const panel of panels) {
        panel.hidden = !state.scanOpen;
    }
    if (!state.scanOpen) return;

    const all = getEffectiveClassifiedEntries();
    const chars = all.filter(e => e.effectiveIsChar);
    const worlds = all.filter(e => !e.effectiveIsChar);
    const pickedCount = chars.filter(e => state.batchSelectedUids.has(e.uid)).length;
    const scanBadge = state.scanBusy
        ? 'AI 正在复核全书条目…'
        : state.scanSource === 'ai'
            ? 'AI + 特征双重识别完成'
            : '全书特征分拣完成';

    const charRows = chars.length === 0
        ? '<div class="nsfw-help-note">未扫描出人物条目（可在下方被排除条目中手动点「归为人物」）。</div>'
        : chars.map(entry => {
            const checked = state.batchSelectedUids.has(entry.uid);
            const tier = getBoxTextTier(entry.label);
            const modeTag = entry.isFirstPersonMd ? '已是自述→续写' : '非自述→整篇复写';
            const prog = state.batchProgress.get(entry.uid);
            const progHtml = prog
                ? `<span class="nsfw-scan-prog" data-prog-state="${escapeAttr(prog.state)}">${escapeHtml(prog.text)}</span>`
                : `<span class="nsfw-scan-tag">${escapeHtml(modeTag)}</span>`;

            return `
            <div class="nsfw-scan-row ${checked ? 'is-checked' : ''}">
                <label class="nsfw-scan-check-wrap">
                    <input type="checkbox" data-scan-check="${entry.uid}" ${checked ? 'checked' : ''} ${state.busy ? 'disabled' : ''} />
                    <span class="nsfw-scan-name" data-name-tier="${tier}">${escapeHtml(entry.label)}</span>
                </label>
                <div class="nsfw-scan-meta">
                    ${progHtml}
                    <button type="button" class="nsfw-text-btn" data-scan-flip="${entry.uid}" data-to-char="0" title="将此条目移至世界观/其他事物" ${state.busy ? 'disabled' : ''}>排除</button>
                </div>
            </div>`;
        }).join('');

    const worldRows = worlds.map(entry => {
        const tier = getBoxTextTier(entry.label);
        return `
        <div class="nsfw-scan-row is-world">
            <span class="nsfw-scan-name" data-name-tier="${tier}">${escapeHtml(entry.label)}</span>
            <div class="nsfw-scan-meta">
                <span class="nsfw-scan-world-tag">${escapeHtml(entry.scanTag || '世界观/事物')}</span>
                <button type="button" class="nsfw-text-btn" data-scan-flip="${entry.uid}" data-to-char="1" ${state.busy ? 'disabled' : ''}>归为人物</button>
            </div>
        </div>`;
    }).join('');

    const batchBtnLabel = state.busy
        ? '正在批量续写人物…'
        : pickedCount > 0
            ? `一键续写/复写所选 ${pickedCount} 位人物`
            : '请勾选要续写的人物';

    const html = `
    <div class="nsfw-scan-head">
        <div class="nsfw-scan-summary">
            <strong>识出 ${chars.length} 位人物</strong>
            <span class="nsfw-help-note">· 已排除 ${worlds.length} 项世界观/事物（${escapeHtml(scanBadge)}）</span>
        </div>
        <div class="nsfw-head-actions">
            <button type="button" class="nsfw-text-btn" data-action="scan-pick-unwritten" ${state.busy ? 'disabled' : ''}>只选未补全</button>
            <button type="button" class="nsfw-text-btn" data-action="scan-pick-all" ${state.busy ? 'disabled' : ''}>全选</button>
            <button type="button" class="nsfw-text-btn" data-action="close-scan">收起</button>
        </div>
    </div>

    <div class="nsfw-scan-list">
        ${charRows}
    </div>

    ${worlds.length > 0 ? `
    <details class="nsfw-sub-details">
        <summary>查看已自动排除的 ${worlds.length} 项世界观 / 规则 / 其他事物</summary>
        <div class="nsfw-scan-list" style="margin-top:8px">
            ${worldRows}
        </div>
    </details>` : ''}

    <div class="nsfw-scan-actions">
        <button
            type="button"
            class="nsfw-btn nsfw-btn-primary nsfw-generate-btn"
            data-action="batch-generate-chars"
            data-name-tier="${getBoxTextTier(batchBtnLabel)}"
            ${state.busy || pickedCount === 0 ? 'disabled' : ''}
        >${escapeHtml(batchBtnLabel)}</button>
    </div>`;

    for (const panel of panels) {
        panel.innerHTML = html;
    }
    scheduleFadeRefresh();
}

function buildProseStyleSelectOptionsHtml() {
    const imported = Array.isArray(state.config.importedStyles) ? state.config.importedStyles : [];
    const allStyles = [...BUILTIN_PROSE_STYLES, ...imported];

    return PROSE_STYLE_GROUPS.map(grp => {
        const items = allStyles.filter(s => s.group === grp.id);
        if (items.length === 0) return '';
        const opts = items.map(s => {
            const tagTail = s.tag ? ` · ${s.tag}` : '';
            return `<option value="${escapeAttr(s.id)}">${escapeHtml(s.label)}${escapeHtml(tagTail)}</option>`;
        }).join('');
        return `<optgroup label="${escapeAttr(grp.label)}">${opts}</optgroup>`;
    }).filter(Boolean).join('');
}

function buildProseStyleCardHtml() {
    const modeButtons = PROSE_STYLE_MODES.map(m => `
        <button
            type="button"
            role="radio"
            class="nsfw-style-mode-btn"
            data-style-mode="${m.id}"
            aria-checked="${m.id === 'universal'}"
        >${escapeHtml(m.label)}</button>
    `).join('');

    return `
    <!-- 第二步：整体写作文风（默认通用现代白话 / 让模型自选 / 选择其他含专属古风区与 AIRP 预设导入） -->
    <section class="nsfw-step-card">
        <div class="nsfw-step-head">
            <span class="nsfw-step-num">2</span>
            <span class="nsfw-step-title">整体写作文风</span>
            <div class="nsfw-head-actions">
                <button type="button" class="nsfw-text-btn" data-action="restyle-current-draft" data-role="quick-restyle-btn" title="保留已有部位与事实，直接按当前文风改写整篇" hidden>按此文风改写当前稿</button>
            </div>
        </div>

        <div class="nsfw-style-mode-bar" role="radiogroup" aria-label="文风选择模式">
            ${modeButtons}
        </div>

        <div class="nsfw-help-note nsfw-style-mode-desc" data-role="style-mode-desc">
            现代自然白话 · 自动校准时代用词，100% 杜绝无脑古风串味
        </div>

        <div class="nsfw-style-picker-box" data-role="style-picker-box" hidden>
            <div class="nsfw-field-row">
                <span class="nsfw-field-label">选文风</span>
                <div class="nsfw-adaptive-select-wrap">
                    <div class="nsfw-adaptive-select-display">
                        <span class="nsfw-adaptive-select-text" data-role="style-display-text" data-name-tier="short">现代都市生活流</span>
                        <span class="nsfw-select-caret" aria-hidden="true">▾</span>
                    </div>
                    <select class="nsfw-native-select-overlay" data-bind="proseStyleId" aria-label="选择具体文风">
                        ${buildProseStyleSelectOptionsHtml()}
                    </select>
                </div>
            </div>

            <div class="nsfw-style-preset-bar">
                <button type="button" class="nsfw-chip-btn is-blush" data-action="import-airp-preset" title="选择任意酒馆 OpenAI 预设 .json（如 TRANS-AM / 双人成行 / 咩咩等），自动提取里面的文风条目">
                    导入酒馆预设文风 (.json)
                </button>
                <button type="button" class="nsfw-text-btn" data-action="clear-imported-styles" data-role="clear-imported-styles-btn" hidden>
                    清空已导入
                </button>
            </div>

            <div class="nsfw-custom-style-wrap" data-role="custom-style-wrap" hidden>
                <textarea
                    class="nsfw-textarea"
                    rows="3"
                    data-bind="customProseStyle"
                    placeholder="手写你想要的作家/文风要求，或直接粘贴任意酒馆 AIRP 预设里的文风段落…"
                ></textarea>
            </div>
        </div>
    </section>`;
}

function buildSensoryTagsHtml() {
    const chips = SENSORY_FOCUS_TAGS.map(t => `
        <button type="button" class="nsfw-sensory-pill" data-sensory-toggle="${t.id}" aria-pressed="false">
            ${escapeHtml(t.label)}
        </button>
    `).join('');
    return `
    <div class="nsfw-sensory-block">
        <span class="nsfw-sensory-label">AIRP 细节加料（可多选）：</span>
        <div class="nsfw-sensory-wrap">${chips}</div>
    </div>`;
}

function buildSetupStepsHtml(scope) {
    const rewriteOpts = REWRITE_MODES.map(m => `<option value="${m.id}">${escapeHtml(m.label)}</option>`).join('');
    const writeOpts = WRITE_MODES.map(m => `<option value="${m.id}">${escapeHtml(m.label)}</option>`).join('');

    return `
    <!-- 第一步：选人物 或 扫描全书人物一键续写 -->
    <section class="nsfw-step-card">
        <div class="nsfw-step-head">
            <span class="nsfw-step-num">1</span>
            <span class="nsfw-step-title">选择世界书角色</span>
            <div class="nsfw-head-actions">
                <button type="button" class="nsfw-chip-btn is-blush" data-action="scan-whole-book" title="自动分辨全书里哪些是人物、哪些是世界观设定，并支持一键批量续写">扫描全书人物</button>
                <button type="button" class="nsfw-text-btn" data-action="refresh-worlds" title="重新读取世界书列表">刷新</button>
            </div>
        </div>

        <div class="nsfw-select-stack">
            <div class="nsfw-field-row">
                <span class="nsfw-field-label">世界书</span>
                <div class="nsfw-adaptive-select-wrap">
                    <div class="nsfw-adaptive-select-display">
                        <span class="nsfw-adaptive-select-text" data-role="world-display-text" data-name-tier="short">正在读取世界书…</span>
                        <span class="nsfw-select-caret" aria-hidden="true">▾</span>
                    </div>
                    <select class="nsfw-native-select-overlay" data-bind="worldBook" aria-label="选择世界书">
                        <option value="">正在读取世界书…</option>
                    </select>
                </div>
            </div>

            <div class="nsfw-field-row">
                <span class="nsfw-field-label">角色</span>
                <div class="nsfw-adaptive-select-wrap">
                    <div class="nsfw-adaptive-select-display">
                        <span class="nsfw-adaptive-select-text" data-role="entry-display-text" data-name-tier="short">请先选择世界书</span>
                        <span class="nsfw-select-caret" aria-hidden="true">▾</span>
                    </div>
                    <select class="nsfw-native-select-overlay" data-bind="entryUid" aria-label="选择人物条目">
                        <option value="">请先选择世界书</option>
                    </select>
                </div>
            </div>
        </div>

        <!-- 全书人物 vs 世界观智能分拣与一键续写面板 -->
        <div class="nsfw-scan-box" data-role="book-scan-panel" hidden></div>

        <div class="nsfw-format-box" data-role="format-hint-box">
            <div class="nsfw-format-main">
                <span class="nsfw-format-dot" data-role="format-dot"></span>
                <span class="nsfw-format-text" data-role="format-text">选择角色条目后，自动判断是否需要复写为第一人称 MD 自述</span>
            </div>
            <div class="nsfw-format-sub">
                <select class="nsfw-mini-select" data-bind="rewriteMode" aria-label="复写或续写模式">${rewriteOpts}</select>
                <button type="button" class="nsfw-text-btn" data-action="toggle-original-preview">查看原文</button>
            </div>
        </div>

        <div class="nsfw-original-wrap" data-role="original-preview" hidden>
            <div class="nsfw-original-box">
                <pre class="nsfw-original-pre" data-role="original-text">（尚未选择条目）</pre>
            </div>
        </div>
    </section>

    ${buildProseStyleCardHtml()}

    <!-- 第三步：本次倾向与感官特写 -->
    <section class="nsfw-step-card">
        <div class="nsfw-step-head">
            <span class="nsfw-step-num">3</span>
            <span class="nsfw-step-title">本次倾向</span>
            <button type="button" class="nsfw-text-btn" data-action="clear-tendency">清空</button>
        </div>
        <textarea
            class="nsfw-textarea nsfw-tendency-ta"
            data-bind="tendency"
            rows="2"
            placeholder="写下这次想看的个人特点、反差或性癖（例如：平时对自己身材有点自卑总爱遮着，嘴上保守害羞，其实底下特别敏感易湿……）"
        ></textarea>
        ${buildSensoryTagsHtml()}
    </section>

    <!-- 第四步：细腻身体部位 -->
    <section class="nsfw-step-card">
        <div class="nsfw-step-head">
            <span class="nsfw-step-num">4</span>
            <span class="nsfw-step-title">要写的身体部位</span>
            <div class="nsfw-head-actions">
                <span class="nsfw-count-tag" data-role="part-count">已选 5 处</span>
                <button type="button" class="nsfw-text-btn" data-action="parts-all">全选</button>
                <button type="button" class="nsfw-text-btn" data-action="parts-clear">清空</button>
            </div>
        </div>

        <div class="nsfw-parts-container">
            ${buildBodyPartsPickerHtml()}
        </div>

        <div class="nsfw-custom-part-row">
            <input
                type="text"
                class="nsfw-input"
                data-bind="customParts"
                placeholder="+ 补充其他具体部位（如：足弓、丝袜勒痕、腰窝… 顿号分隔）"
                aria-label="自由补充其他身体部位"
            />
        </div>
    </section>

    <!-- 折叠高级项：落盘目标、接口配置与提示词微调 -->
    <details class="nsfw-adv-details" data-scope="${scope}">
        <summary class="nsfw-adv-summary">
            <span>接口、写入方式与提示词微调</span>
            <span class="nsfw-adv-hint" data-role="api-summary-hint">超时 30 分钟</span>
        </summary>
        <div class="nsfw-adv-body">
            <label class="nsfw-stack-field">
                <span class="nsfw-field-label">写入世界书方式</span>
                <select class="nsfw-select" data-bind="writeMode">${writeOpts}</select>
                <span class="nsfw-help-note" data-role="write-mode-desc"></span>
            </label>

            <label class="nsfw-stack-field" data-role="companion-keys-wrap" hidden>
                <span class="nsfw-field-label">绿灯子条目触发词（逗号分隔）</span>
                <input type="text" class="nsfw-input" data-bind="companionKeys" placeholder="亲吻, 喘息, 脖颈, 锁骨, 足…" />
            </label>

            <label class="nsfw-check-line">
                <input type="checkbox" data-bind="linkActiveCard" />
                <span>若当前打开了同名角色卡，自动参考角色卡人设</span>
            </label>

            <div class="nsfw-divider"></div>

            <label class="nsfw-check-line">
                <input type="checkbox" data-bind="useHostApi" />
                <span>直接借用酒馆当前聊天主接口（免填密钥）</span>
            </label>

            <div class="nsfw-api-fields" data-role="custom-api-fields">
                <div class="nsfw-profile-bar">
                    <select class="nsfw-select" data-bind="activeProfileId" aria-label="已保存接口槽位">
                        <option value="">默认接口配置</option>
                    </select>
                    <button type="button" class="nsfw-chip-btn" data-action="save-profile">存槽位</button>
                    <button type="button" class="nsfw-chip-btn" data-action="delete-profile">删</button>
                </div>

                <label class="nsfw-stack-field">
                    <span class="nsfw-field-label">接口地址 (Base URL)</span>
                    <input type="url" class="nsfw-input" data-bind="baseURL" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="https://api.openai.com/v1" />
                </label>

                <label class="nsfw-stack-field">
                    <span class="nsfw-field-label">接口密钥 (API Key)</span>
                    <input type="password" class="nsfw-input" data-bind="apiKey" autocomplete="off" placeholder="sk-..." />
                </label>

                <div class="nsfw-stack-field">
                    <span class="nsfw-field-label">模型名称</span>
                    <div class="nsfw-inline-row">
                        <input type="text" class="nsfw-input" data-bind="model" list="nsfw_model_datalist" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="填写或拉取模型 ID" />
                        <button type="button" class="nsfw-chip-btn" data-action="fetch-models">拉取</button>
                        <button type="button" class="nsfw-chip-btn" data-action="ping-api">测速</button>
                    </div>
                </div>

                <div class="nsfw-two-col">
                    <label class="nsfw-stack-field">
                        <span class="nsfw-field-label">温度 (Temperature)</span>
                        <input type="number" class="nsfw-input" data-bind="temperature" min="0" max="2" step="0.05" />
                    </label>
                    <label class="nsfw-stack-field">
                        <span class="nsfw-field-label">超时断联（分钟）</span>
                        <input type="number" class="nsfw-input" data-bind="timeoutMinutes" min="1" max="120" step="1" />
                    </label>
                </div>

                <label class="nsfw-stack-field">
                    <span class="nsfw-field-label">最大输出 Tokens</span>
                    <input type="number" class="nsfw-input" data-bind="maxTokens" min="512" max="32768" step="256" />
                </label>
            </div>

            <div class="nsfw-divider"></div>

            <details class="nsfw-sub-details">
                <summary>查看 / 手动微调本次组合提示词</summary>
                <div class="nsfw-sub-body">
                    <div class="nsfw-between-row">
                        <span class="nsfw-help-note">改动后本次生成以你改过的为准</span>
                        <button type="button" class="nsfw-text-btn" data-action="reset-composed-prompt">恢复自动拼装</button>
                    </div>
                    <textarea class="nsfw-textarea" rows="6" data-bind="composedPrompt"></textarea>
                </div>
            </details>

            <details class="nsfw-sub-details">
                <summary>底层文风与主观活人感系统提示词</summary>
                <div class="nsfw-sub-body">
                    <div class="nsfw-between-row">
                        <span class="nsfw-help-note">控制主观自评特点、去古风校准与满格色气规范（留空即用内置 AIRP 规范）</span>
                        <button type="button" class="nsfw-text-btn" data-action="fill-default-sys">填入默认模板</button>
                    </div>
                    <textarea class="nsfw-textarea" rows="6" data-bind="systemPrompt" placeholder="留空默认启用内置 AIRP 时代用词校准 + 主观自评滤镜 + 满格色气规范"></textarea>
                </div>
            </details>
        </div>
    </details>`;
}

function buildMoreMenuHtml() {
    return `
    <details class="nsfw-more-menu">
        <summary class="nsfw-btn nsfw-btn-ghost nsfw-more-trigger" aria-label="更多操作">更多</summary>
        <div class="nsfw-more-popover">
            <button type="button" class="nsfw-menu-item" data-action="copy-markdown">复制 Markdown 全文</button>
            <button type="button" class="nsfw-menu-item" data-action="restyle-current-draft">按当前所选文风改写整篇</button>
            <button type="button" class="nsfw-menu-item" data-action="change-tendency-regenerate">换个倾向重新写</button>
            <button type="button" class="nsfw-menu-item" data-action="save-standalone-now">另存为单独角色世界书</button>
            <button type="button" class="nsfw-menu-item" data-action="export-standalone-json">导出单独角色书 (.json)</button>
            <button type="button" class="nsfw-menu-item" data-action="restore-pristine-backup" data-role="restore-btn" hidden>恢复写入前原文备份</button>
            <button type="button" class="nsfw-menu-item is-danger" data-action="clear-draft">清空当前草稿</button>
        </div>
    </details>`;
}

function buildResultStageHtml(scope) {
    const simChips = SIM_ACTIONS.map(act => `
        <button type="button" class="nsfw-sim-chip" data-action="pick-sim-preset" data-sim-text="${escapeAttr(act)}">${escapeHtml(act)}</button>
    `).join('');
    const isStudio = scope === 'studio';

    return `
    <div class="nsfw-result-shell" data-result-scope="${scope}">
        <div class="nsfw-view-bar">
            <div class="nsfw-seg-tabs" role="tablist" aria-label="文稿视图切换">
                <button type="button" role="tab" class="nsfw-seg-tab is-active" data-tab-target="cards" aria-selected="true">分卡阅读</button>
                <button type="button" role="tab" class="nsfw-seg-tab" data-tab-target="markdown" aria-selected="false">MD 全文</button>
                <button type="button" role="tab" class="nsfw-seg-tab" data-tab-target="diff" aria-selected="false">原文对比</button>
                <button type="button" role="tab" class="nsfw-seg-tab" data-tab-target="sim" aria-selected="false">试戏</button>
            </div>
            <select class="nsfw-mini-select" data-role="version-select" aria-label="历史版本切换" hidden></select>
        </div>

        <div class="nsfw-stage-panels-wrap">
            <div class="nsfw-stage-panels ${isStudio ? 'nsfw-fade-scroller' : ''}" ${isStudio ? 'data-fade-scroller="studio-main"' : ''}>
                <div role="tabpanel" class="nsfw-tabpanel" data-panel="cards">
                    <div class="nsfw-cards-viewport" data-role="cards-canvas"></div>
                </div>

                <div role="tabpanel" class="nsfw-tabpanel" data-panel="markdown" hidden>
                    <div class="nsfw-md-box">
                        <div class="nsfw-between-row">
                            <span class="nsfw-help-note">可直接手动增删字句，写入世界书时以此处全文为准</span>
                            <span class="nsfw-help-note" data-role="md-char-count">0 字</span>
                        </div>
                        <textarea class="nsfw-textarea nsfw-md-editor" data-role="markdown-editor" rows="12" placeholder="生成后的第一人称 Markdown 自述会显示在这里…"></textarea>
                    </div>
                </div>

                <div role="tabpanel" class="nsfw-tabpanel" data-panel="diff" hidden>
                    <div class="nsfw-diff-viewport" data-role="diff-canvas"></div>
                </div>

                <div role="tabpanel" class="nsfw-tabpanel" data-panel="sim" hidden>
                    <div class="nsfw-sim-box">
                        <p class="nsfw-help-note">输入一句挑逗或触碰动作，测试这段第一人称自述在实战对手戏里够不够有性格、够不够色：</p>
                        <div class="nsfw-sim-presets">${simChips}</div>
                        <div class="nsfw-inline-row">
                            <input type="text" class="nsfw-input" data-role="sim-input" value="${escapeAttr(SIM_ACTIONS[0])}" placeholder="输入你对她的动作或话语…" />
                            <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-btn-compact" data-action="run-sim">试演一段</button>
                        </div>
                        <div class="nsfw-sim-output" data-role="sim-output">点击「试演一段」即可看到角色即时反应。</div>
                    </div>
                </div>
            </div>
        </div>

        <!-- 一句话返修栏 -->
        <div class="nsfw-refine-bar" data-role="refine-bar">
            <input
                type="text"
                class="nsfw-input"
                data-role="director-input"
                placeholder="哪儿想微调？写一句让它改（如：语气再自卑害羞一点）"
            />
            <button type="button" class="nsfw-chip-btn is-blush" data-action="director-send">微调</button>
        </div>

        ${isStudio ? `
        <div class="nsfw-write-bar">
            <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-write-main" data-action="write-worldbook" disabled>
                写入当前角色条目
            </button>
            ${buildMoreMenuHtml()}
        </div>` : ''}
    </div>`;
}

function buildInlinePanelHtml() {
    return `
    <div id="nsfw_gen_panel" class="inline-drawer nsfw-root" data-nsfw-theme="darkroom" data-nsfw-font="wenkai">
        <datalist id="nsfw_model_datalist"></datalist>
        <input type="file" id="${CUSTOM_FONT_INPUT_ID}" accept=".ttf,.otf,.woff,.woff2,.ttc" hidden />
        <input type="file" id="${AIRP_PRESET_INPUT_ID}" accept=".json,application/json" hidden />
        <div class="inline-drawer-toggle inline-drawer-header nsfw-drawer-header">
            <b>私密自述补全</b>
            <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
        </div>
        <div class="inline-drawer-content nsfw-drawer-body">
            <div class="nsfw-plugin-frame">
                <div class="nsfw-top-strip">
                    ${buildFontSelectHtml()}
                    <div class="nsfw-top-btns">
                        <button type="button" class="nsfw-chip-btn" data-action="toggle-theme">信笺</button>
                        <button type="button" id="nsfw_open_studio_btn" class="nsfw-chip-btn is-blush" data-action="open-studio">全屏</button>
                    </div>
                </div>

                <div class="nsfw-drawer-scroll-shell">
                    <div class="nsfw-drawer-scroll nsfw-fade-scroller" data-fade-scroller="inline-drawer">
                        ${buildSetupStepsHtml('inline')}

                        <div class="nsfw-inline-result-wrap" data-role="inline-result-wrap" hidden>
                            ${buildResultStageHtml('inline')}
                        </div>
                    </div>
                </div>

                <!-- 底部常驻动作坞：主按钮永远固定在底框内，绝不被长文隐藏 -->
                <div class="nsfw-sticky-dock">
                    <div class="nsfw-status" data-role="status-bar" hidden></div>
                    <div class="nsfw-dock-row">
                        <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-generate-btn" data-role="inline-gen-btn" data-action="generate-click">
                            开始写她的自述
                        </button>
                        <button type="button" class="nsfw-btn nsfw-btn-danger" data-action="stop-stream" hidden>
                            停止
                        </button>
                    </div>
                    <div class="nsfw-dock-row" data-role="inline-write-dock" hidden>
                        <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-write-main" data-action="write-worldbook" disabled>
                            写入当前角色条目
                        </button>
                        ${buildMoreMenuHtml()}
                    </div>
                </div>
            </div>
        </div>
    </div>`;
}

function buildStudioDialogHtml() {
    return `
    <dialog id="${STUDIO_ID}" class="nsfw-studio-dialog nsfw-root" data-nsfw-theme="darkroom" data-nsfw-font="wenkai" data-mobile-view="setup" aria-label="角色私密自述工作台">
        <div class="nsfw-studio-frame">
            <header class="nsfw-studio-header">
                <div class="nsfw-studio-left-nav">
                    <button type="button" class="nsfw-nav-back" data-action="mobile-to-setup" hidden>‹ 改部位</button>
                    <span class="nsfw-studio-brand" data-role="studio-title" data-name-tier="short">私密自述工作台</span>
                </div>
                <div class="nsfw-studio-right-nav">
                    <button type="button" class="nsfw-chip-btn nsfw-mobile-only" data-action="mobile-to-result" data-role="mobile-to-result-btn" hidden>看文稿 ›</button>
                    ${buildFontSelectHtml()}
                    <button type="button" class="nsfw-chip-btn" data-action="toggle-theme">信笺</button>
                    <button type="button" class="nsfw-close-btn" data-action="close-studio" aria-label="关闭工作台">✕</button>
                </div>
            </header>

            <div class="nsfw-studio-grid">
                <aside class="nsfw-studio-sidebar">
                    <div class="nsfw-sidebar-scroll-shell">
                        <div class="nsfw-sidebar-scroll nsfw-fade-scroller" data-fade-scroller="studio-sidebar">
                            ${buildSetupStepsHtml('studio')}
                        </div>
                    </div>
                    <div class="nsfw-sidebar-footer">
                        <div class="nsfw-status" data-role="status-bar" hidden></div>
                        <div class="nsfw-generate-row">
                            <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-generate-btn" data-action="generate-click">
                                开始写她的自述
                            </button>
                            <button type="button" class="nsfw-btn nsfw-btn-danger" data-action="stop-stream" hidden>
                                停止
                            </button>
                        </div>
                    </div>
                </aside>

                <main class="nsfw-studio-main">
                    <div class="nsfw-status nsfw-mobile-only" data-role="status-bar" hidden></div>
                    ${buildResultStageHtml('studio')}
                </main>
            </div>
        </div>
    </dialog>`;
}

function buildTendencyDialogHtml() {
    return `
    <dialog id="${TENDENCY_DIALOG_ID}" class="nsfw-tendency-dialog nsfw-root" data-nsfw-theme="darkroom" data-nsfw-font="wenkai" aria-label="输入本次倾向">
        <form method="dialog" class="nsfw-tendency-sheet" id="nsfw_tendency_form">
            <div class="nsfw-sheet-head">
                <h3 class="nsfw-sheet-title">先定一下这次的倾向？</h3>
                <button type="button" class="nsfw-close-btn" data-action="cancel-tendency-modal" aria-label="关闭">✕</button>
            </div>
            <p class="nsfw-sheet-desc" id="nsfw_tendency_modal_sub">
                写一两句你这次想看的性格态度、反差或性癖（也可直接跳过，完全顺着角色原本的自卑/保守/放浪脾气发挥）。
            </p>
            <textarea
                id="nsfw_tendency_modal_ta"
                class="nsfw-textarea"
                rows="3"
                placeholder="例如：平时对自己身材有点自卑总爱遮着，嘴上保守害羞，其实夜里做春梦或自己偷偷试探时后颈和足心极其敏感易湿……"
            ></textarea>
            <div class="nsfw-sheet-actions">
                <button type="button" class="nsfw-btn nsfw-btn-ghost" data-action="skip-tendency-generate">不设限，按角色原性格写</button>
                <button type="submit" class="nsfw-btn nsfw-btn-primary" data-action="confirm-tendency-generate">按这个倾向开始写</button>
            </div>
        </form>
    </dialog>`;
}

function syncAdaptiveSelectDisplays() {
    const wbSelect = $('[data-bind="worldBook"]');
    const wbText = wbSelect?.selectedOptions?.[0]?.textContent?.trim() || '请选择世界书…';
    const wbTier = getBoxTextTier(wbText);
    for (const el of $$('[data-role="world-display-text"]')) {
        el.textContent = wbText;
        el.dataset.nameTier = wbTier;
    }

    const entrySelect = $('[data-bind="entryUid"]');
    const entryText = entrySelect?.selectedOptions?.[0]?.textContent?.trim() || '请先选择世界书';
    const entryTier = getBoxTextTier(entryText);
    for (const el of $$('[data-role="entry-display-text"]')) {
        el.textContent = entryText;
        el.dataset.nameTier = entryTier;
    }

    const styleSelect = $('[data-bind="proseStyleId"]');
    const styleText = styleSelect?.selectedOptions?.[0]?.textContent?.trim() || '现代都市生活流';
    const styleTier = getBoxTextTier(styleText);
    for (const el of $$('[data-role="style-display-text"]')) {
        el.textContent = styleText;
        el.dataset.nameTier = styleTier;
    }
}

function refreshProseStyleSelectOptions() {
    const html = buildProseStyleSelectOptionsHtml();
    const val = state.config.proseStyleId || 'modern_daily';
    for (const sel of $$('[data-bind="proseStyleId"]')) {
        sel.innerHTML = html;
        sel.value = val;
    }
}

function renderProseStyleControls() {
    const cfg = state.config;
    const mode = cfg.proseStyleMode || 'universal';
    const styleInfo = currentResolvedStyle();
    const importedCount = Array.isArray(cfg.importedStyles) ? cfg.importedStyles.length : 0;

    for (const btn of $$('[data-style-mode]')) {
        const active = btn.dataset.styleMode === mode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-checked', String(active));
    }

    for (const box of $$('[data-role="style-picker-box"]')) {
        box.hidden = mode !== 'pick';
    }

    for (const wrap of $$('[data-role="custom-style-wrap"]')) {
        wrap.hidden = mode !== 'pick' || cfg.proseStyleId !== 'custom';
    }

    for (const clrBtn of $$('[data-role="clear-imported-styles-btn"]')) {
        clrBtn.hidden = importedCount === 0;
        if (importedCount > 0) {
            clrBtn.textContent = `清空已导入 (${importedCount})`;
        }
    }

    let descText = '';
    if (mode === 'universal') {
        descText = '默认最通用现代自然白话 · 自动校准时代器物用词，100% 杜绝无脑古风串味（古风角色可切到「选择其他 → 中式古风」或「让模型自选」）';
    } else if (mode === 'auto') {
        descText = `当前条目识别背景：「${styleInfo.era.label}」→ 模型将自动择优匹配（推荐方向：${styleInfo.era.recommendedStyle}）`;
    } else {
        const allStyles = [...BUILTIN_PROSE_STYLES, ...(cfg.importedStyles || [])];
        const hit = allStyles.find(s => s.id === cfg.proseStyleId) || BUILTIN_PROSE_STYLES[0];
        descText = hit.desc || '按所选专属文风控制整体句式、节奏与感官侧重';
    }

    for (const descEl of $$('[data-role="style-mode-desc"]')) {
        descEl.textContent = descText;
    }

    const hasResult = state.result.trim() !== '';
    for (const restyleBtn of $$('[data-role="quick-restyle-btn"]')) {
        restyleBtn.hidden = !hasResult || state.busy;
    }
}

function renderSensoryTagPills() {
    const picked = new Set(state.config.sensoryTags || []);
    for (const pill of $$('[data-sensory-toggle]')) {
        const on = picked.has(pill.dataset.sensoryToggle);
        pill.classList.toggle('is-selected', on);
        pill.setAttribute('aria-pressed', String(on));
    }
}

function syncFormControls() {
    const cfg = state.config;
    for (const el of $$('[data-bind="worldBook"]')) {
        if (el.value !== String(cfg.worldBook ?? '')) el.value = String(cfg.worldBook ?? '');
    }
    for (const el of $$('[data-bind="entryUid"]')) {
        const val = state.entryUid !== null && state.entryUid !== undefined ? String(state.entryUid) : '';
        if (el.value !== val) el.value = val;
    }
    refreshFontSelectOptions();
    refreshProseStyleSelectOptions();
    for (const el of $$('[data-bind="rewriteMode"]')) {
        el.value = cfg.rewriteMode || 'auto';
    }
    for (const el of $$('[data-bind="customProseStyle"]')) {
        if (document.activeElement !== el) el.value = cfg.customProseStyle ?? '';
    }
    for (const el of $$('[data-bind="tendency"]')) {
        if (document.activeElement !== el) el.value = cfg.tendency ?? '';
    }
    for (const el of $$('[data-bind="customParts"]')) {
        if (document.activeElement !== el) el.value = cfg.customParts ?? '';
    }
    for (const el of $$('[data-bind="writeMode"]')) {
        el.value = cfg.writeMode || 'smart_entry';
    }
    for (const el of $$('[data-bind="companionKeys"]')) {
        if (document.activeElement !== el) el.value = cfg.companionKeys ?? '';
    }
    for (const el of $$('[data-bind="linkActiveCard"]')) {
        el.checked = Boolean(cfg.linkActiveCard);
    }
    for (const el of $$('[data-bind="useHostApi"]')) {
        el.checked = Boolean(cfg.useHostApi);
    }
    for (const el of $$('[data-bind="baseURL"]')) {
        if (document.activeElement !== el) el.value = cfg.baseURL ?? '';
    }
    for (const el of $$('[data-bind="apiKey"]')) {
        if (document.activeElement !== el) el.value = state.apiKey ?? '';
    }
    for (const el of $$('[data-bind="model"]')) {
        if (document.activeElement !== el) el.value = cfg.model ?? '';
    }
    for (const el of $$('[data-bind="temperature"]')) {
        if (document.activeElement !== el) el.value = String(cfg.temperature ?? 0.9);
    }
    for (const el of $$('[data-bind="timeoutMinutes"]')) {
        if (document.activeElement !== el) el.value = String(cfg.timeoutMinutes ?? DEFAULT_TIMEOUT_MINUTES);
    }
    for (const el of $$('[data-bind="maxTokens"]')) {
        if (document.activeElement !== el) el.value = String(cfg.maxTokens ?? 4096);
    }
    for (const el of $$('[data-bind="systemPrompt"]')) {
        if (document.activeElement !== el) el.value = cfg.systemPrompt ?? '';
    }
    for (const el of $$('[data-bind="composedPrompt"]')) {
        if (document.activeElement !== el) el.value = state.composedPromptText;
    }

    const modeMeta = WRITE_MODES.find(m => m.id === cfg.writeMode) ?? WRITE_MODES[0];
    for (const el of $$('[data-role="write-mode-desc"]')) {
        el.textContent = modeMeta.desc;
    }
    for (const wrap of $$('[data-role="companion-keys-wrap"]')) {
        wrap.hidden = cfg.writeMode !== 'companion';
    }
    for (const box of $$('[data-role="custom-api-fields"]')) {
        box.hidden = Boolean(cfg.useHostApi);
    }
    for (const hint of $$('[data-role="api-summary-hint"]')) {
        const apiName = cfg.useHostApi ? '酒馆主接口' : (cfg.model || '独立接口');
        hint.textContent = `${apiName} · 超时 ${cfg.timeoutMinutes || DEFAULT_TIMEOUT_MINUTES} 分钟`;
    }

    syncAdaptiveSelectDisplays();
    renderProseStyleControls();
    renderSensoryTagPills();
    renderProfilesSelect();
    renderBodyPartPills();
    renderBookScanPanel();
    renderSubjectAndButtons();
    scheduleFadeRefresh();
}

function renderProfilesSelect() {
    const profiles = Array.isArray(state.config.profiles) ? state.config.profiles : [];
    const html = [
        '<option value="">默认接口槽位</option>',
        ...profiles.map(p => `<option value="${escapeAttr(p.id)}">${escapeHtml(p.name)}</option>`),
    ].join('');
    for (const sel of $$('[data-bind="activeProfileId"]')) {
        sel.innerHTML = html;
        sel.value = state.config.activeProfileId || '';
    }
}

function renderBodyPartPills() {
    const picked = new Set(state.config.modules || []);
    const customList = parseCustomPartNames(state.config.customParts);
    for (const pill of $$('[data-part-toggle]')) {
        const on = picked.has(pill.dataset.partToggle);
        pill.classList.toggle('is-selected', on);
        pill.setAttribute('aria-pressed', String(on));
    }
    const total = picked.size + customList.length;
    for (const badge of $$('[data-role="part-count"]')) {
        badge.textContent = total > 0 ? `已选 ${total} 处` : '未选部位';
    }
}

function renderSubjectAndButtons() {
    const hasEntry = state.entryUid !== null && state.entryUid !== undefined;
    const subject = currentSubject();
    const isRewrite = subject.effectiveAction === 'rewrite';
    const hasResult = state.result.trim() !== '';

    const studioTitle = hasEntry ? `${subject.name} · 私密自述` : '私密自述工作台';
    const titleTier = getNameLengthTier(studioTitle);
    for (const titleEl of $$('[data-role="studio-title"]')) {
        titleEl.textContent = studioTitle;
        titleEl.dataset.nameTier = titleTier;
    }

    for (const dot of $$('[data-role="format-dot"]')) {
        dot.dataset.mode = !hasEntry ? 'idle' : (isRewrite ? 'rewrite' : 'continue');
    }

    for (const txt of $$('[data-role="format-text"]')) {
        if (!hasEntry) {
            txt.textContent = '请先在上方选定一个世界书人物条目';
        } else if (isRewrite) {
            txt.textContent = subject.isAlreadyFirstPersonMd
                ? '已设为强制全篇复写 → 将吸收原文整篇重写为带鲜明个人脾气的「我」自述'
                : '原文还不是第一人称 MD → 将借鉴原文全部事实，整篇复写为「我」的自述';
        } else {
            txt.textContent = subject.isAlreadyFirstPersonMd
                ? '原文已是第一人称 MD 自述 → 保留原文不动，顺着「我」续写所选身体部位'
                : '已设为仅末尾续写 → 保留原文不动，在末尾追加第一人称 MD 身体部位';
        }
    }

    for (const pre of $$('[data-role="original-text"]')) {
        pre.textContent = state.entryContent.trim() || '（该条目暂无正文）';
    }

    const genLabel = !hasEntry
        ? '先选一个角色条目'
        : isRewrite
            ? `开始复写「${subject.name}」的自述`
            : `顺着「${subject.name}」续写所选部位`;
    const genTier = getBoxTextTier(state.busy ? '正在落笔…' : genLabel);

    for (const btn of $$('[data-action="generate-click"]')) {
        btn.disabled = state.busy || !hasEntry;
        btn.textContent = state.busy ? '正在落笔…' : genLabel;
        btn.dataset.nameTier = genTier;
        if (btn.dataset.role === 'inline-gen-btn') {
            btn.classList.toggle('nsfw-btn-ghost', hasResult && !state.busy);
            btn.classList.toggle('nsfw-btn-primary', !hasResult || state.busy);
        }
    }
    for (const stopBtn of $$('[data-action="stop-stream"]')) {
        stopBtn.hidden = !state.busy;
    }

    let writeLabel = '写入当前角色条目';
    if (state.config.writeMode === 'standalone_book') {
        writeLabel = `生成「${subject.name}」单独角色世界书`;
    } else if (state.config.writeMode === 'companion') {
        writeLabel = `存入「${subject.name} · 私密自述」绿灯条目`;
    } else if (hasEntry) {
        writeLabel = isRewrite
            ? `写入「${subject.name}」（更新为第一人称自述）`
            : `续写进「${subject.name}」原条目`;
    }
    const writeTier = getBoxTextTier(writeLabel);

    for (const wBtn of $$('[data-action="write-worldbook"]')) {
        wBtn.disabled = state.busy || !hasResult || (!hasEntry && state.config.writeMode !== 'standalone_book');
        wBtn.textContent = writeLabel;
        wBtn.dataset.nameTier = writeTier;
    }

    for (const dockRow of $$('[data-role="inline-write-dock"]')) {
        dockRow.hidden = !hasResult;
    }

    for (const wrap of $$('[data-role="inline-result-wrap"]')) {
        wrap.hidden = !state.busy && !hasResult;
    }

    const studio = document.getElementById(STUDIO_ID);
    if (studio) {
        studio.dataset.mobileView = state.mobileView;
    }
    for (const backBtn of $$('[data-action="mobile-to-setup"]')) {
        backBtn.hidden = state.mobileView !== 'result';
    }
    for (const goResBtn of $$('[data-role="mobile-to-result-btn"]')) {
        goResBtn.hidden = state.mobileView === 'result' || (!hasResult && !state.busy);
    }

    for (const rBtn of $$('[data-role="restore-btn"]')) {
        rBtn.hidden = state.backups.length === 0;
    }

    renderProseStyleControls();
    syncAdaptiveSelectDisplays();
    scheduleFadeRefresh();
}

function refreshComposedPrompt({ force = false } = {}) {
    if (state.promptDirty && !force) return;
    const subject = currentSubject();
    const modules = selectedModuleObjects();
    const customParts = parseCustomPartNames(state.config.customParts);
    state.composedPromptText = buildComposedPrompt({
        subject,
        modules,
        customParts,
        tendency: state.config.tendency || '',
        pinnedIds: state.config.pinnedModules || [],
        styleConfig: currentStyleConfig(),
        sensoryTags: state.config.sensoryTags || [],
    });
    if (force) state.promptDirty = false;
    for (const ta of $$('[data-bind="composedPrompt"]')) {
        if (document.activeElement !== ta) ta.value = state.composedPromptText;
    }
}

function renderWorldOptions() {
    const html = state.worldBooks.length === 0
        ? '<option value="">未找到世界书</option>'
        : [
            '<option value="">请选择世界书…</option>',
            ...state.worldBooks.map(wb => `<option value="${escapeAttr(wb.id)}">${escapeHtml(wb.label)}</option>`),
        ].join('');

    for (const sel of $$('[data-bind="worldBook"]')) {
        sel.innerHTML = html;
        sel.value = state.config.worldBook || '';
    }
    syncAdaptiveSelectDisplays();
}

function renderEntryOptions() {
    if (state.entries.length === 0) {
        const emptyHtml = '<option value="">该世界书暂无条目</option>';
        for (const sel of $$('[data-bind="entryUid"]')) sel.innerHTML = emptyHtml;
        syncAdaptiveSelectDisplays();
        return;
    }

    const classified = getEffectiveClassifiedEntries();
    const charEntries = classified.filter(e => e.effectiveIsChar);
    const otherEntries = classified.filter(e => !e.effectiveIsChar);

    const formatOption = entry => {
        const tag = entry.isFirstPersonMd ? ' · 已是自述' : '';
        const tail = entry.hasContinuation ? ' · 含私密篇' : '';
        const prefix = entry.effectiveIsChar ? '✦ ' : '';
        const worldHint = !entry.effectiveIsChar && entry.scanTag ? ` [${entry.scanTag}]` : '';
        return `<option value="${entry.uid}">${prefix}${escapeHtml(entry.label)}${worldHint}${tag}${tail}</option>`;
    };

    const groups = [];
    if (charEntries.length > 0 && otherEntries.length > 0) {
        groups.push(`<optgroup label="人物角色（共 ${charEntries.length} 位）">${charEntries.map(formatOption).join('')}</optgroup>`);
        groups.push(`<optgroup label="世界观与其他事物（共 ${otherEntries.length} 项）">${otherEntries.map(formatOption).join('')}</optgroup>`);
    } else {
        groups.push(classified.map(formatOption).join(''));
    }

    const html = groups.join('');
    const val = state.entryUid !== null && state.entryUid !== undefined ? String(state.entryUid) : '';
    for (const sel of $$('[data-bind="entryUid"]')) {
        sel.innerHTML = html;
        sel.value = val;
    }
    syncAdaptiveSelectDisplays();
}

function renderVersionSelect() {
    const hasVersions = state.versions.length > 0;
    const html = [...state.versions]
        .reverse()
        .map(v => `<option value="${escapeAttr(v.id)}">${escapeHtml(v.tag)} · ${escapeHtml(v.note)}</option>`)
        .join('');

    for (const sel of $$('[data-role="version-select"]')) {
        sel.hidden = !hasVersions;
        if (hasVersions) {
            sel.innerHTML = html;
            sel.value = state.activeVersionId || state.versions[state.versions.length - 1].id;
        }
    }
}

function renderAllViews() {
    const subject = currentSubject();
    const isRewrite = subject.effectiveAction === 'rewrite';
    const styleInfo = currentResolvedStyle(subject);
    const hygieneAudit = state.result.trim() && !state.busy
        ? auditProseHygiene(state.result, {
            allowArchaic: styleInfo.allowArchaic,
            hasExplicitPartner: subject.hasExplicitPartner,
            entryBaseText: state.entryBaseText,
        })
        : null;
    const hygieneHtml = hygieneAudit ? renderHygieneStripHtml(hygieneAudit, { interactive: !state.busy }) : '';

    const astToRender = state.ast ?? (state.result.trim() ? synthesizeAstFromMarkdown(state.result, { name: subject.name }) : null);
    const cardsHtml = renderOpenUiDossierHtml(astToRender, {
        pinnedModules: state.config.pinnedModules || [],
        isStreaming: state.busy,
        interactive: !state.busy,
        effectiveAction: subject.effectiveAction,
        styleBadge: styleInfo.badgeLabel,
        hygieneHtml,
    });
    for (const box of $$('[data-role="cards-canvas"]')) {
        box.innerHTML = cardsHtml;
    }

    for (const ta of $$('[data-role="markdown-editor"]')) {
        if (document.activeElement !== ta) {
            ta.value = state.result;
        }
    }
    for (const cnt of $$('[data-role="md-char-count"]')) {
        cnt.textContent = `${state.result.length} 字`;
    }

    const diffHtml = renderDiffViewHtml({
        baseText: state.entryBaseText,
        beforeText: isRewrite ? state.entryContent : state.existingContinuation,
        afterText: state.result,
        isRewrite,
    });
    for (const box of $$('[data-role="diff-canvas"]')) {
        box.innerHTML = diffHtml;
    }

    for (const simBox of $$('[data-role="sim-output"]')) {
        if (state.simOutput.trim()) {
            simBox.innerHTML = renderSafeMarkdown(state.simOutput);
        } else {
            simBox.innerHTML = '<span class="oui-muted">选一句上方的试探动作或自己写一句，点「试演一段」看看她的反应。</span>';
        }
    }

    renderVersionSelect();
    renderProseStyleControls();
    renderBookScanPanel();
    renderSubjectAndButtons();
    scheduleFadeRefresh();
}

function switchTab(tabId) {
    state.activeTab = tabId;
    for (const tab of $$('[data-tab-target]')) {
        const active = tab.dataset.tabTarget === tabId;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
    }
    for (const panel of $$('.nsfw-tabpanel[data-panel]')) {
        panel.hidden = panel.dataset.panel !== tabId;
    }
    scheduleFadeRefresh();
}

function setMobileView(view) {
    state.mobileView = view === 'result' ? 'result' : 'setup';
    renderSubjectAndButtons();
}

async function refreshWorldBooks() {
    try {
        state.worldBooks = await listWorldBooks();
        renderWorldOptions();
    } catch (error) {
        setStatus(`读取世界书列表失败：${error.message}`, 'error');
    }
}

async function loadEntries(worldBookName, { preserveDraft = false, resetScan = true } = {}) {
    if (!worldBookName) {
        state.entries = [];
        state.entryUid = null;
        state.entryContent = '';
        state.entryBaseText = '';
        state.existingContinuation = '';
        state.entryLabel = '';
        state.entryKeys = [];
        renderEntryOptions();
        syncFormControls();
        return;
    }

    try {
        const { data } = await getWorldBook(worldBookName);
        state.entries = listEntries(data);
        if (resetScan) {
            state.manualCharOverrides.clear();
            state.batchProgress.clear();
            state.scanSource = 'local';
            state.batchSelectedUids = new Set(
                state.entries.filter(e => e.isCharacter && !e.disable).map(e => e.uid),
            );
        }

        const savedUid = Number(state.config.entryUid);
        const hit = state.entries.find(e => e.uid === savedUid)
            ?? state.entries.find(e => e.isCharacter)
            ?? state.entries[0]
            ?? null;
        state.entryUid = hit ? hit.uid : null;
        renderEntryOptions();
        await selectEntry(hit ? hit.uid : null, { preserveDraft, isUserSwitch: false });
    } catch (error) {
        setStatus(`读取世界书《${worldBookName}》失败：${error.message}`, 'error');
    }
}

async function selectEntry(uid, { preserveDraft = false, isUserSwitch = false } = {}) {
    const numUid = uid !== null && uid !== undefined && uid !== '' ? Number(uid) : null;
    const entry = numUid !== null ? state.entries.find(e => e.uid === numUid) : null;

    const prevUid = state.entryUid;
    state.entryUid = entry ? entry.uid : null;
    state.config.entryUid = state.entryUid;

    if (entry) {
        state.entryContent = entry.content;
        state.entryBaseText = entry.baseText;
        state.existingContinuation = entry.existingContinuation || '';
        state.entryLabel = entry.label;
        state.entryKeys = entry.keys;
        state.entryConstant = entry.constant;

        if (isUserSwitch && prevUid !== null && prevUid !== entry.uid) {
            state.config.tendency = '';
        }

        state.backups = await loadEntryBackups({ world: state.config.worldBook, uid: entry.uid });
        state.versions = await loadEntryVersions({ world: state.config.worldBook, uid: entry.uid });

        if (!preserveDraft) {
            if (state.versions.length > 0) {
                const latest = state.versions[state.versions.length - 1];
                state.activeVersionId = latest.id;
                state.result = latest.markdown || '';
                state.openuiCode = latest.openuiCode || '';
                state.ast = state.openuiCode && looksLikeOpenUiLang(state.openuiCode)
                    ? parseOpenUiDossier(state.openuiCode).root
                    : synthesizeAstFromMarkdown(state.result, { name: entry.label });
            } else {
                state.activeVersionId = '';
                state.result = '';
                state.openuiCode = '';
                state.ast = null;
            }
            state.simOutput = '';
        }
    } else {
        state.entryContent = '';
        state.entryBaseText = '';
        state.existingContinuation = '';
        state.entryLabel = '';
        state.entryKeys = [];
        state.entryConstant = false;
        state.backups = [];
        state.versions = [];
        if (!preserveDraft) {
            state.result = '';
            state.openuiCode = '';
            state.ast = null;
        }
    }

    await persistConfig();
    refreshComposedPrompt({ force: true });
    syncFormControls();
    renderAllViews();
}

/**
 * 扫描全书：立刻呈现本地多特征分拣结果（0 延迟），若接口可用则并发发起 AI 语义复核，精准剔除世界观/地点/规则/系统条目
 */
async function onScanWholeBook() {
    if (!state.config.worldBook || state.entries.length === 0) {
        toast('warning', '请先选择一本有条目的世界书');
        return;
    }

    state.scanOpen = true;
    state.batchProgress.clear();
    // 默认勾选所有识别为人物的条目
    const initialChars = getEffectiveClassifiedEntries().filter(e => e.effectiveIsChar && !e.disable);
    state.batchSelectedUids = new Set(initialChars.map(e => e.uid));
    renderBookScanPanel();

    // 检查是否已配置可用接口进行 AI 深度语义复核
    let apiReady = false;
    try {
        validateApiReady();
        apiReady = true;
    } catch {
        apiReady = false;
    }

    if (!apiReady || state.scanBusy || state.busy) {
        setStatus(`已完成全书特征扫描：识出 ${initialChars.length} 位人物，排除 ${state.entries.length - initialChars.length} 项世界观/事物`, 'ok');
        return;
    }

    state.scanBusy = true;
    renderBookScanPanel();
    setStatus('正在用 AI 扫描复核全书条目（区分人物角色 vs 世界观其他事物）…', 'busy');

    try {
        const messages = buildWholeBookScanMessages(state.entries);
        const raw = await chatStream({
            baseURL: state.config.baseURL,
            apiKey: state.apiKey,
            model: state.config.model,
            messages,
            temperature: 0.1,
            maxTokens: 1800,
            extraHeaders: parseHeaders(state.config.headers),
            useHostApi: Boolean(state.config.useHostApi),
            timeoutMs: getTimeoutMs(),
        });

        state.entries = parseWholeBookScanOutput(raw, state.entries);
        state.scanSource = 'ai';
        const refinedChars = getEffectiveClassifiedEntries().filter(e => e.effectiveIsChar && !e.disable);
        state.batchSelectedUids = new Set(refinedChars.map(e => e.uid));
        renderEntryOptions();
        renderBookScanPanel();
        setStatus(`全书扫描完成：识出 ${refinedChars.length} 位人物，已自动排除 ${state.entries.length - refinedChars.length} 项世界观/其他事物`, 'ok');
    } catch (err) {
        console.warn('[nsfw-lore-gen] AI 全书扫描回退本地识别', err);
        setStatus(`全书扫描完成（本地模式）：识出 ${initialChars.length} 位人物`, 'ok');
    } finally {
        state.scanBusy = false;
        renderBookScanPanel();
    }
}

function startElapsedTicker(labelPrefix = '正在落笔') {
    stopElapsedTicker();
    state.startedAt = Date.now();
    state.ticker = setInterval(() => {
        if (!state.busy) return;
        const sec = Math.floor((Date.now() - state.startedAt) / 1000);
        const minPart = sec >= 60 ? `${Math.floor(sec / 60)}分${sec % 60}秒` : `${sec}秒`;
        setStatus(`${labelPrefix}… 已写 ${state.result.length} 字（${minPart} · 30分钟长连保护中）`, 'busy');
    }, 1000);
}

function stopElapsedTicker() {
    if (state.ticker) {
        clearInterval(state.ticker);
        state.ticker = null;
    }
}

function validateApiReady() {
    if (state.config.useHostApi) {
        if (!canUseHostGenerator()) {
            throw new Error('当前环境未检测到酒馆内置生成接口，请取消勾选「借用酒馆当前聊天主接口」并填写独立接口地址与密钥');
        }
        return;
    }
    const base = String(state.config.baseURL ?? '').trim();
    if (!base) throw new Error('请先在「接口、写入方式与提示词微调」里填写接口地址 (Base URL)');
    const isMock = base.startsWith('mock://') && typeof globalThis.__NSFW_LORE_MOCK_STREAM__ === 'function';
    if (!isMock && !String(state.config.model ?? '').trim()) {
        throw new Error('请先填写或拉取模型名称 (Model)');
    }
}

function validatePartsSelected() {
    const modules = selectedModuleObjects();
    const customParts = parseCustomPartNames(state.config.customParts);
    if (modules.length === 0 && customParts.length === 0) {
        toast('warning', '请至少点选一个身体部位，或在下方补充自定义部位');
        setStatus('请至少选择一个要描写的身体部位', 'warn');
        return false;
    }
    return true;
}

function onGenerateButtonClick({ forceAskTendency = false, isBatch = false } = {}) {
    if (state.busy) return;
    if (!isBatch && (state.entryUid === null || state.entryUid === undefined)) {
        toast('warning', '请先选定一个角色条目');
        setStatus('请先在第一步选定一个角色条目', 'warn');
        return;
    }
    if (!validatePartsSelected()) return;

    state.batchModePending = isBatch;

    if (forceAskTendency || state.config.tendency.trim() === '') {
        openTendencyModal({ isBatch });
        return;
    }

    if (isBatch) {
        void runBatchGeneration();
    } else {
        void runGeneration();
    }
}

function openTendencyModal({ isBatch = false } = {}) {
    const dlg = document.getElementById(TENDENCY_DIALOG_ID);
    if (!dlg) {
        if (isBatch) void runBatchGeneration();
        else void runGeneration();
        return;
    }
    const sub = document.getElementById('nsfw_tendency_modal_sub');
    if (sub) {
        if (isBatch) {
            const count = getEffectiveClassifiedEntries().filter(e => e.effectiveIsChar && state.batchSelectedUids.has(e.uid)).length;
            sub.textContent = `准备一键续写/复写选中的 ${count} 位人物——可以写一句统一的倾向基调，或直接点「不设限」让每位角色完全按各自原本的自卑/保守/傲娇/放浪性格去写：`;
        } else {
            const subject = currentSubject();
            sub.textContent = `准备写「${subject.name}」——先写一两句你这次想要的反差、性癖或性格侧重吧（也可直接跳过，完全顺着她原本的性格特点发挥）：`;
        }
    }
    const ta = document.getElementById('nsfw_tendency_modal_ta');
    if (ta) {
        ta.value = state.config.tendency ?? '';
    }
    if (!dlg.open) {
        dlg.showModal();
    }
    setTimeout(() => ta?.focus(), 30);
}

/** 为指定角色生成第一人称 MD 自述的核心流函数（供单人与全书批量一键续写共用） */
async function generateForCurrentSelectedEntry({ signal, stepPrefix = '' } = {}) {
    const subject = currentSubject();
    const isRewrite = subject.effectiveAction === 'rewrite';
    const styleInfo = currentResolvedStyle(subject);
    const pinnedStatements = extractPinnedModuleStatements(state.ast, state.config.pinnedModules || []);

    refreshComposedPrompt({ force: true });

    const messages = buildFinalMessages({
        composed: state.composedPromptText,
        entryBaseText: state.entryBaseText,
        entryLabel: state.entryLabel || subject.name,
        effectiveAction: subject.effectiveAction,
        systemPrompt: state.config.systemPrompt,
        protocol: state.config.protocol || 'openui',
        pinnedStatements,
        styleInfo,
    });

    state.result = '';
    state.openuiCode = '';
    state.ast = null;

    const actionWord = `${stepPrefix}${isRewrite ? `正在以「${styleInfo.badgeLabel}」复写「${subject.name}」` : `正在以「${styleInfo.badgeLabel}」续写「${subject.name}」`}`;
    setStatus(`${actionWord}…`, 'busy');
    startElapsedTicker(actionWord);

    const streamSession = createOpenUiStreamSession();

    const scheduleRender = () => {
        if (state.rafPending) return;
        state.rafPending = true;
        requestAnimationFrame(() => {
            state.rafPending = false;
            renderAllViews();
        });
    };

    const rawOut = await chatStream({
        baseURL: state.config.baseURL,
        apiKey: state.apiKey,
        model: state.config.model,
        messages,
        temperature: Number(state.config.temperature) || 0.92,
        maxTokens: Number(state.config.maxTokens) || 4096,
        extraHeaders: parseHeaders(state.config.headers),
        useHostApi: Boolean(state.config.useHostApi),
        timeoutMs: getTimeoutMs(),
        signal,
        onStatus: msg => setStatus(`${stepPrefix}${msg}`, 'warn'),
        onChunk: ({ text, isThinking }) => {
            if (isThinking && !text.trim()) {
                setStatus(`${stepPrefix}正在揣摩「${subject.name}」的自我评价与文风语感…`, 'busy');
                return;
            }
            if (looksLikeOpenUiLang(text)) {
                state.openuiCode = text;
                const parsed = streamSession.feed(text, false);
                if (parsed?.root) {
                    state.ast = parsed.root;
                    state.result = compileAstToMarkdown(parsed.root, {
                        forceContinuationOnly: !isRewrite,
                    });
                }
            } else {
                state.result = text;
            }
            scheduleRender();
        },
    });

    if (looksLikeOpenUiLang(rawOut)) {
        state.openuiCode = rawOut;
        const finalParsed = streamSession.feed(rawOut, true);
        if (finalParsed?.root) {
            state.ast = finalParsed.root;
            state.result = compileAstToMarkdown(finalParsed.root, {
                forceContinuationOnly: !isRewrite,
            });
        }
    } else {
        const md = parseEntryOutput(rawOut);
        state.result = md;
        state.openuiCode = '';
        state.ast = synthesizeAstFromMarkdown(md, { name: subject.name });
    }

    if (!state.result.trim()) {
        throw new Error('模型返回内容为空，请检查模型或放宽输出上限');
    }

    if (state.config.worldBook && state.entryUid !== null) {
        state.versions = await pushEntryVersion({
            world: state.config.worldBook,
            uid: state.entryUid,
            version: {
                note: `${isRewrite ? '全篇复写' : '部位续写'}（${styleInfo.badgeLabel}）`,
                markdown: state.result,
                openuiCode: state.openuiCode,
                modules: state.config.modules,
            },
        });
        state.activeVersionId = state.versions[state.versions.length - 1]?.id || '';
    }

    return { subject, isRewrite };
}

/** 单角色生成 */
async function runGeneration() {
    if (state.busy) return;
    try {
        validateApiReady();
    } catch (error) {
        setStatus(error.message, 'error');
        toast('error', error.message);
        for (const det of $$('.nsfw-adv-details')) det.open = true;
        return;
    }

    state.busy = true;
    state.controller = new AbortController();
    setMobileView('result');
    switchTab('cards');
    renderAllViews();

    const inlineRes = $('#nsfw_gen_panel [data-role="inline-result-wrap"]');
    inlineRes?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    await acquireWakeLock();
    try {
        await generateForCurrentSelectedEntry({ signal: state.controller.signal });
        setStatus(`已完成（共 ${state.result.length} 字），下方按钮可直接写入世界书`, 'ok');
    } catch (error) {
        if (error?.name === 'AbortError') {
            setStatus('已手动停止生成（已生成的部分仍保留在下方）', 'warn');
        } else {
            setStatus(`生成中断：${error.message}`, 'error');
            toast('error', error.message);
        }
    } finally {
        state.busy = false;
        state.controller = null;
        stopElapsedTicker();
        await releaseWakeLock();
        renderAllViews();
    }
}

/** 一键批量续写/复写全书扫描出的所有勾选人物条目（自动备份 + 自动落盘写入） */
async function runBatchGeneration() {
    if (state.busy) return;
    try {
        validateApiReady();
    } catch (error) {
        setStatus(error.message, 'error');
        toast('error', error.message);
        for (const det of $$('.nsfw-adv-details')) det.open = true;
        return;
    }

    const targets = getEffectiveClassifiedEntries().filter(
        e => e.effectiveIsChar && state.batchSelectedUids.has(e.uid),
    );
    if (targets.length === 0) {
        toast('warning', '请先在扫描列表中勾选至少一位人物');
        return;
    }

    state.busy = true;
    state.controller = new AbortController();
    state.batchProgress.clear();
    for (const t of targets) {
        state.batchProgress.set(t.uid, { state: 'pending', text: '排队中' });
    }
    renderAllViews();

    await acquireWakeLock();
    let successCount = 0;

    try {
        for (let idx = 0; idx < targets.length; idx += 1) {
            if (state.controller.signal.aborted) break;
            const target = targets[idx];
            const stepPrefix = `[${idx + 1}/${targets.length}] `;

            state.batchProgress.set(target.uid, { state: 'running', text: '正在写…' });
            await selectEntry(target.uid, { preserveDraft: false, isUserSwitch: false });
            renderBookScanPanel();

            try {
                await generateForCurrentSelectedEntry({
                    signal: state.controller.signal,
                    stepPrefix,
                });
                await persistCurrentDraftToWorldBook({ quiet: true });
                successCount += 1;
                state.batchProgress.set(target.uid, {
                    state: 'done',
                    text: `✓ 已写入 (${state.result.length}字)`,
                });
            } catch (charErr) {
                if (charErr?.name === 'AbortError') throw charErr;
                state.batchProgress.set(target.uid, {
                    state: 'error',
                    text: `失败：${String(charErr.message).slice(0, 18)}`,
                });
            }
            renderBookScanPanel();
        }

        await loadEntries(state.config.worldBook, { preserveDraft: true, resetScan: false });
        const summaryMsg = `全书人物一键续写完成：已成功写入 ${successCount}/${targets.length} 位角色！`;
        setStatus(summaryMsg, 'ok');
        toast('success', summaryMsg);
    } catch (error) {
        if (error?.name === 'AbortError') {
            await loadEntries(state.config.worldBook, { preserveDraft: true, resetScan: false });
            setStatus(`已暂停批量任务（已完成并写入 ${successCount}/${targets.length} 位角色）`, 'warn');
        } else {
            setStatus(`批量续写中断：${error.message}`, 'error');
        }
    } finally {
        state.busy = false;
        state.controller = null;
        stopElapsedTicker();
        await releaseWakeLock();
        renderAllViews();
    }
}

async function onRerollSinglePart({ partId, partName }) {
    if (state.busy || !partId) return;
    try {
        validateApiReady();
    } catch (error) {
        setStatus(error.message, 'error');
        toast('error', error.message);
        return;
    }

    const subject = currentSubject();
    const isRewrite = subject.effectiveAction === 'rewrite';
    const { partBlocks } = extractStructuredBlocksFromAst(state.ast, state.result);
    const currentCard = partBlocks.find(b => b.moduleId === partId || b.partName === partName);
    const useOpenUi = Boolean(state.openuiCode && looksLikeOpenUiLang(state.openuiCode));

    const messages = buildModulePatchMessages({
        subject,
        partId,
        partName,
        entryBaseText: state.entryBaseText,
        currentMarkdown: state.result,
        currentPartProse: currentCard?.prose || '',
        tendency: state.config.tendency,
        protocol: useOpenUi ? 'openui' : 'markdown',
        systemPrompt: state.config.systemPrompt,
        styleConfig: currentStyleConfig(),
        sensoryTags: state.config.sensoryTags || [],
    });

    state.busy = true;
    state.controller = new AbortController();
    renderSubjectAndButtons();
    setStatus(`正在重新撰写「${partName}」…`, 'busy');
    await acquireWakeLock();

    try {
        const patchOut = await chatStream({
            baseURL: state.config.baseURL,
            apiKey: state.apiKey,
            model: state.config.model,
            messages,
            temperature: 0.94,
            maxTokens: 1400,
            extraHeaders: parseHeaders(state.config.headers),
            useHostApi: Boolean(state.config.useHostApi),
            timeoutMs: getTimeoutMs(),
            signal: state.controller.signal,
        });

        if (useOpenUi && looksLikeOpenUiLang(patchOut)) {
            const merged = patchOpenUiProgram(state.openuiCode, patchOut);
            const parsed = parseOpenUiDossier(merged);
            if (parsed?.root) {
                state.openuiCode = merged;
                state.ast = parsed.root;
                state.result = compileAstToMarkdown(parsed.root, { forceContinuationOnly: !isRewrite });
            }
        } else {
            const cleanPatch = parseEntryOutput(patchOut).replace(/^###\s+[^\n]+\n+/, '').trim();
            const targetCompId = `part_${partId}`;
            const baseAst = state.ast ?? synthesizeAstFromMarkdown(state.result, { name: subject.name });
            if (baseAst) {
                updateNodeProseInAst(baseAst, targetCompId, cleanPatch);
                state.ast = baseAst;
                state.result = compileAstToMarkdown(baseAst, { forceContinuationOnly: !isRewrite });
            }
        }

        if (state.config.worldBook && state.entryUid !== null) {
            state.versions = await pushEntryVersion({
                world: state.config.worldBook,
                uid: state.entryUid,
                version: {
                    note: `${partName} · 重写`,
                    markdown: state.result,
                    openuiCode: state.openuiCode,
                    modules: state.config.modules,
                },
            });
            state.activeVersionId = state.versions[state.versions.length - 1]?.id || '';
        }

        setStatus(`「${partName}」已重写更新`, 'ok');
    } catch (error) {
        if (error?.name !== 'AbortError') {
            setStatus(`局部重写失败：${error.message}`, 'error');
            toast('error', error.message);
        }
    } finally {
        state.busy = false;
        state.controller = null;
        await releaseWakeLock();
        renderAllViews();
    }
}

async function runFullDraftTransform({
    buildMessagesFn,
    statusBusyText,
    tickerPrefix,
    versionNote,
    statusDoneText,
    clearDirectorInput = false,
}) {
    if (!state.result.trim()) {
        toast('warning', '请先生成初稿');
        return;
    }
    if (state.busy) return;

    try {
        validateApiReady();
    } catch (error) {
        setStatus(error.message, 'error');
        toast('error', error.message);
        return;
    }

    const subject = currentSubject();
    const isRewrite = subject.effectiveAction === 'rewrite';
    const useOpenUi = Boolean(state.openuiCode && looksLikeOpenUiLang(state.openuiCode));
    const pinnedStatements = extractPinnedModuleStatements(state.ast, state.config.pinnedModules || []);

    const messages = buildMessagesFn({
        subject,
        useOpenUi,
        pinnedStatements,
    });

    state.busy = true;
    state.controller = new AbortController();
    setMobileView('result');
    renderSubjectAndButtons();
    setStatus(statusBusyText, 'busy');
    startElapsedTicker(tickerPrefix);
    await acquireWakeLock();

    const streamSession = createOpenUiStreamSession();

    try {
        const rawOut = await chatStream({
            baseURL: state.config.baseURL,
            apiKey: state.apiKey,
            model: state.config.model,
            messages,
            temperature: Number(state.config.temperature) || 0.9,
            maxTokens: Number(state.config.maxTokens) || 4096,
            extraHeaders: parseHeaders(state.config.headers),
            useHostApi: Boolean(state.config.useHostApi),
            timeoutMs: getTimeoutMs(),
            signal: state.controller.signal,
            onChunk: ({ text }) => {
                if (looksLikeOpenUiLang(text)) {
                    const parsed = streamSession.feed(text, false);
                    if (parsed?.root) {
                        state.ast = parsed.root;
                        state.result = compileAstToMarkdown(parsed.root, { forceContinuationOnly: !isRewrite });
                    }
                } else if (text.trim()) {
                    state.result = text;
                }
                renderAllViews();
            },
        });

        if (looksLikeOpenUiLang(rawOut)) {
            state.openuiCode = rawOut;
            const parsed = streamSession.feed(rawOut, true);
            if (parsed?.root) {
                state.ast = parsed.root;
                state.result = compileAstToMarkdown(parsed.root, { forceContinuationOnly: !isRewrite });
            }
        } else {
            state.result = parseEntryOutput(rawOut);
            state.openuiCode = '';
            state.ast = synthesizeAstFromMarkdown(state.result, { name: subject.name });
        }

        if (clearDirectorInput) {
            for (const inp of $$('[data-role="director-input"]')) inp.value = '';
        }

        if (state.config.worldBook && state.entryUid !== null) {
            state.versions = await pushEntryVersion({
                world: state.config.worldBook,
                uid: state.entryUid,
                version: {
                    note: versionNote,
                    markdown: state.result,
                    openuiCode: state.openuiCode,
                    modules: state.config.modules,
                },
            });
            state.activeVersionId = state.versions[state.versions.length - 1]?.id || '';
        }

        setStatus(statusDoneText, 'ok');
    } catch (error) {
        if (error?.name !== 'AbortError') {
            setStatus(`处理失败：${error.message}`, 'error');
            toast('error', error.message);
        }
    } finally {
        state.busy = false;
        state.controller = null;
        stopElapsedTicker();
        await releaseWakeLock();
        renderAllViews();
    }
}

async function onDirectorRefine(instructionRaw) {
    const instruction = String(instructionRaw ?? '').trim();
    if (!instruction) {
        toast('info', '请先输入一句修改意见');
        return;
    }
    await runFullDraftTransform({
        buildMessagesFn: ({ subject, useOpenUi, pinnedStatements }) => buildDirectorRefineMessages({
            subject,
            instruction,
            tendency: state.config.tendency,
            currentMarkdown: state.result,
            currentOpenUiCode: state.openuiCode,
            entryBaseText: state.entryBaseText,
            protocol: useOpenUi ? 'openui' : 'markdown',
            pinnedStatements,
            systemPrompt: state.config.systemPrompt,
            styleConfig: currentStyleConfig(),
        }),
        statusBusyText: `正在按「${instruction.slice(0, 24)}」微调文稿…`,
        tickerPrefix: '正在微调文稿',
        versionNote: `微调：${instruction.slice(0, 14)}`,
        statusDoneText: '已按你的意见微调完成',
        clearDirectorInput: true,
    });
}

/** 一键按当前所选文风改写整篇自述 */
async function onRestyleCurrentDraft() {
    const styleInfo = currentResolvedStyle();
    await runFullDraftTransform({
        buildMessagesFn: ({ subject, useOpenUi, pinnedStatements }) => buildStyleRestyleMessages({
            subject,
            styleConfig: currentStyleConfig(),
            tendency: state.config.tendency,
            currentMarkdown: state.result,
            currentOpenUiCode: state.openuiCode,
            entryBaseText: state.entryBaseText,
            protocol: useOpenUi ? 'openui' : 'markdown',
            pinnedStatements,
            systemPrompt: state.config.systemPrompt,
        }),
        statusBusyText: `正在将整篇自述改写为「${styleInfo.badgeLabel}」…`,
        tickerPrefix: `正在改写为${styleInfo.badgeLabel}`,
        versionNote: `换文风：${styleInfo.badgeLabel}`,
        statusDoneText: `已按「${styleInfo.badgeLabel}」改写完成`,
    });
}

/** 一键清洗体检雷达抓出的古风串味词 / AI网文八股词 / 越界伴侣词 */
async function onPolishHygieneNow() {
    const subject = currentSubject();
    const styleInfo = currentResolvedStyle(subject);
    const audit = auditProseHygiene(state.result, {
        allowArchaic: styleInfo.allowArchaic,
        hasExplicitPartner: subject.hasExplicitPartner,
        entryBaseText: state.entryBaseText,
    });
    if (audit.clean) {
        toast('info', '当前文稿用词很干净，无需清洗');
        return;
    }
    await runFullDraftTransform({
        buildMessagesFn: ({ useOpenUi, pinnedStatements }) => buildHygienePolishMessages({
            subject,
            issuesSummary: audit.summaryForPrompt,
            styleConfig: currentStyleConfig(),
            tendency: state.config.tendency,
            currentMarkdown: state.result,
            currentOpenUiCode: state.openuiCode,
            entryBaseText: state.entryBaseText,
            protocol: useOpenUi ? 'openui' : 'markdown',
            pinnedStatements,
            systemPrompt: state.config.systemPrompt,
        }),
        statusBusyText: `正在清洗 ${audit.totalHits} 处古风串味与 AI 八股套话…`,
        tickerPrefix: '正在精准洗稿去八股',
        versionNote: '一键洗稿去古风/AI味',
        statusDoneText: '已完成洗稿净化，时代用词与活人感已校准',
    });
}

async function onRunSandboxSim(actionText) {
    const userAction = String(actionText ?? '').trim();
    if (!userAction) {
        toast('info', '请先写一句互动动作或台词');
        return;
    }
    if (!state.result.trim()) {
        toast('warning', '请先生成角色私密自述，再来试戏');
        return;
    }
    if (state.busy || state.simBusy) return;

    try {
        validateApiReady();
    } catch (error) {
        setStatus(error.message, 'error');
        return;
    }

    const subject = currentSubject();
    const messages = buildSandboxSimMessages({
        subjectName: subject.name,
        entryBaseText: state.entryBaseText,
        resultMarkdown: state.result,
        effectiveAction: subject.effectiveAction,
        userAction,
        styleConfig: currentStyleConfig(),
    });

    state.simBusy = true;
    state.simOutput = '';
    switchTab('sim');
    setStatus(`正在试演「${subject.name}」的对手戏反应…`, 'busy');
    await acquireWakeLock();

    try {
        const out = await chatStream({
            baseURL: state.config.baseURL,
            apiKey: state.apiKey,
            model: state.config.model,
            messages,
            temperature: 0.92,
            maxTokens: 900,
            extraHeaders: parseHeaders(state.config.headers),
            useHostApi: Boolean(state.config.useHostApi),
            timeoutMs: getTimeoutMs(),
            onChunk: ({ text }) => {
                state.simOutput = text;
                for (const simBox of $$('[data-role="sim-output"]')) {
                    simBox.innerHTML = renderSafeMarkdown(text);
                }
            },
        });
        state.simOutput = out;
        setStatus('试演完成', 'ok');
    } catch (error) {
        setStatus(`试演失败：${error.message}`, 'error');
    } finally {
        state.simBusy = false;
        await releaseWakeLock();
        renderAllViews();
    }
}

/** 将当前 state.result 按配置落盘写入世界书 */
async function persistCurrentDraftToWorldBook({ forceStandalone = false, quiet = false } = {}) {
    const subject = currentSubject();
    const mode = forceStandalone ? 'standalone_book' : (state.config.writeMode || 'smart_entry');

    if (mode === 'standalone_book') {
        const { bioSections, partBlocks } = extractStructuredBlocksFromAst(state.ast, state.result);
        const whisper = String(state.ast?.props?.whisper ?? '').trim();
        const res = await saveStandaloneCharacterWorldBook({
            bookName: `${subject.name}_私密自述书`,
            characterName: subject.name,
            whisper,
            primaryKeys: state.entryKeys.length > 0 ? state.entryKeys : [subject.name],
            baseBioText: state.entryBaseText,
            bioSections,
            partBlocks,
        });
        if (!quiet) {
            await refreshWorldBooks();
            setStatus(`已生成单独角色世界书《${res.bookName}》（共 ${res.entryCount} 条目）`, 'ok');
            toast('success', `已生成单独角色世界书《${res.bookName}》`);
        }
        return res;
    }

    if (!state.config.worldBook || state.entryUid === null) {
        throw new Error('请先选择世界书与目标角色条目');
    }

    if (mode === 'companion') {
        const intimateOnly = extractIntimateSection(state.result, state.ast);
        const secKeys = String(state.config.companionKeys || DEFAULT_INTIMATE_TRIGGER_KEYS.join(', '))
            .split(/[,，、\s]+/)
            .map(s => s.trim())
            .filter(Boolean);
        const res = await upsertCompanionIntimateEntry({
            worldBook: state.config.worldBook,
            sourceUid: state.entryUid,
            characterName: subject.name,
            intimateContent: intimateOnly,
            secondaryKeys: secKeys,
        });
        if (!quiet) {
            await loadEntries(state.config.worldBook, { preserveDraft: true, resetScan: false });
            setStatus(`已写入同书绿灯子条目《${res.label}》`, 'ok');
            toast('success', `已写入《${res.label}》`);
        }
        return res;
    }

    await saveEntryBackup({
        world: state.config.worldBook,
        uid: state.entryUid,
        label: state.entryLabel || subject.name,
        content: state.entryContent,
    });

    const res = await smartWriteEntry({
        worldBook: state.config.worldBook,
        uid: state.entryUid,
        content: state.result,
        effectiveAction: subject.effectiveAction,
        mergeSubsections: true,
    });

    if (!quiet) {
        await loadEntries(state.config.worldBook, { preserveDraft: true, resetScan: false });
        const tip = res.mode === 'rewrite'
            ? `已将《${res.label}》更新为第一人称 MD 自述（原文已自动备份，随时可恢复）`
            : `已将新部位无缝续写进《${res.label}》（共 ${res.after} 字）`;
        setStatus(tip, 'ok');
        toast('success', tip);
    }
    return res;
}

async function onWriteToWorldBook({ forceStandalone = false } = {}) {
    if (state.busy || !state.result.trim()) return;
    try {
        await persistCurrentDraftToWorldBook({ forceStandalone, quiet: false });
    } catch (error) {
        setStatus(`写入失败：${error.message}`, 'error');
        toast('error', error.message);
    }
}

function onExportStandaloneJson() {
    if (!state.result.trim()) {
        toast('warning', '请先生成内容后再导出');
        return;
    }
    const subject = currentSubject();
    const { bioSections, partBlocks } = extractStructuredBlocksFromAst(state.ast, state.result);
    const whisper = String(state.ast?.props?.whisper ?? '').trim();
    const data = buildStandaloneCharacterWorldBookData({
        characterName: subject.name,
        whisper,
        primaryKeys: state.entryKeys.length > 0 ? state.entryKeys : [subject.name],
        baseBioText: state.entryBaseText,
        bioSections,
        partBlocks,
    });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${subject.name}_私密自述世界书.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setStatus(`已导出《${subject.name}_私密自述世界书.json》`, 'ok');
}

async function onRestoreBackup() {
    if (!state.config.worldBook || state.entryUid === null) return;
    const backups = await loadEntryBackups({ world: state.config.worldBook, uid: state.entryUid });
    if (backups.length === 0) {
        toast('info', '该条目暂无写入前备份');
        return;
    }
    const target = backups.find(b => b.pristine) ?? backups[0];
    try {
        await replaceEntryContent({
            worldBook: state.config.worldBook,
            uid: state.entryUid,
            content: target.content,
        });
        await loadEntries(state.config.worldBook, { preserveDraft: true, resetScan: false });
        setStatus(`已恢复《${state.entryLabel}》的初始原文（${target.content.length} 字）`, 'ok');
        toast('success', '已恢复写入前原文');
    } catch (error) {
        setStatus(`恢复备份失败：${error.message}`, 'error');
    }
}

function handleCardCanvasClick(event) {
    const btn = event.target.closest('[data-oui-action]');
    if (!btn) return;
    const action = btn.dataset.ouiAction;
    const compId = btn.dataset.compId;

    if (action === 'reroll-part') {
        void onRerollSinglePart({
            partId: btn.dataset.partId,
            partName: btn.dataset.partName,
        });
        return;
    }

    if (action === 'toggle-pin') {
        const partId = btn.dataset.partId;
        if (!partId) return;
        const set = new Set(state.config.pinnedModules || []);
        if (set.has(partId)) set.delete(partId);
        else set.add(partId);
        state.config.pinnedModules = [...set];
        void persistConfig();
        refreshComposedPrompt({ force: false });
        renderAllViews();
        return;
    }

    if (action === 'edit-inline' && compId) {
        const card = btn.closest('[data-comp-id]');
        if (!card) return;
        const view = card.querySelector(`[data-prose-view="${compId}"]`);
        const editor = card.querySelector(`[data-prose-editor="${compId}"]`);
        if (view && editor) {
            view.hidden = true;
            editor.hidden = false;
            editor.querySelector('textarea')?.focus();
            scheduleFadeRefresh();
        }
        return;
    }

    if (action === 'cancel-inline' && compId) {
        renderAllViews();
        return;
    }

    if (action === 'save-inline' && compId) {
        const card = btn.closest('[data-comp-id]');
        const ta = card?.querySelector(`[data-prose-editor="${compId}"] textarea`);
        if (!ta) return;
        const newProse = ta.value.trim();
        const subject = currentSubject();
        const isRewrite = subject.effectiveAction === 'rewrite';
        const baseAst = state.ast ?? synthesizeAstFromMarkdown(state.result, { name: subject.name });
        if (baseAst) {
            updateNodeProseInAst(baseAst, compId, newProse);
            state.ast = baseAst;
            state.result = compileAstToMarkdown(baseAst, { forceContinuationOnly: !isRewrite });
            state.openuiCode = '';
        }
        renderAllViews();
        setStatus('已保存该段手动修改', 'ok');
    }
}

function bindAllEvents() {
    const handleInputOrChange = async event => {
        const el = event.target;

        // 全书扫描勾选框切换
        if (el.dataset?.scanCheck !== undefined && event.type === 'change') {
            const uid = Number(el.dataset.scanCheck);
            if (el.checked) state.batchSelectedUids.add(uid);
            else state.batchSelectedUids.delete(uid);
            renderBookScanPanel();
            return;
        }

        const bind = el.dataset?.bind;
        if (!bind) return;

        if (bind === 'worldBook' && event.type === 'change') {
            state.config.worldBook = el.value;
            state.scanOpen = false;
            syncAdaptiveSelectDisplays();
            await persistConfig();
            await loadEntries(el.value);
            return;
        }

        if (bind === 'entryUid' && event.type === 'change') {
            await selectEntry(el.value, { preserveDraft: false, isUserSwitch: true });
            return;
        }

        if (bind === 'fontPreset' && event.type === 'change') {
            applyFontPreset(el.value);
            await persistConfig();
            // 若选了「手机本地字体」且尚未导入过文件，自动唤起手机文件选择器
            if (el.value === 'custom' && !getCustomFontName()) {
                document.getElementById(CUSTOM_FONT_INPUT_ID)?.click();
            }
            return;
        }

        if (bind === 'rewriteMode' && event.type === 'change') {
            state.config.rewriteMode = el.value;
            await persistConfig();
            refreshComposedPrompt({ force: true });
            syncFormControls();
            renderAllViews();
            return;
        }

        if (bind === 'proseStyleId' && event.type === 'change') {
            state.config.proseStyleId = el.value;
            for (const peer of $$('[data-bind="proseStyleId"]')) {
                if (peer !== el) peer.value = el.value;
            }
            await persistConfig();
            refreshComposedPrompt({ force: false });
            syncFormControls();
            renderAllViews();
            return;
        }

        if (bind === 'customProseStyle') {
            state.config.customProseStyle = el.value;
            for (const peer of $$('[data-bind="customProseStyle"]')) {
                if (peer !== el) peer.value = el.value;
            }
            refreshComposedPrompt({ force: false });
            void persistConfig();
            return;
        }

        if (bind === 'tendency') {
            state.config.tendency = el.value;
            for (const peer of $$('[data-bind="tendency"]')) {
                if (peer !== el) peer.value = el.value;
            }
            refreshComposedPrompt({ force: false });
            void persistConfig();
            return;
        }

        if (bind === 'customParts') {
            state.config.customParts = el.value;
            for (const peer of $$('[data-bind="customParts"]')) {
                if (peer !== el) peer.value = el.value;
            }
            renderBodyPartPills();
            refreshComposedPrompt({ force: false });
            void persistConfig();
            return;
        }

        if (bind === 'writeMode' && event.type === 'change') {
            state.config.writeMode = el.value;
            await persistConfig();
            syncFormControls();
            return;
        }

        if (bind === 'companionKeys') {
            state.config.companionKeys = el.value;
            void persistConfig();
            return;
        }

        if (bind === 'linkActiveCard' && event.type === 'change') {
            state.config.linkActiveCard = el.checked;
            await persistConfig();
            refreshComposedPrompt({ force: false });
            syncFormControls();
            return;
        }

        if (bind === 'useHostApi' && event.type === 'change') {
            state.config.useHostApi = el.checked;
            await persistConfig();
            syncFormControls();
            return;
        }

        if (bind === 'activeProfileId' && event.type === 'change') {
            const pid = el.value;
            state.config.activeProfileId = pid;
            const hit = (state.config.profiles || []).find(p => p.id === pid);
            if (hit) {
                state.config.baseURL = hit.baseURL || state.config.baseURL;
                state.config.model = hit.model || '';
                state.apiKey = state.profileSecrets[pid] ?? state.apiKey;
                await saveApiKey(state.apiKey);
            }
            await persistConfig();
            syncFormControls();
            return;
        }

        if (bind === 'baseURL') {
            state.config.baseURL = el.value.trim();
            void persistConfig();
            return;
        }

        if (bind === 'apiKey') {
            state.apiKey = el.value.trim();
            for (const peer of $$('[data-bind="apiKey"]')) {
                if (peer !== el) peer.value = state.apiKey;
            }
            void saveApiKey(state.apiKey);
            if (state.config.activeProfileId) {
                state.profileSecrets[state.config.activeProfileId] = state.apiKey;
                void saveProfileSecret(state.config.activeProfileId, state.apiKey);
            }
            return;
        }

        if (bind === 'model') {
            state.config.model = el.value.trim();
            void persistConfig();
            syncFormControls();
            return;
        }

        if (bind === 'temperature') {
            state.config.temperature = Number(el.value) || 0.9;
            void persistConfig();
            return;
        }

        if (bind === 'timeoutMinutes') {
            const mins = Math.max(1, Math.min(120, Math.round(Number(el.value) || DEFAULT_TIMEOUT_MINUTES)));
            state.config.timeoutMinutes = mins;
            void persistConfig();
            syncFormControls();
            return;
        }

        if (bind === 'maxTokens') {
            state.config.maxTokens = Math.max(512, Number(el.value) || 4096);
            void persistConfig();
            return;
        }

        if (bind === 'systemPrompt') {
            state.config.systemPrompt = el.value;
            for (const peer of $$('[data-bind="systemPrompt"]')) {
                if (peer !== el) peer.value = el.value;
            }
            void persistConfig();
            return;
        }

        if (bind === 'composedPrompt') {
            state.promptDirty = true;
            state.composedPromptText = el.value;
            for (const peer of $$('[data-bind="composedPrompt"]')) {
                if (peer !== el) peer.value = el.value;
            }
        }
    };

    const handleRootClick = async event => {
        if (event.target.closest('[data-oui-action]')) {
            handleCardCanvasClick(event);
            return;
        }

        // 文风三选一顶层模式切换（默认通用 / 让模型自选 / 选择其他）
        const styleModeBtn = event.target.closest('[data-style-mode]');
        if (styleModeBtn) {
            state.config.proseStyleMode = styleModeBtn.dataset.styleMode;
            void persistConfig();
            refreshComposedPrompt({ force: false });
            syncFormControls();
            renderAllViews();
            return;
        }

        // AIRP 感官细节加料标签多选切换
        const sensoryBtn = event.target.closest('[data-sensory-toggle]');
        if (sensoryBtn) {
            const sid = sensoryBtn.dataset.sensoryToggle;
            const set = new Set(state.config.sensoryTags || []);
            if (set.has(sid)) set.delete(sid);
            else set.add(sid);
            state.config.sensoryTags = SENSORY_FOCUS_TAGS.filter(t => set.has(t.id)).map(t => t.id);
            renderSensoryTagPills();
            refreshComposedPrompt({ force: false });
            void persistConfig();
            return;
        }

        // 全书扫描手动把某条在「人物」与「世界观」之间移转
        const flipBtn = event.target.closest('[data-scan-flip]');
        if (flipBtn) {
            const uid = Number(flipBtn.dataset.scanFlip);
            const toChar = flipBtn.dataset.toChar === '1';
            state.manualCharOverrides.set(uid, toChar);
            if (toChar) state.batchSelectedUids.add(uid);
            else state.batchSelectedUids.delete(uid);
            renderEntryOptions();
            renderBookScanPanel();
            return;
        }

        const partBtn = event.target.closest('[data-part-toggle]');
        if (partBtn) {
            const id = partBtn.dataset.partToggle;
            const set = new Set(state.config.modules || []);
            if (set.has(id)) set.delete(id);
            else set.add(id);
            state.config.modules = orderedModules([...set]).map(m => m.id);
            renderBodyPartPills();
            refreshComposedPrompt({ force: false });
            void persistConfig();
            return;
        }

        const grpBtn = event.target.closest('[data-group-toggle]');
        if (grpBtn) {
            const gid = grpBtn.dataset.groupToggle;
            const groupIds = MODULES.filter(m => m.group === gid).map(m => m.id);
            const set = new Set(state.config.modules || []);
            const allOn = groupIds.every(id => set.has(id));
            for (const id of groupIds) {
                if (allOn) set.delete(id);
                else set.add(id);
            }
            state.config.modules = orderedModules([...set]).map(m => m.id);
            renderBodyPartPills();
            refreshComposedPrompt({ force: false });
            void persistConfig();
            return;
        }

        const tabBtn = event.target.closest('[data-tab-target]');
        if (tabBtn) {
            switchTab(tabBtn.dataset.tabTarget);
            return;
        }

        const actEl = event.target.closest('[data-action]');
        if (!actEl) return;
        const action = actEl.dataset.action;

        const parentMenu = actEl.closest('details.nsfw-more-menu');
        if (parentMenu) parentMenu.open = false;

        switch (action) {
            case 'toggle-theme':
                applyTheme(state.config.theme === 'darkroom' ? 'manuscript' : 'darkroom');
                void persistConfig();
                break;

            case 'pick-local-font':
                document.getElementById(CUSTOM_FONT_INPUT_ID)?.click();
                break;

            case 'import-airp-preset':
                document.getElementById(AIRP_PRESET_INPUT_ID)?.click();
                break;

            case 'clear-imported-styles': {
                const importedIds = new Set((state.config.importedStyles || []).map(s => s.id));
                state.config.importedStyles = [];
                if (importedIds.has(state.config.proseStyleId)) {
                    state.config.proseStyleId = 'modern_daily';
                }
                await persistConfig();
                refreshComposedPrompt({ force: false });
                syncFormControls();
                renderAllViews();
                setStatus('已清空导入的预设文风', 'ok');
                break;
            }

            case 'restyle-current-draft':
                await onRestyleCurrentDraft();
                break;

            case 'polish-hygiene-now':
                await onPolishHygieneNow();
                break;

            case 'scan-whole-book':
                await onScanWholeBook();
                break;

            case 'close-scan':
                state.scanOpen = false;
                renderBookScanPanel();
                break;

            case 'scan-pick-all': {
                const chars = getEffectiveClassifiedEntries().filter(e => e.effectiveIsChar);
                state.batchSelectedUids = new Set(chars.map(e => e.uid));
                renderBookScanPanel();
                break;
            }

            case 'scan-pick-unwritten': {
                const unwritten = getEffectiveClassifiedEntries().filter(
                    e => e.effectiveIsChar && !e.hasContinuation && !e.isFirstPersonMd,
                );
                state.batchSelectedUids = new Set(unwritten.map(e => e.uid));
                renderBookScanPanel();
                break;
            }

            case 'batch-generate-chars':
                onGenerateButtonClick({ forceAskTendency: false, isBatch: true });
                break;

            case 'open-studio': {
                const dlg = document.getElementById(STUDIO_ID);
                if (dlg && !dlg.open) {
                    ensureStyles();
                    state.mobileView = state.result.trim() || state.busy ? 'result' : 'setup';
                    renderSubjectAndButtons();
                    dlg.showModal();
                    scheduleFadeRefresh();
                }
                break;
            }

            case 'close-studio': {
                const dlg = document.getElementById(STUDIO_ID);
                if (dlg?.open) dlg.close();
                break;
            }

            case 'mobile-to-setup':
                setMobileView('setup');
                break;

            case 'mobile-to-result':
                setMobileView('result');
                break;

            case 'refresh-worlds':
                await refreshWorldBooks();
                if (state.config.worldBook) await loadEntries(state.config.worldBook, { preserveDraft: true, resetScan: false });
                setStatus('已刷新世界书与角色列表', 'ok');
                break;

            case 'toggle-original-preview': {
                const card = actEl.closest('.nsfw-step-card');
                const box = card?.querySelector('[data-role="original-preview"]');
                if (box) {
                    box.hidden = !box.hidden;
                    actEl.textContent = box.hidden ? '查看原文' : '收起原文';
                    scheduleFadeRefresh();
                }
                break;
            }

            case 'clear-tendency':
                state.config.tendency = '';
                syncFormControls();
                refreshComposedPrompt({ force: false });
                void persistConfig();
                break;

            case 'parts-all':
                state.config.modules = MODULES.map(m => m.id);
                renderBodyPartPills();
                refreshComposedPrompt({ force: false });
                void persistConfig();
                break;

            case 'parts-clear':
                state.config.modules = [];
                renderBodyPartPills();
                refreshComposedPrompt({ force: false });
                void persistConfig();
                break;

            case 'reset-composed-prompt':
                refreshComposedPrompt({ force: true });
                setStatus('已恢复自动拼装提示词', 'ok');
                break;

            case 'fill-default-sys':
                state.config.systemPrompt = DEFAULT_SYSTEM_PROMPT;
                syncFormControls();
                void persistConfig();
                break;

            case 'fetch-models':
                try {
                    setStatus('正在拉取模型列表…', 'busy');
                    const models = await listModels({
                        baseURL: state.config.baseURL,
                        apiKey: state.apiKey,
                        extraHeaders: parseHeaders(state.config.headers),
                    });
                    const dl = document.getElementById('nsfw_model_datalist');
                    if (dl) {
                        dl.innerHTML = models.map(m => `<option value="${escapeAttr(m)}"></option>`).join('');
                    }
                    if (!state.config.model && models[0]) {
                        state.config.model = models[0];
                        syncFormControls();
                        void persistConfig();
                    }
                    setStatus(`已拉取 ${models.length} 个可用模型`, 'ok');
                } catch (error) {
                    setStatus(`拉取模型失败：${error.message}`, 'error');
                }
                break;

            case 'ping-api':
                try {
                    setStatus('正在测试接口连通与延迟…', 'busy');
                    const res = await pingEndpoint({
                        baseURL: state.config.baseURL,
                        apiKey: state.apiKey,
                        model: state.config.model,
                        extraHeaders: parseHeaders(state.config.headers),
                        useHostApi: Boolean(state.config.useHostApi),
                    });
                    setStatus(`接口连通正常（耗时 ${res.latencyMs}ms）`, 'ok');
                } catch (error) {
                    setStatus(`接口测速失败：${error.message}`, 'error');
                }
                break;

            case 'save-profile': {
                const label = state.config.model || state.config.baseURL.replace(/^https?:\/\//, '').slice(0, 22) || '新接口';
                const id = `prof_${Date.now().toString(36)}`;
                const list = Array.isArray(state.config.profiles) ? [...state.config.profiles] : [];
                list.push({ id, name: label, baseURL: state.config.baseURL, model: state.config.model });
                state.config.profiles = list;
                state.config.activeProfileId = id;
                state.profileSecrets[id] = state.apiKey;
                await saveProfileSecret(id, state.apiKey);
                await persistConfig();
                syncFormControls();
                setStatus(`已保存接口槽位「${label}」`, 'ok');
                break;
            }

            case 'delete-profile': {
                const pid = state.config.activeProfileId;
                if (!pid) break;
                state.config.profiles = (state.config.profiles || []).filter(p => p.id !== pid);
                state.config.activeProfileId = '';
                await persistConfig();
                syncFormControls();
                setStatus('已删除该接口槽位', 'ok');
                break;
            }

            case 'generate-click':
                onGenerateButtonClick({ forceAskTendency: false, isBatch: false });
                break;

            case 'change-tendency-regenerate':
                onGenerateButtonClick({ forceAskTendency: true, isBatch: false });
                break;

            case 'stop-stream':
                state.controller?.abort();
                break;

            case 'director-send': {
                const scope = actEl.closest('[data-result-scope]');
                const inp = scope?.querySelector('[data-role="director-input"]');
                void onDirectorRefine(inp?.value);
                break;
            }

            case 'pick-sim-preset': {
                const txt = actEl.dataset.simText || '';
                state.simInput = txt;
                for (const inp of $$('[data-role="sim-input"]')) inp.value = txt;
                break;
            }

            case 'run-sim': {
                const scope = actEl.closest('[data-result-scope]');
                const inp = scope?.querySelector('[data-role="sim-input"]');
                void onRunSandboxSim(inp?.value);
                break;
            }

            case 'write-worldbook':
                await onWriteToWorldBook({ forceStandalone: false });
                break;

            case 'save-standalone-now':
                await onWriteToWorldBook({ forceStandalone: true });
                break;

            case 'export-standalone-json':
                onExportStandaloneJson();
                break;

            case 'copy-markdown':
                if (state.result.trim()) {
                    await navigator.clipboard.writeText(state.result);
                    setStatus('已复制第一人称 Markdown 全文', 'ok');
                    toast('success', '已复制到剪贴板');
                }
                break;

            case 'restore-pristine-backup':
                await onRestoreBackup();
                break;

            case 'clear-draft':
                state.result = '';
                state.openuiCode = '';
                state.ast = null;
                setMobileView('setup');
                renderAllViews();
                setStatus('', '');
                break;

            case 'cancel-tendency-modal': {
                const dlg = document.getElementById(TENDENCY_DIALOG_ID);
                if (dlg?.open) dlg.close();
                break;
            }

            case 'skip-tendency-generate': {
                const dlg = document.getElementById(TENDENCY_DIALOG_ID);
                if (dlg?.open) dlg.close();
                if (state.batchModePending) void runBatchGeneration();
                else void runGeneration();
                break;
            }

            default:
                break;
        }
    };

    for (const root of [$('#nsfw_gen_panel'), document.getElementById(STUDIO_ID), document.getElementById(TENDENCY_DIALOG_ID)]) {
        if (!root) continue;
        root.addEventListener('input', handleInputOrChange);
        root.addEventListener('change', handleInputOrChange);
        root.addEventListener('click', handleRootClick);
        root.addEventListener('toggle', () => scheduleFadeRefresh(), true);
    }

    // 手机本地字体文件导入
    document.getElementById(CUSTOM_FONT_INPUT_ID)?.addEventListener('change', async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const fontName = await importCustomFontFile(file);
            applyFontPreset('custom');
            await persistConfig();
            setStatus(`已成功加载并缓存手机字体「${fontName}」`, 'ok');
            toast('success', `字体「${fontName}」已生效`);
        } catch (err) {
            setStatus(`导入字体文件失败：${err.message}`, 'error');
            toast('error', `导入字体失败：${err.message}`);
        } finally {
            e.target.value = '';
        }
    });

    // 酒馆 AIRP OpenAI 预设 (.json) 文风提取导入
    document.getElementById(AIRP_PRESET_INPUT_ID)?.addEventListener('change', async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const rawText = await file.text();
            const extracted = extractStylesFromAirpPresetJson(rawText, file.name);
            if (!extracted.length) {
                setStatus(`未在《${file.name}》中检出文风条目（可直接在「自定义/粘贴文风」中手贴）`, 'error');
                toast('warning', '该预设 JSON 中未找到明显的文风条目');
                return;
            }
            const existing = Array.isArray(state.config.importedStyles) ? [...state.config.importedStyles] : [];
            const seenLabels = new Set(existing.map(s => s.label));
            const merged = [...existing];
            for (const item of extracted) {
                if (!seenLabels.has(item.label)) {
                    seenLabels.add(item.label);
                    merged.push(item);
                }
            }
            state.config.importedStyles = merged;
            state.config.proseStyleMode = 'pick';
            state.config.proseStyleId = extracted[0].id;
            await persistConfig();
            refreshComposedPrompt({ force: false });
            syncFormControls();
            renderAllViews();
            setStatus(`已从《${file.name}》提取导入 ${extracted.length} 款预设文风！`, 'ok');
            toast('success', `已导入 ${extracted.length} 款预设文风`);
        } catch (err) {
            setStatus(`解析预设 JSON 失败：${err.message}`, 'error');
            toast('error', `导入预设失败：${err.message}`);
        } finally {
            e.target.value = '';
        }
    });

    window.addEventListener('resize', () => scheduleFadeRefresh(), { passive: true });

    document.getElementById('nsfw_tendency_form')?.addEventListener('submit', e => {
        e.preventDefault();
        const ta = document.getElementById('nsfw_tendency_modal_ta');
        state.config.tendency = String(ta?.value ?? '').trim();
        syncFormControls();
        refreshComposedPrompt({ force: true });
        void persistConfig();
        const dlg = document.getElementById(TENDENCY_DIALOG_ID);
        if (dlg?.open) dlg.close();
        if (state.batchModePending) void runBatchGeneration();
        else void runGeneration();
    });

    for (const id of [STUDIO_ID, TENDENCY_DIALOG_ID]) {
        const dlg = document.getElementById(id);
        dlg?.addEventListener('click', e => {
            if (e.target === dlg) dlg.close();
        });
    }

    for (const mdTa of $$('[data-role="markdown-editor"]')) {
        mdTa.addEventListener('input', () => {
            state.result = mdTa.value;
            state.openuiCode = '';
            state.ast = synthesizeAstFromMarkdown(state.result, { name: currentSubject().name });
            renderAllViews();
        });
    }

    for (const vSel of $$('[data-role="version-select"]')) {
        vSel.addEventListener('change', () => {
            const hit = state.versions.find(v => v.id === vSel.value);
            if (!hit) return;
            state.activeVersionId = hit.id;
            state.result = hit.markdown || '';
            state.openuiCode = hit.openuiCode || '';
            state.ast = state.openuiCode && looksLikeOpenUiLang(state.openuiCode)
                ? parseOpenUiDossier(state.openuiCode).root
                : synthesizeAstFromMarkdown(state.result, { name: currentSubject().name });
            renderAllViews();
            setStatus(`已切换至 ${hit.tag}（${hit.note}）`, 'ok');
        });
    }

    for (const inp of $$('[data-role="director-input"]')) {
        inp.addEventListener('keydown', e => {
            if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
                e.preventDefault();
                void onDirectorRefine(inp.value);
            }
        });
    }
    for (const inp of $$('[data-role="sim-input"]')) {
        inp.addEventListener('keydown', e => {
            if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
                e.preventDefault();
                void onRunSandboxSim(inp.value);
            }
        });
    }

    for (const grp of $$('.nsfw-style-mode-bar')) {
        grp.addEventListener('keydown', e => {
            if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
            const radios = Array.from(grp.querySelectorAll('[role="radio"]'));
            const idx = radios.indexOf(document.activeElement);
            if (idx === -1) return;
            e.preventDefault();
            const next = e.key === 'ArrowRight'
                ? (idx + 1) % radios.length
                : (idx - 1 + radios.length) % radios.length;
            radios[next].focus();
            state.config.proseStyleMode = radios[next].dataset.styleMode;
            void persistConfig();
            refreshComposedPrompt({ force: false });
            syncFormControls();
            renderAllViews();
        });
    }

    for (const list of $$('.nsfw-seg-tabs')) {
        list.addEventListener('keydown', e => {
            if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
            const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
            const idx = tabs.indexOf(document.activeElement);
            if (idx === -1) return;
            e.preventDefault();
            const next = e.key === 'ArrowRight'
                ? (idx + 1) % tabs.length
                : (idx - 1 + tabs.length) % tabs.length;
            tabs[next].focus();
            switchTab(tabs[next].dataset.tabTarget);
        });
    }

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && (state.busy || state.simBusy)) {
            void acquireWakeLock();
        }
    });

    const ctx = globalThis.SillyTavern?.getContext?.();
    if (ctx?.eventSource?.on && ctx?.eventTypes) {
        const onHostSwitch = () => {
            refreshComposedPrompt({ force: false });
            renderSubjectAndButtons();
        };
        for (const name of ['CHAT_CHANGED', 'CHARACTER_EDITED', 'CHARACTER_SELECTED', 'APP_READY']) {
            const type = ctx.eventTypes[name];
            if (type) ctx.eventSource.on(type, onHostSwitch);
        }
    }
}

export async function mountPanel() {
    const host = document.getElementById('extensions_settings') ?? document.getElementById('extensions_settings2');
    if (!host) {
        console.warn(`[${EXT_ID}] 找不到宿主扩展容器 #extensions_settings`);
        return;
    }
    if (document.getElementById('nsfw_gen_panel')) return;

    ensureStyles();
    state.config = sanitizeLoadedConfig(await loadConfig());
    state.apiKey = await loadApiKey();
    state.profileSecrets = await loadProfileSecrets();

    const inlineWrap = document.createElement('div');
    inlineWrap.innerHTML = buildInlinePanelHtml();
    host.append(inlineWrap.firstElementChild);

    if (!document.getElementById(STUDIO_ID)) {
        const studioWrap = document.createElement('div');
        studioWrap.innerHTML = buildStudioDialogHtml();
        document.body.append(studioWrap.firstElementChild);
    }

    if (!document.getElementById(TENDENCY_DIALOG_ID)) {
        const tendWrap = document.createElement('div');
        tendWrap.innerHTML = buildTendencyDialogHtml();
        document.body.append(tendWrap.firstElementChild);
    }

    applyTheme(state.config.theme);
    applyFontPreset(state.config.fontPreset);
    bindAllEvents();
    syncFormControls();
    renderAllViews();

    await refreshWorldBooks();
    if (state.config.worldBook) {
        await loadEntries(state.config.worldBook);
    } else if (state.worldBooks.length > 0) {
        state.config.worldBook = state.worldBooks[0].id;
        renderWorldOptions();
        await loadEntries(state.config.worldBook);
    }
    refreshComposedPrompt({ force: true });
    scheduleFadeRefresh();
}
