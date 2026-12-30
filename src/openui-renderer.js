/**
 * OpenUI Generative UI 角色私密档案交互渲染器（无框架原生 DOM + SVG 六维雷达 + 敏感带图谱 + 破防三阶梯 + 卡片微调操作台）。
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

/** 安全渲染 Markdown（转义原始 HTML 标签后再经 marked 排版，彻底防止 XSS） */
export function renderSafeMarkdown(mdText) {
    const normalized = String(mdText ?? '')
        .replace(/\\n/g, '\n')
        .trim();
    if (!normalized) return '<p class="oui-muted">（生成中…）</p>';
    const escaped = escapeHtml(normalized);
    return marked.parse(escaped);
}

/** 绘制精密 SVG 六维心理/情欲张力雷达图 */
function renderRadarSvg(axes) {
    const items = axes.slice(0, 6);
    if (items.length < 3) return '';
    const cx = 155;
    const cy = 122;
    const maxR = 68;
    const count = items.length;

    const pointAt = (index, ratio) => {
        const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
        return [
            (cx + Math.cos(angle) * maxR * ratio).toFixed(1),
            (cy + Math.sin(angle) * maxR * ratio).toFixed(1),
        ];
    };

    const rings = [0.33, 0.66, 1].map(r => {
        const pts = items.map((_, idx) => pointAt(idx, r).join(',')).join(' ');
        return `<polygon points="${pts}" class="oui-radar-ring" />`;
    }).join('');

    const spokes = items.map((_, idx) => {
        const [x, y] = pointAt(idx, 1);
        return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" class="oui-radar-spoke" />`;
    }).join('');

    const dataPts = items.map((axis, idx) => {
        const score = Math.max(8, Math.min(100, Number(axis.props?.score) || 50));
        return pointAt(idx, score / 100).join(',');
    }).join(' ');

    const dotsAndLabels = items.map((axis, idx) => {
        const score = Math.max(0, Math.min(100, Math.round(Number(axis.props?.score) || 50)));
        const label = escapeHtml(axis.props?.label || `维度${idx + 1}`);
        const [dx, dy] = pointAt(idx, Math.max(0.08, score / 100));
        const [lx, ly] = pointAt(idx, 1.23);
        const anchor = Number(lx) < cx - 10 ? 'end' : Number(lx) > cx + 10 ? 'start' : 'middle';
        return `
            <circle cx="${dx}" cy="${dy}" r="3.4" class="oui-radar-dot" />
            <text x="${lx}" y="${ly}" text-anchor="${anchor}" dominant-baseline="middle" class="oui-radar-label">${label} ${score}</text>
        `;
    }).join('');

    return `
    <svg class="oui-radar-svg" viewBox="0 0 310 244" role="img" aria-label="角色心理与情欲六维剖面图">
        ${rings}
        ${spokes}
        <polygon points="${dataPts}" class="oui-radar-area" />
        ${dotsAndLabels}
    </svg>`;
}

function renderPsychRadar(node) {
    const axes = Array.isArray(node.props?.axes) ? node.props.axes.filter(isElementNode) : [];
    if (axes.length === 0) return '';

    const bars = axes.map(ax => {
        const label = escapeHtml(ax.props?.label ?? '');
        const score = Math.max(0, Math.min(100, Math.round(Number(ax.props?.score) || 0)));
        const note = escapeHtml(ax.props?.note ?? '');
        return `
        <div class="oui-axis-row">
            <div class="oui-axis-top">
                <span class="oui-axis-name">${label}</span>
                <span class="oui-axis-val mono">${score}</span>
            </div>
            <div class="oui-axis-track"><div class="oui-axis-fill" style="inline-size:${score}%"></div></div>
            ${note ? `<div class="oui-axis-note">${note}</div>` : ''}
        </div>`;
    }).join('');

    return `
    <section class="oui-block oui-psych-card" aria-label="心理与情欲六维张力">
        <div class="oui-block-head mono">
            <span>PSYCH &amp; LIBIDO PROFILE · 六维张力剖面</span>
            <span>OPENUI GEN-VIZ</span>
        </div>
        <div class="oui-psych-grid">
            <div class="oui-radar-wrap">${renderRadarSvg(axes)}</div>
            <div class="oui-axes-list">${bars}</div>
        </div>
    </section>`;
}

function renderBodyAtlas(node) {
    const zones = Array.isArray(node.props?.zones) ? node.props.zones.filter(isElementNode) : [];
    if (zones.length === 0) return '';

    const sorted = [...zones].sort((a, b) => (Number(b.props?.heat) || 0) - (Number(a.props?.heat) || 0));
    const cards = sorted.map((z, idx) => {
        const part = escapeHtml(z.props?.part ?? '未知部位');
        const heat = Math.max(0, Math.min(100, Math.round(Number(z.props?.heat) || 75)));
        const trigger = escapeHtml(z.props?.trigger ?? '');
        const reaction = escapeHtml(z.props?.reaction ?? '');
        const origin = escapeHtml(z.props?.origin ?? '');
        const tier = heat >= 88 ? 'high' : heat >= 70 ? 'mid' : 'low';
        return `
        <article class="oui-zone-card" data-heat-tier="${tier}">
            <div class="oui-zone-head">
                <span class="oui-zone-idx mono">0${idx + 1}</span>
                <strong class="oui-zone-part">${part}</strong>
                <span class="oui-zone-heat mono">${heat}% 敏锐</span>
            </div>
            <div class="oui-zone-meter"><span style="inline-size:${heat}%"></span></div>
            <dl class="oui-zone-dl">
                ${trigger ? `<div><dt class="mono">开关</dt><dd>${trigger}</dd></div>` : ''}
                ${reaction ? `<div><dt class="mono">破绽</dt><dd>${reaction}</dd></div>` : ''}
                ${origin ? `<div><dt class="mono">来历</dt><dd>${origin}</dd></div>` : ''}
            </dl>
            <div class="oui-zone-actions">
                <button type="button" class="nsfw-mini mono" data-oui-action="sim-stimulus" data-stimulus="${escapeAttr(`试探触碰或撩拨她的「${z.props?.part ?? ''}」（${z.props?.trigger ?? ''}）`)}">▶ 试戏触碰此处</button>
            </div>
        </article>`;
    }).join('');

    return `
    <section class="oui-block" aria-label="敏感带与生理开关图谱">
        <div class="oui-block-head mono">
            <span>SENSORY ATLAS · 敏感带与开关地图</span>
            <span>${zones.length} ZONES</span>
        </div>
        <div class="oui-zone-grid">${cards}</div>
    </section>`;
}

function renderDefenseLadder(node) {
    const stages = Array.isArray(node.props?.stages) ? node.props.stages.filter(isElementNode) : [];
    if (stages.length === 0) return '';

    const steps = stages.map((st, idx) => {
        const phase = escapeHtml(st.props?.phase ?? `阶段 ${idx + 1}`);
        const demeanor = escapeHtml(st.props?.demeanor ?? '');
        const giveaway = escapeHtml(st.props?.giveaway ?? '');
        const quote = escapeHtml(st.props?.quote ?? '');
        return `
        <div class="oui-stage-card">
            <div class="oui-stage-num mono">STAGE 0${idx + 1}</div>
            <div class="oui-stage-title">${phase}</div>
            ${demeanor ? `<p class="oui-stage-row"><span class="mono">表象</span>${demeanor}</p>` : ''}
            ${giveaway ? `<p class="oui-stage-row"><span class="mono">破绽</span>${giveaway}</p>` : ''}
            ${quote ? `<blockquote class="oui-stage-quote">「${quote.replace(/^[「“"]|[」”"]$/g, '')}」</blockquote>` : ''}
        </div>`;
    }).join('');

    return `
    <section class="oui-block" aria-label="心理防线崩塌三阶梯">
        <div class="oui-block-head mono">
            <span>DEFENSE BREAKDOWN · 心理破防阶梯</span>
            <span>${stages.length} STAGES</span>
        </div>
        <div class="oui-stage-grid">${steps}</div>
    </section>`;
}

function renderLoreSection(node, { interactive = true } = {}) {
    const compId = escapeAttr(node.componentId || '');
    const heading = escapeHtml(node.props?.heading ?? '自述片段');
    const rawProse = String(node.props?.prose ?? '').replace(/\\n/g, '\n');
    const streaming = Boolean(node.partial);

    return `
    <article class="oui-prose-card ${streaming ? 'is-streaming' : ''}" data-comp-id="${compId}">
        <header class="oui-prose-head">
            <div class="oui-prose-title-wrap">
                <span class="oui-sec-tag mono">SFW LORE</span>
                <h3 class="oui-prose-title">${heading}</h3>
            </div>
            ${interactive ? `
            <div class="oui-card-tools">
                <button type="button" class="nsfw-mini mono" data-oui-action="edit-inline" data-comp-id="${compId}" title="原地手动微调这段文字">✎ 编辑</button>
            </div>` : ''}
        </header>
        <div class="oui-prose-body" data-prose-view="${compId}">${renderSafeMarkdown(rawProse)}</div>
        <div class="oui-inline-editor" data-prose-editor="${compId}" hidden>
            <textarea class="nsfw-prompt oui-edit-ta" rows="5">${escapeHtml(rawProse)}</textarea>
            <div class="nsfw-field-actions">
                <button type="button" class="nsfw-mini mono solid-mini" data-oui-action="save-inline" data-comp-id="${compId}">保存修改</button>
                <button type="button" class="nsfw-mini mono" data-oui-action="cancel-inline" data-comp-id="${compId}">取消</button>
            </div>
        </div>
    </article>`;
}

function renderIntimateModule(node, { pinnedSet = new Set(), interactive = true } = {}) {
    const compId = escapeAttr(node.componentId || '');
    const modId = String(node.props?.moduleId ?? '').trim();
    const prefix = escapeHtml(node.props?.prefix ?? '[私密]');
    const title = escapeHtml(node.props?.title ?? '私密模块');
    const triggerWhen = escapeHtml(node.props?.triggerWhen ?? '');
    const rawProse = String(node.props?.prose ?? '').replace(/\\n/g, '\n');
    const pinned = pinnedSet.has(modId);
    const streaming = Boolean(node.partial);
    const charCount = rawProse.trim().length;

    return `
    <article class="oui-prose-card oui-intimate-card ${pinned ? 'is-pinned' : ''} ${streaming ? 'is-streaming' : ''}" data-comp-id="${compId}" data-module-id="${escapeAttr(modId)}">
        <header class="oui-prose-head">
            <div class="oui-prose-title-wrap">
                <span class="oui-mod-prefix mono">${prefix}</span>
                <h3 class="oui-prose-title">${title}</h3>
                <span class="oui-mod-len mono">${charCount} 字</span>
            </div>
            ${interactive ? `
            <div class="oui-card-tools">
                <button type="button" class="nsfw-mini mono ${pinned ? 'is-active' : ''}" data-oui-action="toggle-pin" data-module-id="${escapeAttr(modId)}" title="锁定后重新生成整篇时会保留此块原文">
                    ${pinned ? '📌 已锁定' : '📌 锁定'}
                </button>
                <button type="button" class="nsfw-mini mono" data-oui-action="reroll-module" data-module-id="${escapeAttr(modId)}" data-tone="reroll" title="只单独重骰这一块，其它模块不动">↻ 重骰</button>
                <button type="button" class="nsfw-mini mono" data-oui-action="reroll-module" data-module-id="${escapeAttr(modId)}" data-tone="intense" title="把这一块改得更浓郁、生理破绽与感官细节更强">🌶 升温</button>
                <button type="button" class="nsfw-mini mono" data-oui-action="reroll-module" data-module-id="${escapeAttr(modId)}" data-tone="restraint" title="把这一块改得更克制嘴硬、冷感与忍耐更强">🧊 克制</button>
                <button type="button" class="nsfw-mini mono" data-oui-action="edit-inline" data-comp-id="${compId}">✎ 编辑</button>
            </div>` : ''}
        </header>
        ${triggerWhen ? `<div class="oui-trigger-pill"><span class="mono">激活情境</span> ${triggerWhen}</div>` : ''}
        <div class="oui-prose-body" data-prose-view="${compId}">${renderSafeMarkdown(rawProse)}</div>
        <div class="oui-inline-editor" data-prose-editor="${compId}" hidden>
            <textarea class="nsfw-prompt oui-edit-ta" rows="6">${escapeHtml(rawProse)}</textarea>
            <div class="nsfw-field-actions">
                <button type="button" class="nsfw-mini mono solid-mini" data-oui-action="save-inline" data-comp-id="${compId}">保存此块</button>
                <button type="button" class="nsfw-mini mono" data-oui-action="cancel-inline" data-comp-id="${compId}">取消</button>
            </div>
        </div>
    </article>`;
}

function renderTriggerMatrix(node) {
    const rules = Array.isArray(node.props?.rules) ? node.props.rules.filter(isElementNode) : [];
    if (rules.length === 0) return '';

    const rows = rules.map(r => {
        const stim = escapeHtml(r.props?.stimulus ?? '');
        const body = escapeHtml(r.props?.bodyResponse ?? '');
        const mind = escapeHtml(r.props?.mindResponse ?? '');
        return `
        <tr>
            <th scope="row">${stim}</th>
            <td>${body}</td>
            <td>${mind}</td>
            <td class="oui-td-act">
                <button type="button" class="nsfw-mini mono" data-oui-action="sim-stimulus" data-stimulus="${escapeAttr(r.props?.stimulus ?? '')}">▶ 试戏</button>
            </td>
        </tr>`;
    }).join('');

    return `
    <section class="oui-block" aria-label="跑团条件触发反应矩阵">
        <div class="oui-block-head mono">
            <span>TRIGGER MATRIX · 刺激 → 生理 → 心理/语癖</span>
            <span>RP STATE MACHINE</span>
        </div>
        <div class="oui-table-wrap" tabindex="0" role="region" aria-label="条件触发反应表">
            <table class="oui-matrix-table">
                <thead>
                    <tr>
                        <th scope="col">当伴侣（触发动作）</th>
                        <th scope="col">生理破绽</th>
                        <th scope="col">心理与口癖</th>
                        <th scope="col">验证</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    </section>`;
}

/**
 * 将整个 OpenUI Dossier AST 渲染为可交互 HTML。
 */
export function renderOpenUiDossierHtml(rootNode, {
    pinnedModules = [],
    isStreaming = false,
    interactive = true,
    eyebrow = 'ARCHIVE FILE // SEAMLESS LORE CONTINUATION',
} = {}) {
    if (!rootNode || !isElementNode(rootNode)) {
        return `
        <div class="oui-empty-state">
            <div class="oui-empty-kicker mono">OPENUI GENERATIVE CONTINUATION</div>
            <p class="oui-empty-title">尚未生成角色续写档案</p>
            <p class="oui-empty-sub">选定左侧世界书中的角色条目并勾选私密模块，点击「✦ 生成续写」即可流式绘制六维张力剖面、敏感带地图、破防阶梯与可单块重骰的续写设定卡片（原条目正文 100% 保留不动）。</p>
        </div>`;
    }

    const props = rootNode.props ?? {};
    const name = escapeHtml(props.name ?? '未命名角色');
    const epithet = escapeHtml(props.epithet ?? '');
    const archetype = escapeHtml(props.archetype ?? '');
    const confession = escapeHtml(String(props.confession ?? '').replace(/\\n/g, ' '));
    const children = Array.isArray(props.children) ? props.children.filter(isElementNode) : [];
    const pinnedSet = new Set(pinnedModules);

    const renderedChildren = children.map(child => {
        switch (child.typeName) {
            case 'PsychRadar':
                return renderPsychRadar(child);
            case 'BodyAtlas':
                return renderBodyAtlas(child);
            case 'DefenseLadder':
                return renderDefenseLadder(child);
            case 'LoreSection':
                return renderLoreSection(child, { interactive });
            case 'IntimateModule':
                return renderIntimateModule(child, { pinnedSet, interactive });
            case 'TriggerMatrix':
                return renderTriggerMatrix(child);
            default:
                return '';
        }
    }).join('');

    return `
    <div class="oui-dossier ${isStreaming ? 'oui-dossier-streaming' : ''}">
        <header class="oui-hero">
            <div class="oui-hero-top mono">
                <span>${escapeHtml(eyebrow)}</span>
                ${archetype ? `<span class="oui-archetype-tag">${archetype}</span>` : ''}
            </div>
            <div class="oui-hero-title-row">
                <h2 class="oui-hero-name">${name}</h2>
                ${isStreaming ? '<span class="oui-stream-badge mono">STREAMING LIVE…</span>' : ''}
            </div>
            ${epithet ? `<div class="oui-hero-epithet">${epithet}</div>` : ''}
            ${confession ? `<blockquote class="oui-hero-confession">「${confession.replace(/^[「“"]|[」”"]$/g, '')}」</blockquote>` : ''}
        </header>
        <div class="oui-dossier-stack">
            ${renderedChildren || '<div class="oui-muted mono" style="padding:16px 0">正在解析流式语句节点…</div>'}
        </div>
    </div>`;
}
