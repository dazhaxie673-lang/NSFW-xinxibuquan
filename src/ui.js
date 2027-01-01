/**
 * 私密自述补全 · 移动端优先反套路工作台 (v3.4.0)
 * - 世界书主流程严守全场景常态准确（融合英/日/韩/法 30/30/30/10 情欲张力写作法，零删除线/零单时间点污染）；
 * - 性癖偏好区重构为 24 项简洁直观标签（S / M / 制服控 / 足控 / 丝袜控 / 捆绑 / 蒙眼 / 寸止 / 放置等，支持旧存档自动迁移）；
 * - 全站按钮、标签页、下拉与开关文案精简为「字少信息足、一看即懂」；
 * - 独立只读『私房手账』16 种无固定刻板时间花样池，一键批量随机生成 4 篇（支持固定心仪题材与调节 1~6 篇）。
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
    upsertCardIntoAst,
} from './openui-lore.js';
import { getNameLengthTier, renderOpenUiDossierHtml, renderSafeMarkdown } from './openui-renderer.js';
import {
    DEFAULT_SYSTEM_PROMPT,
    SIM_SCENE_PRESETS,
    buildComposedPrompt,
    buildDirectorRefineMessages,
    buildExtractSimTellMessages,
    buildFinalMessages,
    buildHygienePolishMessages,
    buildModulePatchMessages,
    buildMultiTurnSimMessages,
    buildStyleRestyleMessages,
    buildWholeBookScanMessages,
    parseCustomPartNames,
    parseEntryOutput,
    parseSimTurnOutput,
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
    DIARY_COUNT_OPTIONS,
    ORGAN_REGISTERS,
    ORGAN_REGISTER_INDEX,
    PLAYFUL_DIARY_FORMATS,
    PLAYFUL_DIARY_INDEX,
    SENSITIVITY_TIER_INDEX,
    buildPlayfulDiaryBatchMessages,
    buildSoulXrayMessages,
    extractRecentChatContext,
    nextSensitivityTier,
    parsePlayfulDiaryBatchOutput,
    parseSoulXrayOutput,
    pickPlayfulDiaryBatch,
    renderPlayfulDiaryPanelHtml,
} from './narrative-lenses.js';
import {
    DEFAULT_REPRESSION_LEVEL,
    FETISH_GROUPS,
    FETISH_TAGS,
    FETISH_TAG_INDEX,
    REPRESSION_LEVELS,
    REPRESSION_LEVEL_INDEX,
    buildFetishPromptBlock,
    buildRepressionPromptBlock,
    normalizeFetishIds,
    normalizeRepressionLevel,
    pickRandomFetishIds,
} from './kink-presets.js';
import {
    DEFAULT_WILLPOWER_STATE,
    WILLPOWER_SURFACE_INNER_STATES,
    WILLPOWER_STATE_INDEX,
    buildEasterEggRollMessages,
    buildPickMacroWorldBookEntryText,
    buildTactileMicroPhysicsGuardrailText,
    detectWardrobeEra,
    generateLocalEasterEggs,
    parseEasterEggOutput,
    renderWardrobeGachaHtml,
    rollDailyWardrobeGacha,
} from './wardrobe-gacha.js';
import {
    buildGvuCompanionWorldBookData,
    buildGvuTurnOnePatchBlock,
    renderGvuDossierCardHtml,
    synthesizeGvuBodyProfile,
} from './gvu-dossier.js';
import { renderSensualBodyMapHtml } from './body-map.js';
import {
    auditWorldBookMechanics,
    autoFixWorldBookMechanics,
    buildCharacterBookV2Export,
    buildMvuEjsDynamicWorldBookData,
} from './st-ecosystem.js';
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
    saveWorldBook,
    smartWriteEntry,
    upsertCompanionIntimateEntry,
    upsertPlayfulAddonEntry,
    upsertProbabilityEasterEggEntries,
    upsertStageGatedEntries,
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
    '握住她的脚踝放到膝上，指腹顺着袜口勒痕与足弓慢慢摩挲试探',
    '在亲密半途故意停下动作盯着她的眼睛，拆穿她刚才嘴硬找的借口',
    '事后替她拢好凌乱衣领，指尖故意碰了碰锁骨上刚留下的红痕',
];

const state = {
    config: { ...DEFAULT_CONFIG },
    apiKey: '',
    profileSecrets: {},
    worldBooks: [],
    rawWorldBookData: null,
    entries: [],
    /** 全书扫描面板开关与覆盖状态 */
    scanOpen: false,
    scanBusy: false,
    scanSource: 'local', // 'local' | 'ai'
    manualCharOverrides: new Map(), // uid -> boolean (true=人物, false=世界观)
    batchSelectedUids: new Set(),
    batchProgress: new Map(), // uid -> { state: 'pending'|'running'|'done'|'error', text: string }
    batchModePending: false,
    /** v3.0 灵魂X光推演状态 */
    xrayBusy: false,
    xrayHypotheses: [],
    xrayAppliedIdx: -1,
    /** v3.1 贴身衣橱盲盒、概率暗癖小彩蛋与 GVU 九部位体测状态 */
    wardrobeRoll: null,
    gachaLocks: {},
    easterEggs: [],
    eggBusy: false,
    gvuProfile: null,
    /** v3.3 纯娱乐私房手账（物理隔离，绝不写入世界书，批量随机多篇） */
    diaryItems: [],
    diaryPickedFormats: [],
    diaryBusy: false,
    lastFocusedFetishId: '',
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
    /** v3.1 多轮递进破防试戏沙盒（含实景物理与衣袜/留痕总账） */
    simScene: 'dim_lamp',
    simGarment: '日常穿戴完整',
    simTrace: '干爽无留痕',
    simInput: SIM_ACTIONS[0],
    simOutput: '',
    simHistory: [],
    simDefense: 100,
    simBetrayal: 0,
    simStage: '第一阶 · 人前伪装壳',
    simNextMoves: [],
    simBusy: false,
    simExtractBusy: false,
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
    const dCount = Number(cfg.diaryCount);
    cfg.diaryCount = DIARY_COUNT_OPTIONS.includes(dCount)
        ? dCount
        : (Number.isFinite(dCount) && dCount >= 1 ? Math.min(6, Math.round(dCount)) : 4);
    cfg.diaryPinnedFormats = Array.isArray(cfg.diaryPinnedFormats)
        ? [...new Set(cfg.diaryPinnedFormats.filter(id => PLAYFUL_DIARY_INDEX.has(id)))].slice(0, cfg.diaryCount)
        : [];
    if (!ORGAN_REGISTER_INDEX.has(cfg.organRegister)) {
        cfg.organRegister = 'natural_colloquial';
    }
    if (!WILLPOWER_STATE_INDEX.has(cfg.willpowerState)) {
        cfg.willpowerState = DEFAULT_WILLPOWER_STATE;
    }
    cfg.repressionLevel = normalizeRepressionLevel(cfg.repressionLevel);
    cfg.useWardrobeGachaInGen = Boolean(cfg.useWardrobeGachaInGen);
    cfg.sensoryTags = Array.isArray(cfg.sensoryTags)
        ? cfg.sensoryTags.filter(id => SENSORY_TAG_INDEX.has(id))
        : [];
    cfg.fetishTags = normalizeFetishIds(cfg.fetishTags);
    cfg.partViewMode = cfg.partViewMode === 'bodymap' ? 'bodymap' : 'pills';

    const cleanRatings = {};
    if (cfg.zoneRatings && typeof cfg.zoneRatings === 'object') {
        for (const [k, v] of Object.entries(cfg.zoneRatings)) {
            if (MODULE_INDEX.has(k) && SENSITIVITY_TIER_INDEX.has(v) && v !== 'normal') {
                cleanRatings[k] = v;
            }
        }
    }
    if (
        raw
        && raw.repressionLevel === undefined
        && Object.keys(cleanRatings).length === 3
        && cleanRatings.neck_collar === 'fatal'
        && cleanRatings.breasts_nipples === 'denial'
        && cleanRatings.calves_feet === 'taboo'
    ) {
        delete cleanRatings.neck_collar;
        delete cleanRatings.breasts_nipples;
        delete cleanRatings.calves_feet;
    }
    cfg.zoneRatings = cleanRatings;
    cfg.includeCollapseChain = cfg.includeCollapseChain !== undefined ? Boolean(cfg.includeCollapseChain) : true;
    cfg.injectPacingDirector = cfg.injectPacingDirector !== undefined ? Boolean(cfg.injectPacingDirector) : true;
    cfg.useChatMemory = Boolean(cfg.useChatMemory);
    cfg.contrastUid = cfg.contrastUid !== null && cfg.contrastUid !== undefined && cfg.contrastUid !== ''
        ? Number(cfg.contrastUid)
        : null;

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

/** 渲染全书扫描分拣面板（自动区分人物 vs 世界观其他事物 + 一键批量续写 + 🩺 世界书机械隐患体检修复） */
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

    // 🩺 全书机械触发与防爆体检仪
    const mechAudit = state.rawWorldBookData ? auditWorldBookMechanics(state.rawWorldBookData) : null;
    let mechHtml = '';
    if (mechAudit && mechAudit.totalEntries > 0) {
        if (mechAudit.issues.length === 0) {
            mechHtml = `
            <div class="nsfw-mech-card is-healthy">
                <span>🩺 触发体检正常：全书 ${mechAudit.totalEntries} 条（常驻占比 ${mechAudit.constantRatio}%），零死词零递归风险</span>
            </div>`;
        } else {
            const issueRows = mechAudit.issues.slice(0, 5).map(it => `
                <div class="nsfw-mech-item is-${escapeAttr(it.severity)}">
                    <strong>[${it.severity === 'error' ? '硬伤' : it.severity === 'warn' ? '隐患' : '提示'}] ${escapeHtml(it.title)}</strong>：${escapeHtml(it.detail)}
                </div>
            `).join('');
            mechHtml = `
            <details class="nsfw-sub-details nsfw-mech-card is-warn" ${mechAudit.fixableCount > 0 ? 'open' : ''}>
                <summary>
                    <span>🩺 检出 ${mechAudit.issues.length} 项酒馆世界书机械触发隐患（常驻占比 ${mechAudit.constantRatio}%）</span>
                </summary>
                <div class="nsfw-sub-body">
                    ${issueRows}
                    ${mechAudit.issues.length > 5 ? `<div class="nsfw-help-note">…其余 ${mechAudit.issues.length - 5} 项同类隐患一并处理</div>` : ''}
                    ${mechAudit.fixableCount > 0 ? `
                    <button type="button" class="nsfw-chip-btn is-blush" data-action="autofix-wb-mechanics" ${state.busy ? 'disabled' : ''}>
                        修复 ${mechAudit.fixableCount} 处隐患
                    </button>` : ''}
                </div>
            </details>`;
        }
    }

    const batchBtnLabel = state.busy
        ? '批量生成中…'
        : pickedCount > 0
            ? `批量生成 (${pickedCount}人)`
            : '请先勾选人物';

    const html = `
    <div class="nsfw-scan-head">
        <div class="nsfw-scan-summary">
            <strong>识出 ${chars.length} 位人物</strong>
            <span class="nsfw-help-note">· 已排除 ${worlds.length} 项世界观/事物（${escapeHtml(scanBadge)}）</span>
        </div>
        <div class="nsfw-head-actions">
            <button type="button" class="nsfw-text-btn" data-action="scan-pick-unwritten" ${state.busy ? 'disabled' : ''}>未补全</button>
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

    ${mechHtml}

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

    const registerOpts = ORGAN_REGISTERS.map(r => `
        <option value="${escapeAttr(r.id)}">${escapeHtml(r.label)}</option>
    `).join('');

    return `
    <!-- 第二步：整体写作文风与直白器官语域（严守世界书全场景准确性） -->
    <section class="nsfw-step-card">
        <div class="nsfw-step-head">
            <span class="nsfw-step-num">2</span>
            <span class="nsfw-step-title">文风与语域</span>
            <div class="nsfw-head-actions">
                <button type="button" class="nsfw-text-btn" data-action="restyle-current-draft" data-role="quick-restyle-btn" title="保留已有部位与事实，直接按当前文风改写整篇" hidden>换文风重写</button>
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
                        <span class="nsfw-adaptive-select-text" data-role="style-display-text" data-name-tier="short">现代生活流</span>
                        <span class="nsfw-select-caret" aria-hidden="true">▾</span>
                    </div>
                    <select class="nsfw-native-select-overlay" data-bind="proseStyleId" aria-label="选择具体文风">
                        ${buildProseStyleSelectOptionsHtml()}
                    </select>
                </div>
            </div>

            <div class="nsfw-style-preset-bar">
                <button type="button" class="nsfw-chip-btn is-blush" data-action="import-airp-preset" title="选择任意酒馆 OpenAI 预设 .json（如 TRANS-AM / 双人成行 / 咩咩等），自动提取里面的文风条目">
                    导入预设 JSON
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

        <!-- 直白器官与动作语域锁 -->
        <div class="nsfw-field-row">
            <span class="nsfw-field-label">语域锁</span>
            <select class="nsfw-select nsfw-compact-select" data-bind="organRegister" aria-label="直白器官与情色语域锁">
                ${registerOpts}
            </select>
        </div>

        <div class="nsfw-between-row" style="padding-top:2px">
            <span class="nsfw-help-note">✓ 世界书正文保持全场景常态准确（无删除线与单时间点污染）</span>
            <button type="button" class="nsfw-text-btn" data-action="open-diary-tab" title="打开纯娱乐番外『私房手账』一次随机生成多篇小剧场（16种花样池，不写入世界书）">私房手账 ›</button>
        </div>
    </section>`;
}

function buildRepressionPickerHtml() {
    const pills = REPRESSION_LEVELS.map(r => `
        <button
            type="button"
            class="nsfw-repression-pill ${r.id === DEFAULT_REPRESSION_LEVEL ? 'is-active' : ''}"
            data-repression-select="${escapeAttr(r.id)}"
            data-rep-lv="${r.level}"
            aria-pressed="${r.id === DEFAULT_REPRESSION_LEVEL}"
            aria-description="${escapeAttr(r.desc)}"
            title="${escapeAttr(r.desc)}"
        >${escapeHtml(r.label)}</button>`).join('');

    return `
    <div class="nsfw-repression-block">
        <div class="nsfw-repression-head">
            <span class="nsfw-sensory-label">性压抑程度</span>
            <span class="nsfw-count-tag" data-role="repression-badge">随人设</span>
        </div>
        <div class="nsfw-repression-wrap" role="group" aria-label="性压抑程度">
            ${pills}
        </div>
        <div class="nsfw-help-note" data-role="repression-desc">由模型按角色原设的生活状态与阅历自定性欲强弱</div>
    </div>`;
}

function buildFetishPickerHtml() {
    const groupsHtml = FETISH_GROUPS.map(grp => {
        const items = FETISH_TAGS.filter(t => t.group === grp.id);
        const pills = items.map(t => `
            <button
                type="button"
                class="nsfw-kink-pill ${grp.id === 'niche' ? 'is-niche' : ''}"
                data-fetish-toggle="${escapeAttr(t.id)}"
                aria-pressed="false"
                aria-description="${escapeAttr(t.desc)}"
                title="${escapeAttr(t.desc)}"
            >${escapeHtml(t.label)}</button>`).join('');
        return `
        <div class="nsfw-kink-group">
            <span class="nsfw-kink-group-label">${escapeHtml(grp.label)}</span>
            <div class="nsfw-kink-wrap">${pills}</div>
        </div>`;
    }).join('');

    return `
    <div class="nsfw-kink-block">
        <div class="nsfw-kink-head">
            <span class="nsfw-sensory-label">性癖与暗癖</span>
            <div class="nsfw-head-actions">
                <span class="nsfw-count-tag" data-role="fetish-count">随人设</span>
                <button type="button" class="nsfw-text-btn" data-action="clear-fetishes">清空</button>
            </div>
        </div>
        <div class="nsfw-kink-tools">
            <button type="button" class="nsfw-chip-btn" data-action="roll-random-fetishes" title="默认从「小众暗癖」中随机抽取 2 项不好启齿的私密暗癖">🎲 随机暗癖</button>
            <button type="button" class="nsfw-chip-btn is-blush" data-action="run-soul-xray" title="结合角色性格反差推演 3 组难以启齿的小众暗癖与死穴方案">⚡ 生成暗癖</button>
        </div>
        <div class="nsfw-xray-tray" data-role="xray-tray" hidden></div>
        ${groupsHtml}
        <div class="nsfw-help-note" data-role="fetish-desc">不选则随人设；「生成暗癖 / 随机暗癖」默认针对小众暗癖</div>
    </div>`;
}

function buildSensoryTagsHtml() {
    const chips = SENSORY_FOCUS_TAGS.map(t => `
        <button type="button" class="nsfw-sensory-pill" data-sensory-toggle="${t.id}" aria-pressed="false" aria-description="${escapeAttr(t.prompt)}" title="${escapeAttr(t.prompt)}">
            ${escapeHtml(t.label)}
        </button>
    `).join('');
    return `
    <div class="nsfw-sensory-block">
        <span class="nsfw-sensory-label">描写侧重</span>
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
            <span class="nsfw-step-title">选择角色</span>
            <div class="nsfw-head-actions">
                <button type="button" class="nsfw-chip-btn is-blush" data-action="scan-whole-book" title="自动分辨全书人物 vs 世界观设定、体检世界书触发隐患并支持一键批量续写">扫描全书</button>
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

        <!-- 全书人物 vs 世界观智能分拣 + 机械隐患体检面板 -->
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

        <!-- v3.0 实况聊天记忆萃取 & 同书双角色暗涌对比 -->
        <details class="nsfw-sub-details nsfw-context-link-box">
            <summary>
                <span>实况聊天记忆萃取 & 同书他人对比视角</span>
                <span class="nsfw-count-tag" data-role="context-link-badge" hidden>已启用</span>
            </summary>
            <div class="nsfw-sub-body">
                <label class="nsfw-check-line">
                    <input type="checkbox" data-bind="useChatMemory" />
                    <span>💬 萃取当前聊天最近暧昧实况（把刚发生的擦边接触与嘴硬反应化进她的身体记忆）</span>
                </label>
                <div class="nsfw-help-note nsfw-chat-digest-preview" data-role="chat-memory-preview" hidden></div>

                <label class="nsfw-stack-field">
                    <span class="nsfw-field-label">👀 同书暗中参照对比角色（写出羡慕/自卑身材对比或怕隔墙被听见的心虚）</span>
                    <select class="nsfw-select" data-bind="contrastUid" aria-label="选择同书对比角色">
                        <option value="">不关联其他角色（仅专注本人）</option>
                    </select>
                </label>
            </div>
        </details>
    </section>

    ${buildProseStyleCardHtml()}

    <!-- 第三步：性压抑程度（靠前于性癖）、常规性癖与小众暗癖、表里反差、补充倾向 & 今日盲盒 -->
    <section class="nsfw-step-card">
        <div class="nsfw-step-head">
            <span class="nsfw-step-num">3</span>
            <span class="nsfw-step-title">压抑、性癖与倾向</span>
            <div class="nsfw-head-actions">
                <button type="button" class="nsfw-text-btn" data-action="reset-prompt-options" title="重置压抑等级、性癖、反差与倾向">重置本栏</button>
            </div>
        </div>

        ${buildRepressionPickerHtml()}

        ${buildFetishPickerHtml()}

        <!-- 表里反差（默认随人设，点已选预设可取消退回随人设） -->
        <div class="nsfw-will-block">
            <span class="nsfw-sensory-label">表里反差</span>
            <div class="nsfw-will-wrap" role="group" aria-label="表里反差">
                ${WILLPOWER_SURFACE_INNER_STATES.map(w => `
                <button
                    type="button"
                    class="nsfw-will-pill ${w.id === DEFAULT_WILLPOWER_STATE ? 'is-active' : ''}"
                    data-willpower-select="${escapeAttr(w.id)}"
                    aria-pressed="${w.id === DEFAULT_WILLPOWER_STATE}"
                    aria-description="${escapeAttr(w.desc)}"
                    title="${escapeAttr(w.desc)}"
                >${escapeHtml(w.label)}</button>`).join('')}
            </div>
            <div class="nsfw-help-note" data-role="willpower-desc">
                不套预设，按角色原性格自由拿捏表里反差
            </div>
        </div>

        ${buildSensoryTagsHtml()}

        <div class="nsfw-tendency-block">
            <div class="nsfw-between-row">
                <span class="nsfw-sensory-label">补充倾向</span>
                <button type="button" class="nsfw-text-btn" data-action="clear-tendency">清空</button>
            </div>
            <textarea
                class="nsfw-textarea nsfw-tendency-ta"
                data-bind="tendency"
                rows="2"
                placeholder="可选：补充额外性格细节或情景偏好（自动拼入下方提示词模板）"
            ></textarea>
        </div>

        <!-- 今日贴身衣橱 · 鞋袜叠穿 · 香氛盲盒速览条 -->
        <div class="nsfw-mini-gacha-bar">
            <div class="nsfw-mini-gacha-top">
                <span class="nsfw-sensory-label">今日盲盒</span>
                <div class="nsfw-head-actions">
                    <button type="button" class="nsfw-chip-btn" data-action="roll-wardrobe-gacha" title="重摇一套今日内衣/鞋袜叠穿/香水与0~3分钟微时态">🎲 重摇</button>
                    <button type="button" class="nsfw-chip-btn is-blush" data-action="open-gacha-tab" title="打开四槽加锁拉霸机、概率暗癖小彩蛋与 GVU 九部位体测建档工坊">盲盒体测 ›</button>
                </div>
            </div>
            <div class="nsfw-mini-gacha-summary" data-role="mini-gacha-summary">正在装填今日衣袜与香氛签…</div>
            <label class="nsfw-check-line">
                <input type="checkbox" data-bind="useWardrobeGachaInGen" />
                <span>把当前摇出的贴身内衣、鞋袜叠穿与香氛微时态揉进本次自述</span>
            </label>
        </div>
    </section>

    <!-- 第四步：细腻身体部位 · 正反双面交互式人体热区图 · 死穴梯度 · 四阶破防因果链 -->
    <section class="nsfw-step-card">
        <div class="nsfw-step-head">
            <span class="nsfw-step-num">4</span>
            <span class="nsfw-step-title">身体部位与死穴</span>
            <div class="nsfw-head-actions">
                <div class="nsfw-view-mini-switch" role="group" aria-label="部位点选视图切换">
                    <button type="button" class="nsfw-mini-view-btn is-active" data-part-view="pills">标签</button>
                    <button type="button" class="nsfw-mini-view-btn" data-part-view="bodymap">人体图</button>
                </div>
                <span class="nsfw-count-tag" data-role="part-count">已选 5 处</span>
                <button type="button" class="nsfw-text-btn" data-action="parts-all">全选</button>
                <button type="button" class="nsfw-text-btn" data-action="parts-clear">清空</button>
            </div>
        </div>

        <div class="nsfw-parts-pills-view" data-role="parts-pills-view">
            <div class="nsfw-parts-container">
                ${buildBodyPartsPickerHtml()}
            </div>
            <div class="nsfw-tier-strip" data-role="pills-tier-strip"></div>
        </div>

        <div class="nsfw-parts-map-view" data-role="parts-map-view" hidden></div>

        <div class="nsfw-custom-part-row">
            <input
                type="text"
                class="nsfw-input"
                data-bind="customParts"
                placeholder="+ 补充其他具体部位（如：足弓、丝袜勒痕、腰窝… 顿号分隔）"
                aria-label="自由补充其他身体部位"
            />
        </div>

        <label class="nsfw-check-line nsfw-collapse-toggle-line">
            <input type="checkbox" data-bind="includeCollapseChain" checked />
            <span>⛓️ 同时生成「四阶防线失守与破防因果链」（教 AI 循序渐进破防，严禁第一回合秒发情）</span>
        </label>
    </section>

    <!-- 第五步：无角色名思考与写作提示词模板（勾选上方选项即在预设槽位实时拼接，发送时与原人物条目并送） -->
    <details class="nsfw-step-card nsfw-template-card" data-role="prompt-template-details">
        <summary class="nsfw-template-summary">
            <span class="nsfw-template-sum-left">
                <span class="nsfw-step-num">5</span>
                <span class="nsfw-step-title">提示词模板</span>
            </span>
            <span class="nsfw-count-tag" data-role="template-slot-badge">实时拼接</span>
        </summary>
        <div class="nsfw-template-body">
            <div class="nsfw-between-row">
                <span class="nsfw-help-note">不写角色名，只写思考与写法；上方所选项自动拼入预设槽位，发送时与原世界书人物条目一并发给 AI</span>
                <div class="nsfw-head-actions">
                    <button type="button" class="nsfw-text-btn" data-action="copy-prompt-template">复制模板</button>
                    <button type="button" class="nsfw-text-btn" data-action="reset-composed-prompt">恢复拼接</button>
                </div>
            </div>
            <textarea
                class="nsfw-textarea nsfw-template-ta"
                rows="10"
                data-bind="composedPrompt"
                aria-label="思考与写作提示词模板"
            ></textarea>
        </div>
    </details>

    <!-- 折叠高级项：落盘目标、接口配置与底层系统词 -->
    <details class="nsfw-adv-details" data-scope="${scope}">
        <summary class="nsfw-adv-summary">
            <span>接口、写入方式与底层系统词</span>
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

            <label class="nsfw-check-line" data-role="pacing-director-wrap">
                <input type="checkbox" data-bind="injectPacingDirector" checked />
                <span>分条落盘时自动附挂 @D0「现实感限制器与防速通导演术」（强力遏制 AI 一楼快进整场戏）</span>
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
                <summary>底层文风与主观活人感系统提示词</summary>
                <div class="nsfw-sub-body">
                    <div class="nsfw-between-row">
                        <span class="nsfw-help-note">控制主观自评特点、反雷同、压抑烈度校准与去古风规范（留空即用内置规范）</span>
                        <button type="button" class="nsfw-text-btn" data-action="fill-default-sys">填入默认模板</button>
                    </div>
                    <textarea class="nsfw-textarea" rows="6" data-bind="systemPrompt" placeholder="留空默认启用内置千人千面反同质化 + 压抑烈度联动 + 时代用词校准规范"></textarea>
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
            <button type="button" class="nsfw-menu-item" data-action="copy-markdown">复制全文</button>
            <button type="button" class="nsfw-menu-item" data-action="restyle-current-draft">换文风重写</button>
            <button type="button" class="nsfw-menu-item" data-action="change-tendency-regenerate">改倾向重写</button>
            <button type="button" class="nsfw-menu-item" data-action="save-stage-gated-now">存为分层绿灯组</button>
            <button type="button" class="nsfw-menu-item" data-action="save-standalone-now">存为单独世界书</button>
            <button type="button" class="nsfw-menu-item" data-action="export-gvu-companion-json">导出 GVU 扩展书</button>
            <button type="button" class="nsfw-menu-item" data-action="export-standalone-json">导出角色书 JSON</button>
            <button type="button" class="nsfw-menu-item" data-action="export-mvu-ejs-json">导出 MVU 世界书</button>
            <button type="button" class="nsfw-menu-item" data-action="export-v2-bundle-json">导出 V2 角色书</button>
            <button type="button" class="nsfw-menu-item" data-action="restore-pristine-backup" data-role="restore-btn" hidden>恢复原文备份</button>
            <button type="button" class="nsfw-menu-item is-danger" data-action="clear-draft">清空草稿</button>
        </div>
    </details>`;
}

function buildResultStageHtml(scope) {
    const simChips = SIM_ACTIONS.map(act => `
        <button type="button" class="nsfw-sim-chip" data-action="pick-sim-preset" data-sim-text="${escapeAttr(act)}">${escapeHtml(act)}</button>
    `).join('');
    const sceneChips = SIM_SCENE_PRESETS.map(sc => `
        <button type="button" class="nsfw-scene-pill ${sc.id === 'dim_lamp' ? 'is-active' : ''}" data-sim-scene="${escapeAttr(sc.id)}" aria-pressed="${sc.id === 'dim_lamp'}">${escapeHtml(sc.label)}</button>
    `).join('');
    const isStudio = scope === 'studio';

    return `
    <div class="nsfw-result-shell" data-result-scope="${scope}">
        <div class="nsfw-view-bar">
            <div class="nsfw-seg-tabs" role="tablist" aria-label="世界书成稿与娱乐工坊切换">
                <button type="button" role="tab" class="nsfw-seg-tab is-active" data-tab-target="cards" aria-selected="true">分卡</button>
                <button type="button" role="tab" class="nsfw-seg-tab" data-tab-target="diary" aria-selected="false">手账</button>
                <button type="button" role="tab" class="nsfw-seg-tab" data-tab-target="gacha" aria-selected="false">盲盒</button>
                <button type="button" role="tab" class="nsfw-seg-tab" data-tab-target="sim" aria-selected="false">试戏</button>
                <button type="button" role="tab" class="nsfw-seg-tab" data-tab-target="markdown" aria-selected="false">全文</button>
                <button type="button" role="tab" class="nsfw-seg-tab" data-tab-target="diff" aria-selected="false">对比</button>
            </div>
            <select class="nsfw-mini-select" data-role="version-select" aria-label="历史版本切换" hidden></select>
        </div>

        <div class="nsfw-stage-panels-wrap">
            <div class="nsfw-stage-panels ${isStudio ? 'nsfw-fade-scroller' : ''}" ${isStudio ? 'data-fade-scroller="studio-main"' : ''}>
                <div role="tabpanel" class="nsfw-tabpanel" data-panel="cards">
                    <div class="nsfw-cards-viewport" data-role="cards-canvas"></div>
                </div>

                <div role="tabpanel" class="nsfw-tabpanel" data-panel="diary" hidden>
                    <div class="nsfw-diary-viewport" data-role="diary-canvas"></div>
                </div>

                <div role="tabpanel" class="nsfw-tabpanel" data-panel="gacha" hidden>
                    <div class="nsfw-gacha-viewport" data-role="gacha-canvas"></div>
                </div>

                <div role="tabpanel" class="nsfw-tabpanel" data-panel="markdown" hidden>
                    <div class="nsfw-md-box">
                        <div class="nsfw-between-row">
                            <span class="nsfw-help-note">可直接手动增删字句，写入世界书时以此处准确全文为准</span>
                            <span class="nsfw-help-note" data-role="md-char-count">0 字</span>
                        </div>
                        <textarea class="nsfw-textarea nsfw-md-editor" data-role="markdown-editor" rows="12" placeholder="生成后的准确第一人称 Markdown 自述会显示在这里…"></textarea>
                    </div>
                </div>

                <div role="tabpanel" class="nsfw-tabpanel" data-panel="diff" hidden>
                    <div class="nsfw-diff-viewport" data-role="diff-canvas"></div>
                </div>

                <div role="tabpanel" class="nsfw-tabpanel" data-panel="sim" hidden>
                    <div class="nsfw-sim-box">
                        <!-- v3.1 实景光影/声学物理预设栏 -->
                        <div class="nsfw-sim-scene-bar" role="group" aria-label="试戏实景物理环境">
                            ${sceneChips}
                        </div>

                        <!-- v3.1 破防追击双仪表盘 + 跨楼层衣袜牵绊/体表留痕总账 -->
                        <div class="nsfw-sim-meters" data-role="sim-meters">
                            <div class="nsfw-sim-meter-head">
                                <span class="nsfw-sim-stage-tag" data-role="sim-stage-tag">第一阶 · 人前伪装壳</span>
                                <div class="nsfw-head-actions">
                                    <button type="button" class="nsfw-chip-btn is-blush" data-action="extract-sim-tell" data-role="extract-sim-btn" title="把刚才多轮追击中撞出的鲜活新破绽淬炼成一张第一人称卡片补回她的自述" hidden>✨ 存入自述</button>
                                    <button type="button" class="nsfw-text-btn" data-action="reset-sim" data-role="reset-sim-btn" hidden>重置</button>
                                </div>
                            </div>
                            <div class="nsfw-sim-bars">
                                <div class="nsfw-sim-bar-item">
                                    <div class="nsfw-between-row">
                                        <span>🛡️ 心理防线余量</span>
                                        <strong data-role="sim-defense-val">100%</strong>
                                    </div>
                                    <div class="nsfw-meter-track"><div class="nsfw-meter-fill is-defense" data-role="sim-defense-bar" style="width:100%"></div></div>
                                </div>
                                <div class="nsfw-sim-bar-item">
                                    <div class="nsfw-between-row">
                                        <span>🔥 生理失守度</span>
                                        <strong data-role="sim-betrayal-val">0%</strong>
                                    </div>
                                    <div class="nsfw-meter-track"><div class="nsfw-meter-fill is-betrayal" data-role="sim-betrayal-bar" style="width:0%"></div></div>
                                </div>
                            </div>
                            <div class="nsfw-sim-ledger">
                                <span class="nsfw-ledger-pill">👗 衣袜牵绊：<strong data-role="sim-garment-val">日常穿戴完整</strong></span>
                                <span class="nsfw-ledger-pill">💋 体表留痕：<strong data-role="sim-trace-val">干爽无留痕</strong></span>
                            </div>
                        </div>

                        <div class="nsfw-sim-output nsfw-sim-thread" data-role="sim-output">
                            <span class="oui-muted">选一句下方的试探起手式（或从「盲盒」带入今日贴身衣袜穿搭），连续多轮追击看看她从嘴硬防备到步步失守的反应。</span>
                        </div>

                        <div class="nsfw-sim-presets" data-role="sim-pursuit-chips">${simChips}</div>

                        <div class="nsfw-inline-row">
                            <input type="text" class="nsfw-input" data-role="sim-input" value="${escapeAttr(SIM_ACTIONS[0])}" placeholder="输入你下一步的试探或追击动作…" />
                            <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-btn-compact" data-action="run-sim" data-role="run-sim-btn">试探</button>
                        </div>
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
                placeholder="哪儿想微调？写一句让它改（如：再多写点自卑遮掩脾气、加上脚踝袜口勒痕）"
            />
            <button type="button" class="nsfw-chip-btn is-blush" data-action="director-send">微调</button>
        </div>

        ${isStudio ? `
        <div class="nsfw-write-bar" data-role="studio-write-bar">
            <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-write-main" data-action="write-worldbook" disabled>
                写入当前条目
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
                            请选角色
                        </button>
                        <button type="button" class="nsfw-btn nsfw-btn-danger" data-action="stop-stream" hidden>
                            停止
                        </button>
                    </div>
                    <div class="nsfw-dock-row" data-role="inline-write-dock" hidden>
                        <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-write-main" data-action="write-worldbook" disabled>
                            写入当前条目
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
                                请选角色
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
                <h3 class="nsfw-sheet-title">补充本次倾向？</h3>
                <div class="nsfw-head-actions">
                    <button type="button" class="nsfw-chip-btn is-blush" data-action="run-soul-xray">⚡ 生成暗癖</button>
                    <button type="button" class="nsfw-close-btn" data-action="cancel-tendency-modal" aria-label="关闭">✕</button>
                </div>
            </div>
            <p class="nsfw-sheet-desc" id="nsfw_tendency_modal_sub">
                可补充一两句额外性格侧重或情景偏好（自动拼入提示词模板；也可点「⚡ 生成暗癖」推演小众暗癖，或直接生成顺着原性格写）。
            </p>
            <div class="nsfw-xray-tray" data-role="xray-tray" hidden></div>
            <textarea
                id="nsfw_tendency_modal_ta"
                class="nsfw-textarea"
                rows="3"
                placeholder="可选：补充性格滤镜、特定服饰场景或心理拉扯点（不填则完全按当前压抑等级、已选选项与原人设自由展开）"
            ></textarea>
            <div class="nsfw-sheet-actions">
                <button type="button" class="nsfw-btn nsfw-btn-ghost" data-action="skip-tendency-generate">直接生成</button>
                <button type="submit" class="nsfw-btn nsfw-btn-primary" data-action="confirm-tendency-generate">确认生成</button>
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
            clrBtn.textContent = `清空 (${importedCount})`;
        }
    }

    let descText = '';
    if (mode === 'universal') {
        descText = '默认最通用现代自然白话 · 自动校准时代器物用词，100% 杜绝无脑古风串味（古风角色可切到「指定文风 → 中式古风」或「AI自选」）';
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

function renderRepressionControls() {
    const rid = normalizeRepressionLevel(state.config.repressionLevel);
    const meta = REPRESSION_LEVEL_INDEX.get(rid) || REPRESSION_LEVELS[0];
    for (const pill of $$('[data-repression-select]')) {
        const active = pill.dataset.repressionSelect === rid;
        pill.classList.toggle('is-active', active);
        pill.setAttribute('aria-pressed', String(active));
    }
    for (const badge of $$('[data-role="repression-badge"]')) {
        badge.textContent = meta.level > 0 ? `Lv.${meta.level} ${meta.label}` : '随人设';
    }
    for (const descEl of $$('[data-role="repression-desc"]')) {
        descEl.textContent = meta.desc;
    }
}

function renderFetishTagPills() {
    const pickedIds = normalizeFetishIds(state.config.fetishTags || []);
    const picked = new Set(pickedIds);
    for (const pill of $$('[data-fetish-toggle]')) {
        const on = picked.has(pill.dataset.fetishToggle);
        pill.classList.toggle('is-active', on);
        pill.setAttribute('aria-pressed', String(on));
    }
    for (const badge of $$('[data-role="fetish-count"]')) {
        badge.textContent = picked.size > 0 ? `已选 ${picked.size}` : '随人设';
    }
    let descText = '不选则随人设；「生成暗癖 / 随机暗癖」默认针对小众暗癖';
    if (state.lastFocusedFetishId && FETISH_TAG_INDEX.has(state.lastFocusedFetishId)) {
        const meta = FETISH_TAG_INDEX.get(state.lastFocusedFetishId);
        descText = `${meta.label}：${meta.desc}`;
    } else if (pickedIds.length > 0) {
        const labels = pickedIds.map(id => FETISH_TAG_INDEX.get(id)?.label).filter(Boolean);
        descText = `已叠加：${labels.join(' · ')}`;
    }
    for (const descEl of $$('[data-role="fetish-desc"]')) {
        descEl.textContent = descText;
    }
}

function renderLensAndRegisterControls() {
    const cfg = state.config;
    for (const sel of $$('[data-bind="organRegister"]')) {
        sel.value = cfg.organRegister || 'natural_colloquial';
    }
}

function renderContextLinkControls() {
    const cfg = state.config;
    const chatInfo = extractRecentChatContext(10);

    for (const chk of $$('[data-bind="useChatMemory"]')) {
        chk.checked = Boolean(cfg.useChatMemory);
    }

    for (const prev of $$('[data-role="chat-memory-preview"]')) {
        if (!cfg.useChatMemory) {
            prev.hidden = true;
        } else {
            prev.hidden = false;
            prev.textContent = chatInfo.available
                ? `已捕获最近 ${chatInfo.count} 条聊天实况：\n${chatInfo.digest.slice(0, 260)}${chatInfo.digest.length > 260 ? '…' : ''}`
                : '当前环境暂无可读取的最近聊天消息（在酒馆打开任意对话后即可自动萃取最近 10 轮擦边细节）。';
        }
    }

    const peerEntries = getEffectiveClassifiedEntries().filter(
        e => e.effectiveIsChar && e.uid !== state.entryUid,
    );
    const contrastVal = cfg.contrastUid !== null && cfg.contrastUid !== undefined && peerEntries.some(e => e.uid === Number(cfg.contrastUid))
        ? String(cfg.contrastUid)
        : '';
    if (contrastVal === '' && cfg.contrastUid !== null) {
        cfg.contrastUid = null;
    }

    const optsHtml = [
        '<option value="">不关联其他角色（仅专注本人）</option>',
        ...peerEntries.map(e => `<option value="${e.uid}">对照同书角色：${escapeHtml(e.label)}</option>`),
    ].join('');

    for (const sel of $$('[data-bind="contrastUid"]')) {
        sel.innerHTML = optsHtml;
        sel.value = contrastVal;
    }

    const active = Boolean(cfg.useChatMemory) || contrastVal !== '';
    for (const badge of $$('[data-role="context-link-badge"]')) {
        badge.hidden = !active;
        if (active) {
            const parts = [];
            if (cfg.useChatMemory) parts.push('聊天记忆');
            if (contrastVal !== '') parts.push('他人对照');
            badge.textContent = `已启用: ${parts.join('+')}`;
        }
    }
}

function renderXrayTray() {
    const list = Array.isArray(state.xrayHypotheses) ? state.xrayHypotheses : [];
    const show = state.xrayBusy || list.length > 0;

    for (const btn of $$('[data-action="run-soul-xray"]')) {
        btn.disabled = state.xrayBusy || state.busy;
        btn.textContent = state.xrayBusy ? '⚡ 生成中…' : '⚡ 生成暗癖';
    }

    for (const tray of $$('[data-role="xray-tray"]')) {
        tray.hidden = !show;
        if (!show) {
            tray.innerHTML = '';
            continue;
        }
        if (state.xrayBusy) {
            tray.innerHTML = '<div class="nsfw-xray-loading">正在结合人设反差推演 3 组不好启齿的小众暗癖与敏感死穴…</div>';
            continue;
        }

        tray.innerHTML = list.map((hyp, idx) => {
            const applied = state.xrayAppliedIdx === idx;
            const fatalName = MODULE_INDEX.get(hyp.fatalPart)?.short || hyp.fatalPart;
            const denialName = MODULE_INDEX.get(hyp.denialPart)?.short || hyp.denialPart;
            const tabooName = MODULE_INDEX.get(hyp.tabooPart)?.short || hyp.tabooPart;
            const nicheLabels = Array.isArray(hyp.nicheKinks)
                ? hyp.nicheKinks.map(id => FETISH_TAG_INDEX.get(id)?.label).filter(Boolean)
                : [];
            return `
            <article class="nsfw-xray-card ${applied ? 'is-applied' : ''}">
                <div class="nsfw-xray-top">
                    <span class="nsfw-xray-angle">${escapeHtml(hyp.angle)}</span>
                    <strong class="nsfw-xray-title">${escapeHtml(hyp.title)}</strong>
                </div>
                <p class="nsfw-xray-desc">${escapeHtml(hyp.tendency)}</p>
                <div class="nsfw-xray-meta">
                    ${nicheLabels.length > 0 ? `<span class="nsfw-bmap-key is-taboo">暗癖:${escapeHtml(nicheLabels.join('·'))}</span>` : ''}
                    <span class="nsfw-bmap-key is-fatal">🔥死穴:${escapeHtml(fatalName)}</span>
                    <span class="nsfw-bmap-key is-denial">⚡嘴硬:${escapeHtml(denialName)}</span>
                    <span class="nsfw-bmap-key is-taboo">🔒禁区:${escapeHtml(tabooName)}</span>
                </div>
                <button
                    type="button"
                    class="nsfw-btn ${applied ? 'nsfw-btn-ghost' : 'nsfw-btn-primary'} nsfw-btn-compact nsfw-xray-apply-btn"
                    data-xray-apply="${idx}"
                >${applied ? '✓ 已套用' : '套用暗癖'}</button>
            </article>`;
        }).join('');
    }
}

function buildSelectedPartsTierChipsHtml() {
    const pickedSet = new Set(state.config.modules || []);
    const orderedSelected = MODULES.filter(m => pickedSet.has(m.id));
    if (orderedSelected.length === 0) {
        return '<span class="nsfw-help-note">点选上方身体部位后，可在此一键标定「🔥致命死穴 / ⚡嘴硬破绽 / 🔒羞耻禁区」梯度。</span>';
    }
    const zoneRatings = state.config.zoneRatings || {};
    return [
        '<span class="nsfw-tier-strip-lead">点已选胶囊切换敏感梯度：</span>',
        ...orderedSelected.map(mod => {
            const curTier = zoneRatings[mod.id] || 'normal';
            const tierMeta = SENSITIVITY_TIER_INDEX.get(curTier) || SENSITIVITY_TIER_INDEX.get('normal');
            return `
            <div class="nsfw-tier-chip tier-${escapeAttr(curTier)}">
                <button
                    type="button"
                    class="nsfw-tier-cycle-btn"
                    data-tier-cycle="${escapeAttr(mod.id)}"
                    title="点击切换该部位敏感梯度：常规敏感 → 🔥致命死穴 → ⚡嘴硬破绽 → 🔒羞耻禁区"
                >
                    <span class="nsfw-tier-part">${escapeHtml(mod.short)}</span>
                    <span class="nsfw-tier-badge">${escapeHtml(tierMeta.short)}</span>
                </button>
            </div>`;
        }),
    ].join('');
}

function renderBodyPartPills() {
    const viewMode = state.config.partViewMode === 'bodymap' ? 'bodymap' : 'pills';
    const picked = new Set(state.config.modules || []);
    const zoneRatings = state.config.zoneRatings || {};
    const customList = parseCustomPartNames(state.config.customParts);

    for (const vBtn of $$('[data-part-view]')) {
        const active = vBtn.dataset.partView === viewMode;
        vBtn.classList.toggle('is-active', active);
        vBtn.setAttribute('aria-pressed', String(active));
    }
    for (const pView of $$('[data-role="parts-pills-view"]')) {
        pView.hidden = viewMode !== 'pills';
    }
    for (const mView of $$('[data-role="parts-map-view"]')) {
        mView.hidden = viewMode !== 'bodymap';
        if (viewMode === 'bodymap') {
            mView.innerHTML = renderSensualBodyMapHtml({
                selectedIds: state.config.modules || [],
                zoneRatings,
            });
        }
    }

    for (const pill of $$('.nsfw-part-pill[data-part-toggle]')) {
        const id = pill.dataset.partToggle;
        const mod = MODULE_INDEX.get(id);
        const on = picked.has(id);
        const tier = on ? (zoneRatings[id] || 'normal') : 'normal';
        pill.classList.toggle('is-selected', on);
        pill.classList.toggle('tier-fatal', on && tier === 'fatal');
        pill.classList.toggle('tier-denial', on && tier === 'denial');
        pill.classList.toggle('tier-taboo', on && tier === 'taboo');
        pill.setAttribute('aria-pressed', String(on));
        if (mod) {
            const icon = !on ? '' : tier === 'fatal' ? '🔥 ' : tier === 'denial' ? '⚡ ' : tier === 'taboo' ? '🔒 ' : '';
            pill.textContent = `${icon}${mod.short}`;
        }
    }

    const pillsTierHtml = buildSelectedPartsTierChipsHtml();
    for (const strip of $$('[data-role="pills-tier-strip"]')) {
        strip.innerHTML = pillsTierHtml;
    }

    const total = picked.size + customList.length;
    for (const badge of $$('[data-role="part-count"]')) {
        badge.textContent = total > 0 ? `已选 ${total} 处` : '未选部位';
    }
}

function renderWillpowerAndMiniGacha() {
    const wid = WILLPOWER_STATE_INDEX.has(state.config.willpowerState)
        ? state.config.willpowerState
        : DEFAULT_WILLPOWER_STATE;
    const willMeta = WILLPOWER_STATE_INDEX.get(wid) || WILLPOWER_SURFACE_INNER_STATES[0];

    for (const pill of $$('[data-willpower-select]')) {
        const active = pill.dataset.willpowerSelect === wid;
        pill.classList.toggle('is-active', active);
        pill.setAttribute('aria-pressed', String(active));
    }
    for (const desc of $$('[data-role="willpower-desc"]')) {
        desc.textContent = willMeta.desc;
    }

    const roll = state.wardrobeRoll;
    const summaryText = roll?.lingerie
        ? `👙 ${roll.lingerie.tag} · 🧦 ${roll.hosiery.tag} · 🌸 ${roll.scent.tag.split('+')[0].trim()}`
        : '尚未抽签（点击「🎲 摇一签」抽取今日贴身衣袜与香氛盲盒）';
    for (const sumEl of $$('[data-role="mini-gacha-summary"]')) {
        sumEl.textContent = summaryText;
    }
    for (const chk of $$('[data-bind="useWardrobeGachaInGen"]')) {
        chk.checked = Boolean(state.config.useWardrobeGachaInGen);
    }
}

function renderGachaAndGvuTab({ force = false } = {}) {
    const activeEl = document.activeElement;
    if (!force && activeEl && activeEl.matches('input, textarea, select') && activeEl.closest('[data-role="gacha-canvas"]')) {
        return;
    }
    const era = detectWardrobeEra(state.entryBaseText || state.entryContent, state.entryLabel);
    if (!state.wardrobeRoll) {
        state.wardrobeRoll = rollDailyWardrobeGacha({ era });
    }
    const sub = currentSubject();
    if (!state.easterEggs || state.easterEggs.length === 0) {
        state.easterEggs = generateLocalEasterEggs(sub.name || '她', era);
    }
    if (!state.gvuProfile) {
        state.gvuProfile = synthesizeGvuBodyProfile({
            subjectName: sub.name || '角色',
            entryBaseText: state.entryBaseText,
            resultMarkdown: state.result,
            wardrobeRoll: state.wardrobeRoll,
            willpowerStateId: state.config.willpowerState,
            repressionLevelId: state.config.repressionLevel,
            hasExplicitPartner: sub.hasExplicitPartner,
        });
    }

    const gachaHtml = renderWardrobeGachaHtml({
        roll: state.wardrobeRoll,
        locks: state.gachaLocks,
        eggs: state.easterEggs,
        eggBusy: state.eggBusy,
        useInGeneration: Boolean(state.config.useWardrobeGachaInGen),
    });
    const gvuHtml = renderGvuDossierCardHtml(state.gvuProfile);
    const fullHtml = `${gachaHtml}<div class="nsfw-divider"></div>${gvuHtml}`;

    for (const box of $$('[data-role="gacha-canvas"]')) {
        box.innerHTML = fullHtml;
    }
}

function renderPlayfulDiaryTab() {
    const sub = currentSubject();
    const subjectName = sub.name || '角色';
    const html = renderPlayfulDiaryPanelHtml({
        subjectName,
        diaryCount: state.config.diaryCount || 4,
        pinnedFormatIds: state.config.diaryPinnedFormats || [],
        diaryItems: state.diaryItems || [],
        diaryBusy: state.diaryBusy,
        renderMarkdownFn: renderSafeMarkdown,
    });
    for (const box of $$('[data-role="diary-canvas"]')) {
        box.innerHTML = html;
    }
}

function renderSandboxArena() {
    const hasTurns = state.simHistory.length > 0;
    const def = Math.max(0, Math.min(100, Number(state.simDefense) || 0));
    const bet = Math.max(0, Math.min(100, Number(state.simBetrayal) || 0));

    for (const scBtn of $$('[data-sim-scene]')) {
        const active = scBtn.dataset.simScene === state.simScene;
        scBtn.classList.toggle('is-active', active);
        scBtn.setAttribute('aria-pressed', String(active));
    }

    for (const tag of $$('[data-role="sim-stage-tag"]')) {
        tag.textContent = state.simStage || '第一阶 · 人前伪装壳';
    }
    for (const val of $$('[data-role="sim-defense-val"]')) {
        val.textContent = `${def}%`;
    }
    for (const bar of $$('[data-role="sim-defense-bar"]')) {
        bar.style.width = `${def}%`;
    }
    for (const val of $$('[data-role="sim-betrayal-val"]')) {
        val.textContent = `${bet}%`;
    }
    for (const bar of $$('[data-role="sim-betrayal-bar"]')) {
        bar.style.width = `${bet}%`;
    }
    for (const gEl of $$('[data-role="sim-garment-val"]')) {
        gEl.textContent = state.simGarment || state.wardrobeRoll?.hosiery?.tag || '日常穿戴完整';
    }
    for (const tEl of $$('[data-role="sim-trace-val"]')) {
        tEl.textContent = state.simTrace || '干爽无留痕';
    }

    for (const exBtn of $$('[data-role="extract-sim-btn"]')) {
        exBtn.hidden = !hasTurns || !state.result.trim();
        exBtn.disabled = state.simBusy || state.simExtractBusy || state.busy;
        exBtn.textContent = state.simExtractBusy ? '✨ 存入中…' : '✨ 存入自述';
    }
    for (const rstBtn of $$('[data-role="reset-sim-btn"]')) {
        rstBtn.hidden = !hasTurns || state.simBusy;
    }
    for (const runBtn of $$('[data-role="run-sim-btn"]')) {
        runBtn.disabled = state.simBusy || state.busy;
        runBtn.textContent = state.simBusy ? '试戏中…' : (hasTurns ? '追击' : '试探');
    }

    const activeChips = state.simNextMoves.length > 0 ? state.simNextMoves : SIM_ACTIONS;
    const chipsHtml = activeChips.map(act => `
        <button type="button" class="nsfw-sim-chip ${state.simNextMoves.length > 0 ? 'is-pursuit' : ''}" data-action="pick-sim-preset" data-sim-text="${escapeAttr(act)}">${state.simNextMoves.length > 0 ? '🎯 ' : ''}${escapeHtml(act)}</button>
    `).join('');
    for (const box of $$('[data-role="sim-pursuit-chips"]')) {
        box.innerHTML = chipsHtml;
    }

    for (const simBox of $$('[data-role="sim-output"]')) {
        if (!hasTurns && !state.simOutput.trim()) {
            simBox.innerHTML = '<span class="oui-muted">选一句下方的试探起手式（或从「盲盒」带入今日贴身衣袜穿搭），连续多轮追击看看她从嘴硬防备到步步失守的反应。</span>';
            continue;
        }
        const turnsHtml = state.simHistory.map((turn, idx) => `
            <div class="nsfw-sim-turn">
                <div class="nsfw-sim-user-line">
                    <span class="nsfw-sim-round">第 ${idx + 1} 轮追击</span>
                    <span class="nsfw-sim-user-act">${escapeHtml(turn.userAction)}</span>
                </div>
                <div class="nsfw-sim-char-reply">${renderSafeMarkdown(turn.prose)}</div>
                <div class="nsfw-sim-turn-foot">
                    <span>🛡️ 防线 ${turn.defense}% · 🔥 失守 ${turn.betrayal}%</span>
                    ${turn.garment ? `<span class="nsfw-sim-echo">👗 ${escapeHtml(turn.garment)}</span>` : ''}
                    ${turn.echo ? `<span class="nsfw-sim-echo">呼应：${escapeHtml(turn.echo)}</span>` : ''}
                </div>
            </div>
        `).join('');

        const streamingTail = state.simBusy && state.simOutput.trim()
            ? `<div class="nsfw-sim-turn is-streaming">
                <div class="nsfw-sim-user-line"><span class="nsfw-sim-round">正在演出…</span></div>
                <div class="nsfw-sim-char-reply">${renderSafeMarkdown(state.simOutput)}</div>
               </div>`
            : '';
        simBox.innerHTML = `${turnsHtml}${streamingTail}`;
    }
}

function renderTemplateSlotBadge() {
    const cfg = state.config;
    let activeSlots = (cfg.modules?.length || 0) + parseCustomPartNames(cfg.customParts).length;
    if (cfg.repressionLevel && cfg.repressionLevel !== DEFAULT_REPRESSION_LEVEL) activeSlots += 1;
    if (Array.isArray(cfg.fetishTags) && cfg.fetishTags.length > 0) activeSlots += cfg.fetishTags.length;
    if (cfg.willpowerState && cfg.willpowerState !== DEFAULT_WILLPOWER_STATE) activeSlots += 1;
    if (Array.isArray(cfg.sensoryTags) && cfg.sensoryTags.length > 0) activeSlots += cfg.sensoryTags.length;
    if (String(cfg.tendency ?? '').trim()) activeSlots += 1;
    if (cfg.useWardrobeGachaInGen) activeSlots += 1;
    if (cfg.zoneRatings && Object.keys(cfg.zoneRatings).length > 0) activeSlots += Object.keys(cfg.zoneRatings).length;

    const label = state.promptDirty ? '手改已锁定' : `实时拼接 · ${activeSlots}项`;
    for (const badge of $$('[data-role="template-slot-badge"]')) {
        badge.textContent = label;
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
    for (const el of $$('[data-bind="includeCollapseChain"]')) {
        el.checked = cfg.includeCollapseChain !== false;
    }
    for (const el of $$('[data-bind="useWardrobeGachaInGen"]')) {
        el.checked = Boolean(cfg.useWardrobeGachaInGen);
    }
    for (const el of $$('[data-bind="writeMode"]')) {
        el.value = cfg.writeMode || 'smart_entry';
    }
    for (const el of $$('[data-bind="injectPacingDirector"]')) {
        el.checked = cfg.injectPacingDirector !== false;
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
    for (const pWrap of $$('[data-role="pacing-director-wrap"]')) {
        pWrap.hidden = !['stage_gated', 'standalone_book'].includes(cfg.writeMode);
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
    renderLensAndRegisterControls();
    renderRepressionControls();
    renderWillpowerAndMiniGacha();
    renderContextLinkControls();
    renderXrayTray();
    renderSensoryTagPills();
    renderFetishTagPills();
    renderProfilesSelect();
    renderBodyPartPills();
    renderTemplateSlotBadge();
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

function renderSubjectAndButtons() {
    const hasEntry = state.entryUid !== null && state.entryUid !== undefined;
    const subject = currentSubject();
    const isRewrite = subject.effectiveAction === 'rewrite';
    const hasResult = state.result.trim() !== '';
    const isDiaryTab = state.activeTab === 'diary';
    const isPlayfulTabOpen = isDiaryTab || state.activeTab === 'gacha' || state.activeTab === 'sim';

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
        ? '请选角色'
        : isRewrite
            ? `复写「${subject.name}」`
            : `续写「${subject.name}」`;
    const genTier = getBoxTextTier(state.busy ? '生成中…' : genLabel);

    for (const btn of $$('[data-action="generate-click"]')) {
        btn.disabled = state.busy || !hasEntry;
        btn.textContent = state.busy ? '生成中…' : genLabel;
        btn.dataset.nameTier = genTier;
        if (btn.dataset.role === 'inline-gen-btn') {
            btn.classList.toggle('nsfw-btn-ghost', hasResult && !state.busy);
            btn.classList.toggle('nsfw-btn-primary', !hasResult || state.busy);
        }
    }
    for (const stopBtn of $$('[data-action="stop-stream"]')) {
        stopBtn.hidden = !state.busy;
    }

    let writeLabel = '写入当前条目';
    if (state.config.writeMode === 'standalone_book') {
        writeLabel = `存「${subject.name}」独立书`;
    } else if (state.config.writeMode === 'stage_gated') {
        writeLabel = `存「${subject.name}」分层绿灯`;
    } else if (state.config.writeMode === 'companion') {
        writeLabel = `存「${subject.name}」绿灯子条`;
    } else if (hasEntry) {
        writeLabel = isRewrite
            ? `写入「${subject.name}」`
            : `续写进「${subject.name}」`;
    }
    const writeTier = getBoxTextTier(writeLabel);

    for (const wBtn of $$('[data-action="write-worldbook"]')) {
        wBtn.disabled = state.busy || isDiaryTab || !hasResult || (!hasEntry && state.config.writeMode !== 'standalone_book');
        wBtn.textContent = writeLabel;
        wBtn.dataset.nameTier = writeTier;
    }

    for (const dockRow of $$('[data-role="inline-write-dock"]')) {
        dockRow.hidden = !hasResult || isDiaryTab;
    }
    for (const studioWriteBar of $$('[data-role="studio-write-bar"]')) {
        studioWriteBar.hidden = isDiaryTab;
    }
    for (const refBar of $$('[data-role="refine-bar"]')) {
        refBar.hidden = !hasResult || isPlayfulTabOpen;
    }

    for (const wrap of $$('[data-role="inline-result-wrap"]')) {
        wrap.hidden = !state.busy && !hasResult && !isPlayfulTabOpen;
    }

    const studio = document.getElementById(STUDIO_ID);
    if (studio) {
        studio.dataset.mobileView = state.mobileView;
    }
    for (const backBtn of $$('[data-action="mobile-to-setup"]')) {
        backBtn.hidden = state.mobileView !== 'result';
    }
    for (const goResBtn of $$('[data-role="mobile-to-result-btn"]')) {
        goResBtn.hidden = state.mobileView === 'result' || (!hasResult && !state.busy && !isPlayfulTabOpen);
    }

    for (const rBtn of $$('[data-role="restore-btn"]')) {
        rBtn.hidden = state.backups.length === 0;
    }

    renderProseStyleControls();
    syncAdaptiveSelectDisplays();
    scheduleFadeRefresh();
}

function refreshComposedPrompt({ force = false } = {}) {
    if (state.promptDirty && !force) {
        renderTemplateSlotBadge();
        return;
    }
    const subject = currentSubject();
    const modules = selectedModuleObjects();
    const customParts = parseCustomPartNames(state.config.customParts);
    const contrastEntry = state.config.contrastUid !== null && state.config.contrastUid !== undefined
        ? state.entries.find(e => e.uid === Number(state.config.contrastUid) && e.uid !== state.entryUid) || null
        : null;

    state.composedPromptText = buildComposedPrompt({
        subject,
        rewriteMode: state.config.rewriteMode || 'auto',
        modules,
        customParts,
        tendency: state.config.tendency || '',
        pinnedIds: state.config.pinnedModules || [],
        styleConfig: currentStyleConfig(),
        repressionLevel: state.config.repressionLevel || DEFAULT_REPRESSION_LEVEL,
        sensoryTags: state.config.sensoryTags || [],
        fetishTags: state.config.fetishTags || [],
        organRegister: state.config.organRegister || 'natural_colloquial',
        willpowerState: state.config.willpowerState || DEFAULT_WILLPOWER_STATE,
        useWardrobeGachaInGen: Boolean(state.config.useWardrobeGachaInGen),
        wardrobeRoll: state.wardrobeRoll,
        zoneRatings: state.config.zoneRatings || {},
        includeCollapseChain: state.config.includeCollapseChain !== false,
        useChatMemory: Boolean(state.config.useChatMemory),
        contrastEntry,
    });
    if (force) state.promptDirty = false;
    for (const ta of $$('[data-bind="composedPrompt"]')) {
        if (force || document.activeElement !== ta) {
            ta.value = state.composedPromptText;
        }
    }
    renderTemplateSlotBadge();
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
            allowClinical: state.config.organRegister === 'clinical_cold',
            hasExplicitPartner: subject.hasExplicitPartner,
            entryBaseText: state.entryBaseText,
        })
        : null;
    const hygieneHtml = hygieneAudit ? renderHygieneStripHtml(hygieneAudit, { interactive: !state.busy }) : '';

    const astToRender = state.ast ?? (state.result.trim() ? synthesizeAstFromMarkdown(state.result, { name: subject.name }) : null);
    const cardsHtml = renderOpenUiDossierHtml(astToRender, {
        pinnedModules: state.config.pinnedModules || [],
        zoneRatings: state.config.zoneRatings || {},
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

    renderPlayfulDiaryTab();
    renderGachaAndGvuTab();
    renderRepressionControls();
    renderFetishTagPills();
    renderWillpowerAndMiniGacha();
    renderSandboxArena();
    renderVersionSelect();
    renderProseStyleControls();
    renderLensAndRegisterControls();
    renderXrayTray();
    renderTemplateSlotBadge();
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
        if (active) {
            tab.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
        }
    }
    for (const panel of $$('.nsfw-tabpanel[data-panel]')) {
        panel.hidden = panel.dataset.panel !== tabId;
    }
    renderSubjectAndButtons();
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
        state.rawWorldBookData = null;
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
        state.rawWorldBookData = data;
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
            state.xrayHypotheses = [];
            state.xrayAppliedIdx = -1;
            if (state.config.contrastUid === entry.uid) {
                state.config.contrastUid = null;
            }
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
            const era = detectWardrobeEra(state.entryBaseText, state.entryLabel);
            const sub = currentSubject();
            state.gachaLocks = {};
            state.wardrobeRoll = rollDailyWardrobeGacha({ era });
            state.easterEggs = generateLocalEasterEggs(sub.name || entry.label, era);
            state.gvuProfile = synthesizeGvuBodyProfile({
                subjectName: sub.name || entry.label,
                entryBaseText: state.entryBaseText,
                resultMarkdown: state.result,
                wardrobeRoll: state.wardrobeRoll,
                willpowerStateId: state.config.willpowerState,
                repressionLevelId: state.config.repressionLevel,
                hasExplicitPartner: sub.hasExplicitPartner,
            });
            state.simOutput = '';
            state.simHistory = [];
            state.simDefense = 100;
            state.simBetrayal = 0;
            state.simStage = '第一阶 · 人前伪装壳';
            state.simGarment = state.wardrobeRoll?.hosiery?.tag || '日常穿戴完整';
            state.simTrace = '干爽无留痕';
            state.simNextMoves = [];
            state.diaryItems = [];
            state.diaryPickedFormats = [];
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
            state.wardrobeRoll = rollDailyWardrobeGacha({ era: 'modern' });
            state.gachaLocks = {};
            state.easterEggs = generateLocalEasterEggs('她', 'modern');
            state.gvuProfile = synthesizeGvuBodyProfile({
                repressionLevelId: state.config.repressionLevel,
            });
            state.simOutput = '';
            state.simHistory = [];
            state.simDefense = 100;
            state.simBetrayal = 0;
            state.simStage = '第一阶 · 人前伪装壳';
            state.simGarment = '日常穿戴完整';
            state.simTrace = '干爽无留痕';
            state.simNextMoves = [];
            state.diaryItems = [];
            state.diaryPickedFormats = [];
        }
    }

    await persistConfig();
    refreshComposedPrompt({ force: isUserSwitch || !state.promptDirty });
    syncFormControls();
    renderAllViews();
    renderGachaAndGvuTab({ force: true });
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
    if (!base) throw new Error('请先在「接口、写入方式与底层系统词」里填写接口地址 (Base URL)');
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

    if (forceAskTendency || (!state.promptDirty && state.config.tendency.trim() === '')) {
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
            sub.textContent = `准备一键续写/复写选中的 ${count} 位人物——可补充一句倾向基调，或直接点「直接生成」按已拼接的提示词模板与各自原人设落笔：`;
        } else {
            const subject = currentSubject();
            sub.textContent = `准备写「${subject.name}」——可补充一两句额外倾向（自动拼入提示词模板），或点「直接生成」按当前已选压抑程度、性癖与原人设落笔：`;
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

    if (!state.promptDirty || !state.composedPromptText.trim()) {
        refreshComposedPrompt({ force: true });
    }

    const chatInfo = state.config.useChatMemory ? extractRecentChatContext(10) : { digest: '' };
    const contrastEntry = state.config.contrastUid !== null && state.config.contrastUid !== undefined
        ? state.entries.find(e => e.uid === Number(state.config.contrastUid) && e.uid !== state.entryUid) || null
        : null;

    const messages = buildFinalMessages({
        composed: state.composedPromptText,
        entryBaseText: state.entryBaseText,
        entryLabel: state.entryLabel || subject.name,
        subject,
        effectiveAction: subject.effectiveAction,
        systemPrompt: state.config.systemPrompt,
        protocol: state.config.protocol || 'openui',
        pinnedStatements,
        styleInfo,
        includeCollapseChain: state.config.includeCollapseChain !== false,
        useChatMemory: Boolean(state.config.useChatMemory),
        chatDigest: chatInfo.digest || '',
        contrastEntry,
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

    state.gvuProfile = synthesizeGvuBodyProfile({
        subjectName: subject.name,
        entryBaseText: state.entryBaseText,
        resultMarkdown: state.result,
        wardrobeRoll: state.wardrobeRoll,
        willpowerStateId: state.config.willpowerState,
        repressionLevelId: state.config.repressionLevel,
        hasExplicitPartner: subject.hasExplicitPartner,
    });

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
        repressionLevel: state.config.repressionLevel || DEFAULT_REPRESSION_LEVEL,
        sensoryTags: state.config.sensoryTags || [],
        fetishTags: state.config.fetishTags || [],
        organRegister: state.config.organRegister || 'natural_colloquial',
        zoneRatings: state.config.zoneRatings || {},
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
        allowClinical: state.config.organRegister === 'clinical_cold',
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

/** v3.0 一键无损修复当前世界书机械触发缺陷（全角逗号死键、scanDepth、双递归隔离、[initvar]误启用） */
async function onAutoFixMechanics() {
    if (!state.config.worldBook || !state.rawWorldBookData) {
        toast('warning', '请先选择世界书');
        return;
    }
    try {
        const { data: fixedData, fixedItems } = autoFixWorldBookMechanics(state.rawWorldBookData);
        if (fixedItems === 0) {
            toast('info', '当前世界书触发结构健康，无需修复');
            return;
        }
        await saveWorldBook(state.config.worldBook, fixedData);
        await loadEntries(state.config.worldBook, { preserveDraft: true, resetScan: false });
        const msg = `已无损修复 ${fixedItems} 条世界书隐患（全角分隔符/scanDepth/递归防护）`;
        setStatus(msg, 'ok');
        toast('success', msg);
    } catch (error) {
        setStatus(`修复世界书隐患失败：${error.message}`, 'error');
        toast('error', error.message);
    }
}

/** v3.5 ⚡ 生成暗癖（默认推演不好启齿的小众暗癖 + 敏感死穴） */
async function onRunSoulXray() {
    if (state.xrayBusy || state.busy) return;
    if (state.entryUid === null || state.entryUid === undefined) {
        toast('warning', '请先选定一个角色条目');
        return;
    }

    const subject = currentSubject();
    state.xrayBusy = true;
    state.xrayAppliedIdx = -1;
    renderXrayTray();

    let apiReady = false;
    try {
        validateApiReady();
        apiReady = true;
    } catch {
        apiReady = false;
    }

    try {
        if (apiReady) {
            const messages = buildSoulXrayMessages({
                subjectName: subject.name,
                entryBaseText: state.entryBaseText,
                linkedCardText: subject.linkedCard?.description || '',
                hasExplicitPartner: subject.hasExplicitPartner,
            });
            const raw = await chatStream({
                baseURL: state.config.baseURL,
                apiKey: state.apiKey,
                model: state.config.model,
                messages,
                temperature: 0.9,
                maxTokens: 1500,
                extraHeaders: parseHeaders(state.config.headers),
                useHostApi: Boolean(state.config.useHostApi),
                timeoutMs: getTimeoutMs(),
            });
            state.xrayHypotheses = parseSoulXrayOutput(raw, subject.name);
        } else {
            state.xrayHypotheses = parseSoulXrayOutput('', subject.name);
        }
        setStatus(`已为「${subject.name}」生成 ${state.xrayHypotheses.length} 组小众暗癖方案，点任意方案即可同步点亮小众暗癖与死穴`, 'ok');
    } catch (err) {
        console.warn('[nsfw-lore-gen] 生成暗癖回退本地引擎', err);
        state.xrayHypotheses = parseSoulXrayOutput('', subject.name);
        setStatus(`已为「${subject.name}」生成 3 组小众暗癖推演方案`, 'ok');
    } finally {
        state.xrayBusy = false;
        renderXrayTray();
        scheduleFadeRefresh();
    }
}

function applyXrayHypothesis(idx) {
    const hyp = state.xrayHypotheses?.[idx];
    if (!hyp) return;

    state.xrayAppliedIdx = idx;
    state.config.tendency = hyp.tendency;

    // 保留用户已选的常规性癖，自动点亮本方案推演出的「小众暗癖」
    if (Array.isArray(hyp.nicheKinks) && hyp.nicheKinks.length > 0) {
        const keptClassic = normalizeFetishIds(state.config.fetishTags || [])
            .filter(id => FETISH_TAG_INDEX.get(id)?.group === 'classic');
        const mergedSet = new Set([...keptClassic, ...hyp.nicheKinks]);
        state.config.fetishTags = FETISH_TAGS.filter(t => mergedSet.has(t.id)).map(t => t.id);
        state.lastFocusedFetishId = hyp.nicheKinks[0] || '';
    }

    if (Array.isArray(hyp.focusParts) && hyp.focusParts.length > 0) {
        state.config.modules = orderedModules(hyp.focusParts).map(m => m.id);
    }
    const nextRatings = {};
    if (hyp.fatalPart) nextRatings[hyp.fatalPart] = 'fatal';
    if (hyp.denialPart) nextRatings[hyp.denialPart] = 'denial';
    if (hyp.tabooPart) nextRatings[hyp.tabooPart] = 'taboo';
    state.config.zoneRatings = nextRatings;

    const modalTa = document.getElementById('nsfw_tendency_modal_ta');
    if (modalTa) {
        modalTa.value = hyp.tendency;
    }

    void persistConfig();
    refreshComposedPrompt({ force: true });
    syncFormControls();
    const nicheLabels = (hyp.nicheKinks || []).map(id => FETISH_TAG_INDEX.get(id)?.label).filter(Boolean);
    toast('success', `已套用暗癖方案「${hyp.angle}」${nicheLabels.length ? `（小众暗癖：${nicheLabels.join('·')}）` : ''}`);
}

/** v3.1 多轮递进式「破防追击」对手戏沙盒（含实景物理与衣袜/留痕总账，支持未生成正文前直接带盲盒穿搭试戏） */
async function onRunSandboxSim(actionText) {
    const userAction = String(actionText ?? '').trim();
    if (!userAction) {
        toast('info', '请先写一句试探或追击动作');
        return;
    }
    if (!state.result.trim() && !state.entryBaseText.trim() && state.entryUid === null) {
        toast('warning', '请先选定一个角色条目再来试戏');
        return;
    }
    if (state.busy || state.simBusy || state.simExtractBusy) return;

    try {
        validateApiReady();
    } catch (error) {
        setStatus(error.message, 'error');
        return;
    }

    const subject = currentSubject();
    const prevDef = state.simDefense;
    const prevBet = state.simBetrayal;
    const prevGarment = state.simGarment || state.wardrobeRoll?.hosiery?.tag || '日常穿戴完整';
    const prevTrace = state.simTrace || '干爽无留痕';
    const messages = buildMultiTurnSimMessages({
        subjectName: subject.name,
        entryBaseText: state.entryBaseText,
        resultMarkdown: state.result,
        effectiveAction: subject.effectiveAction,
        userAction,
        history: state.simHistory,
        currentDefense: prevDef,
        currentBetrayal: prevBet,
        zoneRatings: state.config.zoneRatings || {},
        styleConfig: currentStyleConfig(),
        simScene: state.simScene || 'dim_lamp',
        wardrobeRoll: state.wardrobeRoll,
        repressionLevel: state.config.repressionLevel || DEFAULT_REPRESSION_LEVEL,
        willpowerState: state.config.willpowerState || DEFAULT_WILLPOWER_STATE,
        fetishTags: state.config.fetishTags || [],
        garmentState: prevGarment,
        traceState: prevTrace,
    });

    state.simBusy = true;
    state.simOutput = '';
    switchTab('sim');
    renderSandboxArena();
    setStatus(`正在试演第 ${state.simHistory.length + 1} 轮追击反应（防速通与衣袜留痕连续追踪中）…`, 'busy');
    await acquireWakeLock();

    try {
        const out = await chatStream({
            baseURL: state.config.baseURL,
            apiKey: state.apiKey,
            model: state.config.model,
            messages,
            temperature: 0.92,
            maxTokens: 1100,
            extraHeaders: parseHeaders(state.config.headers),
            useHostApi: Boolean(state.config.useHostApi),
            timeoutMs: getTimeoutMs(),
            onChunk: ({ text }) => {
                const live = parseSimTurnOutput(text, {
                    prevDefense: prevDef,
                    prevBetrayal: prevBet,
                    prevGarment,
                    prevTrace,
                });
                state.simOutput = live.prose;
                renderSandboxArena();
            },
        });

        const parsed = parseSimTurnOutput(out, {
            prevDefense: prevDef,
            prevBetrayal: prevBet,
            prevGarment,
            prevTrace,
        });
        state.simDefense = parsed.defense;
        state.simBetrayal = parsed.betrayal;
        state.simStage = parsed.stage;
        state.simGarment = parsed.garment;
        state.simTrace = parsed.trace;
        if (parsed.nextMoves.length > 0) {
            state.simNextMoves = parsed.nextMoves;
            for (const inp of $$('[data-role="sim-input"]')) {
                inp.value = parsed.nextMoves[0];
            }
        }
        state.simHistory.push({
            userAction,
            prose: parsed.prose,
            rawReply: out,
            defense: parsed.defense,
            betrayal: parsed.betrayal,
            stage: parsed.stage,
            echo: parsed.echo,
            garment: parsed.garment,
            trace: parsed.trace,
        });
        state.simOutput = '';
        setStatus(`第 ${state.simHistory.length} 轮试戏完成 · 防线 ${parsed.defense}% / 失守 ${parsed.betrayal}% · 衣袜：${parsed.garment}`, 'ok');
    } catch (error) {
        setStatus(`试演失败：${error.message}`, 'error');
    } finally {
        state.simBusy = false;
        await releaseWakeLock();
        renderAllViews();
    }
}

function onResetSandboxSim() {
    if (state.simBusy) return;
    state.simHistory = [];
    state.simOutput = '';
    state.simDefense = 100;
    state.simBetrayal = 0;
    state.simStage = '第一阶 · 人前伪装壳';
    state.simGarment = state.wardrobeRoll?.hosiery?.tag || '日常穿戴完整';
    state.simTrace = '干爽无留痕';
    state.simNextMoves = [];
    for (const inp of $$('[data-role="sim-input"]')) {
        inp.value = SIM_ACTIONS[0];
    }
    renderSandboxArena();
    setStatus('已重置破防试戏回合、防线仪表盘与衣袜留痕账本', 'ok');
}

/** v3.0 ✨ 将多轮试戏中撞出的鲜活新破绽淬炼成第一人称卡片反哺进她的自述文稿 */
async function onExtractSimTell() {
    if (state.simHistory.length === 0 || !state.result.trim()) {
        toast('info', '请先进行至少 1 轮破防试戏');
        return;
    }
    if (state.busy || state.simBusy || state.simExtractBusy) return;

    try {
        validateApiReady();
    } catch (error) {
        setStatus(error.message, 'error');
        toast('error', error.message);
        return;
    }

    const subject = currentSubject();
    const isRewrite = subject.effectiveAction === 'rewrite';
    const messages = buildExtractSimTellMessages({
        subject,
        simHistory: state.simHistory,
        entryBaseText: state.entryBaseText,
        currentMarkdown: state.result,
        styleConfig: currentStyleConfig(),
    });

    state.simExtractBusy = true;
    renderSandboxArena();
    setStatus(`正在将试戏中「${subject.name}」暴露的新破绽淬炼为第一人称自述卡片…`, 'busy');
    await acquireWakeLock();

    try {
        const patchOut = (await chatStream({
            baseURL: state.config.baseURL,
            apiKey: state.apiKey,
            model: state.config.model,
            messages,
            temperature: 0.9,
            maxTokens: 1100,
            extraHeaders: parseHeaders(state.config.headers),
            useHostApi: Boolean(state.config.useHostApi),
            timeoutMs: getTimeoutMs(),
        })).trim();

        let updated = false;
        if (state.openuiCode && looksLikeOpenUiLang(state.openuiCode) && looksLikeOpenUiLang(patchOut)) {
            const merged = patchOpenUiProgram(state.openuiCode, patchOut);
            const parsed = parseOpenUiDossier(merged);
            if (parsed?.root) {
                state.openuiCode = merged;
                state.ast = parsed.root;
                state.result = compileAstToMarkdown(parsed.root, { forceContinuationOnly: !isRewrite });
                updated = true;
            }
        }

        if (!updated) {
            const baseAst = state.ast ?? synthesizeAstFromMarkdown(state.result, { name: subject.name });
            if (looksLikeOpenUiLang(patchOut)) {
                const miniProg = `${patchOut}\nroot = Dossier("${subject.name}", "", [${patchOut.split('=')[0].trim()}])`;
                const miniParsed = parseOpenUiDossier(miniProg);
                const cardNode = miniParsed?.root?.props?.children?.[0];
                if (baseAst && cardNode?.props) {
                    upsertCardIntoAst(baseAst, cardNode.props);
                    state.ast = baseAst;
                    state.result = compileAstToMarkdown(baseAst, { forceContinuationOnly: !isRewrite });
                    state.openuiCode = '';
                    updated = true;
                }
            }
            if (!updated && baseAst) {
                const cleanProse = parseEntryOutput(patchOut).replace(/^###\s+[^\n]+\n+/, '').trim();
                upsertCardIntoAst(baseAst, {
                    partId: 'custom_sim',
                    partName: '试戏新漏出的软肋破绽',
                    tease: '刚才被逼急了才发现自己藏不住的反应',
                    prose: cleanProse,
                });
                state.ast = baseAst;
                state.result = compileAstToMarkdown(baseAst, { forceContinuationOnly: !isRewrite });
                state.openuiCode = '';
            }
        }

        if (state.config.worldBook && state.entryUid !== null) {
            state.versions = await pushEntryVersion({
                world: state.config.worldBook,
                uid: state.entryUid,
                version: {
                    note: '试戏破绽淬炼入稿',
                    markdown: state.result,
                    openuiCode: state.openuiCode,
                    modules: state.config.modules,
                },
            });
            state.activeVersionId = state.versions[state.versions.length - 1]?.id || '';
        }

        switchTab('cards');
        setStatus('已将试戏新破绽淬炼补入自述分卡！', 'ok');
        toast('success', '已将试戏新破绽补入她的第一人称自述');
    } catch (error) {
        setStatus(`淬炼入稿失败：${error.message}`, 'error');
        toast('error', error.message);
    } finally {
        state.simExtractBusy = false;
        await releaseWakeLock();
        renderAllViews();
    }
}

/** 将当前 state.result 按配置落盘写入世界书 */
async function persistCurrentDraftToWorldBook({
    forceStandalone = false,
    forceStageGated = false,
    quiet = false,
} = {}) {
    const subject = currentSubject();
    const mode = forceStandalone
        ? 'standalone_book'
        : forceStageGated
            ? 'stage_gated'
            : (state.config.writeMode || 'smart_entry');
    const { bioSections, collapseSteps, partBlocks } = extractStructuredBlocksFromAst(state.ast, state.result);
    const whisper = String(state.ast?.props?.whisper ?? '').trim();

    if (mode === 'standalone_book') {
        const res = await saveStandaloneCharacterWorldBook({
            bookName: `${subject.name}_私密自述书`,
            characterName: subject.name,
            whisper,
            primaryKeys: state.entryKeys.length > 0 ? state.entryKeys : [subject.name],
            baseBioText: state.entryBaseText,
            bioSections,
            collapseSteps,
            partBlocks,
            zoneRatings: state.config.zoneRatings || {},
            injectPacingDirector: state.config.injectPacingDirector !== false,
        });
        if (!quiet) {
            await refreshWorldBooks();
            setStatus(`已生成单独角色世界书《${res.bookName}》（共 ${res.entryCount} 条目，含防速通导演术）`, 'ok');
            toast('success', `已生成单独角色世界书《${res.bookName}》`);
        }
        return res;
    }

    if (!state.config.worldBook || state.entryUid === null) {
        throw new Error('请先选择世界书与目标角色条目');
    }

    if (mode === 'stage_gated') {
        await saveEntryBackup({
            world: state.config.worldBook,
            uid: state.entryUid,
            label: state.entryLabel || subject.name,
            content: state.entryContent,
        });
        const res = await upsertStageGatedEntries({
            worldBook: state.config.worldBook,
            sourceUid: state.entryUid,
            characterName: subject.name,
            whisper,
            bioSections,
            collapseSteps,
            partBlocks,
            zoneRatings: state.config.zoneRatings || {},
            effectiveAction: subject.effectiveAction,
            injectPacingDirector: state.config.injectPacingDirector !== false,
        });
        if (!quiet) {
            await loadEntries(state.config.worldBook, { preserveDraft: true, resetScan: false });
            const tip = `已存入「${res.label}」分层破防递进绿灯组（共 ${res.stageCount} 条子条目，日常零泄底 + 防首回合秒发情）`;
            setStatus(tip, 'ok');
            toast('success', tip);
        }
        return res;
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

async function onWriteToWorldBook({ forceStandalone = false, forceStageGated = false } = {}) {
    if (state.busy || !state.result.trim()) return;
    try {
        await persistCurrentDraftToWorldBook({ forceStandalone, forceStageGated, quiet: false });
    } catch (error) {
        setStatus(`写入失败：${error.message}`, 'error');
        toast('error', error.message);
    }
}

function downloadJsonBlob(filename, dataObj) {
    const blob = new Blob([JSON.stringify(dataObj, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function onExportStandaloneJson() {
    if (!state.result.trim()) {
        toast('warning', '请先生成内容后再导出');
        return;
    }
    const subject = currentSubject();
    const { bioSections, collapseSteps, partBlocks } = extractStructuredBlocksFromAst(state.ast, state.result);
    const whisper = String(state.ast?.props?.whisper ?? '').trim();
    const data = buildStandaloneCharacterWorldBookData({
        characterName: subject.name,
        whisper,
        primaryKeys: state.entryKeys.length > 0 ? state.entryKeys : [subject.name],
        baseBioText: state.entryBaseText,
        bioSections,
        collapseSteps,
        partBlocks,
        zoneRatings: state.config.zoneRatings || {},
        injectPacingDirector: state.config.injectPacingDirector !== false,
    });
    const fname = `${subject.name}_私密自述世界书.json`;
    downloadJsonBlob(fname, data);
    setStatus(`已导出《${fname}》`, 'ok');
}

function onExportMvuEjsJson() {
    if (!state.result.trim()) {
        toast('warning', '请先生成内容后再导出 MVU+EJS 动态破防世界书');
        return;
    }
    const subject = currentSubject();
    const { bioSections, collapseSteps, partBlocks } = extractStructuredBlocksFromAst(state.ast, state.result);
    const whisper = String(state.ast?.props?.whisper ?? '').trim();
    const data = buildMvuEjsDynamicWorldBookData({
        characterName: subject.name,
        whisper,
        baseBioText: state.entryBaseText,
        bioSections,
        collapseSteps,
        partBlocks,
        zoneRatings: state.config.zoneRatings || {},
    });
    const fname = `${subject.name}_MVU_EJS动态破防世界书.json`;
    downloadJsonBlob(fname, data);
    setStatus(`已导出《${fname}》（支持 MagVarUpdate + ST-Prompt-Template 四段动态解锁）`, 'ok');
    toast('success', '已导出 MVU+EJS 动态破防世界书');
}

function onExportV2BundleJson() {
    if (!state.result.trim()) {
        toast('warning', '请先生成内容后再导出 V2 角色卡内嵌书');
        return;
    }
    const subject = currentSubject();
    const { bioSections, collapseSteps, partBlocks } = extractStructuredBlocksFromAst(state.ast, state.result);
    const whisper = String(state.ast?.props?.whisper ?? '').trim();
    const wbData = buildStandaloneCharacterWorldBookData({
        characterName: subject.name,
        whisper,
        primaryKeys: state.entryKeys.length > 0 ? state.entryKeys : [subject.name],
        baseBioText: state.entryBaseText,
        bioSections,
        collapseSteps,
        partBlocks,
        zoneRatings: state.config.zoneRatings || {},
        injectPacingDirector: state.config.injectPacingDirector !== false,
    });
    const bundle = buildCharacterBookV2Export({
        characterName: subject.name,
        entriesData: wbData,
        regexScripts: [],
    });
    const fname = `${subject.name}_V2角色卡内嵌世界书包.json`;
    downloadJsonBlob(fname, bundle);
    setStatus(`已导出《${fname}》`, 'ok');
    toast('success', '已导出干净准确的 V2 角色卡内嵌世界书包');
}

function downloadTextBlob(filename, textContent) {
    const blob = new Blob([String(textContent ?? '')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function copyTextSafe(text) {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        // WebView clipboard fallback
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    return true;
}

function onOpenDiaryTab() {
    renderPlayfulDiaryTab();
    setMobileView('result');
    switchTab('diary');
    const inlineRes = $('#nsfw_gen_panel [data-role="inline-result-wrap"]');
    inlineRes?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
}

function formatSingleDiaryMarkdown(item) {
    const header = `### ${item.title || item.label || '私房手账'}${item.timeTag ? `（${item.timeTag}）` : ''}`;
    const meta = `> 体裁：${item.label || item.badge || '私房手账'} · ${item.isPinned ? '📌 已固定' : '🎲 随机抽选'}`;
    return [header, meta, '', item.body || ''].join('\n').trim();
}

function formatDiaryBatchMarkdown(subjectName, items) {
    const title = `# ${subjectName} · 私房娱乐手账合集（共 ${items.length} 篇 · 仅供娱乐阅览）`;
    const bodies = items.map(it => formatSingleDiaryMarkdown(it)).join('\n\n---\n\n');
    return `${title}\n\n${bodies}\n`;
}

async function onGeneratePlayfulDiary() {
    if (state.diaryBusy || state.busy) return;
    if (state.entryUid === null && !state.entryBaseText.trim() && !state.result.trim()) {
        toast('warning', '请先在第一步选定一个角色条目');
        setStatus('请先选定一个角色条目再偷看她的私房手账', 'warn');
        return;
    }

    try {
        validateApiReady();
    } catch (error) {
        setStatus(error.message, 'error');
        toast('error', error.message);
        return;
    }

    const subject = currentSubject();
    const styleInfo = currentResolvedStyle(subject);
    const count = Math.max(1, Math.min(6, Number(state.config.diaryCount) || 4));
    const pickedFormats = pickPlayfulDiaryBatch({
        pinnedIds: state.config.diaryPinnedFormats || [],
        count,
    });
    const fetishPromptBlock = buildFetishPromptBlock(state.config.fetishTags || [], {
        hasExplicitPartner: subject.hasExplicitPartner,
    });
    const repressionPromptBlock = buildRepressionPromptBlock(state.config.repressionLevel);

    const messages = buildPlayfulDiaryBatchMessages({
        subjectName: subject.name,
        entryBaseText: state.entryBaseText || state.entryContent,
        resultMarkdown: state.result,
        pickedFormats,
        wardrobeRoll: state.wardrobeRoll,
        fetishTags: state.config.fetishTags || [],
        fetishPromptBlock,
        repressionPromptBlock,
        hasExplicitPartner: subject.hasExplicitPartner,
        stylePromptBlock: styleInfo.promptBlock || '',
        allowArchaic: Boolean(styleInfo.allowArchaic),
    });

    state.diaryBusy = true;
    state.diaryPickedFormats = pickedFormats;
    state.diaryItems = pickedFormats.map(fmt => ({
        formatId: fmt.id,
        label: fmt.label,
        badge: fmt.badge,
        isPinned: Boolean(fmt.isPinned),
        title: fmt.label.replace(/^[^\s]+\s*/, ''),
        timeTag: '正在翻页…',
        body: '',
        streaming: true,
    }));
    switchTab('diary');
    renderPlayfulDiaryTab();
    setStatus(`正在一口气生成「${subject.name}」的 ${pickedFormats.length} 篇私房手账（纯娱乐阅览 · 不进世界书）…`, 'busy');
    await acquireWakeLock();

    try {
        const out = await chatStream({
            baseURL: state.config.baseURL,
            apiKey: state.apiKey,
            model: state.config.model,
            messages,
            temperature: 0.95,
            maxTokens: Math.max(2400, pickedFormats.length * 640),
            extraHeaders: parseHeaders(state.config.headers),
            useHostApi: Boolean(state.config.useHostApi),
            timeoutMs: getTimeoutMs(),
            onChunk: ({ text }) => {
                const liveItems = parsePlayfulDiaryBatchOutput(text, pickedFormats);
                if (liveItems.length > 0) {
                    state.diaryItems = liveItems;
                    renderPlayfulDiaryTab();
                }
            },
        });
        const finalItems = parsePlayfulDiaryBatchOutput(out, pickedFormats).map(it => ({ ...it, streaming: false }));
        state.diaryItems = finalItems;
        setStatus(`已翻开「${subject.name}」的 ${finalItems.length} 篇私房手账（仅供娱乐阅览，不会写入世界书）`, 'ok');
    } catch (error) {
        setStatus(`生成私房手账失败：${error.message}`, 'error');
        toast('error', error.message);
    } finally {
        state.diaryBusy = false;
        await releaseWakeLock();
        renderPlayfulDiaryTab();
        scheduleFadeRefresh();
    }
}

async function onCopySingleDiary(idx) {
    const item = state.diaryItems?.[idx];
    if (!item || !item.body) return;
    await copyTextSafe(formatSingleDiaryMarkdown(item));
    setStatus(`已复制「${item.title || item.label}」`, 'ok');
    toast('success', '已复制本篇手账');
}

async function onCopyPlayfulDiary() {
    if (!state.diaryItems || state.diaryItems.length === 0) return;
    const subject = currentSubject();
    await copyTextSafe(formatDiaryBatchMarkdown(subject.name, state.diaryItems));
    setStatus(`已复制全部 ${state.diaryItems.length} 篇私房手账`, 'ok');
    toast('success', '已复制全部私房手账');
}

function onDownloadPlayfulDiary() {
    if (!state.diaryItems || state.diaryItems.length === 0) return;
    const subject = currentSubject();
    const fname = `${subject.name}_私房手账合集_${state.diaryItems.length}篇.md`;
    downloadTextBlob(fname, formatDiaryBatchMarkdown(subject.name, state.diaryItems));
    setStatus(`已存为本地娱乐合集《${fname}》`, 'ok');
    toast('success', `已保存本地手账合集（${state.diaryItems.length} 篇）`);
}

function onOpenGachaTab() {
    renderGachaAndGvuTab({ force: true });
    setMobileView('result');
    switchTab('gacha');
    const inlineRes = $('#nsfw_gen_panel [data-role="inline-result-wrap"]');
    inlineRes?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
}

function onRollWardrobeGacha() {
    const era = detectWardrobeEra(state.entryBaseText || state.entryContent, state.entryLabel);
    state.wardrobeRoll = rollDailyWardrobeGacha({
        era,
        prevRoll: state.wardrobeRoll,
        locks: state.gachaLocks,
    });
    if (state.gvuProfile && state.wardrobeRoll) {
        state.gvuProfile.lingerieState = state.wardrobeRoll.lingerie?.tag || state.gvuProfile.lingerieState;
        state.gvuProfile.hosieryState = state.wardrobeRoll.hosiery?.tag || state.gvuProfile.hosieryState;
        if (state.wardrobeRoll.scent?.tag) {
            state.gvuProfile.footScentState = `刚脱鞋袜带${state.wardrobeRoll.scent.tag.split('+')[0].trim()}余韵与鞋窝微暖潮气`;
        }
    }
    if (state.simHistory.length === 0 && state.wardrobeRoll?.hosiery?.tag) {
        state.simGarment = state.wardrobeRoll.hosiery.tag;
    }
    refreshComposedPrompt({ force: false });
    renderWillpowerAndMiniGacha();
    renderGachaAndGvuTab({ force: true });
    renderSandboxArena();
    setStatus(`🎲 已摇出新盲盒：${state.wardrobeRoll.lingerie.tag} × ${state.wardrobeRoll.hosiery.tag}`, 'ok');
}

function onSendGachaToSim() {
    if (!state.wardrobeRoll) {
        onRollWardrobeGacha();
    }
    state.simGarment = state.wardrobeRoll?.hosiery?.tag || '日常穿戴完整';
    state.simTrace = state.wardrobeRoll?.microTense?.tag || '刚近身微潮温热';
    setMobileView('result');
    switchTab('sim');
    renderSandboxArena();
    const inlineRes = $('#nsfw_gen_panel [data-role="inline-result-wrap"]');
    inlineRes?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    setStatus(`已将盲盒穿搭（${state.simGarment}）带入破防试戏沙盒`, 'ok');
    toast('success', '已将当前贴身盲盒与微潮时态带入试戏沙盒');
}

async function onInjectPickGachaEntry() {
    if (!state.config.worldBook) {
        toast('warning', '请先选择一本世界书');
        return;
    }
    const subject = currentSubject();
    const charName = subject.name || state.entryLabel || '角色';
    const era = detectWardrobeEra(state.entryBaseText || state.entryContent, state.entryLabel);
    const pickText = buildPickMacroWorldBookEntryText({ characterName: charName, era });
    try {
        const res = await upsertPlayfulAddonEntry({
            worldBook: state.config.worldBook,
            sourceUid: state.entryUid,
            comment: `${charName} · 每日贴身衣橱与鞋袜香氛 {{pick}} 盲盒`,
            content: pickText,
            secondaryKeys: ['袜', '鞋', '靴', '裙', '内衣', '文胸', '香', '脱', '脚', '腿', '领口', '靠近', '抱'],
            position: 4,
            depth: 2,
            sticky: 4,
        });
        await loadEntries(state.config.worldBook, { preserveDraft: true, resetScan: false });
        const msg = `已${res.updated ? '更新' : '写入'}《${res.label}》（酒馆每次触发自动 {{pick}} 抽签锁死全天穿搭）`;
        setStatus(msg, 'ok');
        toast('success', msg);
    } catch (error) {
        setStatus(`写入 {{pick}} 盲盒失败：${error.message}`, 'error');
        toast('error', error.message);
    }
}

async function onInjectMicroPhysicsEntry() {
    if (!state.config.worldBook) {
        toast('warning', '请先选择一本世界书');
        return;
    }
    const subject = currentSubject();
    const charName = subject.name || state.entryLabel || '角色';
    const text = buildTactileMicroPhysicsGuardrailText(charName);
    try {
        const res = await upsertPlayfulAddonEntry({
            worldBook: state.config.worldBook,
            sourceUid: state.entryUid,
            comment: `${charName} · 三时态感官微物理与防透视护栏`,
            content: text,
            secondaryKeys: ['脱', '袜', '鞋', '内衣', '底裤', '镜', '汗', '湿', '抱', '吻', '摸'],
            position: 4,
            depth: 2,
            sticky: 3,
        });
        await loadEntries(state.config.worldBook, { preserveDraft: true, resetScan: false });
        const msg = `已${res.updated ? '更新' : '写入'} @D2《${res.label}》（严防隔靴透视、衣袜凭空消失与体液跨楼重置）`;
        setStatus(msg, 'ok');
        toast('success', msg);
    } catch (error) {
        setStatus(`写入微物理护栏失败：${error.message}`, 'error');
        toast('error', error.message);
    }
}

async function onRollAiEasterEggs() {
    if (state.eggBusy || state.busy) return;
    const subject = currentSubject();
    const charName = subject.name || state.entryLabel || '她';
    const era = detectWardrobeEra(state.entryBaseText || state.entryContent, state.entryLabel);

    state.eggBusy = true;
    renderGachaAndGvuTab({ force: true });

    let apiReady = false;
    try {
        validateApiReady();
        apiReady = true;
    } catch {
        apiReady = false;
    }

    try {
        if (apiReady) {
            const messages = buildEasterEggRollMessages({
                subjectName: charName,
                entryBaseText: state.entryBaseText,
                resultMarkdown: state.result,
                era,
            });
            const raw = await chatStream({
                baseURL: state.config.baseURL,
                apiKey: state.apiKey,
                model: state.config.model,
                messages,
                temperature: 0.92,
                maxTokens: 1500,
                extraHeaders: parseHeaders(state.config.headers),
                useHostApi: Boolean(state.config.useHostApi),
                timeoutMs: getTimeoutMs(),
            });
            state.easterEggs = parseEasterEggOutput(raw, charName, era);
        } else {
            state.easterEggs = generateLocalEasterEggs(charName, era);
        }
        setStatus(`已为「${charName}」生成 ${state.easterEggs.length} 枚低概率突发窘境/暗癖小彩蛋`, 'ok');
    } catch (err) {
        console.warn('[nsfw-lore-gen] AI 彩蛋推演回退本地库', err);
        state.easterEggs = generateLocalEasterEggs(charName, era);
        setStatus(`已为「${charName}」装填 ${state.easterEggs.length} 枚角色感知暗癖小彩蛋`, 'ok');
    } finally {
        state.eggBusy = false;
        renderGachaAndGvuTab({ force: true });
    }
}

async function onInjectEasterEggsToWorldBook() {
    if (!state.config.worldBook) {
        toast('warning', '请先选择一本世界书');
        return;
    }
    const subject = currentSubject();
    try {
        const res = await upsertProbabilityEasterEggEntries({
            worldBook: state.config.worldBook,
            sourceUid: state.entryUid,
            characterName: subject.name || state.entryLabel || '角色',
            eggs: state.easterEggs,
        });
        await loadEntries(state.config.worldBook, { preserveDraft: true, resetScan: false });
        const msg = `已将 ${res.count} 枚低概率暗癖小彩蛋写入《${state.config.worldBook}》（平时静默，命中关键词按设定概率触发惊喜）`;
        setStatus(msg, 'ok');
        toast('success', msg);
    } catch (error) {
        setStatus(`写入概率彩蛋失败：${error.message}`, 'error');
        toast('error', error.message);
    }
}

function onResyncGvuProfile() {
    const sub = currentSubject();
    state.gvuProfile = synthesizeGvuBodyProfile({
        subjectName: sub.name || state.entryLabel || '角色',
        entryBaseText: state.entryBaseText,
        resultMarkdown: state.result,
        wardrobeRoll: state.wardrobeRoll,
        willpowerStateId: state.config.willpowerState,
        repressionLevelId: state.config.repressionLevel,
        hasExplicitPartner: sub.hasExplicitPartner,
    });
    renderGachaAndGvuTab({ force: true });
    setStatus(`已根据「${sub.name}」最新设定与盲盒重算 GVU 九部位体测档案`, 'ok');
}

async function onCopyGvuTurnOnePatch() {
    if (!state.gvuProfile) onResyncGvuProfile();
    const patchBlock = buildGvuTurnOnePatchBlock(state.gvuProfile);
    await copyTextSafe(patchBlock);
    const msg = `已复制「${state.gvuProfile.name}」的 <GlobalUpdateVariable_nsfw_body> 首楼建档块，粘贴到开场白或第1楼末尾即可点亮 NSFW_v7-GVU 状态栏！`;
    setStatus(msg, 'ok');
    toast('success', '已复制 GVU 首楼建档 JSONPatch 块');
}

function onExportGvuCompanionJson() {
    if (!state.gvuProfile) onResyncGvuProfile();
    const sub = currentSubject();
    const charName = sub.name || state.gvuProfile.name || '角色';
    const era = detectWardrobeEra(state.entryBaseText || state.entryContent, state.entryLabel);
    const wbData = buildGvuCompanionWorldBookData({
        profile: state.gvuProfile,
        pickEntryText: buildPickMacroWorldBookEntryText({ characterName: charName, era }),
        physicsGuardrailText: buildTactileMicroPhysicsGuardrailText(charName),
        eggs: state.easterEggs,
    });
    const fname = `${charName}_GVU九部位预建档与每日盲盒彩蛋扩展书.json`;
    downloadJsonBlob(fname, wbData);
    setStatus(`已导出《${fname}》（含 [GInitVar_nsfw_body] 预建档 + {{pick}} 盲盒 + 三时态护栏 + 概率彩蛋）`, 'ok');
    toast('success', '已导出 GVU+盲盒+彩蛋扩展世界书');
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

        // v3.1 概率小彩蛋开关与概率值调整
        if (el.dataset?.eggToggle !== undefined && event.type === 'change') {
            const idx = Number(el.dataset.eggToggle);
            if (state.easterEggs?.[idx]) {
                state.easterEggs[idx].enabled = Boolean(el.checked);
                el.closest('.nsfw-egg-card')?.classList.toggle('is-on', Boolean(el.checked));
            }
            return;
        }
        if (el.dataset?.eggProb !== undefined) {
            const idx = Number(el.dataset.eggProb);
            if (state.easterEggs?.[idx]) {
                state.easterEggs[idx].probability = Math.max(5, Math.min(100, Math.round(Number(el.value) || 20)));
            }
            return;
        }

        // v3.1 GVU 九部位活人体测建档卡字段内联编辑
        if (el.dataset?.gvuField) {
            if (!state.gvuProfile) onResyncGvuProfile();
            const key = el.dataset.gvuField;
            if (el.type === 'checkbox') {
                state.gvuProfile[key] = Boolean(el.checked);
            } else if (el.type === 'number') {
                state.gvuProfile[key] = Number(el.value) || 0;
            } else {
                state.gvuProfile[key] = el.value;
            }
            return;
        }

        const bind = el.dataset?.bind;
        if (!bind) return;

        if (bind === 'useWardrobeGachaInGen' && event.type === 'change') {
            state.config.useWardrobeGachaInGen = Boolean(el.checked);
            for (const peer of $$('[data-bind="useWardrobeGachaInGen"]')) {
                if (peer !== el) peer.checked = el.checked;
            }
            await persistConfig();
            refreshComposedPrompt({ force: false });
            return;
        }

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

        if (bind === 'organRegister' && event.type === 'change') {
            state.config.organRegister = el.value;
            for (const peer of $$('[data-bind="organRegister"]')) {
                if (peer !== el) peer.value = el.value;
            }
            await persistConfig();
            refreshComposedPrompt({ force: false });
            renderAllViews();
            return;
        }

        if (bind === 'useChatMemory' && event.type === 'change') {
            state.config.useChatMemory = el.checked;
            await persistConfig();
            refreshComposedPrompt({ force: false });
            renderContextLinkControls();
            scheduleFadeRefresh();
            return;
        }

        if (bind === 'contrastUid' && event.type === 'change') {
            state.config.contrastUid = el.value !== '' ? Number(el.value) : null;
            await persistConfig();
            refreshComposedPrompt({ force: false });
            renderContextLinkControls();
            return;
        }

        if (bind === 'includeCollapseChain' && event.type === 'change') {
            state.config.includeCollapseChain = el.checked;
            for (const peer of $$('[data-bind="includeCollapseChain"]')) {
                if (peer !== el) peer.checked = el.checked;
            }
            await persistConfig();
            refreshComposedPrompt({ force: false });
            return;
        }

        if (bind === 'injectPacingDirector' && event.type === 'change') {
            state.config.injectPacingDirector = el.checked;
            for (const peer of $$('[data-bind="injectPacingDirector"]')) {
                if (peer !== el) peer.checked = el.checked;
            }
            await persistConfig();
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
            renderTemplateSlotBadge();
        }
    };

    const toggleBodyPartById = id => {
        if (!id) return;
        const set = new Set(state.config.modules || []);
        if (set.has(id)) set.delete(id);
        else set.add(id);
        state.config.modules = orderedModules([...set]).map(m => m.id);
        renderBodyPartPills();
        refreshComposedPrompt({ force: false });
        void persistConfig();
        scheduleFadeRefresh();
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

        // v3.3 独立私房手账：固定/取消固定题材（物理隔离，绝不影响世界书提示词）
        const diaryPinBtn = event.target.closest('[data-diary-pin]');
        if (diaryPinBtn) {
            const fid = diaryPinBtn.dataset.diaryPin;
            if (PLAYFUL_DIARY_INDEX.has(fid)) {
                const detailsEl = diaryPinBtn.closest('details.nsfw-diary-pool-details');
                const wasOpen = Boolean(detailsEl?.open);
                const list = Array.isArray(state.config.diaryPinnedFormats) ? [...state.config.diaryPinnedFormats] : [];
                const idx = list.indexOf(fid);
                if (idx >= 0) {
                    list.splice(idx, 1);
                } else {
                    if (list.length >= 6) {
                        toast('info', '一次最多固定 6 个题材');
                        return;
                    }
                    list.push(fid);
                    if (list.length > (Number(state.config.diaryCount) || 4)) {
                        state.config.diaryCount = Math.min(6, list.length);
                    }
                }
                state.config.diaryPinnedFormats = list;
                renderPlayfulDiaryTab();
                if (wasOpen) {
                    for (const det of $$('details.nsfw-diary-pool-details')) det.open = true;
                }
                void persistConfig();
            }
            return;
        }

        // v3.3 独立私房手账：调节一次随机生成的篇数 (1/2/3/4/6)
        const diaryCountBtn = event.target.closest('[data-diary-count]');
        if (diaryCountBtn) {
            const nextCount = Math.max(1, Math.min(6, Number(diaryCountBtn.dataset.diaryCount) || 4));
            const openStates = $$('details.nsfw-diary-pool-details').map(d => d.open);
            state.config.diaryCount = nextCount;
            if (Array.isArray(state.config.diaryPinnedFormats) && state.config.diaryPinnedFormats.length > nextCount) {
                state.config.diaryPinnedFormats = state.config.diaryPinnedFormats.slice(0, nextCount);
            }
            renderPlayfulDiaryTab();
            $$('details.nsfw-diary-pool-details').forEach((d, i) => {
                if (openStates[i]) d.open = true;
            });
            void persistConfig();
            return;
        }

        // v3.5 性压抑与欲望烈度分级切换（再点一次已选等级可退回「随人设」）
        const repBtn = event.target.closest('[data-repression-select]');
        if (repBtn) {
            const clicked = repBtn.dataset.repressionSelect;
            if (REPRESSION_LEVEL_INDEX.has(clicked)) {
                const nextRid = (clicked !== DEFAULT_REPRESSION_LEVEL && state.config.repressionLevel === clicked)
                    ? DEFAULT_REPRESSION_LEVEL
                    : clicked;
                state.config.repressionLevel = nextRid;
                const sub = currentSubject();
                state.gvuProfile = synthesizeGvuBodyProfile({
                    subjectName: sub.name || state.entryLabel || '角色',
                    entryBaseText: state.entryBaseText,
                    resultMarkdown: state.result,
                    wardrobeRoll: state.wardrobeRoll,
                    willpowerStateId: state.config.willpowerState,
                    repressionLevelId: nextRid,
                    hasExplicitPartner: sub.hasExplicitPartner,
                });
                renderRepressionControls();
                renderGachaAndGvuTab({ force: true });
                refreshComposedPrompt({ force: false });
                void persistConfig();
            }
            return;
        }

        // v3.4 成人向性癖偏好标签多选切换（12常规 + 14小众暗癖）
        const fetishBtn = event.target.closest('[data-fetish-toggle]');
        if (fetishBtn) {
            const tid = fetishBtn.dataset.fetishToggle;
            if (FETISH_TAG_INDEX.has(tid)) {
                const set = new Set(normalizeFetishIds(state.config.fetishTags || []));
                if (set.has(tid)) set.delete(tid);
                else set.add(tid);
                state.config.fetishTags = FETISH_TAGS.filter(t => set.has(t.id)).map(t => t.id);
                state.lastFocusedFetishId = tid;
                renderFetishTagPills();
                refreshComposedPrompt({ force: false });
                void persistConfig();
            }
            return;
        }

        // v3.3 表里心理张力切换（再点一次已选预设可退回「随人设自定」）
        const willBtn = event.target.closest('[data-willpower-select]');
        if (willBtn) {
            const clicked = willBtn.dataset.willpowerSelect;
            if (WILLPOWER_STATE_INDEX.has(clicked)) {
                const nextWid = (clicked !== DEFAULT_WILLPOWER_STATE && state.config.willpowerState === clicked)
                    ? DEFAULT_WILLPOWER_STATE
                    : clicked;
                state.config.willpowerState = nextWid;
                if (state.gvuProfile) {
                    const gvuMap = {
                        true_aligned: '表里如一',
                        body_hot_mind_aloof: '身动心离',
                        proud_crumble: '身动心离',
                        forbearing_yield: '隐忍妥协',
                        heart_near_shy: '心近外敛',
                        tease_then_fold: '心近外敛',
                        clingy_secret: '心近外敛',
                    };
                    state.gvuProfile.willSurfaceInner = gvuMap[nextWid] || synthesizeGvuBodyProfile({
                        subjectName: currentSubject().name || '角色',
                        entryBaseText: state.entryBaseText,
                        resultMarkdown: state.result,
                        willpowerStateId: nextWid,
                    }).willSurfaceInner;
                }
                renderWillpowerAndMiniGacha();
                renderGachaAndGvuTab({ force: true });
                refreshComposedPrompt({ force: false });
                void persistConfig();
            }
            return;
        }

        // v3.1 贴身盲盒单槽锁定/解锁
        const lockBtn = event.target.closest('[data-gacha-lock]');
        if (lockBtn) {
            const slotKey = lockBtn.dataset.gachaLock;
            if (slotKey) {
                state.gachaLocks = {
                    ...state.gachaLocks,
                    [slotKey]: !state.gachaLocks[slotKey],
                };
                renderGachaAndGvuTab({ force: true });
            }
            return;
        }

        // v3.1 破防试戏实景物理环境切换
        const sceneBtn = event.target.closest('[data-sim-scene]');
        if (sceneBtn) {
            state.simScene = sceneBtn.dataset.simScene || 'dim_lamp';
            renderSandboxArena();
            return;
        }

        // v3.0 灵魂X光暗癖卡片一键套用
        const xrayBtn = event.target.closest('[data-xray-apply]');
        if (xrayBtn) {
            applyXrayHypothesis(Number(xrayBtn.dataset.xrayApply));
            return;
        }

        // v3.0 身体部位视图切换（标签 / 正反双面人体图）
        const partViewBtn = event.target.closest('[data-part-view]');
        if (partViewBtn) {
            state.config.partViewMode = partViewBtn.dataset.partView === 'bodymap' ? 'bodymap' : 'pills';
            renderBodyPartPills();
            void persistConfig();
            scheduleFadeRefresh();
            return;
        }

        // v3.0 SVG 人体热区锚点点击启闭
        const bmapSpot = event.target.closest('[data-bmap-spot]');
        if (bmapSpot) {
            toggleBodyPartById(bmapSpot.dataset.bmapSpot);
            return;
        }

        // v3.0 身体部位敏感度梯度循环切换（常规 -> 🔥死穴 -> ⚡破绽 -> 🔒禁区）
        const tierCycleBtn = event.target.closest('[data-tier-cycle]');
        if (tierCycleBtn) {
            const id = tierCycleBtn.dataset.tierCycle;
            const cur = state.config.zoneRatings?.[id] || 'normal';
            const next = nextSensitivityTier(cur);
            const updatedRatings = { ...(state.config.zoneRatings || {}) };
            if (next === 'normal') delete updatedRatings[id];
            else updatedRatings[id] = next;
            state.config.zoneRatings = updatedRatings;
            renderBodyPartPills();
            refreshComposedPrompt({ force: false });
            renderAllViews();
            void persistConfig();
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
            toggleBodyPartById(partBtn.dataset.partToggle);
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

            case 'autofix-wb-mechanics':
                await onAutoFixMechanics();
                break;

            case 'run-soul-xray':
                await onRunSoulXray();
                break;

            case 'open-diary-tab':
                onOpenDiaryTab();
                break;

            case 'generate-playful-diary':
                await onGeneratePlayfulDiary();
                break;

            case 'copy-single-diary':
                await onCopySingleDiary(Number(actEl.dataset.diaryIdx));
                break;

            case 'copy-playful-diary':
                await onCopyPlayfulDiary();
                break;

            case 'download-playful-diary':
                onDownloadPlayfulDiary();
                break;

            case 'clear-diary-pins': {
                event.preventDefault();
                event.stopPropagation();
                const openStates = $$('details.nsfw-diary-pool-details').map(d => d.open);
                state.config.diaryPinnedFormats = [];
                renderPlayfulDiaryTab();
                $$('details.nsfw-diary-pool-details').forEach((d, i) => {
                    if (openStates[i]) d.open = true;
                });
                void persistConfig();
                break;
            }

            case 'roll-random-fetishes': {
                const keptClassic = normalizeFetishIds(state.config.fetishTags || [])
                    .filter(id => FETISH_TAG_INDEX.get(id)?.group === 'classic');
                const currentNiche = normalizeFetishIds(state.config.fetishTags || [])
                    .filter(id => FETISH_TAG_INDEX.get(id)?.group === 'niche');
                let rolledNiche = pickRandomFetishIds(2, { pool: 'niche' });
                if (currentNiche.length === 2 && rolledNiche.every(id => currentNiche.includes(id))) {
                    rolledNiche = pickRandomFetishIds(2, { pool: 'niche' });
                }
                const mergedSet = new Set([...keptClassic, ...rolledNiche]);
                state.config.fetishTags = FETISH_TAGS.filter(t => mergedSet.has(t.id)).map(t => t.id);
                state.lastFocusedFetishId = '';
                renderFetishTagPills();
                refreshComposedPrompt({ force: false });
                void persistConfig();
                const labels = rolledNiche.map(id => FETISH_TAG_INDEX.get(id)?.label).filter(Boolean);
                toast('success', `已随机小众暗癖：${labels.join(' × ')}`);
                break;
            }

            case 'clear-fetishes':
                state.config.fetishTags = [];
                state.lastFocusedFetishId = '';
                renderFetishTagPills();
                refreshComposedPrompt({ force: false });
                void persistConfig();
                break;

            case 'reset-prompt-options':
                state.config.repressionLevel = DEFAULT_REPRESSION_LEVEL;
                state.config.fetishTags = [];
                state.config.willpowerState = DEFAULT_WILLPOWER_STATE;
                state.config.sensoryTags = [];
                state.config.tendency = '';
                state.config.zoneRatings = {};
                state.config.useWardrobeGachaInGen = false;
                state.xrayHypotheses = [];
                state.xrayAppliedIdx = -1;
                state.lastFocusedFetishId = '';
                state.promptDirty = false;
                refreshComposedPrompt({ force: true });
                syncFormControls();
                renderAllViews();
                void persistConfig();
                setStatus('已重置压抑等级、性癖暗癖、反差与倾向，并恢复默认提示词模板', 'ok');
                break;

            case 'copy-prompt-template':
                await copyTextSafe(state.composedPromptText);
                setStatus('已复制无角色名思考与写作提示词模板', 'ok');
                toast('success', '已复制提示词模板');
                break;

            case 'open-gacha-tab':
                onOpenGachaTab();
                break;

            case 'roll-wardrobe-gacha':
                onRollWardrobeGacha();
                break;

            case 'send-gacha-to-sim':
                onSendGachaToSim();
                break;

            case 'inject-pick-gacha-entry':
                await onInjectPickGachaEntry();
                break;

            case 'inject-micro-physics-entry':
                await onInjectMicroPhysicsEntry();
                break;

            case 'roll-ai-easter-eggs':
                await onRollAiEasterEggs();
                break;

            case 'inject-easter-eggs-wb':
                await onInjectEasterEggsToWorldBook();
                break;

            case 'resync-gvu-profile':
                onResyncGvuProfile();
                break;

            case 'copy-gvu-patch':
                await onCopyGvuTurnOnePatch();
                break;

            case 'export-gvu-companion-json':
                onExportGvuCompanionJson();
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
                    state.mobileView = state.result.trim() || state.busy || ['diary', 'gacha', 'sim'].includes(state.activeTab) ? 'result' : 'setup';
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
                state.xrayAppliedIdx = -1;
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
                setStatus('已按当前勾选项重新拼接提示词模板', 'ok');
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

            case 'reset-sim':
                onResetSandboxSim();
                break;

            case 'extract-sim-tell':
                await onExtractSimTell();
                break;

            case 'write-worldbook':
                await onWriteToWorldBook({ forceStandalone: false, forceStageGated: false });
                break;

            case 'save-stage-gated-now':
                await onWriteToWorldBook({ forceStandalone: false, forceStageGated: true });
                break;

            case 'save-standalone-now':
                await onWriteToWorldBook({ forceStandalone: true, forceStageGated: false });
                break;

            case 'export-standalone-json':
                onExportStandaloneJson();
                break;

            case 'export-mvu-ejs-json':
                onExportMvuEjsJson();
                break;

            case 'export-v2-bundle-json':
                onExportV2BundleJson();
                break;

            case 'copy-markdown':
                if (state.result.trim()) {
                    await copyTextSafe(state.result);
                    setStatus('已复制第一人称 Markdown 全文', 'ok');
                    toast('success', '已复制到剪贴板');
                }
                break;

            case 'restore-pristine-backup':
                await onRestoreBackup();
                break;

            case 'clear-draft': {
                state.result = '';
                state.openuiCode = '';
                state.ast = null;
                state.activeVersionId = '';
                state.promptDirty = false;
                state.config.tendency = '';
                state.config.customParts = '';
                state.config.repressionLevel = DEFAULT_REPRESSION_LEVEL;
                state.config.fetishTags = [];
                state.config.willpowerState = DEFAULT_WILLPOWER_STATE;
                state.config.sensoryTags = [];
                state.config.zoneRatings = {};
                state.config.pinnedModules = [];
                state.config.useWardrobeGachaInGen = false;
                state.xrayHypotheses = [];
                state.xrayAppliedIdx = -1;
                state.lastFocusedFetishId = '';
                for (const inp of $$('[data-role="director-input"]')) {
                    inp.value = '';
                }
                const modalTa = document.getElementById('nsfw_tendency_modal_ta');
                if (modalTa) modalTa.value = '';
                refreshComposedPrompt({ force: true });
                syncFormControls();
                setMobileView('setup');
                renderAllViews();
                void persistConfig();
                setStatus('已清空草稿并重置提示词模板与拼接项', 'ok');
                toast('success', '已清空草稿与提示词拼接项');
                break;
            }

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

    const handleRootKeydown = event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        const bmapSpot = event.target?.closest?.('[data-bmap-spot]');
        if (bmapSpot) {
            event.preventDefault();
            toggleBodyPartById(bmapSpot.dataset.bmapSpot);
        }
    };

    for (const root of [$('#nsfw_gen_panel'), document.getElementById(STUDIO_ID), document.getElementById(TENDENCY_DIALOG_ID)]) {
        if (!root) continue;
        root.addEventListener('input', handleInputOrChange);
        root.addEventListener('change', handleInputOrChange);
        root.addEventListener('click', handleRootClick);
        root.addEventListener('keydown', handleRootKeydown);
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
        const prevTendency = String(state.config.tendency ?? '').trim();
        const nextTendency = String(ta?.value ?? '').trim();
        state.config.tendency = nextTendency;
        if (!state.promptDirty) {
            refreshComposedPrompt({ force: true });
        } else if (nextTendency && nextTendency !== prevTendency) {
            state.composedPromptText = `${state.composedPromptText.trim()}\n\n【本次补充倾向】：${nextTendency}`;
        }
        syncFormControls();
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
