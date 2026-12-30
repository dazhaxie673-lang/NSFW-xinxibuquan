/**
 * NSFW 世界书角色续写补全 · A24 Darkroom × OpenUI Studio
 * 双界面同步架构：
 * 1. 宿主扩展抽屉紧凑面板 (#nsfw_gen_panel)
 * 2. 原生 Top-Layer 全屏剧场工作台 (<dialog id="nsfw_gen_studio_dialog">)
 */

import {
    DEFAULT_CONFIG,
    DEFAULT_TIMEOUT_MINUTES,
    EXT_ID,
    PERSPECTIVE_MODES,
    VOICE_LENSES,
    WRITE_MODES,
} from './const.js';
import {
    canUseHostGenerator,
    chatStream,
    estimateTokens,
    listModels,
    parseHeaders,
    pingEndpoint,
} from './llm.js';
import { GROUPS, MODULES, MODULE_INDEX, orderedModules, wordBudget } from './modules.js';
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
    parseEntryOutput,
    resolveTargetSubject,
    snapshotCharacter,
} from './prompt.js';
import {
    MODULE_PRESETS,
    auditContinuation,
    recommendModulesForEntry,
    renderDiffViewHtml,
} from './auditor.js';
import {
    appendToEntry,
    buildStandaloneCharacterWorldBookData,
    getWorldBook,
    listEntries,
    listWorldBooks,
    replaceEntryContent,
    saveStandaloneCharacterWorldBook,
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

const SIM_PRESETS = [
    '趁四下无人扣住手腕内侧敏感处，贴近耳后低声试探',
    '在亲密半途故意停下动作，逼对方亲口说出想要什么',
    '手指抚过腰侧与旧痕，盯着对方泛红躲闪的眼睛不放',
    '故意提起刚才跟别人多说了几句话，观察吃醋反应',
    '事后清晨醒来，伸手替对方整理凌乱衣领并查看留痕',
];

const state = {
    config: { ...DEFAULT_CONFIG },
    apiKey: '',
    profileSecrets: {},
    worldBooks: [],
    entries: [],
    entryFilter: '',
    batchQueue: new Set(),
    entryUid: null,
    entryContent: '',
    entryBaseText: '',
    existingContinuation: '',
    entryLabel: '',
    entryKeys: [],
    entryConstant: false,
    result: '',
    openuiCode: '',
    ast: null,
    versions: [],
    activeVersionId: '',
    backups: [],
    smartReasons: [],
    activeTab: 'canvas',
    mobilePane: 'rail',
    mobileDirectorOpen: false,
    simOutput: '',
    simBusy: false,
    busy: false,
    controller: null,
    startedAt: 0,
    streamChars: 0,
    ticker: null,
    rafPending: false,
};

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));

function toast(kind, message) {
    const fn = globalThis.toastr?.[kind];
    if (typeof fn === 'function') fn(message);
    else console.log(`[${EXT_ID}:${kind}] ${message}`);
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

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function escapeAttr(text) {
    return escapeHtml(text).replace(/"/g, '&quot;');
}

function setStatus(text, tone = '') {
    for (const id of ['#nsfw_gen_status', '#oui_studio_status']) {
        const el = $(id);
        if (el) {
            el.textContent = text;
            el.dataset.tone = tone;
        }
    }
}

function currentSubject() {
    return resolveTargetSubject({
        entryLabel: state.entryLabel,
        entryKeys: state.entryKeys,
        entryBaseText: state.entryBaseText,
        activeCard: snapshotCharacter(),
        linkActiveCard: state.config.linkActiveCard !== false,
    });
}

function effectiveExpectedPerson(subject) {
    const p = state.config.perspective || 'auto_match';
    if (p === 'first_person' || p === 'full_rewrite') return 'first';
    return subject.detectedPerspective || 'third';
}

function applyTheme(theme) {
    const t = theme === 'manuscript' ? 'manuscript' : 'darkroom';
    state.config.theme = t;
    $('#nsfw_gen_panel')?.setAttribute('data-theme', t);
    document.getElementById(STUDIO_ID)?.setAttribute('data-theme', t);
    const label = t === 'manuscript' ? '◐ 暗房' : '◐ 手稿';
    for (const btn of $$('[data-action="toggle-theme"]')) {
        btn.textContent = label;
    }
}

// ── 角色 / 世界书 / 条目同步渲染 ──────────────────────────

function renderSubjectHeader() {
    const subject = currentSubject();
    const hasEntry = state.entryUid !== null;
    const titleText = hasEntry ? subject.name : (subject.activeCardName || '先选一条角色条目');

    const nameEl = $('#nsfw_gen_name');
    if (nameEl) nameEl.textContent = titleText;

    const studioSub = $('#oui_studio_sub');
    if (studioSub) {
        const bookObj = state.worldBooks.find(b => b.id === state.config.worldBook);
        studioSub.textContent = hasEntry
            ? `${bookObj ? bookObj.label : state.config.worldBook} ▸ ${state.entryLabel}（原文 ${state.entryBaseText.length} 字）`
            : '选择世界书与目标角色条目，一键流式续写补全 NSFW 设定';
    }

    const badges = [];
    if (hasEntry) {
        const pLabel = subject.detectedPerspective === 'first' ? '原文第一人称「我」' : '原文第三人称';
        badges.push(`<span class="oui-badge mono">${pLabel} · ${state.entryBaseText.length}字</span>`);
        badges.push(state.entryConstant
            ? '<span class="oui-badge mono" data-tone="warn">🔵 蓝灯常驻</span>'
            : '<span class="oui-badge mono" data-tone="ok">🟢 绿灯触发</span>');
        if (state.existingContinuation) {
            badges.push('<span class="oui-badge mono" data-tone="accent">已含旧续写段（将智能更新）</span>');
        }
        if (subject.linkedCard) {
            badges.push(`<span class="oui-badge mono" data-tone="ok">✓ 联动角色卡：${escapeHtml(subject.linkedCard.name)}</span>`);
        } else if (subject.cardMismatch) {
            badges.push(`<span class="oui-badge mono" title="当前打开的角色卡是「${escapeAttr(subject.activeCardName)}」，为防串人设已自动只按本条目续写">独立条目主角（防串卡）</span>`);
        }
    } else if (subject.activeCardName) {
        badges.push(`<span class="oui-badge mono">当前打开角色卡：${escapeHtml(subject.activeCardName)} · 请在下方选世界书条目</span>`);
    } else {
        badges.push('<span class="oui-badge mono">支持无角色卡直接对世界书任意角色条目续写</span>');
    }

    for (const sel of ['#nsfw_gen_badges', '#oui_studio_badges']) {
        const box = $(sel);
        if (box) box.innerHTML = badges.join('');
    }
}

function renderWorldOptions() {
    const sorted = [...state.worldBooks].sort((a, b) => a.label.localeCompare(b.label, 'zh'));
    const saved = String(state.config.worldBook ?? '');
    const validSaved = state.worldBooks.some(book => book.id === saved) ? saved : '';

    for (const sel of ['#nsfw_gen_world', '#oui_studio_world']) {
        const select = $(sel);
        if (!select) continue;
        select.innerHTML = '';
        if (sorted.length === 0) {
            select.append(new Option('（没有找到世界书）', ''));
            continue;
        }
        select.append(new Option('— 选一本世界书 —', ''));
        for (const book of sorted) {
            select.append(new Option(book.label, book.id));
        }
        select.value = validSaved;
    }
}

function renderEntryOptions() {
    const select = $('#nsfw_gen_entry');
    if (select) {
        select.innerHTML = '';
        if (state.entries.length === 0) {
            select.append(new Option('（先选世界书或书内无条目）', ''));
        } else {
            select.append(new Option(`— 选要续写的角色条目（共 ${state.entries.length} 条）—`, ''));
            for (const entry of state.entries) {
                const lamp = entry.constant ? '🔵' : '🟢';
                const cont = entry.hasContinuation ? ' [已续写]' : '';
                const preview = entry.baseText.replace(/\s+/g, ' ').trim().slice(0, 16);
                select.append(new Option(
                    `${lamp} ${entry.label}${cont}${preview ? ` · ${preview}…` : ''}`,
                    String(entry.uid),
                ));
            }
            const saved = state.entryUid === null ? '' : String(state.entryUid);
            select.value = state.entries.some(e => String(e.uid) === saved) ? saved : '';
        }
    }
    renderStudioEntryList();
}

function renderStudioEntryList() {
    const listEl = $('#oui_entry_list');
    if (!listEl) return;
    if (state.entries.length === 0) {
        listEl.innerHTML = '<div class="oui-muted" style="padding:10px;font-size:11.5px">选定世界书后，此处列出全部条目（支持搜索与批量勾选续写）。</div>';
        return;
    }
    const q = state.entryFilter.trim().toLowerCase();
    const filtered = q
        ? state.entries.filter(e => e.label.toLowerCase().includes(q) || e.content.toLowerCase().includes(q))
        : state.entries;

    if (filtered.length === 0) {
        listEl.innerHTML = '<div class="oui-muted" style="padding:10px;font-size:11.5px">没有匹配搜索词的条目。</div>';
        return;
    }

    listEl.innerHTML = filtered.map(entry => {
        const selected = entry.uid === state.entryUid;
        const queued = state.batchQueue.has(entry.uid);
        const lamp = entry.constant ? '🔵 常驻' : '🟢 触发';
        const tailTag = entry.hasContinuation ? ' · 已有续写' : '';
        const snippet = entry.baseText.replace(/\s+/g, ' ').trim().slice(0, 28);
        return `
        <div class="oui-entry-item ${selected ? 'is-selected' : ''}" data-select-uid="${entry.uid}">
            <input type="checkbox" data-batch-uid="${entry.uid}" ${queued ? 'checked' : ''} title="加入批量续写队列" aria-label="将 ${escapeAttr(entry.label)} 加入批量续写队列">
            <div class="oui-entry-item-main">
                <div class="oui-entry-item-name">${escapeHtml(entry.label)}</div>
                <div class="oui-entry-item-meta mono">${lamp} · ${entry.baseText.length}字 (~${entry.tokens}t)${tailTag}${snippet ? ` · ${escapeHtml(snippet)}…` : ''}</div>
            </div>
        </div>`;
    }).join('');

    updateBatchButtonLabel();
}

function updateBatchButtonLabel() {
    const btn = $('#oui_batch_run');
    if (!btn) return;
    const n = state.batchQueue.size;
    btn.textContent = n > 0 ? `⚡ 批量续写 (${n})` : '⚡ 批量续写';
    btn.disabled = state.busy || n === 0;
}

function renderOriginal() {
    for (const sel of ['#nsfw_gen_orig', '#oui_studio_orig']) {
        const el = $(sel);
        if (!el) continue;
        if (state.entryUid === null) {
            el.textContent = '选一条角色条目后，这里显示它的原设定文本（续写模式下原文一字不改）。';
            el.dataset.empty = 'true';
        } else {
            el.dataset.empty = 'false';
            el.textContent = state.entryBaseText.trim() || '（这条条目目前是空的，将直接为其生成补全内容）';
        }
    }
}

// ── 模块勾选 / 预设包 / 提示词同步 ────────────────────────

function selectedModuleIds() {
    return orderedModules(state.config.modules || []).map(m => m.id);
}

function setSelectedModules(ids, { refreshPrompt = true } = {}) {
    const ordered = orderedModules(ids).map(m => m.id);
    state.config.modules = ordered;
    const set = new Set(ordered);
    for (const input of $$('input[data-module]')) {
        input.checked = set.has(input.dataset.module);
    }
    // 高亮完全匹配的预设芯片
    const key = ordered.join(',');
    for (const chip of $$('.oui-preset-chip[data-preset]')) {
        const preset = MODULE_PRESETS.find(p => p.id === chip.dataset.preset);
        const pKey = preset ? orderedModules(preset.modules).map(m => m.id).join(',') : '';
        chip.setAttribute('aria-pressed', pKey === key ? 'true' : 'false');
    }
    syncModuleCount();
    if (refreshPrompt) {
        refreshComposedPrompt({ force: true });
    }
    void saveConfig(state.config);
}

function syncModuleCount() {
    const ids = selectedModuleIds();
    const budget = wordBudget(ids.length);
    const text = ids.length === 0 ? '0 块' : `${ids.length} 块 · ${budget.mode} ${budget.range} 字/块`;
    for (const sel of ['#nsfw_gen_mod_count', '#oui_studio_mod_count']) {
        const el = $(sel);
        if (el) el.textContent = text;
    }
}

function syncPromptTextareas(value, dirty = false) {
    for (const sel of ['#nsfw_gen_prompt', '#oui_studio_prompt']) {
        const ta = $(sel);
        if (ta && ta.value !== value) ta.value = value;
        if (ta) ta.dataset.dirty = dirty ? 'true' : 'false';
    }
    updatePromptLen();
}

function refreshComposedPrompt({ force = false } = {}) {
    const mainTa = $('#nsfw_gen_prompt');
    if (!force && mainTa?.dataset.dirty === 'true') return;

    const ids = selectedModuleIds();
    if (ids.length === 0) {
        syncPromptTextareas('（请至少勾选一个要续写的私密模块）', false);
        return;
    }
    const subject = currentSubject();
    const text = buildComposedPrompt({
        subject,
        modules: ids.map(id => MODULE_INDEX.get(id)).filter(Boolean),
        voiceLensId: state.config.voiceLens,
        perspectiveId: state.config.perspective,
        pinnedIds: state.config.pinnedModules,
    });
    syncPromptTextareas(text, false);
}

function updatePromptLen() {
    const val = $('#nsfw_gen_prompt')?.value ?? $('#oui_studio_prompt')?.value ?? '';
    const text = `${val.length} 字 · ~${estimateTokens(val)}t`;
    for (const sel of ['#nsfw_gen_prompt_len', '#oui_studio_prompt_len']) {
        const el = $(sel);
        if (el) el.textContent = text;
    }
}

function syncPerspectiveAndLensUi() {
    for (const btn of $$('[data-perspective]')) {
        btn.setAttribute('aria-pressed', btn.dataset.perspective === state.config.perspective ? 'true' : 'false');
    }
    for (const btn of $$('[data-lens]')) {
        btn.setAttribute('aria-pressed', btn.dataset.lens === state.config.voiceLens ? 'true' : 'false');
    }
    for (const sel of ['#nsfw_gen_writemode', '#oui_studio_writemode']) {
        const el = $(sel);
        if (el) el.value = state.config.writeMode;
    }
    for (const sel of ['#nsfw_gen_protocol', '#oui_studio_protocol']) {
        const el = $(sel);
        if (el) el.value = state.config.protocol;
    }
    const modeMeta = WRITE_MODES.find(m => m.id === state.config.writeMode) ?? WRITE_MODES[0];
    for (const sel of ['#nsfw_gen_append', '#oui_studio_commit']) {
        const btn = $(sel);
        if (btn) btn.textContent = modeMeta.label;
    }
}

// ── 画布、合体预览、Diff、体检仪、版本时间轴渲染 ──────────

function renderAllViews() {
    // 1. 内嵌面板与源码框
    for (const sel of ['#nsfw_gen_result', '#oui_raw_markdown']) {
        const box = $(sel);
        if (box && document.activeElement !== box) {
            box.value = state.result;
        }
    }
    const openuiBox = $('#oui_raw_openui');
    if (openuiBox && document.activeElement !== openuiBox) {
        openuiBox.value = state.openuiCode;
    }
    const resLen = `${state.result.length} 字 · +${estimateTokens(state.result)} Tokens`;
    for (const sel of ['#nsfw_gen_result_len', '#oui_telemetry_tokens']) {
        const el = $(sel);
        if (el) el.textContent = resLen;
    }

    const canCommit = !state.busy && state.result.trim() !== '';
    for (const sel of ['#nsfw_gen_append', '#oui_studio_commit', '#oui_export_book_btn']) {
        const btn = $(sel);
        if (btn) btn.disabled = !canCommit;
    }
    const stageDot = $('#oui_mobile_stage_dot');
    if (stageDot) {
        stageDot.hidden = !(state.busy || state.result.trim() !== '');
        stageDot.dataset.streaming = state.busy ? 'true' : 'false';
    }

    // 2. OpenUI 交互档案画布
    const canvas = $('#oui_canvas_mount');
    if (canvas) {
        const sub = currentSubject();
        const person = effectiveExpectedPerson(sub);
        const eyebrow = state.config.perspective === 'full_rewrite'
            ? 'ARCHIVE FILE // FULL FIRST-PERSON DOSSIER'
            : person === 'first'
                ? 'CONTINUATION // FIRST-PERSON CONFESSIONAL'
                : 'CONTINUATION // THIRD-PERSON SEAMLESS MATCH';
        const astToRender = state.ast
            ?? (state.result.trim() ? synthesizeAstFromMarkdown(state.result, { name: sub.name, tags: sub.tags }) : null);
        canvas.innerHTML = renderOpenUiDossierHtml(astToRender, {
            pinnedModules: state.config.pinnedModules,
            isStreaming: state.busy,
            interactive: !state.busy,
            eyebrow,
        });
    }

    // 3. 合体成稿 & 单独角色世界书拆分蓝图预览
    renderMergedAndBlueprintView();

    // 4. Diff 对比器
    const diffMount = $('#oui_diff_mount');
    if (diffMount) {
        const isFullRewrite = state.config.perspective === 'full_rewrite' || state.config.writeMode === 'replace';
        let beforeText = isFullRewrite ? state.entryContent : state.existingContinuation;
        let modeLabel = isFullRewrite
            ? '整篇替换对比（原条目 vs 新档案）'
            : (state.existingContinuation ? '续写段升级对比（旧续写段 vs 新续写段）' : '原条目末尾新增续写预览');

        // 若存在至少两个历史生成版本，且当前选中的不是 v1，可对比上一版草稿
        const curIdx = state.versions.findIndex(v => v.id === state.activeVersionId);
        if (curIdx > 0 && !state.busy) {
            const prev = state.versions[curIdx - 1];
            beforeText = prev.markdown;
            modeLabel = `版本演进对比 (${prev.tag} → ${state.versions[curIdx].tag})`;
        }

        diffMount.innerHTML = renderDiffViewHtml({
            baseText: state.entryBaseText,
            beforeText,
            afterText: state.result,
            modeLabel,
            preserveBaseBanner: !isFullRewrite,
        });
    }

    // 5. 品控体检报告
    renderAuditView();

    // 6. 版本时间轴与备份按钮
    renderVersionBar();
}

function renderMergedAndBlueprintView() {
    const mount = $('#oui_merged_mount');
    if (!mount) return;
    if (!state.result.trim()) {
        mount.innerHTML = '<div class="oui-empty-state"><p class="oui-empty-sub">生成续写内容后，此处预览「原角色条目 + 无缝续写块」合体效果，以及「单独角色世界书」的自动拆分条目蓝图。</p></div>';
        return;
    }

    const subject = currentSubject();
    const isFullRewrite = state.config.perspective === 'full_rewrite';
    const { moduleBlocks, triggerSummaryText } = extractStructuredBlocksFromAst(state.ast, state.result);
    const bookBlueprint = buildStandaloneCharacterWorldBookData({
        characterName: subject.name,
        primaryKeys: state.entryKeys.length > 0 ? state.entryKeys : [subject.name],
        baseBioText: state.entryBaseText,
        moduleBlocks,
        triggerSummaryText,
    });
    const bpEntries = Object.values(bookBlueprint.entries);

    mount.innerHTML = `
    <div class="oui-merged-preview">
        ${!isFullRewrite ? `
        <section class="oui-base-preview-card">
            <div class="oui-block-head mono">
                <span>🔒 原角色条目上文（保留不动 · ${state.entryBaseText.length} 字）</span>
                <span>ORIGINAL ENTRY</span>
            </div>
            <div class="oui-prose-body" style="opacity:0.84">${renderSafeMarkdown(state.entryBaseText || '（原条目为空）')}</div>
        </section>` : ''}

        <section class="oui-cont-preview-card">
            <div class="oui-block-head mono">
                <span>✦ ${isFullRewrite ? '整篇重铸后全文' : '无缝续写补全块（追加于原条目末尾）'} · ${state.result.length} 字</span>
                <span>NEW CONTINUATION</span>
            </div>
            <div class="oui-prose-body">${renderSafeMarkdown(state.result)}</div>
        </section>

        <section class="oui-book-blueprint">
            <div class="oui-block-head mono">
                <span>📚 「单独角色世界书」自动拆分蓝图（共 ${bpEntries.length} 条独立触发条目）</span>
                <button type="button" class="nsfw-mini mono solid-mini" data-action="export-standalone-json">⬇ 下载 ${escapeHtml(subject.name)}_私密设定集.json</button>
            </div>
            <p style="margin:0;font-size:12px;color:var(--a24-i2)">
                选择落盘模式「生成单独角色世界书」并点击写入（或点右上角下载 JSON），系统将自动把基础人设与五大私密切面拆分为独立绿灯条目，日常剧情零常驻污染，进入对应亲密互动才精准唤醒：
            </p>
            <div class="oui-blueprint-list">
                ${bpEntries.map(item => `
                <div class="oui-blueprint-entry">
                    <div style="display:flex;justify-content:space-between;gap:8px;font-weight:600">
                        <span>${item.constant ? '🔵 常驻' : '🟢 情境触发'} · ${escapeHtml(item.comment)}</span>
                        <span class="mono" style="font-size:10.5px;color:var(--a24-i3)">${item.content.length} 字 · order ${item.order}${item.sticky ? ` · 粘滞${item.sticky}轮` : ''}</span>
                    </div>
                    <div class="mono" style="margin-top:4px;font-size:10.5px;color:var(--a24-i2)">
                        主词: ${escapeHtml(item.key.join(', '))}
                        ${item.keysecondary?.length ? ` ｜ 次级触发词: ${escapeHtml(item.keysecondary.slice(0, 10).join('、'))}${item.keysecondary.length > 10 ? '…' : ''}` : ''}
                    </div>
                </div>`).join('')}
            </div>
        </section>
    </div>`;
}

function renderAuditView() {
    const mount = $('#oui_audit_mount');
    const scorePill = $('#oui_telemetry_audit');
    if (!state.result.trim()) {
        if (scorePill) {
            scorePill.textContent = '品控待检';
            scorePill.dataset.tone = '';
        }
        if (mount) {
            mount.innerHTML = '<div class="oui-empty-state"><p class="oui-empty-sub">生成续写内容后，自动执行人称衔接一致性、反解剖腔/套话、古风防现代词穿帮与常驻 Token 预算体检。</p></div>';
        }
        return;
    }

    const subject = currentSubject();
    const report = auditContinuation({
        entryBaseText: state.entryBaseText,
        resultText: state.result,
        expectedPerson: effectiveExpectedPerson(subject),
        isFullRewrite: state.config.perspective === 'full_rewrite',
        isConstantEntry: state.entryConstant,
    });

    if (scorePill) {
        scorePill.textContent = `品控 ${report.score} · ${report.grade}`;
        scorePill.dataset.tone = report.score >= 88 ? 'ok' : report.score >= 70 ? 'warn' : 'accent';
    }

    if (!mount) return;
    mount.innerHTML = `
    <div>
        <div class="oui-audit-score-bar">
            <div>
                <div class="mono" style="font-size:10px;color:var(--a24-i3)">CONTINUATION QUALITY SCORE</div>
                <div class="oui-audit-big mono">${report.score} <span style="font-size:14px;font-weight:500;color:var(--a24-i2)">/ 100 · ${escapeHtml(report.grade)}</span></div>
            </div>
            <div class="nsfw-field-actions">
                ${report.fixPrompts.length > 0
                    ? `<button type="button" class="oui-btn-accent mono" data-action="audit-autofix">✦ AI 一键修复 ${report.fixPrompts.length} 项瑕疵</button>`
                    : ''}
                <button type="button" class="nsfw-mini mono" data-action="quick-refine" data-prompt="在不丢失任何感官细节与触发规则的前提下，删去冗余修饰语，将整体篇幅精简压缩约 25%，提高世界书信息密度。">✂ AI 无损瘦身压字 (-25%)</button>
            </div>
        </div>
        <div class="oui-audit-list">
            ${report.checks.map(chk => `
            <div class="oui-audit-item" data-tone="${chk.tone}">
                <div style="font-weight:600;font-size:12.5px">${chk.tone === 'ok' ? '✓' : chk.tone === 'warn' ? '⚠' : '✕'} ${escapeHtml(chk.title)}</div>
                <div style="margin-top:3px;font-size:11.5px;color:var(--a24-i2)">${escapeHtml(chk.detail)}</div>
            </div>`).join('')}
        </div>
    </div>`;

    mount.dataset.autofixPrompt = report.fixPrompts.join('；');
}

function renderVersionBar() {
    const track = $('#oui_version_track');
    if (track) {
        if (state.versions.length === 0) {
            track.innerHTML = '<span class="oui-muted mono" style="font-size:10.5px">版本时间轴：每次生成、单块重骰或导演返修都会在此保留快照</span>';
        } else {
            track.innerHTML = state.versions.map(v => {
                const active = v.id === state.activeVersionId;
                return `<button type="button" class="oui-ver-pill mono" data-version-id="${escapeAttr(v.id)}" aria-current="${active ? 'true' : 'false'}" title="${escapeAttr(new Date(v.at).toLocaleTimeString())}">${escapeHtml(v.tag)} · ${escapeHtml(v.note)} (${v.markdown.length}字)</button>`;
            }).join('');
        }
    }

    const restoreSelect = $('#oui_backup_select');
    if (restoreSelect) {
        restoreSelect.innerHTML = '<option value="">— 取回原文历史备份 —</option>';
        state.backups.forEach((b, idx) => {
            const when = new Date(Number(b.at) || Date.now()).toLocaleString();
            const badge = b.pristine ? '🛡 初始原生态原文' : `备份 #${idx + 1}`;
            restoreSelect.append(new Option(`${badge} (${b.content.length}字 · ${when})`, String(idx)));
        });
    }
}

// ── 防息屏断联唤醒锁 & 忙碌计时器（默认 30 分钟长连保护） ───

let activeWakeLock = null;

async function acquireWakeLock() {
    if (!('wakeLock' in navigator) || activeWakeLock) return;
    try {
        activeWakeLock = await navigator.wakeLock.request('screen');
        activeWakeLock.addEventListener('release', () => {
            activeWakeLock = null;
        });
    } catch {
        // 浏览器未授权或处于后台时静默降级
    }
}

async function releaseWakeLock() {
    if (!activeWakeLock) return;
    try {
        await activeWakeLock.release();
    } catch {
        // ignore
    } finally {
        activeWakeLock = null;
    }
}

function formatElapsed(sec) {
    if (sec < 60) return `${sec}s`;
    const m = Math.floor(sec / 60);
    const s = String(sec % 60).padStart(2, '0');
    return `${m}m${s}s`;
}

function setBusy(busy, label = '') {
    state.busy = busy;
    for (const sel of ['#nsfw_gen_generate', '#oui_studio_generate']) {
        const btn = $(sel);
        if (btn) {
            btn.textContent = busy ? `✕ 取消 ${label}` : '✦ 生成续写';
            btn.classList.toggle('nsfw-danger', busy);
        }
    }
    updateBatchButtonLabel();
    const canCommit = !busy && state.result.trim() !== '';
    for (const sel of ['#nsfw_gen_append', '#oui_studio_commit']) {
        const btn = $(sel);
        if (btn) btn.disabled = !canCommit;
    }

    if (busy) {
        void acquireWakeLock();
        state.startedAt = Date.now();
        state.streamChars = 0;
        const limitMin = Number(state.config.timeoutMinutes) || DEFAULT_TIMEOUT_MINUTES;
        clearInterval(state.ticker);
        state.ticker = setInterval(() => {
            if (!state.busy) return;
            const sec = Math.max(1, Math.round((Date.now() - state.startedAt) / 1000));
            const speed = state.streamChars > 0 ? ` · ${Math.round(state.streamChars / sec)} 字/s` : '';
            setStatus(`流式续写中 ${formatElapsed(sec)} / ${limitMin}m 长连保护${speed}`, 'busy');
        }, 500);
    } else {
        void releaseWakeLock();
        clearInterval(state.ticker);
        state.ticker = null;
    }
}

// ── 数据加载与配置表单同步 ──────────────────────────────

async function refreshWorldBooks() {
    try {
        state.worldBooks = await listWorldBooks();
        renderWorldOptions();
        setStatus(`已载入世界书 ${state.worldBooks.length} 本`, 'ok');
    } catch (error) {
        setStatus(`读取世界书列表失败：${error.message}`, 'error');
    }
}

async function loadEntries(worldId) {
    state.entries = [];
    state.batchQueue.clear();
    state.entryUid = null;
    state.entryContent = '';
    state.entryBaseText = '';
    state.existingContinuation = '';
    state.entryLabel = '';
    state.entryKeys = [];
    state.entryConstant = false;
    state.result = '';
    state.openuiCode = '';
    state.ast = null;
    state.versions = [];
    state.backups = [];

    if (!worldId) {
        renderEntryOptions();
        renderOriginal();
        renderSubjectHeader();
        renderAllViews();
        return;
    }

    setStatus('读取世界书条目…', 'busy');
    try {
        const { data } = await getWorldBook(worldId);
        state.entries = listEntries(data);
        renderEntryOptions();

        const saved = Number(state.config.entryUid);
        const hit = state.entries.find(e => e.uid === saved) ?? state.entries[0] ?? null;
        if (hit) {
            await selectEntry(hit.uid);
        } else {
            renderOriginal();
            renderSubjectHeader();
            renderAllViews();
            setStatus('这本世界书暂无条目', 'warn');
        }
    } catch (error) {
        setStatus(`读取条目失败：${error.message}`, 'error');
    }
}

async function selectEntry(uid) {
    const entry = state.entries.find(item => item.uid === uid);
    if (!entry) return;

    state.entryUid = entry.uid;
    state.entryLabel = entry.label;
    state.entryContent = entry.content;
    state.entryKeys = entry.keys ?? [];
    state.entryConstant = Boolean(entry.constant);

    const split = splitEntryBaseAndContinuation(entry.content);
    state.entryBaseText = split.baseText;
    state.existingContinuation = split.existingContinuation;

    const select = $('#nsfw_gen_entry');
    if (select) select.value = String(uid);
    renderStudioEntryList();
    renderOriginal();
    renderSubjectHeader();

    // 加载该条目的持久化版本时间轴与备份
    const world = state.config.worldBook;
    state.versions = await loadEntryVersions({ world, uid });
    state.backups = await loadEntryBackups({ world, uid });

    if (state.versions.length > 0) {
        const latest = state.versions[state.versions.length - 1];
        applyVersionSnapshot(latest, { quiet: true });
    } else if (state.existingContinuation) {
        state.result = state.existingContinuation;
        state.openuiCode = '';
        state.ast = synthesizeAstFromMarkdown(state.existingContinuation, { name: currentSubject().name });
        state.activeVersionId = '';
    } else {
        state.result = '';
        state.openuiCode = '';
        state.ast = null;
        state.activeVersionId = '';
    }

    refreshComposedPrompt({ force: true });
    renderAllViews();
    setStatus(`已锁定条目《${entry.label}》（原文 ${state.entryBaseText.length} 字）`, 'ok');
}

function applyVersionSnapshot(ver, { quiet = false } = {}) {
    if (!ver) return;
    state.activeVersionId = ver.id;
    state.result = ver.markdown || '';
    state.openuiCode = ver.openuiCode || '';
    if (ver.openuiCode && looksLikeOpenUiLang(ver.openuiCode)) {
        try {
            state.ast = parseOpenUiDossier(ver.openuiCode).root;
        } catch {
            state.ast = synthesizeAstFromMarkdown(state.result, { name: currentSubject().name });
        }
    } else {
        state.ast = state.result ? synthesizeAstFromMarkdown(state.result, { name: currentSubject().name }) : null;
    }
    renderAllViews();
    if (!quiet) setStatus(`已切换至历史快照 ${ver.tag}（${ver.note}）`, 'ok');
}

function readApiSettingsFromDom(sourcePrefix = 'nsfw_gen') {
    const config = { ...state.config };
    const baseEl = $(`#${sourcePrefix}_base`);
    const modelEl = $(`#${sourcePrefix}_model`);
    const tempEl = $(`#${sourcePrefix}_temp`);
    const maxEl = $(`#${sourcePrefix}_maxtokens`);
    const timeoutEl = $(`#${sourcePrefix}_timeout`);
    const hdrEl = $(`#${sourcePrefix}_headers`);
    const sysEl = $(`#${sourcePrefix}_sysprompt`);
    const streamEl = $(`#${sourcePrefix}_stream`);
    const hostEl = $(`#${sourcePrefix}_usehost`);
    const linkCardEl = $(`#${sourcePrefix}_linkcard`);
    const compKeysEl = $(`#${sourcePrefix}_compkeys`);

    if (baseEl) config.baseURL = baseEl.value.trim();
    if (modelEl) config.model = modelEl.value.trim();
    if (tempEl) config.temperature = Number(tempEl.value);
    if (maxEl) config.maxTokens = Number(maxEl.value) || 4096;
    if (timeoutEl) config.timeoutMinutes = Math.min(120, Math.max(1, Number(timeoutEl.value) || DEFAULT_TIMEOUT_MINUTES));
    if (hdrEl) config.headers = hdrEl.value;
    if (sysEl) config.systemPrompt = sysEl.value;
    if (streamEl) config.stream = streamEl.checked;
    if (hostEl) config.useHostApi = hostEl.checked;
    if (linkCardEl) config.linkActiveCard = linkCardEl.checked;
    if (compKeysEl) config.companionKeys = compKeysEl.value;
    return config;
}

function populateSettingsInputs() {
    const c = state.config;
    for (const pfx of ['nsfw_gen', 'oui_studio']) {
        if ($(`#${pfx}_base`)) $(`#${pfx}_base`).value = c.baseURL;
        if ($(`#${pfx}_model`)) $(`#${pfx}_model`).value = c.model;
        if ($(`#${pfx}_temp`)) $(`#${pfx}_temp`).value = String(c.temperature);
        if ($(`#${pfx}_temp_val`)) $(`#${pfx}_temp_val`).textContent = String(c.temperature);
        if ($(`#${pfx}_maxtokens`)) $(`#${pfx}_maxtokens`).value = String(c.maxTokens);
        if ($(`#${pfx}_timeout`)) $(`#${pfx}_timeout`).value = String(c.timeoutMinutes ?? DEFAULT_TIMEOUT_MINUTES);
        if ($(`#${pfx}_headers`)) $(`#${pfx}_headers`).value = c.headers ?? '';
        if ($(`#${pfx}_sysprompt`)) $(`#${pfx}_sysprompt`).value = c.systemPrompt ?? '';
        if ($(`#${pfx}_key`)) $(`#${pfx}_key`).value = state.apiKey;
        if ($(`#${pfx}_stream`)) $(`#${pfx}_stream`).checked = c.stream !== false;
        if ($(`#${pfx}_usehost`)) $(`#${pfx}_usehost`).checked = Boolean(c.useHostApi);
        if ($(`#${pfx}_linkcard`)) $(`#${pfx}_linkcard`).checked = c.linkActiveCard !== false;
        if ($(`#${pfx}_compkeys`)) $(`#${pfx}_compkeys`).value = c.companionKeys ?? '';
    }
    renderProfileSelectors();
}

function renderProfileSelectors() {
    const profiles = Array.isArray(state.config.profiles) ? state.config.profiles : [];
    for (const sel of ['#nsfw_gen_profile', '#oui_studio_profile']) {
        const el = $(sel);
        if (!el) continue;
        el.innerHTML = '<option value="">— 接口预设槽位（当前配置）—</option>';
        for (const p of profiles) {
            el.append(new Option(`${p.name} (${p.model || '未填模型'})`, p.id));
        }
        el.value = profiles.some(p => p.id === state.config.activeProfileId) ? state.config.activeProfileId : '';
    }
}

// ── 核心流式执行器（供全量续写、单块重骰、导演返修共用） ───

async function validateAndPrepareLlm() {
    await saveConfig(state.config);
    const useHost = Boolean(state.config.useHostApi) || String(state.config.baseURL).startsWith('mock://');
    if (!useHost && !state.config.model) {
        toast('warning', '请先在「接口设置」中填写模型名（或开启借用酒馆宿主接口）');
        const setup = document.getElementById('nsfw_gen_setup');
        if (setup) setup.open = true;
        return null;
    }
    let headerMap = {};
    try {
        headerMap = parseHeaders(state.config.headers);
    } catch (error) {
        setStatus(error.message, 'error');
        toast('error', error.message);
        return null;
    }
    return { headerMap };
}

async function runStreamingGeneration({
    messages,
    protocol = state.config.protocol,
    versionNote = '续写初稿',
    patchBaseOpenUi = '',
}) {
    const prep = await validateAndPrepareLlm();
    if (!prep) return false;

    state.controller = new AbortController();
    setBusy(true, '0s');
    switchMobilePane('stage');
    const session = createOpenUiStreamSession();
    const forceContinuationOnly = state.config.perspective !== 'full_rewrite';

    const scheduleRender = () => {
        if (state.rafPending) return;
        state.rafPending = true;
        requestAnimationFrame(() => {
            state.rafPending = false;
            renderAllViews();
        });
    };

    try {
        const rawFinal = await chatStream({
            baseURL: state.config.baseURL,
            apiKey: state.apiKey,
            model: state.config.model,
            temperature: state.config.temperature,
            maxTokens: state.config.maxTokens,
            timeoutMinutes: state.config.timeoutMinutes ?? DEFAULT_TIMEOUT_MINUTES,
            messages,
            signal: state.controller.signal,
            headers: prep.headerMap,
            stream: state.config.stream !== false,
            useHostApi: Boolean(state.config.useHostApi),
            onReconnect: ({ attempt, maxAttempts, leftMinutes, hasPartial }) => {
                setStatus(
                    `网关连接中断，正在第 ${attempt}/${maxAttempts} 次自动重连${hasPartial ? '并从断点续接' : ''}（剩余保护窗口 ${leftMinutes} 分钟）…`,
                    'warn',
                );
            },
            onChunk: ({ text, isThinking, done }) => {
                state.streamChars = text.length;
                if (isThinking && !text) {
                    setStatus('推理模型正在构思人设与反差细节…', 'busy');
                    return;
                }
                if (!text) return;

                if (protocol === 'openui' && (looksLikeOpenUiLang(text) || patchBaseOpenUi)) {
                    const combinedCode = patchBaseOpenUi ? patchOpenUiProgram(patchBaseOpenUi, text) : text;
                    state.openuiCode = combinedCode;
                    const parsed = session.feed(combinedCode, done);
                    if (parsed?.root) {
                        state.ast = parsed.root;
                        const compiled = compileAstToMarkdown(parsed.root, { forceContinuationOnly });
                        if (compiled) state.result = compiled;
                    }
                } else {
                    state.result = text;
                    state.ast = synthesizeAstFromMarkdown(text, { name: currentSubject().name });
                }
                scheduleRender();
            },
        });

        // 终态落盘收敛
        if (protocol === 'openui' && (looksLikeOpenUiLang(rawFinal) || patchBaseOpenUi)) {
            const mergedCode = patchBaseOpenUi ? patchOpenUiProgram(patchBaseOpenUi, rawFinal) : rawFinal;
            state.openuiCode = mergedCode;
            const finalParsed = parseOpenUiDossier(mergedCode);
            if (finalParsed?.root) {
                state.ast = finalParsed.root;
                const compiled = compileAstToMarkdown(finalParsed.root, { forceContinuationOnly });
                state.result = compiled || parseEntryOutput(rawFinal);
            }
        } else if (patchBaseOpenUi && !looksLikeOpenUiLang(rawFinal)) {
            // 纯文本模式下单块重骰替换
            const patchBlock = parseEntryOutput(rawFinal);
            const pfxMatch = patchBlock.match(/^(\[[^\]\n]{1,10}\])/);
            if (pfxMatch && state.result.includes(pfxMatch[1])) {
                const esc = pfxMatch[1].replace(/[[\]]/g, '\\$&');
                const re = new RegExp(`${esc}[\\s\\S]*?(?=\\n+\\[[^\\]\\n]{1,10}\\]|$)`);
                state.result = state.result.replace(re, patchBlock.trim());
            } else {
                state.result = `${state.result.trim()}\n\n${patchBlock.trim()}`.trim();
            }
            state.ast = synthesizeAstFromMarkdown(state.result, { name: currentSubject().name });
        } else {
            state.result = parseEntryOutput(rawFinal);
            state.openuiCode = '';
            state.ast = synthesizeAstFromMarkdown(state.result, { name: currentSubject().name });
        }

        // 记录进 W&B OpenUI 版本时间轴
        if (state.config.worldBook && state.entryUid !== null && state.result.trim()) {
            state.versions = await pushEntryVersion({
                world: state.config.worldBook,
                uid: state.entryUid,
                version: {
                    note: versionNote,
                    markdown: state.result,
                    openuiCode: state.openuiCode,
                    modules: selectedModuleIds(),
                    voiceLens: state.config.voiceLens,
                },
            });
            state.activeVersionId = state.versions[state.versions.length - 1]?.id ?? '';
        }

        renderAllViews();
        setStatus(`续写完成 · 新增 ${state.result.length} 字 (~${estimateTokens(state.result)} Tokens)`, 'ok');
        const inlineBox = document.getElementById('nsfw_gen_result_box');
        if (inlineBox) inlineBox.open = true;
        return true;
    } catch (error) {
        if (error?.name === 'AbortError') {
            setStatus('已取消生成', 'warn');
        } else if (error instanceof TypeError && /fetch/i.test(error.message)) {
            setStatus('请求失败：接口可能不允许浏览器跨域 (CORS) 或地址不可达', 'error');
        } else {
            setStatus(`生成出错：${error.message}`, 'error');
            toast('error', error.message);
        }
        return false;
    } finally {
        setBusy(false);
        state.controller = null;
    }
}

// ── 业务动作：生成续写 / 单块重骰 / 导演返修 / 批量队列 / 试戏 ──

async function onGenerate() {
    if (state.busy) {
        state.controller?.abort();
        return;
    }
    if (!state.config.worldBook) {
        toast('warning', '请先选一本世界书');
        return;
    }
    if (state.entryUid === null) {
        toast('warning', '请先选定世界书里要续写的角色条目');
        return;
    }
    const ids = selectedModuleIds();
    if (ids.length === 0) {
        toast('warning', '请至少勾选一个续写模块');
        return;
    }

    const composed = ($('#oui_studio_prompt')?.value ?? $('#nsfw_gen_prompt')?.value ?? '').trim();
    if (!composed) {
        toast('warning', '提示词为空，请点「重拼提示词」');
        return;
    }

    const pinnedStatements = extractPinnedModuleStatements(state.ast, state.config.pinnedModules);
    const messages = buildFinalMessages({
        composed,
        entryBaseText: state.entryBaseText,
        entryLabel: state.entryLabel,
        systemPrompt: state.config.systemPrompt,
        protocol: state.config.protocol,
        perspective: state.config.perspective,
        pinnedStatements,
    });

    await runStreamingGeneration({
        messages,
        protocol: state.config.protocol,
        versionNote: `${ids.length}模块续写`,
    });
}

async function onRerollSingleModule(moduleId, tone = 'reroll') {
    if (state.busy) return;
    const mod = MODULE_INDEX.get(moduleId);
    if (!mod) return;

    const subject = currentSubject();
    let currentProse = '';
    if (state.ast?.props?.children) {
        const hit = state.ast.props.children.find(c => c?.typeName === 'IntimateModule' && c.props?.moduleId === moduleId);
        if (hit) currentProse = String(hit.props?.prose ?? '').replace(/\\n/g, '\n');
    }

    const toneLabel = { reroll: '重骰', intense: '升温', restraint: '克制' }[tone] || '微调';
    const useOpenUiPatch = state.config.protocol === 'openui' && state.openuiCode.trim() !== '';

    const messages = buildModulePatchMessages({
        subject,
        moduleId,
        entryBaseText: state.entryBaseText,
        currentContinuation: state.result,
        currentModuleProse: currentProse,
        tone,
        voiceLensId: state.config.voiceLens,
        perspectiveId: state.config.perspective,
        protocol: useOpenUiPatch ? 'openui' : 'markdown',
        systemPrompt: state.config.systemPrompt,
    });

    await runStreamingGeneration({
        messages,
        protocol: useOpenUiPatch ? 'openui' : 'markdown',
        versionNote: `${toneLabel}${mod.prefix}`,
        patchBaseOpenUi: useOpenUiPatch ? state.openuiCode : (state.result || ' '),
    });
}

async function onDirectorRefine(instructionText) {
    if (state.busy) return;
    const instruction = String(instructionText ?? '').trim();
    if (!instruction) {
        toast('warning', '请先输入导演返修意见');
        return;
    }
    if (!state.result.trim()) {
        toast('warning', '请先生成一版初稿，再用导演返修精调');
        return;
    }

    const subject = currentSubject();
    const pinnedStatements = extractPinnedModuleStatements(state.ast, state.config.pinnedModules);
    const useOpenUi = state.config.protocol === 'openui' && state.openuiCode.trim() !== '';

    const messages = buildDirectorRefineMessages({
        subject,
        instruction,
        currentMarkdown: state.result,
        currentOpenUiCode: state.openuiCode,
        entryBaseText: state.entryBaseText,
        protocol: useOpenUi ? 'openui' : 'markdown',
        pinnedStatements,
        systemPrompt: state.config.systemPrompt,
    });

    switchStudioTab('canvas');
    const ok = await runStreamingGeneration({
        messages,
        protocol: useOpenUi ? 'openui' : 'markdown',
        versionNote: `返修：${instruction.slice(0, 8)}`,
    });
    if (ok) {
        const input = $('#oui_director_input');
        if (input) input.value = '';
    }
}

async function onRunBatchQueue() {
    if (state.busy || state.batchQueue.size === 0) return;
    const uids = [...state.batchQueue];
    const ids = selectedModuleIds();
    if (ids.length === 0) {
        toast('warning', '请先勾选要批量续写的模块');
        return;
    }

    toast('info', `开始批量续写 ${uids.length} 个角色条目…`);
    let doneCount = 0;

    for (let i = 0; i < uids.length; i += 1) {
        const uid = uids[i];
        await selectEntry(uid);
        setStatus(`批量续写 (${i + 1}/${uids.length})：《${state.entryLabel}》生成中…`, 'busy');
        refreshComposedPrompt({ force: true });
        const composed = ($('#oui_studio_prompt')?.value ?? $('#nsfw_gen_prompt')?.value ?? '').trim();
        const messages = buildFinalMessages({
            composed,
            entryBaseText: state.entryBaseText,
            entryLabel: state.entryLabel,
            systemPrompt: state.config.systemPrompt,
            protocol: state.config.protocol,
            perspective: state.config.perspective,
            pinnedStatements: [],
        });

        const ok = await runStreamingGeneration({
            messages,
            protocol: state.config.protocol,
            versionNote: '批量续写',
        });
        if (!ok) break;

        // 自动按当前落盘策略写入并备份原文
        await onWriteEntry({ silentToast: true });
        state.batchQueue.delete(uid);
        doneCount += 1;
        renderStudioEntryList();
    }

    toast('success', `批量续写完成：成功处理 ${doneCount}/${uids.length} 个角色条目`);
    setStatus(`批量续写完成 · 已写入 ${doneCount} 个角色条目（原文均已备份）`, 'ok');
}

async function onRunSandboxSim(stimulusText) {
    if (state.simBusy || state.busy) return;
    const action = String(stimulusText ?? $('#oui_sim_input')?.value ?? '').trim();
    if (!action) {
        toast('warning', '请输入或点选一个试戏互动动作');
        return;
    }
    if (!state.result.trim()) {
        toast('warning', '请先为该角色生成续写设定，再来试戏沙盒检验效果');
        return;
    }
    const prep = await validateAndPrepareLlm();
    if (!prep) return;

    const simInput = $('#oui_sim_input');
    if (simInput) simInput.value = action;
    switchMobilePane('stage');
    switchStudioTab('sandbox');

    const simStage = $('#oui_sim_output');
    if (simStage) simStage.textContent = '正在调用新续写的设定试演对手戏…';
    state.simBusy = true;
    void acquireWakeLock();

    try {
        const subject = currentSubject();
        const messages = buildSandboxSimMessages({
            subjectName: subject.name,
            entryBaseText: state.entryBaseText,
            continuationMarkdown: state.result,
            userAction: action,
        });
        await chatStream({
            baseURL: state.config.baseURL,
            apiKey: state.apiKey,
            model: state.config.model,
            temperature: 0.88,
            maxTokens: 900,
            timeoutMinutes: state.config.timeoutMinutes ?? DEFAULT_TIMEOUT_MINUTES,
            messages,
            headers: prep.headerMap,
            stream: state.config.stream !== false,
            useHostApi: Boolean(state.config.useHostApi),
            onChunk: ({ text }) => {
                state.simOutput = text;
                if (simStage && text) simStage.textContent = text;
            },
        });
    } catch (error) {
        if (simStage) simStage.textContent = `试戏出错：${error.message}`;
    } finally {
        state.simBusy = false;
        if (!state.busy) void releaseWakeLock();
    }
}

// ── 四种落盘与单独角色世界书导出 ──────────────────────────

async function onWriteEntry({ silentToast = false } = {}) {
    if (state.busy) return;
    const worldId = state.config.worldBook;
    if (!worldId) {
        toast('warning', '请先选择世界书');
        return;
    }
    if (state.entryUid === null) {
        toast('warning', '请先选择角色条目');
        return;
    }
    const content = state.result.trim();
    if (!content) {
        toast('warning', '没有可写入的续写内容');
        return;
    }

    const writeMode = state.config.writeMode || 'append';
    const subject = currentSubject();
    setBusy(true, '写入');
    setStatus('正在安全备份并写入世界书…', 'busy');

    try {
        // 任何修改原书的操作前，先将原条目完整存入持久化多级备份（永久保护初始原生态原文）
        state.backups = await saveEntryBackup({
            world: worldId,
            uid: state.entryUid,
            label: state.entryLabel,
            content: state.entryContent,
        });

        if (writeMode === 'append') {
            const block = extractIntimateSection(content, state.ast);
            const res = await appendToEntry({
                worldBook: worldId,
                uid: state.entryUid,
                block,
            });
            state.entryContent = res.finalContent;
            const split = splitEntryBaseAndContinuation(res.finalContent);
            state.entryBaseText = split.baseText;
            state.existingContinuation = split.existingContinuation;
            // 同步列表缓存
            const hit = state.entries.find(e => e.uid === state.entryUid);
            if (hit) {
                hit.content = res.finalContent;
                hit.baseText = split.baseText;
                hit.hasContinuation = true;
                hit.tokens = estimateTokens(res.finalContent);
            }
            setStatus(
                `已无缝续写进《${res.label}》· ${res.replacedOldTail ? '已原地升级旧续写段' : '原条目上文一字未动'}（总长 ${res.after} 字，原文已备份）`,
                'ok',
            );
            if (!silentToast) toast('success', `已续写进《${res.label}》`);
        } else if (writeMode === 'standalone_book') {
            const { moduleBlocks, triggerSummaryText } = extractStructuredBlocksFromAst(state.ast, content);
            const bookName = `${subject.name}_私密设定集`;
            const res = await saveStandaloneCharacterWorldBook({
                bookName,
                characterName: subject.name,
                primaryKeys: state.entryKeys.length > 0 ? state.entryKeys : [subject.name],
                baseBioText: state.entryBaseText,
                moduleBlocks,
                triggerSummaryText,
            });
            await refreshWorldBooks();
            setStatus(`已创建/更新单独角色世界书《${res.bookName}》（共拆分 ${res.entryCount} 条独立触发条目）`, 'ok');
            if (!silentToast) toast('success', `已生成单独角色世界书《${res.bookName}》`);
        } else if (writeMode === 'companion') {
            const intimateText = extractIntimateSection(content, state.ast);
            const secKeys = String(state.config.companionKeys ?? '')
                .split(/[,，、\n]/)
                .map(s => s.trim())
                .filter(Boolean);
            const res = await upsertCompanionIntimateEntry({
                worldBook: worldId,
                sourceUid: state.entryUid,
                characterName: subject.name,
                intimateContent: intimateText,
                secondaryKeys: secKeys,
            });
            const { data } = await getWorldBook(worldId);
            state.entries = listEntries(data);
            setStatus(`已写入同书独立绿灯子条目《${res.label}》（带亲密词触发与 2 轮粘滞，原条目零改动）`, 'ok');
            if (!silentToast) toast('success', `已写入子条目《${res.label}》`);
        } else {
            const res = await replaceEntryContent({
                worldBook: worldId,
                uid: state.entryUid,
                content,
            });
            state.entryContent = content;
            const split = splitEntryBaseAndContinuation(content);
            state.entryBaseText = split.baseText;
            state.existingContinuation = split.existingContinuation;
            setStatus(`已整篇覆盖《${res.label}》（从 ${res.before} 字变为 ${res.after} 字，初始原文已保护备份）`, 'ok');
            if (!silentToast) toast('success', `已覆盖《${res.label}》`);
        }

        renderEntryOptions();
        renderOriginal();
        renderSubjectHeader();
        renderAllViews();
    } catch (error) {
        setStatus(`写入失败：${error.message}`, 'error');
        toast('error', `写入失败：${error.message}`);
    } finally {
        setBusy(false);
    }
}

function onExportStandaloneBookJson() {
    if (!state.result.trim()) {
        toast('warning', '请先生成续写内容');
        return;
    }
    const subject = currentSubject();
    const { moduleBlocks, triggerSummaryText } = extractStructuredBlocksFromAst(state.ast, state.result);
    const data = buildStandaloneCharacterWorldBookData({
        characterName: subject.name,
        primaryKeys: state.entryKeys.length > 0 ? state.entryKeys : [subject.name],
        baseBioText: state.entryBaseText,
        moduleBlocks,
        triggerSummaryText,
    });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${subject.name}_私密设定集.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setStatus(`已导出《${subject.name}_私密设定集.json》（共 ${Object.keys(data.entries).length} 条拆分条目，可直接导入酒馆世界书）`, 'ok');
}

async function onRestoreBackup(backupIdx = 0) {
    if (!state.config.worldBook || state.entryUid === null) {
        toast('warning', '请先选择条目');
        return;
    }
    const list = await loadEntryBackups({ world: state.config.worldBook, uid: state.entryUid });
    const backup = list[backupIdx] ?? list[0];
    if (!backup || typeof backup.content !== 'string') {
        toast('warning', '该条目还没有历史备份记录');
        return;
    }

    // 直接将原条目恢复到备份状态，或填入结果框供确认
    state.result = backup.content;
    state.config.writeMode = 'replace';
    syncPerspectiveAndLensUi();
    renderAllViews();
    const when = new Date(Number(backup.at) || Date.now()).toLocaleString();
    setStatus(`已装填 ${when} 的${backup.pristine ? '【初始原生态原文】' : '历史备份'}并切至「整篇覆盖」，点击右下角按钮即可一键还原回世界书`, 'warn');
}

// ── Studio 原生 <dialog> 与无障碍 Tab 控制 ────────────────

function switchMobilePane(pane) {
    const next = pane === 'stage' ? 'stage' : 'rail';
    state.mobilePane = next;
    const dialog = document.getElementById(STUDIO_ID);
    if (dialog) dialog.dataset.mobilePane = next;
    for (const btn of $$('[data-mobile-pane-btn]')) {
        btn.setAttribute('aria-pressed', btn.dataset.mobilePaneBtn === next ? 'true' : 'false');
    }
}

function toggleMobileDirector(force) {
    const next = typeof force === 'boolean' ? force : !state.mobileDirectorOpen;
    state.mobileDirectorOpen = next;
    const drawer = document.getElementById('oui_director_drawer');
    if (drawer) drawer.dataset.mobileOpen = next ? 'true' : 'false';
    const btn = $('[data-action="toggle-mobile-director"]');
    if (btn) btn.setAttribute('aria-expanded', next ? 'true' : 'false');
    if (next) $('#oui_director_input')?.focus();
}

function openStudioModal() {
    const dialog = document.getElementById(STUDIO_ID);
    if (!dialog) return;
    switchMobilePane(state.result.trim() !== '' || state.busy ? 'stage' : 'rail');
    if (!dialog.open) {
        dialog.showModal();
    }
    renderAllViews();
}

function switchStudioTab(tabKey) {
    state.activeTab = tabKey;
    const tabs = $$('#oui_studio_tablist [role="tab"]');
    for (const tab of tabs) {
        const selected = tab.dataset.tab === tabKey;
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        tab.setAttribute('tabindex', selected ? '0' : '-1');
        if (selected) {
            tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
    }
    const panels = $$('#oui_studio_tabpanels > [role="tabpanel"]');
    for (const panel of panels) {
        const match = panel.dataset.panel === tabKey;
        if (match) {
            panel.removeAttribute('hidden');
            panel.setAttribute('tabindex', '0');
        } else {
            panel.setAttribute('hidden', 'until-found');
            panel.removeAttribute('tabindex');
        }
    }
}

// ── DOM HTML 模板构建 ─────────────────────────────────────

function buildModuleGroupsHtml(idPrefix) {
    return GROUPS.map(group => {
        const modules = MODULES.filter(m => m.group === group.id);
        return `
        <div class="nsfw-field-group">
            <div class="nsfw-field-group-head mono">
                <span>${group.label}</span>
                <button type="button" class="nsfw-mini mono" data-group-all="${group.id}" style="padding:1px 6px;font-size:9.5px">全选本组</button>
            </div>
            <div class="nsfw-field-grid">
                ${modules.map(module => `
                <label class="nsfw-field-row" title="${escapeAttr(`${module.hint}\n${module.condition}`)}">
                    <input id="${idPrefix}_mod_${module.id}" type="checkbox" data-module="${module.id}">
                    <span>${module.name}</span>
                </label>`).join('')}
            </div>
        </div>`;
    }).join('');
}

function buildPresetStripHtml() {
    return `
    <div class="oui-preset-strip" role="region" aria-label="续写模块配菜预设">
        <button type="button" class="oui-preset-chip is-smart" data-action="smart-recommend" title="读取所选角色条目原文特征，自动推荐最契合人设反差的 5-6 个模块">✦ 按原条目智能配菜</button>
        ${MODULE_PRESETS.map(p => `
        <button type="button" class="oui-preset-chip" data-preset="${p.id}" aria-pressed="false" title="${escapeAttr(p.desc)}">${p.label}</button>`).join('')}
    </div>`;
}

function buildApiSetupFieldsHtml(pfx) {
    const hostOk = canUseHostGenerator();
    return `
    <div class="nsfw-setup-body">
        <label>配置槽
            <div style="display:flex;gap:5px">
                <select id="${pfx}_profile" style="flex:1" aria-label="接口预设槽位"></select>
                <button type="button" class="nsfw-mini mono" data-action="save-profile" data-pfx="${pfx}" title="把当前接口+模型+Key存为快捷槽位">存槽</button>
                <button type="button" class="nsfw-mini mono" data-action="del-profile" title="删除当前选中的预设槽位">删</button>
            </div>
        </label>
        <label class="nsfw-check">
            <input id="${pfx}_usehost" type="checkbox">
            <span>借用酒馆当前已连接主接口 ${hostOk ? '（已就绪）' : '（当前环境未检测到宿主生成接口）'}</span>
        </label>
        <label class="wide">接口 <input id="${pfx}_base" type="text" placeholder="https://api.openai.com/v1"><button type="button" class="nsfw-mini mono" data-action="ping-api" data-pfx="${pfx}">⚡ 测速</button></label>
        <label>Key <input id="${pfx}_key" type="password" autocomplete="off" placeholder="sk-...（仅存本机）"></label>
        <label class="wide">模型 <input id="${pfx}_model" type="text" list="nsfw_gen_model_list" placeholder="claude-sonnet-4-5 / gemini-2.5-pro"><button type="button" class="nsfw-mini mono" data-action="fetch-models" data-pfx="${pfx}">拉取</button></label>
        <label>输出流
            <select id="${pfx}_protocol">
                <option value="openui">OpenUI 交互档案流（含六维雷达+敏感图谱+单块重骰）</option>
                <option value="markdown">纯文本直出续写流（极简兼容模式）</option>
            </select>
        </label>
        <label class="nsfw-check">
            <input id="${pfx}_stream" type="checkbox" checked>
            <span>启用 SSE 实时逐字流式渲染（若中转不支持会自动回退）</span>
        </label>
        <label class="nsfw-check">
            <input id="${pfx}_linkcard" type="checkbox" checked>
            <span>同名时联动当前角色卡描述（不同名配角自动隔离防串卡）</span>
        </label>
        <label>温度 <div style="display:flex;align-items:center;gap:8px"><input id="${pfx}_temp" type="range" min="0" max="1.4" step="0.05" value="0.85" style="flex:1"><span id="${pfx}_temp_val" class="mono" style="font-size:10px;width:32px">0.85</span></div></label>
        <label>上限 <input id="${pfx}_maxtokens" type="number" min="256" max="32000" step="256" value="4096"></label>
        <label title="慢速深度推理模型或大批量续写时的自动断联上限（默认 30 分钟，中途网关掐断会自动重连与断点续接）">超时 <div style="display:flex;align-items:center;gap:6px"><input id="${pfx}_timeout" type="number" min="1" max="120" step="1" value="30" style="flex:1"><span class="mono" style="font-size:10px;color:var(--a24-i2);white-space:nowrap">分钟（防断联）</span></div></label>
        <label class="nsfw-textarea-row">触发词 <input id="${pfx}_compkeys" type="text" placeholder="拆分绿灯子条目时的亲密次级触发词，逗号分隔"></label>
        <label class="nsfw-textarea-row">标头 <textarea id="${pfx}_headers" class="nsfw-prompt" style="min-height:68px;margin-top:0;font-family:var(--a24-mono);font-size:11px" rows="3" spellcheck="false" placeholder='{"HTTP-Referer": "https://example.com"}'></textarea></label>
        <div class="nsfw-field-actions">
            <button type="button" class="nsfw-mini mono" data-action="fmt-headers" data-pfx="${pfx}">格式化标头 JSON</button>
            <button type="button" class="nsfw-mini mono" data-action="fill-sysprompt" data-pfx="${pfx}">填入内置系统提示词</button>
        </div>
        <label class="nsfw-textarea-row">系统 <textarea id="${pfx}_sysprompt" class="nsfw-prompt" style="min-height:84px;margin-top:0" rows="4" placeholder="留空使用内置续写铁律提示词"></textarea></label>
    </div>`;
}

function buildInlinePanelHtml() {
    return `
    <div class="inline-drawer nsfw-a24" id="nsfw_gen_panel" data-theme="darkroom">
        <div class="nsfw-top mono">
            <span>TAURITAVERN × OPENUI · 角色条目续写</span>
            <div class="nsfw-top-actions">
                <button type="button" class="nsfw-icon-btn mono" data-action="toggle-theme" title="切换暗房胶片 / 羊皮手稿主题">◐ 手稿</button>
                <button type="button" class="nsfw-studio-trigger mono" id="nsfw_open_studio_btn" title="打开宽屏双栏 OpenUI 剧场工作台 (Ctrl+Shift+O)">⤢ 全屏工作台</button>
            </div>
        </div>

        <div class="nsfw-hero-head">
            <h2 class="nsfw-name" id="nsfw_gen_name">先选一条角色条目</h2>
        </div>
        <div class="nsfw-badges" id="nsfw_gen_badges"></div>

        <div class="nsfw-door-grid">
            <div class="nsfw-door-row">
                <select id="nsfw_gen_world" aria-label="选择目标世界书"></select>
                <button id="nsfw_gen_refresh" class="nsfw-icon-btn mono" type="button" title="刷新世界书列表" aria-label="刷新世界书列表">↻</button>
            </div>
            <div class="nsfw-door-row">
                <select id="nsfw_gen_entry" aria-label="选择要续写的角色条目"></select>
            </div>
        </div>

        ${buildPresetStripHtml()}

        <details class="nsfw-setup" id="nsfw_gen_orig_box">
            <summary>所选条目已有原文（只读保留 · 一字不改）</summary>
            <div class="nsfw-setup-body">
                <div class="nsfw-orig" id="nsfw_gen_orig" data-empty="true">选一条角色条目后，这里显示它的原设定文本。</div>
            </div>
        </details>

        <details class="nsfw-setup" id="nsfw_gen_mods">
            <summary>续写切面模块 <span class="nsfw-setup-count" id="nsfw_gen_mod_count">0 块</span></summary>
            <div class="nsfw-setup-body">
                <div class="nsfw-field-actions">
                    <button id="nsfw_gen_mods_none" class="nsfw-mini mono" type="button">清空勾选</button>
                    <button id="nsfw_gen_prompt_reset" class="nsfw-mini mono" type="button">重拼提示词</button>
                </div>
                <div class="nsfw-mod-groups">${buildModuleGroupsHtml('nsfw_gen')}</div>
            </div>
        </details>

        <details class="nsfw-setup" id="nsfw_gen_style_box">
            <summary>续写人称衔接与笔触滤镜</summary>
            <div class="nsfw-setup-body">
                <div class="oui-seg-group" role="group" aria-label="续写人称衔接">
                    ${PERSPECTIVE_MODES.map(m => `<button type="button" class="oui-seg-btn" data-perspective="${m.id}" aria-pressed="${m.id === 'auto_match' ? 'true' : 'false'}" title="${escapeAttr(m.desc)}">${m.label}</button>`).join('')}
                </div>
                <div class="oui-lens-pills" role="group" aria-label="文风笔触滤镜">
                    ${VOICE_LENSES.map(l => `<button type="button" class="oui-preset-chip" data-lens="${l.id}" aria-pressed="${l.id === 'seamless' ? 'true' : 'false'}" title="${escapeAttr(l.summary)}">${l.label}</button>`).join('')}
                </div>
            </div>
        </details>

        <div class="nsfw-sec mono"><span>续写提示词（可自由增删）</span><span id="nsfw_gen_prompt_len">0 字</span></div>
        <textarea id="nsfw_gen_prompt" class="nsfw-prompt" rows="8" spellcheck="false"></textarea>

        <details class="nsfw-setup" id="nsfw_gen_setup">
            <summary>接口与多槽位设置</summary>
            ${buildApiSetupFieldsHtml('nsfw_gen')}
        </details>

        <div id="nsfw_gen_status" class="nsfw-status"></div>

        <details class="nsfw-setup" id="nsfw_gen_result_box">
            <summary>待写入续写内容 <span class="nsfw-setup-count" id="nsfw_gen_result_len">0 字</span></summary>
            <div class="nsfw-setup-body">
                <textarea id="nsfw_gen_result" class="nsfw-prompt" style="min-height:190px;margin-top:0" rows="10" spellcheck="false" placeholder="生成后此处显示待续写进条目的内容；也可点右上角「⤢ 全屏工作台」使用交互卡片单块重骰、Diff 对比与试戏沙盒"></textarea>
                <div class="nsfw-field-actions">
                    <button type="button" class="nsfw-mini mono" data-action="open-studio">⤢ 在全屏交互画布中精修</button>
                    <button type="button" class="nsfw-mini mono" data-action="export-standalone-json">⬇ 导出单独角色世界书 JSON</button>
                    <button id="nsfw_gen_restore" class="nsfw-mini mono" type="button">取回初始原文备份</button>
                </div>
            </div>
        </details>

        <div class="nsfw-write-bar">
            <span class="mono" style="font-size:10px">落盘：</span>
            <select id="nsfw_gen_writemode" aria-label="写入落盘模式">
                ${WRITE_MODES.map(m => `<option value="${m.id}">${m.label}（${m.badge}）</option>`).join('')}
            </select>
        </div>

        <div class="nsfw-foot">
            <button id="nsfw_gen_clear" class="ghost mono" type="button">清空</button>
            <button id="nsfw_gen_generate" class="mono" type="button">✦ 生成续写</button>
            <button id="nsfw_gen_append" class="solid mono" type="button" disabled>续写进原条目</button>
        </div>
        <datalist id="nsfw_gen_model_list"></datalist>
    </div>`;
}

function buildStudioDialogHtml() {
    return `
    <dialog id="${STUDIO_ID}" closedby="any" aria-labelledby="nsfw_studio_title" data-theme="darkroom" data-mobile-pane="rail">
        <div class="oui-studio-shell">
            <header class="oui-studio-topbar">
                <div class="oui-studio-brand">
                    <h1 id="nsfw_studio_title" class="oui-studio-title mono">OPENUI LORE STUDIO <span class="oui-hide-xs">// 世界书角色续写工作台</span></h1>
                    <span id="oui_studio_sub" class="oui-studio-sub">选择世界书与角色条目，无缝续写 NSFW 私密设定</span>
                </div>
                <div class="oui-studio-top-right">
                    <span id="oui_telemetry_audit" class="oui-badge mono">品控待检</span>
                    <span id="oui_telemetry_tokens" class="oui-badge mono oui-hide-xs">0 字</span>
                    <button type="button" class="nsfw-icon-btn mono" data-action="toggle-theme" aria-label="切换主题">◐ 手稿</button>
                    <form method="dialog" style="margin:0">
                        <button type="submit" value="close" class="nsfw-icon-btn mono" aria-label="关闭全屏工作台">✕ 收起</button>
                    </form>
                </div>
            </header>

            <nav class="oui-mobile-pane-bar" aria-label="手机端视图切换">
                <button type="button" class="oui-mobile-pane-btn mono" data-mobile-pane-btn="rail" aria-pressed="true">⚙ 选角与配菜</button>
                <button type="button" class="oui-mobile-pane-btn mono" data-mobile-pane-btn="stage" aria-pressed="false">
                    <span>✦ 档案与精修画布</span>
                    <span id="oui_mobile_stage_dot" class="oui-mobile-dot" hidden></span>
                </button>
            </nav>

            <div class="oui-studio-body">
                <!-- 左栏：世界书条目导航 + 批量队列 + 配菜 + 提示词 -->
                <aside class="oui-left-rail" aria-label="角色条目选择与续写参数">
                    <div class="oui-rail-card">
                        <div class="oui-rail-label mono">
                            <span>01 · 世界书与角色条目（勾框可批量续写）</span>
                            <button type="button" class="nsfw-mini mono" id="oui_batch_run" disabled>⚡ 批量续写</button>
                        </div>
                        <div class="nsfw-door-row">
                            <select id="oui_studio_world" aria-label="世界书选择"></select>
                            <button type="button" class="nsfw-icon-btn mono" data-action="refresh-worlds" title="刷新世界书">↻</button>
                        </div>
                        <div class="nsfw-door-row" style="margin-top:6px">
                            <input id="oui_entry_search" type="search" style="flex:1" placeholder="搜索角色名或条目正文关键词…" aria-label="过滤世界书条目">
                        </div>
                        <div class="oui-entry-list" id="oui_entry_list" role="listbox" aria-label="世界书条目列表"></div>
                        <div class="nsfw-badges" id="oui_studio_badges" style="margin-top:8px"></div>
                    </div>

                    <div class="oui-rail-card">
                        <div class="oui-rail-label mono">
                            <span>02 · 续写人称衔接 &amp; 文学笔触</span>
                        </div>
                        <div class="oui-seg-group" role="group" aria-label="续写人称模式">
                            ${PERSPECTIVE_MODES.map(m => `<button type="button" class="oui-seg-btn" data-perspective="${m.id}" aria-pressed="${m.id === 'auto_match' ? 'true' : 'false'}" title="${escapeAttr(m.desc)}">${m.label}</button>`).join('')}
                        </div>
                        <div class="oui-lens-pills" role="group" aria-label="文风滤镜">
                            ${VOICE_LENSES.map(l => `<button type="button" class="oui-preset-chip" data-lens="${l.id}" aria-pressed="${l.id === 'seamless' ? 'true' : 'false'}" title="${escapeAttr(l.summary)}">${l.label}</button>`).join('')}
                        </div>
                    </div>

                    <div class="oui-rail-card">
                        <div class="oui-rail-label mono">
                            <span>03 · 私密模块配菜</span>
                            <span id="oui_studio_mod_count">0 块</span>
                        </div>
                        ${buildPresetStripHtml()}
                        <div id="oui_smart_reason" class="oui-smart-reason" hidden></div>
                        <div class="nsfw-field-actions" style="margin-top:6px">
                            <button type="button" class="nsfw-mini mono" data-action="clear-mods">清空</button>
                            <button type="button" class="nsfw-mini mono" data-action="reset-prompt">重拼提示词</button>
                        </div>
                        <div class="nsfw-mod-groups" style="margin-top:6px">${buildModuleGroupsHtml('oui_studio')}</div>
                    </div>

                    <details class="nsfw-setup" style="margin-top:2px">
                        <summary>所选角色原条目上文（只读基准）</summary>
                        <div class="nsfw-setup-body">
                            <div class="nsfw-orig" id="oui_studio_orig" data-empty="true"></div>
                        </div>
                    </details>

                    <details class="nsfw-setup">
                        <summary>可编辑续写提示词 <span class="nsfw-setup-count" id="oui_studio_prompt_len">0 字</span></summary>
                        <div class="nsfw-setup-body">
                            <textarea id="oui_studio_prompt" class="nsfw-prompt" rows="8" spellcheck="false"></textarea>
                        </div>
                    </details>

                    <details class="nsfw-setup">
                        <summary>接口、流式协议与多槽位设置</summary>
                        ${buildApiSetupFieldsHtml('oui_studio')}
                    </details>
                </aside>

                <!-- 右栏主舞台：版本时间轴 + 多标签交互画布 + 导演对话返修坞 -->
                <main class="oui-main-stage">
                    <div class="oui-version-bar">
                        <div class="oui-version-track" id="oui_version_track" role="region" aria-label="生成版本历史"></div>
                        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
                            <select id="oui_backup_select" aria-label="取回原文历史备份" style="font-size:11px;padding:3px 7px;max-width:210px"></select>
                        </div>
                    </div>

                    <div class="oui-tablist" id="oui_studio_tablist" role="tablist" aria-label="续写审阅视图">
                        <button type="button" role="tab" id="oui_tab_canvas" data-tab="canvas" aria-selected="true" tabindex="0">✦ OpenUI 交互档案</button>
                        <button type="button" role="tab" id="oui_tab_merged" data-tab="merged" aria-selected="false" tabindex="-1">¶ 合体预览 &amp; 单独角色书蓝图</button>
                        <button type="button" role="tab" id="oui_tab_diff" data-tab="diff" aria-selected="false" tabindex="-1">⇄ 差异 Diff 对比</button>
                        <button type="button" role="tab" id="oui_tab_audit" data-tab="audit" aria-selected="false" tabindex="-1">🛡 品控体检 &amp; 去套话</button>
                        <button type="button" role="tab" id="oui_tab_sandbox" data-tab="sandbox" aria-selected="false" tabindex="-1">🎭 亲密试戏沙盒</button>
                        <button type="button" role="tab" id="oui_tab_raw" data-tab="raw" aria-selected="false" tabindex="-1">✎ 源码直编</button>
                    </div>

                    <div class="oui-tabpanels" id="oui_studio_tabpanels">
                        <div role="tabpanel" aria-labelledby="oui_tab_canvas" data-panel="canvas" tabindex="0">
                            <div class="oui-tabpanel-inner" id="oui_canvas_mount"></div>
                        </div>

                        <div role="tabpanel" aria-labelledby="oui_tab_merged" data-panel="merged" hidden="until-found">
                            <div class="oui-tabpanel-inner" id="oui_merged_mount"></div>
                        </div>

                        <div role="tabpanel" aria-labelledby="oui_tab_diff" data-panel="diff" hidden="until-found">
                            <div class="oui-tabpanel-inner" id="oui_diff_mount"></div>
                        </div>

                        <div role="tabpanel" aria-labelledby="oui_tab_audit" data-panel="audit" hidden="until-found">
                            <div class="oui-tabpanel-inner" id="oui_audit_mount"></div>
                        </div>

                        <div role="tabpanel" aria-labelledby="oui_tab_sandbox" data-panel="sandbox" hidden="until-found">
                            <div class="oui-tabpanel-inner">
                                <div class="oui-block">
                                    <div class="oui-block-head mono">
                                        <span>RP TRIGGER SIMULATOR · 落盘前实战试戏检验</span>
                                        <span>LIVE SANDBOX</span>
                                    </div>
                                    <p style="margin:0 0 10px;font-size:12px;color:var(--a24-i2)">
                                        将「所选角色原条目 + 本次新增续写模块」临时合体投喂给模型，测试角色在具体亲密挑逗下的生理破绽、防线反应与台词是否够味，并自动标注触发了哪几块新设定：
                                    </p>
                                    <div class="oui-preset-strip" style="padding-top:0">
                                        ${SIM_PRESETS.map(s => `<button type="button" class="oui-preset-chip" data-sim-preset="${escapeAttr(s)}">▶ ${escapeHtml(s.slice(0, 18))}…</button>`).join('')}
                                    </div>
                                    <div class="oui-director-row" style="margin-top:8px">
                                        <input id="oui_sim_input" type="text" placeholder="输入你对该角色的试探动作或台词，按 Enter 立即试戏…">
                                        <button type="button" class="oui-btn-accent mono" id="oui_sim_run_btn">▶ 开始试戏</button>
                                    </div>
                                </div>
                                <div class="oui-sim-stage" id="oui_sim_output" style="margin-top:12px">点选上方任一挑逗情境（或从交互画布的敏感带/触发矩阵点「▶ 试戏」），此处即时流式上演对手戏并标注触发归因。</div>
                            </div>
                        </div>

                        <div role="tabpanel" aria-labelledby="oui_tab_raw" data-panel="raw" hidden="until-found">
                            <div class="oui-tabpanel-inner" style="display:grid;gap:14px">
                                <div>
                                    <div class="nsfw-sec mono" style="margin-top:0"><span>编译后的世界书续写文本（可直接手动修改，写入时以此为准）</span></div>
                                    <textarea id="oui_raw_markdown" class="nsfw-prompt" rows="12" spellcheck="false"></textarea>
                                </div>
                                <div>
                                    <div class="nsfw-sec mono"><span>底层 OpenUI Lang 声明式组件流源码 (@openuidev/lang-core)</span></div>
                                    <textarea id="oui_raw_openui" class="nsfw-prompt" style="font-family:var(--a24-mono);font-size:11.5px" rows="10" spellcheck="false" placeholder="OpenUI 协议模式下生成的声明式组件语句"></textarea>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 底部：W&B OpenUI 风格导演对话返修栏 + 落盘坞 -->
                    <footer class="oui-studio-dock">
                        <div class="oui-director-row" id="oui_director_drawer" data-mobile-open="false">
                            <input id="oui_director_input" type="text" placeholder="🎬 导演对话返修：例如「把心理防线改得更傲慢嘴硬一点」「补一处腰窝旧伤敏感开关」">
                            <div class="oui-director-chips">
                                <button type="button" class="nsfw-mini mono" data-action="quick-refine" data-prompt="整体语气再克制冷峻一些，突出日常端着架子与生理失守之间的体面挣扎，减少直白自白。">🧊 更克制嘴硬</button>
                                <button type="button" class="nsfw-mini mono" data-action="quick-refine" data-prompt="大幅加强近距离感官细节（皮肤温度差、气味变化、呼吸乱拍与手指蜷缩等微动作），拉高情欲张力。">🌶 强化感官张力</button>
                                <button type="button" class="nsfw-mini mono solid-mini" id="oui_director_send">发送返修</button>
                            </div>
                        </div>

                        <div class="oui-commit-row">
                            <div class="oui-commit-left">
                                <button type="button" class="nsfw-mini mono oui-mobile-director-btn" data-action="toggle-mobile-director" aria-expanded="false" aria-controls="oui_director_drawer">🎬 返修</button>
                                <span class="mono oui-hide-xs" style="font-size:10.5px">落盘目标：</span>
                                <select id="oui_studio_writemode" aria-label="Studio 写入落盘模式">
                                    ${WRITE_MODES.map(m => `<option value="${m.id}">${m.label} · ${m.badge}</option>`).join('')}
                                </select>
                                <button type="button" class="nsfw-mini mono oui-hide-xs" id="oui_export_book_btn" data-action="export-standalone-json" disabled>⬇ 导出单独角色书 .json</button>
                                <button type="button" class="nsfw-mini mono oui-hide-xs" data-action="copy-result">复制续写稿</button>
                                <span id="oui_studio_status" class="nsfw-status" style="margin:0"></span>
                            </div>
                            <div class="oui-commit-right">
                                <button type="button" class="oui-btn-primary mono" id="oui_studio_generate">✦ 生成续写</button>
                                <button type="button" class="oui-btn-accent mono" id="oui_studio_commit" disabled>续写进原条目</button>
                            </div>
                        </div>
                    </footer>
                </main>
            </div>
        </div>
    </dialog>`;
}

// ── 事件绑定与跨面板双向联动 ───────────────────────────────

function bindEvents() {
    const dialog = document.getElementById(STUDIO_ID);

    // Safari / 旧内核对 <dialog closedby="any"> 的轻点背景关闭渐进增强回退
    if (dialog && !('closedBy' in HTMLDialogElement.prototype)) {
        const isOutside = (e, dlg) => {
            const r = dlg.getBoundingClientRect();
            return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', e => { pressedOutside = isOutside(e, dialog); });
        dialog.addEventListener('pointerup', e => {
            if (pressedOutside && isOutside(e, dialog)) dialog.close();
        });
    }

    $('#nsfw_open_studio_btn')?.addEventListener('click', openStudioModal);

    // 全局快捷键：Ctrl/Cmd + Shift + O 开关 Studio；Studio 内 Ctrl/Cmd + Enter 触发生成
    document.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'o') {
            e.preventDefault();
            if (dialog?.open) dialog.close();
            else openStudioModal();
        } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && dialog?.open) {
            e.preventDefault();
            void onGenerate();
        }
    });

    // 世界书与条目切换（双面板同步）
    for (const sel of ['#nsfw_gen_world', '#oui_studio_world']) {
        $(sel)?.addEventListener('change', async e => {
            state.config.worldBook = e.target.value;
            renderWorldOptions();
            await saveConfig(state.config);
            await loadEntries(state.config.worldBook);
        });
    }

    $('#nsfw_gen_refresh')?.addEventListener('click', async () => {
        await refreshWorldBooks();
        if (state.config.worldBook) await loadEntries(state.config.worldBook);
    });

    $('#nsfw_gen_entry')?.addEventListener('change', async e => {
        const uid = Number(e.target.value);
        if (!Number.isInteger(uid)) return;
        state.config.entryUid = uid;
        await saveConfig(state.config);
        await selectEntry(uid);
    });

    // Studio 条目搜索与点击/批量勾选
    $('#oui_entry_search')?.addEventListener('input', e => {
        state.entryFilter = e.target.value;
        renderStudioEntryList();
    });

    $('#oui_entry_list')?.addEventListener('click', async e => {
        const batchBox = e.target.closest('input[data-batch-uid]');
        if (batchBox) {
            e.stopPropagation();
            const uid = Number(batchBox.dataset.batchUid);
            if (batchBox.checked) state.batchQueue.add(uid);
            else state.batchQueue.delete(uid);
            updateBatchButtonLabel();
            return;
        }
        const row = e.target.closest('[data-select-uid]');
        if (row) {
            const uid = Number(row.dataset.selectUid);
            state.config.entryUid = uid;
            await saveConfig(state.config);
            await selectEntry(uid);
        }
    });

    $('#oui_batch_run')?.addEventListener('click', () => void onRunBatchQueue());

    // 模块勾选与整组全选（委托到两个根容器）
    const onRootChange = async e => {
        const t = e.target;
        if (t.matches('input[data-module]')) {
            const modId = t.dataset.module;
            const cur = new Set(state.config.modules || []);
            if (t.checked) cur.add(modId);
            else cur.delete(modId);
            setSelectedModules([...cur]);
            return;
        }
        if (t.matches('#nsfw_gen_writemode, #oui_studio_writemode')) {
            state.config.writeMode = t.value;
            syncPerspectiveAndLensUi();
            await saveConfig(state.config);
            return;
        }
        if (t.matches('#nsfw_gen_protocol, #oui_studio_protocol')) {
            state.config.protocol = t.value;
            syncPerspectiveAndLensUi();
            await saveConfig(state.config);
            return;
        }
        if (t.matches('#nsfw_gen_profile, #oui_studio_profile')) {
            const pid = t.value;
            state.config.activeProfileId = pid;
            const hit = (state.config.profiles || []).find(p => p.id === pid);
            if (hit) {
                state.config.baseURL = hit.baseURL;
                state.config.model = hit.model;
                state.config.headers = hit.headers ?? '';
                state.config.temperature = hit.temperature ?? 0.85;
                state.config.maxTokens = hit.maxTokens ?? 4096;
                state.config.timeoutMinutes = hit.timeoutMinutes ?? DEFAULT_TIMEOUT_MINUTES;
                if (state.profileSecrets[pid] !== undefined) {
                    state.apiKey = state.profileSecrets[pid];
                    await saveApiKey(state.apiKey);
                }
                populateSettingsInputs();
                setStatus(`已切换至接口槽位「${hit.name}」`, 'ok');
            }
            await saveConfig(state.config);
            return;
        }
        if (t.matches('#nsfw_gen_key, #oui_studio_key')) {
            state.apiKey = t.value.trim();
            await saveApiKey(state.apiKey);
            if (state.config.activeProfileId) {
                state.profileSecrets[state.config.activeProfileId] = state.apiKey;
                await saveProfileSecret(state.config.activeProfileId, state.apiKey);
            }
            populateSettingsInputs();
            setStatus('API Key 已安全保存至本机扩展存储', 'ok');
            return;
        }
        // 其它 API 表单项同步
        const pfx = t.id?.startsWith('oui_studio_') ? 'oui_studio' : t.id?.startsWith('nsfw_gen_') ? 'nsfw_gen' : '';
        if (pfx && /_(base|model|temp|maxtokens|timeout|headers|sysprompt|stream|usehost|linkcard|compkeys)$/.test(t.id)) {
            state.config = readApiSettingsFromDom(pfx);
            populateSettingsInputs();
            if (t.id.endsWith('_linkcard')) {
                renderSubjectHeader();
                refreshComposedPrompt({ force: true });
            }
            await saveConfig(state.config);
        }
    };

    $('#nsfw_gen_panel')?.addEventListener('change', onRootChange);
    dialog?.addEventListener('change', onRootChange);

    // 温度滑块实时回显
    for (const pfx of ['nsfw_gen', 'oui_studio']) {
        $(`#${pfx}_temp`)?.addEventListener('input', e => {
            const valEl = $(`#${pfx}_temp_val`);
            if (valEl) valEl.textContent = e.target.value;
        });
    }

    // 提示词与结果框双向实时同步
    for (const [src, dst] of [['#nsfw_gen_prompt', '#oui_studio_prompt'], ['#oui_studio_prompt', '#nsfw_gen_prompt']]) {
        $(src)?.addEventListener('input', e => {
            e.target.dataset.dirty = 'true';
            const other = $(dst);
            if (other) {
                other.value = e.target.value;
                other.dataset.dirty = 'true';
            }
            updatePromptLen();
        });
    }

    for (const sel of ['#nsfw_gen_result', '#oui_raw_markdown']) {
        $(sel)?.addEventListener('input', e => {
            state.result = e.target.value;
            state.ast = synthesizeAstFromMarkdown(state.result, { name: currentSubject().name });
            renderAllViews();
        });
    }

    $('#oui_raw_openui')?.addEventListener('input', e => {
        state.openuiCode = e.target.value;
        if (looksLikeOpenUiLang(state.openuiCode)) {
            try {
                const parsed = parseOpenUiDossier(state.openuiCode);
                if (parsed?.root) {
                    state.ast = parsed.root;
                    state.result = compileAstToMarkdown(parsed.root, {
                        forceContinuationOnly: state.config.perspective !== 'full_rewrite',
                    });
                    renderAllViews();
                }
            } catch {
                // 编辑中途语法未闭合时静默等待
            }
        }
    });

    // 统一按钮动作委托（面板 + Studio 共用）
    const onRootClick = async e => {
        const btn = e.target.closest('button');
        if (!btn) return;

        // 手机端双视图切换按钮
        if (btn.dataset.mobilePaneBtn) {
            switchMobilePane(btn.dataset.mobilePaneBtn);
            return;
        }

        // 流派预设芯片
        if (btn.dataset.preset) {
            const preset = MODULE_PRESETS.find(p => p.id === btn.dataset.preset);
            if (preset) {
                setSelectedModules(preset.modules);
                setStatus(`已套用配菜方案「${preset.label}」`, 'ok');
            }
            return;
        }

        // 本组全选
        if (btn.dataset.groupAll) {
            const gid = btn.dataset.groupAll;
            const groupIds = MODULES.filter(m => m.group === gid).map(m => m.id);
            const merged = new Set([...(state.config.modules || []), ...groupIds]);
            setSelectedModules([...merged]);
            return;
        }

        // 续写人称切换
        if (btn.dataset.perspective) {
            state.config.perspective = btn.dataset.perspective;
            if (state.config.perspective === 'full_rewrite' && state.config.writeMode === 'append') {
                state.config.writeMode = 'replace';
            } else if (state.config.perspective !== 'full_rewrite' && state.config.writeMode === 'replace') {
                state.config.writeMode = 'append';
            }
            syncPerspectiveAndLensUi();
            refreshComposedPrompt({ force: true });
            renderAllViews();
            await saveConfig(state.config);
            return;
        }

        // 笔触滤镜切换
        if (btn.dataset.lens) {
            state.config.voiceLens = btn.dataset.lens;
            syncPerspectiveAndLensUi();
            refreshComposedPrompt({ force: true });
            await saveConfig(state.config);
            return;
        }

        // 历史版本切换
        if (btn.dataset.versionId) {
            const hit = state.versions.find(v => v.id === btn.dataset.versionId);
            if (hit) applyVersionSnapshot(hit);
            return;
        }

        // 试戏预设芯片
        if (btn.dataset.simPreset) {
            void onRunSandboxSim(btn.dataset.simPreset);
            return;
        }

        // OpenUI 交互卡片内部工具栏动作
        const ouiAct = btn.dataset.ouiAction;
        if (ouiAct) {
            if (ouiAct === 'toggle-pin') {
                const mid = btn.dataset.moduleId;
                const pins = new Set(state.config.pinnedModules || []);
                if (pins.has(mid)) pins.delete(mid);
                else pins.add(mid);
                state.config.pinnedModules = [...pins];
                await saveConfig(state.config);
                refreshComposedPrompt({ force: true });
                renderAllViews();
                return;
            }
            if (ouiAct === 'reroll-module') {
                void onRerollSingleModule(btn.dataset.moduleId, btn.dataset.tone || 'reroll');
                return;
            }
            if (ouiAct === 'edit-inline') {
                const cid = btn.dataset.compId;
                const view = dialog?.querySelector(`[data-prose-view="${CSS.escape(cid)}"]`);
                const editor = dialog?.querySelector(`[data-prose-editor="${CSS.escape(cid)}"]`);
                if (view && editor) {
                    view.hidden = true;
                    editor.hidden = false;
                    editor.querySelector('textarea')?.focus();
                }
                return;
            }
            if (ouiAct === 'cancel-inline') {
                renderAllViews();
                return;
            }
            if (ouiAct === 'save-inline') {
                const cid = btn.dataset.compId;
                const editor = dialog?.querySelector(`[data-prose-editor="${CSS.escape(cid)}"]`);
                const newProse = editor?.querySelector('textarea')?.value ?? '';
                if (state.ast) {
                    updateNodeProseInAst(state.ast, cid, newProse);
                    state.result = compileAstToMarkdown(state.ast, {
                        forceContinuationOnly: state.config.perspective !== 'full_rewrite',
                    });
                }
                renderAllViews();
                setStatus('已保存卡片原地编辑并同步至世界书续写稿', 'ok');
                return;
            }
            if (ouiAct === 'sim-stimulus') {
                void onRunSandboxSim(btn.dataset.stimulus);
                return;
            }
        }

        // 通用 data-action
        const act = btn.dataset.action;
        if (!act) return;

        switch (act) {
            case 'toggle-mobile-director':
                toggleMobileDirector();
                break;
            case 'toggle-theme':
                applyTheme(state.config.theme === 'manuscript' ? 'darkroom' : 'manuscript');
                await saveConfig(state.config);
                break;
            case 'open-studio':
                openStudioModal();
                break;
            case 'refresh-worlds':
                await refreshWorldBooks();
                if (state.config.worldBook) await loadEntries(state.config.worldBook);
                break;
            case 'smart-recommend': {
                const subject = currentSubject();
                const cardText = subject.linkedCard
                    ? [subject.linkedCard.description, subject.linkedCard.personality].join('\n')
                    : '';
                const rec = recommendModulesForEntry({ baseText: state.entryBaseText, cardText });
                state.smartReasons = rec.reasons;
                setSelectedModules(rec.moduleIds);
                const reasonBox = $('#oui_smart_reason');
                if (reasonBox) {
                    reasonBox.hidden = false;
                    reasonBox.innerHTML = rec.reasons.map(r => `<div>✦ ${escapeHtml(r)}</div>`).join('');
                }
                setStatus(`智能配菜已勾选 ${rec.moduleIds.length} 个模块：${rec.reasons[0]}`, 'ok');
                break;
            }
            case 'clear-mods':
                setSelectedModules([]);
                break;
            case 'reset-prompt':
                refreshComposedPrompt({ force: true });
                setStatus('已按当前角色条目与所选模块重拼续写提示词', 'ok');
                break;
            case 'export-standalone-json':
                onExportStandaloneBookJson();
                break;
            case 'copy-result':
                if (state.result.trim()) {
                    await navigator.clipboard.writeText(state.result);
                    setStatus('续写文本已复制到剪贴板', 'ok');
                }
                break;
            case 'quick-refine':
                void onDirectorRefine(btn.dataset.prompt);
                break;
            case 'audit-autofix': {
                const fixPrompt = $('#oui_audit_mount')?.dataset.autofixPrompt;
                if (fixPrompt) void onDirectorRefine(fixPrompt);
                break;
            }
            case 'ping-api': {
                const pfx = btn.dataset.pfx || 'nsfw_gen';
                state.config = readApiSettingsFromDom(pfx);
                try {
                    setStatus('正在测速接口连通性…', 'busy');
                    const res = await pingEndpoint({
                        baseURL: state.config.baseURL,
                        apiKey: state.apiKey,
                        model: state.config.model,
                        headers: parseHeaders(state.config.headers),
                    });
                    setStatus(`接口连通正常 · ${res.latencyMs}ms · ${res.mode}`, 'ok');
                } catch (err) {
                    setStatus(`连通测试失败：${err.message}`, 'error');
                }
                break;
            }
            case 'fetch-models': {
                const pfx = btn.dataset.pfx || 'nsfw_gen';
                state.config = readApiSettingsFromDom(pfx);
                try {
                    setStatus('拉取模型列表…', 'busy');
                    const models = await listModels(state.config.baseURL, state.apiKey, parseHeaders(state.config.headers));
                    const dl = document.getElementById('nsfw_gen_model_list');
                    if (dl && models.length > 0) {
                        dl.innerHTML = models.map(id => `<option value="${escapeAttr(id)}"></option>`).join('');
                        if (!state.config.model) {
                            state.config.model = models[0];
                            populateSettingsInputs();
                        }
                        setStatus(`成功获取 ${models.length} 个模型`, 'ok');
                    } else {
                        setStatus('接口未返回模型列表，直接手填即可', 'warn');
                    }
                } catch (err) {
                    setStatus(`拉取模型失败：${err.message}`, 'warn');
                }
                break;
            }
            case 'fmt-headers': {
                const pfx = btn.dataset.pfx || 'nsfw_gen';
                const el = $(`#${pfx}_headers`);
                if (!el) break;
                try {
                    const map = parseHeaders(el.value);
                    state.config.headers = JSON.stringify(map, null, 2);
                    populateSettingsInputs();
                    setStatus(`标头已格式化（共 ${Object.keys(map).length} 条）`, 'ok');
                } catch (err) {
                    setStatus(err.message, 'error');
                }
                break;
            }
            case 'fill-sysprompt':
                state.config.systemPrompt = DEFAULT_SYSTEM_PROMPT;
                populateSettingsInputs();
                await saveConfig(state.config);
                setStatus('已填入内置续写铁律系统提示词，可自由微调', 'ok');
                break;
            case 'save-profile': {
                const pfx = btn.dataset.pfx || 'nsfw_gen';
                state.config = readApiSettingsFromDom(pfx);
                const defaultName = state.config.model || '自定义接口';
                // 非阻塞命名：基于模型+域名自动生成易读槽位名
                let hostTag = 'API';
                try {
                    hostTag = new URL(state.config.baseURL).hostname.split('.').slice(-2, -1)[0] || 'API';
                } catch { /* ignore */ }
                const pid = `prof-${Date.now().toString(36)}`;
                const name = `${hostTag.toUpperCase()} · ${defaultName}`;
                state.config.profiles = [
                    ...(state.config.profiles || []),
                    {
                        id: pid,
                        name,
                        baseURL: state.config.baseURL,
                        model: state.config.model,
                        headers: state.config.headers,
                        temperature: state.config.temperature,
                        maxTokens: state.config.maxTokens,
                        timeoutMinutes: state.config.timeoutMinutes ?? DEFAULT_TIMEOUT_MINUTES,
                    },
                ];
                state.config.activeProfileId = pid;
                state.profileSecrets[pid] = state.apiKey;
                await saveProfileSecret(pid, state.apiKey);
                await saveConfig(state.config);
                renderProfileSelectors();
                setStatus(`已保存接口预设槽位「${name}」`, 'ok');
                break;
            }
            case 'del-profile': {
                const pid = state.config.activeProfileId;
                if (!pid) break;
                state.config.profiles = (state.config.profiles || []).filter(p => p.id !== pid);
                state.config.activeProfileId = '';
                await saveConfig(state.config);
                renderProfileSelectors();
                setStatus('已删除所选接口槽位', 'warn');
                break;
            }
            default:
                break;
        }
    };

    $('#nsfw_gen_panel')?.addEventListener('click', onRootClick);
    dialog?.addEventListener('click', onRootClick);

    // 保留旧版特定 ID 按钮绑定
    $('#nsfw_gen_mods_none')?.addEventListener('click', () => setSelectedModules([]));
    $('#nsfw_gen_prompt_reset')?.addEventListener('click', () => {
        refreshComposedPrompt({ force: true });
        setStatus('已重拼续写提示词', 'ok');
    });
    $('#nsfw_gen_generate')?.addEventListener('click', () => void onGenerate());
    $('#oui_studio_generate')?.addEventListener('click', () => void onGenerate());
    $('#nsfw_gen_append')?.addEventListener('click', () => void onWriteEntry());
    $('#oui_studio_commit')?.addEventListener('click', () => void onWriteEntry());
    $('#nsfw_gen_restore')?.addEventListener('click', () => void onRestoreBackup(0));
    $('#oui_backup_select')?.addEventListener('change', e => {
        if (e.target.value !== '') {
            void onRestoreBackup(Number(e.target.value));
            e.target.value = '';
        }
    });
    $('#nsfw_gen_clear')?.addEventListener('click', () => {
        state.result = '';
        state.openuiCode = '';
        state.ast = null;
        renderAllViews();
        setStatus('', '');
    });

    // 导演对话返修与试戏回车触发
    $('#oui_director_send')?.addEventListener('click', () => {
        void onDirectorRefine($('#oui_director_input')?.value);
    });
    $('#oui_director_input')?.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void onDirectorRefine(e.target.value);
        }
    });
    $('#oui_sim_run_btn')?.addEventListener('click', () => {
        void onRunSandboxSim($('#oui_sim_input')?.value);
    });
    $('#oui_sim_input')?.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void onRunSandboxSim(e.target.value);
        }
    });

    // Studio 无障碍 Tablist（点击 + 左右方向键 Selection-follows-focus + 页内搜索 beforematch 联动）
    const tablist = document.getElementById('oui_studio_tablist');
    tablist?.addEventListener('click', e => {
        const tab = e.target.closest('[role="tab"]');
        if (tab?.dataset.tab) switchStudioTab(tab.dataset.tab);
    });
    tablist?.addEventListener('keydown', e => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
        const tabs = $$('#oui_studio_tablist [role="tab"]');
        const idx = tabs.indexOf(document.activeElement);
        if (idx === -1) return;
        e.preventDefault();
        let nextIdx = idx;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabs.length - 1;
        tabs[nextIdx].focus();
        switchStudioTab(tabs[nextIdx].dataset.tab);
    });

    for (const panel of $$('#oui_studio_tabpanels > [role="tabpanel"]')) {
        panel.addEventListener('beforematch', () => {
            if (panel.dataset.panel) switchStudioTab(panel.dataset.panel);
        });
    }

    // 手机/桌面切后台再切回前台时，若仍在 30 分钟长连生成中，自动续期防息屏唤醒锁
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && (state.busy || state.simBusy)) {
            void acquireWakeLock();
        }
    });

    // 监听宿主角色卡切换事件
    const ctx = globalThis.SillyTavern?.getContext?.();
    if (ctx?.eventSource?.on && ctx?.eventTypes) {
        const onSwitch = () => {
            renderSubjectHeader();
            refreshComposedPrompt({ force: false });
        };
        for (const name of ['CHAT_CHANGED', 'CHARACTER_EDITED', 'CHARACTER_SELECTED', 'APP_READY']) {
            const type = ctx.eventTypes[name];
            if (type) ctx.eventSource.on(type, onSwitch);
        }
    }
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
    state.profileSecrets = await loadProfileSecrets();

    const panelWrap = document.createElement('div');
    panelWrap.innerHTML = buildInlinePanelHtml();
    host.append(panelWrap.firstElementChild);

    if (!document.getElementById(STUDIO_ID)) {
        const studioWrap = document.createElement('div');
        studioWrap.innerHTML = buildStudioDialogHtml();
        document.body.append(studioWrap.firstElementChild);
    }

    applyTheme(state.config.theme);
    populateSettingsInputs();
    syncPerspectiveAndLensUi();
    setSelectedModules(state.config.modules?.length ? state.config.modules : ['body_detail', 'erogenous', 'psychology', 'foreplay_talk'], { refreshPrompt: false });

    bindEvents();
    renderSubjectHeader();
    renderOriginal();
    renderAllViews();

    await refreshWorldBooks();
    if (state.config.worldBook) {
        await loadEntries(state.config.worldBook);
    } else if (state.worldBooks.length > 0) {
        // 若此前未选过世界书且目录里有书，默认预选第一本方便直接挑角色条目
        state.config.worldBook = state.worldBooks[0].id;
        renderWorldOptions();
        await loadEntries(state.config.worldBook);
    }
    refreshComposedPrompt({ force: true });
}
