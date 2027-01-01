/**
 * 角色第一人称私密自述 · 信笺/暗房分卡阅读渲染器 (v3.0)：
 * - 支持 `~~嘴硬划掉的漏嘴真心话~~` 微光显影样式 (.oui-crossed-truth)；
 * - 支持四阶「防线失守与破防因果链」(`CollapseStep`) 时间轴卡片渲染与内联手改；
 * - 支持 `BodyPartCard` 顶部的「🔥致命死穴 / ⚡嘴硬破绽 / 🔒羞耻禁区」敏感梯度徽章与自白透镜标识。
 */

import { isElementNode } from './vendor/openui-runtime.js';
import { SENSITIVITY_TIER_INDEX } from './narrative-lenses.js';

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function getNameLengthTier(text) {
    const len = Array.from(String(text ?? '').trim()).length;
    if (len > 30) return 'xlong';
    if (len > 18) return 'long';
    if (len > 11) return 'mid';
    return 'short';
}

function formatInlineRich(escapedText) {
    return escapedText
        .replace(/~~([^~\n]{1,180})~~/g, '<del class="oui-crossed-truth" title="嘴硬划掉的漏嘴真心话">$1</del>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

export function renderSafeMarkdown(raw) {
    const text = String(raw ?? '').replace(/\\n/g, '\n').trim();
    if (!text) return '';

    const paragraphs = text.split(/\n{2,}/);
    return paragraphs.map(block => {
        const trimmed = block.trim();
        if (/^---+$/.test(trimmed)) {
            return '<hr class="oui-md-hr">';
        }
        const headingMatch = trimmed.match(/^(#{1,4})\s+([^\n]+)(?:\n([\s\S]+))?$/);
        if (headingMatch) {
            const titleHtml = formatInlineRich(escapeHtml(headingMatch[2].trim()));
            const rest = headingMatch[3] ? headingMatch[3].trim() : '';
            const restHtml = rest ? `<p>${formatInlineRich(escapeHtml(rest)).replace(/\n/g, '<br>')}</p>` : '';
            return `<h5 class="oui-md-subhead">${titleHtml}</h5>${restHtml}`;
        }
        const escaped = escapeHtml(trimmed);
        const formatted = formatInlineRich(escaped).replace(/\n/g, '<br>');
        return `<p>${formatted}</p>`;
    }).join('');
}

function renderBioSection(node, { interactive }) {
    const props = node.props ?? {};
    const compId = escapeHtml(node.componentId || 'sec');
    const rawHeading = String(props.heading ?? '我的自述');
    const heading = escapeHtml(rawHeading);
    const titleTier = getNameLengthTier(rawHeading);
    const rawProse = String(props.prose ?? '').replace(/\\n/g, '\n');

    return `
    <article class="oui-card oui-bio-card ${node.partial ? 'is-streaming' : ''}" data-comp-id="${compId}">
        <header class="oui-card-head">
            <div class="oui-card-titles">
                <span class="oui-card-kicker">日常自述</span>
                <h4 class="oui-card-title" data-name-tier="${titleTier}">${heading}</h4>
            </div>
            ${interactive ? `
            <div class="oui-head-btns">
                <button type="button" class="oui-pin-btn" data-oui-action="edit-inline" data-comp-id="${compId}">改字</button>
            </div>` : ''}
        </header>
        <div class="oui-prose" data-prose-view="${compId}">
            ${renderSafeMarkdown(rawProse) || '<span class="oui-muted">正在动笔……</span>'}
        </div>
        <div class="oui-inline-editor" data-prose-editor="${compId}" hidden>
            <textarea class="nsfw-textarea" rows="5">${escapeHtml(rawProse)}</textarea>
            <div class="oui-editor-bar">
                <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-btn-compact" data-oui-action="save-inline" data-comp-id="${compId}">保存这段</button>
                <button type="button" class="nsfw-btn nsfw-btn-ghost nsfw-btn-compact" data-oui-action="cancel-inline" data-comp-id="${compId}">取消</button>
            </div>
        </div>
    </article>`;
}

function renderCollapseStep(node, idx, { interactive }) {
    const props = node.props ?? {};
    const compId = escapeHtml(node.componentId || `step_${idx}`);
    const phase = escapeHtml(String(props.phase ?? `第 ${idx + 1} 阶`));
    const trigger = escapeHtml(String(props.trigger ?? '').replace(/\\n/g, ' ').trim());
    const rawReaction = String(props.reaction ?? '').replace(/\\n/g, '\n');

    return `
    <article class="oui-collapse-step ${node.partial ? 'is-streaming' : ''}" data-comp-id="${compId}">
        <div class="oui-step-rail" aria-hidden="true">
            <span class="oui-step-dot">${idx + 1}</span>
            <span class="oui-step-line"></span>
        </div>
        <div class="oui-step-body">
            <header class="oui-step-head">
                <div class="oui-step-titles">
                    <span class="oui-step-phase">${phase}</span>
                    ${trigger ? `<span class="oui-step-trigger">扳机：${trigger}</span>` : ''}
                </div>
                ${interactive ? `
                <button type="button" class="oui-pin-btn" data-oui-action="edit-inline" data-comp-id="${compId}">改字</button>` : ''}
            </header>
            <div class="oui-prose oui-step-prose" data-prose-view="${compId}">
                ${renderSafeMarkdown(rawReaction) || '<span class="oui-muted">正在推演防线溃口……</span>'}
            </div>
            <div class="oui-inline-editor" data-prose-editor="${compId}" hidden>
                <textarea class="nsfw-textarea" rows="3">${escapeHtml(rawReaction)}</textarea>
                <div class="oui-editor-bar">
                    <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-btn-compact" data-oui-action="save-inline" data-comp-id="${compId}">保存</button>
                    <button type="button" class="nsfw-btn nsfw-btn-ghost nsfw-btn-compact" data-oui-action="cancel-inline" data-comp-id="${compId}">取消</button>
                </div>
            </div>
        </div>
    </article>`;
}

function renderBodyPartCard(node, { pinnedSet, zoneRatings = {}, interactive }) {
    const props = node.props ?? {};
    const partId = String(props.partId ?? '');
    const compId = escapeHtml(node.componentId || `part_${partId}`);
    const rawPartName = String(props.partName ?? '身体部位');
    const partName = escapeHtml(rawPartName);
    const titleTier = getNameLengthTier(rawPartName);
    const tease = formatInlineRich(escapeHtml(String(props.tease ?? '').replace(/\\n/g, ' ').trim()));
    const rawProse = String(props.prose ?? '').replace(/\\n/g, '\n');
    const isPinned = pinnedSet.has(partId);
    const tier = zoneRatings?.[partId] || 'normal';
    const tierMeta = tier !== 'normal' ? SENSITIVITY_TIER_INDEX.get(tier) : null;

    return `
    <article class="oui-card oui-part-card ${isPinned ? 'is-pinned' : ''} tier-${escapeHtml(tier)} ${node.partial ? 'is-streaming' : ''}" data-part-id="${escapeHtml(partId)}" data-comp-id="${compId}">
        <header class="oui-card-head">
            <div class="oui-card-titles">
                <div class="oui-card-title-line">
                    <h4 class="oui-card-title" data-name-tier="${titleTier}">${partName}</h4>
                    ${tierMeta ? `<span class="oui-tier-badge tier-${escapeHtml(tier)}">${escapeHtml(tierMeta.label)}</span>` : ''}
                </div>
                ${tease ? `<p class="oui-card-tease">${tease}</p>` : ''}
            </div>
            ${interactive ? `
            <div class="oui-head-btns">
                <button
                    type="button"
                    class="oui-pin-btn ${isPinned ? 'is-active' : ''}"
                    data-oui-action="toggle-pin"
                    data-part-id="${escapeHtml(partId)}"
                    title="${isPinned ? '已锁定：整篇重生成时保留这段' : '锁定这段，重生成时不被覆盖'}"
                >${isPinned ? '已锁' : '锁定'}</button>
            </div>` : ''}
        </header>

        <div class="oui-prose" data-prose-view="${compId}">
            ${renderSafeMarkdown(rawProse) || '<span class="oui-muted">正在倾诉这一处……</span>'}
        </div>

        <div class="oui-inline-editor" data-prose-editor="${compId}" hidden>
            <textarea class="nsfw-textarea" rows="6">${escapeHtml(rawProse)}</textarea>
            <div class="oui-editor-bar">
                <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-btn-compact" data-oui-action="save-inline" data-comp-id="${compId}">保存修改</button>
                <button type="button" class="nsfw-btn nsfw-btn-ghost nsfw-btn-compact" data-oui-action="cancel-inline" data-comp-id="${compId}">取消</button>
            </div>
        </div>

        ${interactive ? `
        <footer class="oui-card-actions">
            <button type="button" class="nsfw-chip-btn" data-oui-action="reroll-part" data-part-id="${escapeHtml(partId)}" data-part-name="${partName}">重写这段</button>
            <button type="button" class="nsfw-chip-btn" data-oui-action="edit-inline" data-comp-id="${compId}">手改字句</button>
        </footer>` : ''}
    </article>`;
}

export function renderOpenUiDossierHtml(rootNode, {
    pinnedModules = [],
    zoneRatings = {},
    isStreaming = false,
    interactive = true,
    effectiveAction = 'rewrite',
    styleBadge = '',
    lensBadge = '',
    hygieneHtml = '',
} = {}) {
    if (!rootNode || !isElementNode(rootNode)) {
        return `
        <div class="oui-empty">
            <p class="oui-empty-title">还没有生成角色自述</p>
            <p class="oui-empty-desc">选好角色、整体文风与身体部位后（也可点「⚡灵魂X光」推演暗癖反差，或切到「私房手账」偷看娱乐日记），点底部按钮即可生成干净准确的第一人称世界书自述。</p>
        </div>`;
    }

    const props = rootNode.props ?? {};
    const rawName = String(props.name ?? '我');
    const name = escapeHtml(rawName);
    const nameTier = getNameLengthTier(rawName);
    const cleanWhisperRaw = String(props.whisper ?? '').replace(/\\n/g, ' ').trim().replace(/^[「“"]|[」”"]$/g, '');
    const whisperHtml = cleanWhisperRaw ? formatInlineRich(escapeHtml(cleanWhisperRaw)) : '';
    const children = Array.isArray(props.children) ? props.children.filter(isElementNode) : [];
    const pinnedSet = new Set(pinnedModules);

    const bioCards = [];
    const collapseCards = [];
    const partCards = [];
    for (const child of children) {
        if (child.typeName === 'BioSection') {
            bioCards.push(renderBioSection(child, { interactive }));
        } else if (child.typeName === 'CollapseStep') {
            collapseCards.push(renderCollapseStep(child, collapseCards.length, { interactive }));
        } else if (child.typeName === 'BodyPartCard') {
            partCards.push(renderBodyPartCard(child, { pinnedSet, zoneRatings, interactive }));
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
                    ${lensBadge && lensBadge !== '私下独白' ? `<span class="oui-lens-pill">${escapeHtml(lensBadge)}</span>` : ''}
                    <span class="oui-mode-pill">${isStreaming ? '正在落笔…' : modeBadge}</span>
                </div>
            </div>
            ${whisperHtml ? `<blockquote class="oui-hero-whisper">「${whisperHtml}」</blockquote>` : ''}
            ${!isStreaming && hygieneHtml ? hygieneHtml : ''}
        </header>

        ${bioCards.length > 0 ? `
        <section class="oui-section-group">
            <div class="oui-group-divider"><span>平日里的我（借鉴原文复写）</span></div>
            <div class="oui-card-stack">${bioCards.join('')}</div>
        </section>` : ''}

        ${collapseCards.length > 0 ? `
        <section class="oui-section-group">
            <div class="oui-group-divider"><span>防线失守与破防因果链（四阶防速通）</span></div>
            <div class="oui-collapse-timeline">${collapseCards.join('')}</div>
        </section>` : ''}

        ${partCards.length > 0 ? `
        <section class="oui-section-group">
            <div class="oui-group-divider"><span>关起门后的身体与私密</span></div>
            <div class="oui-card-stack">${partCards.join('')}</div>
        </section>` : ''}

        ${bioCards.length === 0 && collapseCards.length === 0 && partCards.length === 0 ? `
        <div class="oui-muted" style="padding:18px 4px">正在倾听她的声音……</div>` : ''}
    </div>`;
}
