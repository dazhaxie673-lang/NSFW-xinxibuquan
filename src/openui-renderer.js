/**
 * 角色第一人称私密自述分卡渲染器 (v2.2)：
 * - 去掉小条目的「向下拉继续看」标签与嵌套滚动条，阅读一气呵成；
 * - 去掉多余的「更色一点 / 更有活人味」可选按钮（默认第一遍生成就必须满格色气 + 满格活人感 + 鲜明个人自评特点），只保留精简的「重写 / 改字 / 锁定」。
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

/** 根据标题/名字长度返回自适应字号档位，确保长名字自动缩小字号并换行收在框内 */
export function getNameLengthTier(text) {
    const len = Array.from(String(text ?? '').trim()).length;
    if (len <= 6) return 'short';
    if (len <= 12) return 'mid';
    if (len <= 20) return 'long';
    return 'xlong';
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
    const rawHeading = String(node.props?.heading ?? '我的自述');
    const heading = escapeHtml(rawHeading);
    const tier = getNameLengthTier(rawHeading);
    const rawProse = String(node.props?.prose ?? '').replace(/\\n/g, '\n');
    const streaming = Boolean(node.partial);

    return `
    <article class="oui-card oui-bio-card ${streaming ? 'is-streaming' : ''}" data-comp-id="${compId}">
        <header class="oui-card-head">
            <div class="oui-card-titles">
                <span class="oui-card-kicker">日常自述</span>
                <h3 class="oui-card-title" data-name-tier="${tier}">${heading}</h3>
            </div>
            ${interactive ? `
            <div class="oui-head-btns">
                <button type="button" class="oui-pin-btn" data-oui-action="edit-inline" data-comp-id="${compId}">改字</button>
            </div>` : ''}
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
    const rawPartName = String(node.props?.partName ?? '身体部位');
    const partName = escapeHtml(rawPartName);
    const tier = getNameLengthTier(rawPartName);
    const tease = escapeHtml(String(node.props?.tease ?? '').replace(/\\n/g, ' ').trim());
    const rawProse = String(node.props?.prose ?? '').replace(/\\n/g, '\n');
    const pinned = pinnedSet.has(partId);
    const streaming = Boolean(node.partial);

    return `
    <article class="oui-card oui-part-card ${pinned ? 'is-pinned' : ''} ${streaming ? 'is-streaming' : ''}" data-comp-id="${compId}" data-part-id="${escapeAttr(partId)}">
        <header class="oui-card-head">
            <div class="oui-card-titles">
                <h3 class="oui-card-title" data-name-tier="${tier}">${partName}</h3>
                ${tease ? `<p class="oui-card-tease">${tease}</p>` : ''}
            </div>
            ${interactive ? `
            <div class="oui-head-btns">
                <button type="button" class="oui-pin-btn" data-oui-action="reroll-part" data-part-id="${escapeAttr(partId)}" data-part-name="${partName}" title="换个切入点重新写这一处">重写</button>
                <button type="button" class="oui-pin-btn" data-oui-action="edit-inline" data-comp-id="${compId}">改字</button>
                <button type="button" class="oui-pin-btn ${pinned ? 'is-active' : ''}" data-oui-action="toggle-pin" data-part-id="${escapeAttr(partId)}" data-part-name="${partName}" title="锁定后整篇重写时会保留这一段">
                    ${pinned ? '已锁' : '锁定'}
                </button>
            </div>` : ''}
        </header>
        <div class="oui-prose" data-prose-view="${compId}">${renderSafeMarkdown(rawProse)}</div>
        <div class="oui-inline-editor" data-prose-editor="${compId}" hidden>
            <textarea class="nsfw-textarea oui-edit-ta" rows="6">${escapeHtml(rawProse)}</textarea>
            <div class="oui-editor-bar">
                <button type="button" class="oui-chip-btn is-primary" data-oui-action="save-inline" data-comp-id="${compId}">保存这段</button>
                <button type="button" class="oui-chip-btn" data-oui-action="cancel-inline" data-comp-id="${compId}">取消</button>
            </div>
        </div>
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
    styleBadge = '',
    hygieneHtml = '',
} = {}) {
    if (!rootNode || !isElementNode(rootNode)) {
        return `
        <div class="oui-empty">
            <p class="oui-empty-title">挑好角色、文风与部位，或扫描全书一键续写</p>
            <p class="oui-empty-desc">默认采用现代自然白话（零古风串味），也可让 AI 按世界观自选或切换 14+ 款精选 AIRP 文风。</p>
        </div>`;
    }

    const props = rootNode.props ?? {};
    const rawName = String(props.name ?? '我');
    const name = escapeHtml(rawName);
    const nameTier = getNameLengthTier(rawName);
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

    const modeBadge = effectiveAction === 'rewrite' ? '全篇自述复写' : '顺着原文续写';

    return `
    <div class="oui-dossier ${isStreaming ? 'is-streaming' : ''}">
        <header class="oui-dossier-hero">
            <div class="oui-hero-row">
                <h2 class="oui-hero-name" data-name-tier="${nameTier}">${name}</h2>
                <div class="oui-hero-badges">
                    ${styleBadge ? `<span class="oui-style-pill">${escapeHtml(styleBadge)}</span>` : ''}
                    <span class="oui-mode-pill">${isStreaming ? '正在落笔…' : modeBadge}</span>
                </div>
            </div>
            ${whisper ? `<blockquote class="oui-hero-whisper">「${whisper.replace(/^[「“"]|[」”"]$/g, '')}」</blockquote>` : ''}
            ${!isStreaming && hygieneHtml ? hygieneHtml : ''}
        </header>

        ${bioCards.length > 0 ? `
        <section class="oui-section-group">
            <div class="oui-group-divider"><span>平日里的我（借鉴原文复写）</span></div>
            <div class="oui-card-stack">${bioCards.join('')}</div>
        </section>` : ''}

        ${partCards.length > 0 ? `
        <section class="oui-section-group">
            <div class="oui-group-divider"><span>关起门后的身体与私密</span></div>
            <div class="oui-card-stack">${partCards.join('')}</div>
        </section>` : ''}

        ${bioCards.length === 0 && partCards.length === 0 ? `
        <div class="oui-muted" style="padding:18px 4px">正在倾听她的声音……</div>` : ''}
    </div>`;
}
