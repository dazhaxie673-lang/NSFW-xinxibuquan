/**
 * 私密自述补全 · 移动端优先温润交互界面
 * - 彻底摒弃生硬流派预设、冰冷机械词与繁杂仪表盘；
 * - 三步直觉流：1. 选人物（自动判断全篇复写为第一人称 MD 自述 vs 无缝续写）→ 2. 写本次倾向（生成前未填自动弹窗询问）→ 3. 点选细腻身体部位胶囊；
 * - 同时提供「宿主抽屉内联面板」与「全屏沉浸手札工作台」，手机单手即可顺畅操作。
 */

import {
    DEFAULT_CONFIG,
    DEFAULT_INTIMATE_TRIGGER_KEYS,
    DEFAULT_TIMEOUT_MINUTES,
    EXT_ID,
    REWRITE_MODES,
    WRITE_MODES,
} from './const.js';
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
import { renderOpenUiDossierHtml, renderSafeMarkdown } from './openui-renderer.js';
import {
    DEFAULT_SYSTEM_PROMPT,
    buildComposedPrompt,
    buildDirectorRefineMessages,
    buildFinalMessages,
    buildModulePatchMessages,
    buildSandboxSimMessages,
    parseCustomPartNames,
    parseEntryOutput,
    resolveTargetSubject,
    snapshotCharacter,
} from './prompt.js';
import { renderDiffViewHtml } from './auditor.js';
import {
    buildStandaloneCharacterWorldBookData,
    getWorldBook,
    listEntries,
    listWorldBooks,
    replaceEntryContent,
    saveStandaloneCharacterWorldBook,
    smartWriteEntry,
    splitEntryBaseAndContinuation,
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
    activeTab: 'cards', // 'cards' | 'markdown' | 'diff' | 'sim'
    mobileView: 'setup', // 'setup' | 'result' (全屏工作台在窄屏下的两步页面)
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

function ensureStyles() {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
        style = document.createElement('style');
        style.id = STYLE_ID;
        document.head.append(style);
    }
    style.textContent = PANEL_CSS;
}

/** 兼容旧版配置，自动清理失效模块 ID 与旧模式名 */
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
    if (!WRITE_MODES.some(m => m.id === cfg.writeMode)) {
        cfg.writeMode = 'smart_entry';
    }
    if (!['darkroom', 'manuscript'].includes(cfg.theme)) {
        cfg.theme = 'darkroom';
    }
    const mins = Number(cfg.timeoutMinutes);
    cfg.timeoutMinutes = Number.isFinite(mins) && mins >= 1 ? Math.min(120, Math.round(mins)) : DEFAULT_TIMEOUT_MINUTES;
    cfg.tendency = String(cfg.tendency ?? '');
    cfg.customParts = String(cfg.customParts ?? '');
    return cfg;
}

/** 手机端长连接防息屏唤醒锁（配合 30 分钟超长不断联） */
async function acquireWakeLock() {
    try {
        if (navigator.wakeLock?.request && !state.wakeLock) {
            state.wakeLock = await navigator.wakeLock.request('screen');
            state.wakeLock.addEventListener('release', () => {
                state.wakeLock = null;
            });
        }
    } catch {
        // 浏览器不支持或未授权时静默跳过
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

async function persistConfig() {
    await saveConfig(state.config);
}

/** 生成部位分组胶囊 HTML */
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

/** 生成主配置区 HTML（内联抽屉与全屏工作台左侧共用同一套清晰三步结构） */
function buildSetupStepsHtml(scope) {
    const rewriteOpts = REWRITE_MODES.map(m => `<option value="${m.id}">${escapeHtml(m.label)}</option>`).join('');
    const writeOpts = WRITE_MODES.map(m => `<option value="${m.id}">${escapeHtml(m.label)}</option>`).join('');

    return `
    <!-- 第一步：选人物 -->
    <section class="nsfw-step-card">
        <div class="nsfw-step-head">
            <span class="nsfw-step-num">1</span>
            <span class="nsfw-step-title">选择世界书角色</span>
            <button type="button" class="nsfw-text-btn" data-action="refresh-worlds" title="重新读取世界书列表">刷新列表</button>
        </div>

        <div class="nsfw-select-stack">
            <label class="nsfw-field-row">
                <span class="nsfw-field-label">世界书</span>
                <select class="nsfw-select" data-bind="worldBook" aria-label="选择世界书">
                    <option value="">正在读取世界书…</option>
                </select>
            </label>
            <label class="nsfw-field-row">
                <span class="nsfw-field-label">角色</span>
                <select class="nsfw-select" data-bind="entryUid" aria-label="选择人物条目">
                    <option value="">请先选择世界书</option>
                </select>
            </label>
        </div>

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

        <div class="nsfw-original-box" data-role="original-preview" hidden>
            <pre class="nsfw-original-pre" data-role="original-text">（尚未选择条目）</pre>
        </div>
    </section>

    <!-- 第二步：本次倾向 -->
    <section class="nsfw-step-card">
        <div class="nsfw-step-head">
            <span class="nsfw-step-num">2</span>
            <span class="nsfw-step-title">本次倾向</span>
            <button type="button" class="nsfw-text-btn" data-action="clear-tendency">清空</button>
        </div>
        <textarea
            class="nsfw-textarea nsfw-tendency-ta"
            data-bind="tendency"
            rows="2"
            placeholder="写下这次想看的反差、性癖或相处氛围（例如：平时端着冷淡架子，其实后颈和足心特别怕痒，动情了也死咬嘴唇不肯叫出声……）"
        ></textarea>
    </section>

    <!-- 第三步：细腻身体部位 -->
    <section class="nsfw-step-card">
        <div class="nsfw-step-head">
            <span class="nsfw-step-num">3</span>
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
                placeholder="+ 补充其他具体部位（如：足弓、腰窝旧疤、狐尾… 顿号分隔）"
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
                    <input type="url" class="nsfw-input" data-bind="baseURL" placeholder="https://api.openai.com/v1" />
                </label>

                <label class="nsfw-stack-field">
                    <span class="nsfw-field-label">接口密钥 (API Key)</span>
                    <input type="password" class="nsfw-input" data-bind="apiKey" autocomplete="off" placeholder="sk-..." />
                </label>

                <div class="nsfw-stack-field">
                    <span class="nsfw-field-label">模型名称</span>
                    <div class="nsfw-inline-row">
                        <input type="text" class="nsfw-input" data-bind="model" list="nsfw_model_datalist" placeholder="填写或拉取模型 ID" />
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
                <summary>底层文风与去 AI 味系统提示词</summary>
                <div class="nsfw-sub-body">
                    <div class="nsfw-between-row">
                        <span class="nsfw-help-note">控制活人口吻与情色描写尺度（留空即用内置黄金规范）</span>
                        <button type="button" class="nsfw-text-btn" data-action="fill-default-sys">填入默认模板</button>
                    </div>
                    <textarea class="nsfw-textarea" rows="6" data-bind="systemPrompt" placeholder="留空默认启用内置去 AI 味 + 第一人称直白色气规范"></textarea>
                </div>
            </details>
        </div>
    </details>`;
}

/** 生成结果审阅与写入区 HTML */
function buildResultStageHtml(scope) {
    const simChips = SIM_ACTIONS.map(act => `
        <button type="button" class="nsfw-sim-chip" data-action="pick-sim-preset" data-sim-text="${escapeAttr(act)}">${escapeHtml(act)}</button>
    `).join('');

    return `
    <div class="nsfw-result-shell" data-result-scope="${scope}">
        <div class="nsfw-view-bar">
            <div class="nsfw-seg-tabs" role="tablist" aria-label="文稿视图切换">
                <button type="button" role="tab" class="nsfw-seg-tab is-active" data-tab-target="cards" aria-selected="true">分卡调色</button>
                <button type="button" role="tab" class="nsfw-seg-tab" data-tab-target="markdown" aria-selected="false">MD 全文</button>
                <button type="button" role="tab" class="nsfw-seg-tab" data-tab-target="diff" aria-selected="false">原文对比</button>
                <button type="button" role="tab" class="nsfw-seg-tab" data-tab-target="sim" aria-selected="false">试戏</button>
            </div>
            <select class="nsfw-mini-select" data-role="version-select" aria-label="历史版本切换" hidden></select>
        </div>

        <div class="nsfw-stage-panels">
            <div role="tabpanel" class="nsfw-tabpanel" data-panel="cards">
                <div class="nsfw-cards-viewport" data-role="cards-canvas"></div>
            </div>

            <div role="tabpanel" class="nsfw-tabpanel" data-panel="markdown" hidden>
                <div class="nsfw-md-box">
                    <div class="nsfw-between-row">
                        <span class="nsfw-help-note">可直接手动增删字句，写入世界书时以此处全文为准</span>
                        <span class="nsfw-help-note" data-role="md-char-count">0 字</span>
                    </div>
                    <textarea class="nsfw-textarea nsfw-md-editor" data-role="markdown-editor" rows="16" placeholder="生成后的第一人称 Markdown 自述会显示在这里…"></textarea>
                </div>
            </div>

            <div role="tabpanel" class="nsfw-tabpanel" data-panel="diff" hidden>
                <div class="nsfw-diff-viewport" data-role="diff-canvas"></div>
            </div>

            <div role="tabpanel" class="nsfw-tabpanel" data-panel="sim" hidden>
                <div class="nsfw-sim-box">
                    <p class="nsfw-help-note">输入一句挑逗或触碰动作，测试这段第一人称自述在实战对手戏里够不够活、够不够色：</p>
                    <div class="nsfw-sim-presets">${simChips}</div>
                    <div class="nsfw-inline-row">
                        <input type="text" class="nsfw-input" data-role="sim-input" value="${escapeAttr(SIM_ACTIONS[0])}" placeholder="输入你对她的动作或话语…" />
                        <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-btn-compact" data-action="run-sim">试演一段</button>
                    </div>
                    <div class="nsfw-sim-output" data-role="sim-output">点击「试演一段」即可看到角色即时反应。</div>
                </div>
            </div>
        </div>

        <!-- 一句话返修栏 -->
        <div class="nsfw-refine-bar" data-role="refine-bar">
            <input
                type="text"
                class="nsfw-input"
                data-role="director-input"
                placeholder="哪儿不够对味？写一句让它改（如：足部再羞耻一点、语气再嘴硬一点）"
            />
            <button type="button" class="nsfw-chip-btn is-blush" data-action="director-send">微调</button>
        </div>

        <!-- 底部写入动作栏 -->
        <div class="nsfw-write-bar">
            <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-write-main" data-action="write-worldbook" disabled>
                写入当前角色条目
            </button>
            <details class="nsfw-more-menu">
                <summary class="nsfw-btn nsfw-btn-ghost nsfw-more-trigger" aria-label="更多操作">更多</summary>
                <div class="nsfw-more-popover">
                    <button type="button" class="nsfw-menu-item" data-action="copy-markdown">复制 Markdown 全文</button>
                    <button type="button" class="nsfw-menu-item" data-action="change-tendency-regenerate">换个倾向重新写</button>
                    <button type="button" class="nsfw-menu-item" data-action="save-standalone-now">另存为单独角色世界书</button>
                    <button type="button" class="nsfw-menu-item" data-action="export-standalone-json">导出单独角色书 (.json)</button>
                    <button type="button" class="nsfw-menu-item" data-action="restore-pristine-backup" data-role="restore-btn" hidden>恢复写入前原文备份</button>
                    <button type="button" class="nsfw-menu-item is-danger" data-action="clear-draft">清空当前草稿</button>
                </div>
            </details>
        </div>
    </div>`;
}

/** 宿主设置抽屉内的紧凑面板 */
function buildInlinePanelHtml() {
    return `
    <div id="nsfw_gen_panel" class="inline-drawer nsfw-root" data-nsfw-theme="darkroom">
        <datalist id="nsfw_model_datalist"></datalist>
        <div class="inline-drawer-toggle inline-drawer-header nsfw-drawer-header">
            <b>私密自述补全</b>
            <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
        </div>
        <div class="inline-drawer-content nsfw-drawer-body">
            <div class="nsfw-top-strip">
                <span class="nsfw-top-tagline">第一人称 Markdown 角色私密自述</span>
                <div class="nsfw-top-btns">
                    <button type="button" class="nsfw-chip-btn" data-action="toggle-theme">信笺</button>
                    <button type="button" id="nsfw_open_studio_btn" class="nsfw-chip-btn is-blush" data-action="open-studio">全屏工作台</button>
                </div>
            </div>

            ${buildSetupStepsHtml('inline')}

            <div class="nsfw-generate-row">
                <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-generate-btn" data-action="generate-click">
                    开始写她的自述
                </button>
                <button type="button" class="nsfw-btn nsfw-btn-danger" data-action="stop-stream" hidden>
                    停止
                </button>
            </div>

            <div class="nsfw-status" data-role="status-bar" hidden></div>

            <div class="nsfw-inline-result-wrap" data-role="inline-result-wrap" hidden>
                ${buildResultStageHtml('inline')}
            </div>
        </div>
    </div>`;
}

/** 全屏沉浸手札工作台（桌面左右双栏，手机端单栏两步清爽切换） */
function buildStudioDialogHtml() {
    return `
    <dialog id="${STUDIO_ID}" class="nsfw-studio-dialog nsfw-root" data-nsfw-theme="darkroom" data-mobile-view="setup" aria-label="角色私密自述工作台">
        <div class="nsfw-studio-frame">
            <header class="nsfw-studio-header">
                <div class="nsfw-studio-left-nav">
                    <button type="button" class="nsfw-nav-back" data-action="mobile-to-setup" hidden>‹ 改部位与倾向</button>
                    <span class="nsfw-studio-brand" data-role="studio-title">私密自述工作台</span>
                </div>
                <div class="nsfw-studio-right-nav">
                    <button type="button" class="nsfw-chip-btn nsfw-mobile-only" data-action="mobile-to-result" data-role="mobile-to-result-btn" hidden>看文稿 ›</button>
                    <button type="button" class="nsfw-chip-btn" data-action="toggle-theme">信笺</button>
                    <button type="button" class="nsfw-close-btn" data-action="close-studio" aria-label="关闭工作台">✕</button>
                </div>
            </header>

            <div class="nsfw-studio-grid">
                <aside class="nsfw-studio-sidebar">
                    <div class="nsfw-sidebar-scroll">
                        ${buildSetupStepsHtml('studio')}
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

/** 生成前「本次倾向」轻量询问弹窗 */
function buildTendencyDialogHtml() {
    return `
    <dialog id="${TENDENCY_DIALOG_ID}" class="nsfw-tendency-dialog nsfw-root" data-nsfw-theme="darkroom" aria-label="输入本次倾向">
        <form method="dialog" class="nsfw-tendency-sheet" id="nsfw_tendency_form">
            <div class="nsfw-sheet-head">
                <h3 class="nsfw-sheet-title">先定一下这次的倾向？</h3>
                <button type="button" class="nsfw-close-btn" data-action="cancel-tendency-modal" aria-label="关闭">✕</button>
            </div>
            <p class="nsfw-sheet-desc" id="nsfw_tendency_modal_sub">
                写一两句你这次想看的反差、性癖、敏感反应或相处调调，每个身体部位都会顺着这个味儿去写。
            </p>
            <textarea
                id="nsfw_tendency_modal_ta"
                class="nsfw-textarea"
                rows="3"
                placeholder="例如：表面清冷嘴硬端着架子，但后颈和足心极其敏感，动情了也死咬嘴唇抓紧我的手腕不肯叫出声……"
            ></textarea>
            <div class="nsfw-sheet-actions">
                <button type="button" class="nsfw-btn nsfw-btn-ghost" data-action="skip-tendency-generate">不设限，直接按原人设写</button>
                <button type="submit" class="nsfw-btn nsfw-btn-primary" data-action="confirm-tendency-generate">按这个倾向开始写</button>
            </div>
        </form>
    </dialog>`;
}

/** 同步所有 data-bind 表单控件的显示值 */
function syncFormControls() {
    const cfg = state.config;
    for (const el of $$('[data-bind="worldBook"]')) {
        if (el.value !== String(cfg.worldBook ?? '')) el.value = String(cfg.worldBook ?? '');
    }
    for (const el of $$('[data-bind="entryUid"]')) {
        const val = state.entryUid !== null && state.entryUid !== undefined ? String(state.entryUid) : '';
        if (el.value !== val) el.value = val;
    }
    for (const el of $$('[data-bind="rewriteMode"]')) {
        el.value = cfg.rewriteMode || 'auto';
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

    // 绿灯触发词输入框显隐与写入模式说明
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

    renderProfilesSelect();
    renderBodyPartPills();
    renderSubjectAndButtons();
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

/** 刷新所有身体部位胶囊的高亮态与计数 */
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

/** 刷新人物条目格式判断提示、生成按钮文案与落盘按钮文案 */
function renderSubjectAndButtons() {
    const hasEntry = state.entryUid !== null && state.entryUid !== undefined;
    const subject = currentSubject();
    const isRewrite = subject.effectiveAction === 'rewrite';

    for (const titleEl of $$('[data-role="studio-title"]')) {
        titleEl.textContent = hasEntry ? `${subject.name} · 私密自述` : '私密自述工作台';
    }

    for (const dot of $$('[data-role="format-dot"]')) {
        dot.dataset.mode = !hasEntry ? 'idle' : (isRewrite ? 'rewrite' : 'continue');
    }

    for (const txt of $$('[data-role="format-text"]')) {
        if (!hasEntry) {
            txt.textContent = '请先在上方选定一个世界书人物条目';
        } else if (isRewrite) {
            txt.textContent = subject.isAlreadyFirstPersonMd
                ? '已设为强制全篇复写 → 将吸收原文整篇重写为「我」的第一人称 MD 自述'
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

    // 主生成按钮文案随角色与复写/续写动作自然变化
    const genLabel = !hasEntry
        ? '先选一个角色条目'
        : isRewrite
            ? `开始复写「${subject.name}」的自述`
            : `顺着「${subject.name}」续写所选部位`;

    for (const btn of $$('[data-action="generate-click"]')) {
        btn.disabled = state.busy || !hasEntry;
        btn.textContent = state.busy ? '正在落笔…' : genLabel;
    }
    for (const stopBtn of $$('[data-action="stop-stream"]')) {
        stopBtn.hidden = !state.busy;
    }

    // 写入按钮文案
    const hasResult = state.result.trim() !== '';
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

    for (const wBtn of $$('[data-action="write-worldbook"]')) {
        wBtn.disabled = state.busy || !hasResult || (!hasEntry && state.config.writeMode !== 'standalone_book');
        wBtn.textContent = writeLabel;
    }

    // 内联面板结果框：有草稿或正在生成时才展开，平时保持极简清爽
    for (const wrap of $$('[data-role="inline-result-wrap"]')) {
        wrap.hidden = !state.busy && !hasResult;
    }

    // 手机全屏工作台顶部左右导航按钮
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

    // 备份恢复按钮
    for (const rBtn of $$('[data-role="restore-btn"]')) {
        rBtn.hidden = state.backups.length === 0;
    }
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
    });
    if (force) state.promptDirty = false;
    for (const ta of $$('[data-bind="composedPrompt"]')) {
        if (document.activeElement !== ta) ta.value = state.composedPromptText;
    }
}

/** 渲染世界书下拉框 */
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
}

/** 渲染角色条目下拉框（人物置顶 + 清晰标注是否已是第一人称自述） */
function renderEntryOptions() {
    if (state.entries.length === 0) {
        const emptyHtml = '<option value="">该世界书暂无条目</option>';
        for (const sel of $$('[data-bind="entryUid"]')) sel.innerHTML = emptyHtml;
        return;
    }

    const charEntries = state.entries.filter(e => e.isCharacter);
    const otherEntries = state.entries.filter(e => !e.isCharacter);

    const formatOption = entry => {
        const tag = entry.isFirstPersonMd ? ' · 已是自述' : '';
        const tail = entry.hasContinuation ? ' · 含私密篇' : '';
        const prefix = entry.isCharacter ? '✦ ' : '';
        return `<option value="${entry.uid}">${prefix}${escapeHtml(entry.label)}${tag}${tail}</option>`;
    };

    const groups = [];
    if (charEntries.length > 0 && otherEntries.length > 0) {
        groups.push(`<optgroup label="人物条目（推荐）">${charEntries.map(formatOption).join('')}</optgroup>`);
        groups.push(`<optgroup label="其他设定条目">${otherEntries.map(formatOption).join('')}</optgroup>`);
    } else {
        groups.push(state.entries.map(formatOption).join(''));
    }

    const html = groups.join('');
    const val = state.entryUid !== null && state.entryUid !== undefined ? String(state.entryUid) : '';
    for (const sel of $$('[data-bind="entryUid"]')) {
        sel.innerHTML = html;
        sel.value = val;
    }
}

/** 渲染历史版本下拉器 */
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

/** 渲染全部文稿视图（分卡调色 / MD 全文 / 原文对比 / 试戏） */
function renderAllViews() {
    const subject = currentSubject();
    const isRewrite = subject.effectiveAction === 'rewrite';

    // 1. 分卡调色视图
    const astToRender = state.ast ?? (state.result.trim() ? synthesizeAstFromMarkdown(state.result, { name: subject.name }) : null);
    const cardsHtml = renderOpenUiDossierHtml(astToRender, {
        pinnedModules: state.config.pinnedModules || [],
        isStreaming: state.busy,
        interactive: !state.busy,
        effectiveAction: subject.effectiveAction,
    });
    for (const box of $$('[data-role="cards-canvas"]')) {
        box.innerHTML = cardsHtml;
    }

    // 2. Markdown 全文编辑器
    for (const ta of $$('[data-role="markdown-editor"]')) {
        if (document.activeElement !== ta) {
            ta.value = state.result;
        }
    }
    for (const cnt of $$('[data-role="md-char-count"]')) {
        cnt.textContent = `${state.result.length} 字`;
    }

    // 3. 原文对比视图
    const diffHtml = renderDiffViewHtml({
        baseText: state.entryBaseText,
        beforeText: isRewrite ? state.entryContent : state.existingContinuation,
        afterText: state.result,
        isRewrite,
    });
    for (const box of $$('[data-role="diff-canvas"]')) {
        box.innerHTML = diffHtml;
    }

    // 4. 试戏输出
    for (const simBox of $$('[data-role="sim-output"]')) {
        if (state.simOutput.trim()) {
            simBox.innerHTML = renderSafeMarkdown(state.simOutput);
        } else {
            simBox.innerHTML = '<span class="oui-muted">选一句上方的试探动作或自己写一句，点「试演一段」看看她的反应。</span>';
        }
    }

    renderVersionSelect();
    renderSubjectAndButtons();
}

/** 切换结果视图标签（分卡调色 / MD 全文 / 原文对比 / 试戏） */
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

async function loadEntries(worldBookName, { preserveDraft = false } = {}) {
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

        const savedUid = Number(state.config.entryUid);
        const hit = state.entries.find(e => e.uid === savedUid) ?? state.entries[0] ?? null;
        await selectEntry(hit ? hit.uid : null, { preserveDraft, isUserSwitch: false });
        renderEntryOptions();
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

        // 用户手动切换到另一个不同角色时，清空上个角色的专属倾向，方便生成前针对新角色询问倾向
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

/** 点击生成入口：若尚未填写「本次倾向」，先弹出干净的倾向输入面板让用户定调！ */
function onGenerateButtonClick({ forceAskTendency = false } = {}) {
    if (state.busy) return;
    if (state.entryUid === null || state.entryUid === undefined) {
        toast('warning', '请先选定一个角色条目');
        setStatus('请先在第一步选定一个角色条目', 'warn');
        return;
    }

    const modules = selectedModuleObjects();
    const customParts = parseCustomPartNames(state.config.customParts);
    if (modules.length === 0 && customParts.length === 0) {
        toast('warning', '请至少点选一个身体部位，或在下方补充自定义部位');
        setStatus('请至少选择一个要描写的身体部位', 'warn');
        return;
    }

    if (forceAskTendency || state.config.tendency.trim() === '') {
        openTendencyModal();
        return;
    }

    void runGeneration();
}

function openTendencyModal() {
    const dlg = document.getElementById(TENDENCY_DIALOG_ID);
    if (!dlg) {
        void runGeneration();
        return;
    }
    const subject = currentSubject();
    const sub = document.getElementById('nsfw_tendency_modal_sub');
    if (sub) {
        sub.textContent = `准备写「${subject.name}」——先写一两句你这次想要的反差、性癖或床第氛围吧（也可以直接跳过按原人设发挥）：`;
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

/** 核心流式生成（全篇第一人称 MD 复写 或 第一人称 MD 无缝续写） */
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

    const subject = currentSubject();
    const isRewrite = subject.effectiveAction === 'rewrite';
    const pinnedStatements = extractPinnedModuleStatements(state.ast, state.config.pinnedModules || []);

    refreshComposedPrompt({ force: false });

    const messages = buildFinalMessages({
        composed: state.composedPromptText,
        entryBaseText: state.entryBaseText,
        entryLabel: state.entryLabel || subject.name,
        effectiveAction: subject.effectiveAction,
        systemPrompt: state.config.systemPrompt,
        protocol: state.config.protocol || 'openui',
        pinnedStatements,
    });

    state.busy = true;
    state.result = '';
    state.openuiCode = '';
    state.ast = null;
    state.controller = new AbortController();

    // 窄屏全屏工作台下自动切到文稿页，实时观看第一人称自述流式生长
    setMobileView('result');
    switchTab('cards');
    renderAllViews();

    const actionWord = isRewrite ? `正在复写「${subject.name}」的第一人称自述` : `正在续写「${subject.name}」的私密部位`;
    setStatus(`${actionWord}…`, 'busy');
    startElapsedTicker(actionWord);
    await acquireWakeLock();

    const streamSession = createOpenUiStreamSession();

    const scheduleRender = () => {
        if (state.rafPending) return;
        state.rafPending = true;
        requestAnimationFrame(() => {
            state.rafPending = false;
            renderAllViews();
        });
    };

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
            onStatus: msg => setStatus(msg, 'warn'),
            onChunk: ({ text, isThinking }) => {
                if (isThinking && !text.trim()) {
                    setStatus('模型正在构思人物语气与细节…', 'busy');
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

        // 终态定稿解析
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

        // 存入版本历史
        if (state.config.worldBook && state.entryUid !== null) {
            state.versions = await pushEntryVersion({
                world: state.config.worldBook,
                uid: state.entryUid,
                version: {
                    note: isRewrite ? '全篇自述复写' : '身体部位续写',
                    markdown: state.result,
                    openuiCode: state.openuiCode,
                    modules: state.config.modules,
                },
            });
            state.activeVersionId = state.versions[state.versions.length - 1]?.id || '';
        }

        setStatus(`已完成（共 ${state.result.length} 字），满意即可点击下方写入世界书`, 'ok');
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

/** 单个身体部位卡片重写（换种写法 / 更色一点 / 更有活人味） */
async function onRerollSinglePart({ partId, partName, tone = 'reroll' }) {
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

    const toneLabel = { reroll: '换种写法', erotic: '加浓色气', human: '强化活人腔调' }[tone] || '重写';
    const messages = buildModulePatchMessages({
        subject,
        partId,
        partName,
        entryBaseText: state.entryBaseText,
        currentMarkdown: state.result,
        currentPartProse: currentCard?.prose || '',
        tendency: state.config.tendency,
        tone,
        protocol: useOpenUi ? 'openui' : 'markdown',
        systemPrompt: state.config.systemPrompt,
    });

    state.busy = true;
    state.controller = new AbortController();
    renderSubjectAndButtons();
    setStatus(`正在为「${partName}」${toneLabel}…`, 'busy');
    await acquireWakeLock();

    try {
        const patchOut = await chatStream({
            baseURL: state.config.baseURL,
            apiKey: state.apiKey,
            model: state.config.model,
            messages,
            temperature: tone === 'erotic' ? 0.96 : 0.92,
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
                    note: `${partName} · ${toneLabel}`,
                    markdown: state.result,
                    openuiCode: state.openuiCode,
                    modules: state.config.modules,
                },
            });
            state.activeVersionId = state.versions[state.versions.length - 1]?.id || '';
        }

        setStatus(`「${partName}」已更新`, 'ok');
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

/** 一句话意见微调全文 */
async function onDirectorRefine(instructionRaw) {
    const instruction = String(instructionRaw ?? '').trim();
    if (!instruction) {
        toast('info', '请先输入一句修改意见');
        return;
    }
    if (!state.result.trim()) {
        toast('warning', '请先生成初稿再微调');
        return;
    }
    if (state.busy) return;

    try {
        validateApiReady();
    } catch (error) {
        setStatus(error.message, 'error');
        return;
    }

    const subject = currentSubject();
    const isRewrite = subject.effectiveAction === 'rewrite';
    const useOpenUi = Boolean(state.openuiCode && looksLikeOpenUiLang(state.openuiCode));
    const pinnedStatements = extractPinnedModuleStatements(state.ast, state.config.pinnedModules || []);

    const messages = buildDirectorRefineMessages({
        subject,
        instruction,
        tendency: state.config.tendency,
        currentMarkdown: state.result,
        currentOpenUiCode: state.openuiCode,
        entryBaseText: state.entryBaseText,
        protocol: useOpenUi ? 'openui' : 'markdown',
        pinnedStatements,
        systemPrompt: state.config.systemPrompt,
    });

    state.busy = true;
    state.controller = new AbortController();
    renderSubjectAndButtons();
    setStatus(`正在按「${instruction.slice(0, 24)}」微调文稿…`, 'busy');
    startElapsedTicker('正在微调文稿');
    await acquireWakeLock();

    const streamSession = createOpenUiStreamSession();

    try {
        const rawOut = await chatStream({
            baseURL: state.config.baseURL,
            apiKey: state.apiKey,
            model: state.config.model,
            messages,
            temperature: Number(state.config.temperature) || 0.88,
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

        for (const inp of $$('[data-role="director-input"]')) inp.value = '';

        if (state.config.worldBook && state.entryUid !== null) {
            state.versions = await pushEntryVersion({
                world: state.config.worldBook,
                uid: state.entryUid,
                version: {
                    note: `微调：${instruction.slice(0, 14)}`,
                    markdown: state.result,
                    openuiCode: state.openuiCode,
                    modules: state.config.modules,
                },
            });
            state.activeVersionId = state.versions[state.versions.length - 1]?.id || '';
        }

        setStatus('已按你的意见微调完成', 'ok');
    } catch (error) {
        if (error?.name !== 'AbortError') {
            setStatus(`微调失败：${error.message}`, 'error');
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

/** 试戏小剧场 */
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

/** 写入世界书（支持当前条目智能复写/续写、另存单独角色世界书、同书绿灯子条目） */
async function onWriteToWorldBook({ forceStandalone = false } = {}) {
    if (state.busy || !state.result.trim()) return;
    const subject = currentSubject();
    const mode = forceStandalone ? 'standalone_book' : (state.config.writeMode || 'smart_entry');

    try {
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
            await refreshWorldBooks();
            setStatus(`已生成单独角色世界书《${res.bookName}》（共 ${res.entryCount} 条目）`, 'ok');
            toast('success', `已生成单独角色世界书《${res.bookName}》`);
            return;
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
            await loadEntries(state.config.worldBook, { preserveDraft: true });
            setStatus(`已写入同书绿灯子条目《${res.label}》`, 'ok');
            toast('success', `已写入《${res.label}》`);
            return;
        }

        // 默认主模式：智能写入当前角色条目（写入前永久保存原文备份！）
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

        // 重新载入该条目最新状态（若刚完成全篇第一人称 MD 复写，下次再选她会自动识别为「已是自述 → 无缝续写」！）
        await loadEntries(state.config.worldBook, { preserveDraft: true });

        const tip = res.mode === 'rewrite'
            ? `已将《${res.label}》更新为第一人称 MD 自述（原文已自动备份，随时可恢复）`
            : `已将新部位无缝续写进《${res.label}》（共 ${res.after} 字）`;
        setStatus(tip, 'ok');
        toast('success', tip);
    } catch (error) {
        setStatus(`写入失败：${error.message}`, 'error');
        toast('error', error.message);
    }
}

/** 导出单独角色世界书 JSON 文件下载 */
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

/** 恢复写入前的初始原文备份 */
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
        await loadEntries(state.config.worldBook, { preserveDraft: true });
        setStatus(`已恢复《${state.entryLabel}》的初始原文（${target.content.length} 字）`, 'ok');
        toast('success', '已恢复写入前原文');
    } catch (error) {
        setStatus(`恢复备份失败：${error.message}`, 'error');
    }
}

/** 处理卡片内部交互（单部位重写 / 锁定 / 原地手动改字） */
function handleCardCanvasClick(event) {
    const btn = event.target.closest('[data-oui-action]');
    if (!btn) return;
    const action = btn.dataset.ouiAction;
    const compId = btn.dataset.compId;

    if (action === 'reroll-part') {
        void onRerollSinglePart({
            partId: btn.dataset.partId,
            partName: btn.dataset.partName,
            tone: btn.dataset.tone || 'reroll',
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

/** 统一事件委托绑定 */
function bindAllEvents() {
    const handleInputOrChange = async event => {
        const el = event.target;
        const bind = el.dataset?.bind;
        if (!bind) return;

        if (bind === 'worldBook' && event.type === 'change') {
            state.config.worldBook = el.value;
            await persistConfig();
            await loadEntries(el.value);
            return;
        }

        if (bind === 'entryUid' && event.type === 'change') {
            await selectEntry(el.value, { preserveDraft: false, isUserSwitch: true });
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
        // 卡片画布动作
        if (event.target.closest('[data-oui-action]')) {
            handleCardCanvasClick(event);
            return;
        }

        // 单个身体部位胶囊点击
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

        // 按部位分组整组切换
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

        // 视图标签切换
        const tabBtn = event.target.closest('[data-tab-target]');
        if (tabBtn) {
            switchTab(tabBtn.dataset.tabTarget);
            return;
        }

        const actEl = event.target.closest('[data-action]');
        if (!actEl) return;
        const action = actEl.dataset.action;

        // 点击「更多」菜单里的选项后自动收起菜单
        const parentMenu = actEl.closest('details.nsfw-more-menu');
        if (parentMenu) parentMenu.open = false;

        switch (action) {
            case 'toggle-theme':
                applyTheme(state.config.theme === 'darkroom' ? 'manuscript' : 'darkroom');
                void persistConfig();
                break;

            case 'open-studio': {
                const dlg = document.getElementById(STUDIO_ID);
                if (dlg && !dlg.open) {
                    state.mobileView = state.result.trim() || state.busy ? 'result' : 'setup';
                    renderSubjectAndButtons();
                    dlg.showModal();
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
                if (state.config.worldBook) await loadEntries(state.config.worldBook, { preserveDraft: true });
                setStatus('已刷新世界书与角色列表', 'ok');
                break;

            case 'toggle-original-preview': {
                const card = actEl.closest('.nsfw-step-card');
                const box = card?.querySelector('[data-role="original-preview"]');
                if (box) {
                    box.hidden = !box.hidden;
                    actEl.textContent = box.hidden ? '查看原文' : '收起原文';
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
                onGenerateButtonClick({ forceAskTendency: false });
                break;

            case 'change-tendency-regenerate':
                onGenerateButtonClick({ forceAskTendency: true });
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
                void runGeneration();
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
    }

    // 生成前倾向弹窗表单提交
    document.getElementById('nsfw_tendency_form')?.addEventListener('submit', e => {
        e.preventDefault();
        const ta = document.getElementById('nsfw_tendency_modal_ta');
        state.config.tendency = String(ta?.value ?? '').trim();
        syncFormControls();
        refreshComposedPrompt({ force: true });
        void persistConfig();
        const dlg = document.getElementById(TENDENCY_DIALOG_ID);
        if (dlg?.open) dlg.close();
        void runGeneration();
    });

    // 点击原生 <dialog> 遮罩空白处关闭弹窗
    for (const id of [STUDIO_ID, TENDENCY_DIALOG_ID]) {
        const dlg = document.getElementById(id);
        dlg?.addEventListener('click', e => {
            if (e.target === dlg) dlg.close();
        });
    }

    // Markdown 全文手动编辑同步回状态与卡片
    for (const mdTa of $$('[data-role="markdown-editor"]')) {
        mdTa.addEventListener('input', () => {
            state.result = mdTa.value;
            state.openuiCode = '';
            state.ast = synthesizeAstFromMarkdown(state.result, { name: currentSubject().name });
            for (const peer of $$('[data-role="markdown-editor"]')) {
                if (peer !== mdTa) peer.value = state.result;
            }
            for (const cnt of $$('[data-role="md-char-count"]')) {
                cnt.textContent = `${state.result.length} 字`;
            }
            renderSubjectAndButtons();
        });
    }

    // 历史版本切换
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

    // 回车快捷发送微调或试戏
    for (const inp of $$('[data-role="director-input"]')) {
        inp.addEventListener('keydown', e => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void onDirectorRefine(inp.value);
            }
        });
    }
    for (const inp of $$('[data-role="sim-input"]')) {
        inp.addEventListener('keydown', e => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void onRunSandboxSim(inp.value);
            }
        });
    }

    // 无障碍 Tab 键盘方向键切换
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

    // 切后台再回前台自动续期手机防息屏锁
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && (state.busy || state.simBusy)) {
            void acquireWakeLock();
        }
    });

    // 监听酒馆角色卡切换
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
}
