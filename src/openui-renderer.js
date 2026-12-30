/**
 * 角色第一人称私密自述分卡渲染器：
 * 摒弃冰冷仪表盘、雷达图和英文工程标签，呈现温润、有呼吸感、适合手机单手阅读与逐段润色的私房手札卡片。
 */

import { isElementNode, marked } from './vendor/openui-runtime.js';

marked.setOptions({
    breaks: true,
    gfm: true,
});

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function escapeAttr(text) {
    return escapeHtml(text).replace(/"/g, '&quot;');
}

/** 安全渲染 Markdown 正文 */
export function renderSafeMarkdown(mdText) {
    const normalized = String(mdText ?? '')
        .replace(/\\n/g, '\n')
        .trim();
    if (!normalized) return '<p class="oui-muted">正在落笔……</p>';
    return marked.parse(escapeHtml(normalized));
}

function renderBioSection(node, { interactive = true } = {}) {
    const compId = escapeAttr(node.componentId || '');
    const heading = escapeHtml(node.props?.heading ?? '我的自述');
    const rawProse = String(node.props?.prose ?? '').replace(/\\n/g, '\n');
    const streaming = Boolean(node.partial);

    return `
    <article class="oui-card oui-bio-card ${streaming ? 'is-streaming' : ''}" data-comp-id="${compId}">
        <header class="oui-card-head">
            <div class="oui-card-titles">
                <span class="oui-card-kicker">日常自述</span>
                <h3 class="oui-card-title">${heading}</h3>
            </div>
            ${interactive ? `
            <button type="button" class="oui-chip-btn" data-oui-action="edit-inline" data-comp-id="${compId}">改字</button>
            ` : ''}
        </header>
        <div class="oui-prose" data-prose-view="${compId}">${renderSafeMarkdown(rawProse)}</div>
        <div class="oui-inline-editor" data-prose-editor="${compId}" hidden>
            <textarea class="nsfw-textarea oui-edit-ta" rows="5">${escapeHtml(rawProse)}</textarea>
            <div class="oui-editor-bar">
                <button type="button" class="oui-chip-btn is-primary" data-oui-action="save-inline" data-comp-id="${compId}">保存</button>
                <button type="button" class="oui-chip-btn" data-oui-action="cancel-inline" data-comp-id="${compId}">取消</button>
            </div>
        </div>
    </article>`;
}

function renderBodyPartCard(node, { pinnedSet = new Set(), interactive = true } = {}) {
    const compId = escapeAttr(node.componentId || '');
    const partId = String(node.props?.partId ?? '').trim();
    const partName = escapeHtml(node.props?.partName ?? '身体部位');
    const tease = escapeHtml(String(node.props?.tease ?? '').replace(/\\n/g, ' ').trim());
    const rawProse = String(node.props?.prose ?? '').replace(/\\n/g, '\n');
    const pinned = pinnedSet.has(partId);
    const streaming = Boolean(node.partial);

    return `
    <article class="oui-card oui-part-card ${pinned ? 'is-pinned' : ''} ${streaming ? 'is-streaming' : ''}" data-comp-id="${compId}" data-part-id="${escapeAttr(partId)}">
        <header class="oui-card-head">
            <div class="oui-card-titles">
                <h3 class="oui-card-title">${partName}</h3>
                ${tease ? `<p class="oui-card-tease">${tease}</p>` : ''}
            </div>
            ${interactive ? `
            <button type="button" class="oui-pin-btn ${pinned ? 'is-active' : ''}" data-oui-action="toggle-pin" data-part-id="${escapeAttr(partId)}" data-part-name="${partName}" title="锁定后整篇重写时会保留这一段">
                ${pinned ? '已锁定' : '锁定'}
            </button>` : ''}
        </header>
        <div class="oui-prose" data-prose-view="${compId}">${renderSafeMarkdown(rawProse)}</div>
        <div class="oui-inline-editor" data-prose-editor="${compId}" hidden>
            <textarea class="nsfw-textarea oui-edit-ta" rows="6">${escapeHtml(rawProse)}</textarea>
            <div class="oui-editor-bar">
                <button type="button" class="oui-chip-btn is-primary" data-oui-action="save-inline" data-comp-id="${compId}">保存这段</button>
                <button type="button" class="oui-chip-btn" data-oui-action="cancel-inline" data-comp-id="${compId}">取消</button>
            </div>
        </div>
        ${interactive ? `
        <footer class="oui-card-actions">
            <button type="button" class="oui-chip-btn" data-oui-action="reroll-part" data-part-id="${escapeAttr(partId)}" data-part-name="${partName}" data-tone="reroll">换种写法</button>
            <button type="button" class="oui-chip-btn is-blush" data-oui-action="reroll-part" data-part-id="${escapeAttr(partId)}" data-part-name="${partName}" data-tone="erotic">更色一点</button>
            <button type="button" class="oui-chip-btn" data-oui-action="reroll-part" data-part-id="${escapeAttr(partId)}" data-part-name="${partName}" data-tone="human">更有活人味</button>
            <button type="button" class="oui-chip-btn" data-oui-action="edit-inline" data-comp-id="${compId}">手动改字</button>
        </footer>` : ''}
    </article>`;
}

/**
 * 渲染完整角色第一人称自述画卷
 */
export function renderOpenUiDossierHtml(rootNode, {
    pinnedModules = [],
    isStreaming = false,
    interactive = true,
    effectiveAction = 'rewrite',
} = {}) {
    if (!rootNode || !isElementNode(rootNode)) {
        return `
        <div class="oui-empty">
            <p class="oui-empty-title">挑好角色与想写的部位，随时动笔</p>
            <p class="oui-empty-desc">若原条目不是第一人称 Markdown，会借鉴原文全部设定复写为「我」的鲜活自述；若已是第一人称 Markdown，则会顺着原口气无缝续写所选部位。</p>
        </div>`;
    }

    const props = rootNode.props ?? {};
    const name = escapeHtml(props.name ?? '我');
    const whisper = escapeHtml(String(props.whisper ?? '').replace(/\\n/g, ' ').trim());
    const children = Array.isArray(props.children) ? props.children.filter(isElementNode) : [];
    const pinnedSet = new Set(pinnedModules);

    const bioCards = [];
    const partCards = [];
    for (const child of children) {
        if (child.typeName === 'BioSection') {
            bioCards.push(renderBioSection(child, { interactive }));
        } else if (child.typeName === 'BodyPartCard') {
            partCards.push(renderBodyPartCard(child, { pinnedSet, interactive }));
        }
    }

    const modeBadge = effectiveAction === 'rewrite' ? '全篇第一人称自述复写' : '顺着原文无缝续写';

    return `
    <div class="oui-dossier ${isStreaming ? 'is-streaming' : ''}">
        <header class="oui-dossier-hero">
            <div class="oui-hero-row">
                <h2 class="oui-hero-name">${name}</h2>
                <span class="oui-mode-pill">${isStreaming ? '正在落笔…' : modeBadge}</span>
            </div>
            ${whisper ? `<blockquote class="oui-hero-whisper">「${whisper.replace(/^[「“"]|[」”"]$/g, '')}」</blockquote>` : ''}
        </header>

        ${bioCards.length > 0 ? `
        <section class="oui-section-group">
            <div class="oui-group-divider"><span>平日里的我（借鉴原文复写）</span></div>
            <div class="oui-card-stack">${bioCards.join('')}</div>
        </section>` : ''}

        ${partCards.length > 0 ? `
        <section class="oui-section-group">
            <div class="oui-group-divider"><span>关起门后的身体与情事（可逐段调整）</span></div>
            <div class="oui-card-stack">${partCards.join('')}</div>
        </section>` : ''}

        ${bioCards.length === 0 && partCards.length === 0 ? `
        <div class="oui-muted" style="padding:18px 4px">正在倾听她的声音……</div>` : ''}
    </div>`;
}
