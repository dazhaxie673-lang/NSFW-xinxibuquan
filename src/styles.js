/** a24.css 的自动同步内联副本：宿主有时会静默丢掉扩展样式表，运行时注入 <style> 兜底。 */
export const PANEL_CSS = `/* ═══════════════════════════════════════════════════════════════════════════
   A24 ARCHIVAL DARKROOM × OPENUI STUDIO
   黑场暗房 / 暖白手稿双主题 · 容器查询自适应 · 原生 Top-Layer <dialog> 剧场工作台
   严格隔离在 #nsfw_gen_panel 与 #nsfw_gen_studio_dialog 作用域内，零宿主污染。
   ═══════════════════════════════════════════════════════════════════════════ */

@property --oui-fade-start {
    syntax: "<length>";
    inherits: false;
    initial-value: 0px;
}

@property --oui-fade-end {
    syntax: "<length>";
    inherits: false;
    initial-value: 0px;
}

#nsfw_gen_panel,
#nsfw_gen_studio_dialog {
    --a24-house: #0B0B0A;
    --a24-elev1: #131311;
    --a24-elev2: #1A1917;
    --a24-elev3: #22211E;
    --a24-screen: #F3F0E8;
    --a24-i2: #9E9B93;
    --a24-i3: #62605A;
    --a24-rule: #282724;
    --a24-rule-strong: #3C3A35;
    --a24-accent: #D4654C;
    --a24-accent-soft: rgba(212, 101, 76, 0.14);
    --a24-amber: #D6A142;
    --a24-amber-soft: rgba(214, 161, 66, 0.14);
    --a24-sage: #7DA87B;
    --a24-sage-soft: rgba(125, 168, 123, 0.15);
    --a24-danger: #E06B5A;
    --a24-focus: #F3F0E8;
    --a24-mono: ui-monospace, "SF Mono", "JetBrains Mono", "Cascadia Mono", "Courier New", monospace;
    --a24-sans: "Inter", "Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
    --a24-serif: "Source Han Serif SC", "Noto Serif SC", "Songti SC", Georgia, serif;

    font-family: var(--a24-sans);
    color: var(--a24-screen);
    line-height: 1.55;
    color-scheme: dark;
}

/* ── 暖白羊皮手稿纸主题 (Manuscript Light) ───────────────── */
#nsfw_gen_panel[data-theme='manuscript'],
#nsfw_gen_studio_dialog[data-theme='manuscript'] {
    --a24-house: #F4F0E6;
    --a24-elev1: #EBE6DA;
    --a24-elev2: #E2DDD0;
    --a24-elev3: #D7D1C2;
    --a24-screen: #171614;
    --a24-i2: #57534C;
    --a24-i3: #878278;
    --a24-rule: #CFC9BA;
    --a24-rule-strong: #B4AE9E;
    --a24-accent: #B84930;
    --a24-accent-soft: rgba(184, 73, 48, 0.11);
    --a24-amber: #9F6E14;
    --a24-amber-soft: rgba(159, 110, 20, 0.12);
    --a24-sage: #3D6E3B;
    --a24-sage-soft: rgba(61, 110, 59, 0.12);
    --a24-danger: #C2412D;
    --a24-focus: #171614;
    color-scheme: light;
}

#nsfw_gen_panel *,
#nsfw_gen_studio_dialog * {
    box-sizing: border-box;
}

/* 胶片微噪点肌理：告别塑料纯平底色 */
#nsfw_gen_panel,
#nsfw_gen_studio_dialog .oui-studio-shell {
    background-color: var(--a24-house);
    background-image: radial-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 0);
    background-size: 24px 24px;
}

#nsfw_gen_panel[data-theme='manuscript'],
#nsfw_gen_studio_dialog[data-theme='manuscript'] .oui-studio-shell {
    background-image: radial-gradient(rgba(23, 22, 20, 0.03) 1px, transparent 0);
}

/* ── 无障碍键盘焦点与自然交互微反馈 ─────────────────────── */
:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) :where(button, select, input, textarea, summary, [tabindex]):focus-visible {
    outline: 2px solid var(--a24-focus);
    outline-offset: 2px;
}

:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) button {
    font-family: inherit;
    transition: background-color 140ms ease-out, color 140ms ease-out, border-color 140ms ease-out, scale 120ms ease-out;
}

@media (prefers-reduced-motion: no-preference) {
    :where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) button:not(:disabled):active {
        scale: 0.98;
    }
}

:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) .mono {
    font-family: var(--a24-mono);
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.04em;
}

/* ═══════════════════════════════════════════════════════════════════════════
   1. 宿主内嵌抽屉面板 (#nsfw_gen_panel) —— 容器查询自适应
   ═══════════════════════════════════════════════════════════════════════════ */

#nsfw_gen_panel {
    container-type: inline-size;
    container-name: nsfw-drawer;
    border: 1px solid var(--a24-rule);
    border-radius: 8px;
    padding: 14px 14px 0;
    margin-bottom: 12px;
    display: block;
    max-height: 82vh;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
}

#nsfw_gen_panel .nsfw-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 10px;
    color: var(--a24-i3);
    text-transform: uppercase;
}

#nsfw_gen_panel .nsfw-top-actions {
    display: flex;
    align-items: center;
    gap: 6px;
}

.nsfw-studio-trigger {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 9px;
    font-size: 10px;
    font-weight: 600;
    color: var(--a24-house);
    background: var(--a24-screen);
    border: 1px solid var(--a24-screen);
    cursor: pointer;
}

.nsfw-studio-trigger:hover {
    background: var(--a24-accent);
    border-color: var(--a24-accent);
    color: #FFF;
}

.nsfw-icon-btn {
    padding: 4px 7px;
    font-size: 10px;
    color: var(--a24-i2);
    background: var(--a24-elev1);
    border: 1px solid var(--a24-rule);
    cursor: pointer;
}

.nsfw-icon-btn:hover {
    color: var(--a24-screen);
    border-color: var(--a24-rule-strong);
}

#nsfw_gen_panel .nsfw-hero-head {
    margin-top: 12px;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 10px;
    flex-wrap: wrap;
}

#nsfw_gen_panel .nsfw-name {
    margin: 0;
    font-size: 26px;
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.12;
    color: var(--a24-screen);
    word-break: break-word;
}

#nsfw_gen_panel .nsfw-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 7px;
}

.oui-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 7px;
    font-size: 10px;
    border: 1px solid var(--a24-rule);
    background: var(--a24-elev1);
    color: var(--a24-i2);
}

.oui-badge[data-tone='accent'] {
    border-color: var(--a24-accent);
    background: var(--a24-accent-soft);
    color: var(--a24-accent);
}

.oui-badge[data-tone='ok'] {
    border-color: var(--a24-sage);
    background: var(--a24-sage-soft);
    color: var(--a24-sage);
}

.oui-badge[data-tone='warn'] {
    border-color: var(--a24-amber);
    background: var(--a24-amber-soft);
    color: var(--a24-amber);
}

/* ── 选书与选角色条目门厅 ─────────────────────── */
.nsfw-door-grid {
    display: grid;
    gap: 7px;
    margin-top: 12px;
    padding-top: 11px;
    border-top: 1px solid var(--a24-rule);
}

.nsfw-door-row {
    display: flex;
    align-items: center;
    gap: 6px;
}

:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) select,
:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) input[type='text'],
:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) input[type='password'],
:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) input[type='number'],
:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) input[type='search'] {
    font: inherit;
    font-size: 12px;
    color: var(--a24-screen);
    background: var(--a24-elev1);
    border: 1px solid var(--a24-rule);
    border-radius: 3px;
    padding: 6px 8px;
    min-width: 0;
}

:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) select:hover,
:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) input:hover {
    border-color: var(--a24-rule-strong);
}

.nsfw-door-row select {
    flex: 1;
}

/* ── 配菜快捷流派胶片条（横向原生滑动） ───────────── */
.oui-preset-strip {
    display: flex;
    gap: 5px;
    overflow-x: auto;
    scroll-snap-type: x proximity;
    padding: 10px 0 4px;
    scrollbar-width: thin;
}

.oui-preset-chip {
    flex: 0 0 auto;
    scroll-snap-align: start;
    padding: 4px 9px;
    font-size: 11px;
    color: var(--a24-i2);
    background: var(--a24-elev1);
    border: 1px solid var(--a24-rule);
    border-radius: 3px;
    cursor: pointer;
    white-space: nowrap;
}

.oui-preset-chip:hover {
    color: var(--a24-screen);
    border-color: var(--a24-rule-strong);
}

.oui-preset-chip.is-smart {
    color: var(--a24-accent);
    border-color: rgba(212, 101, 76, 0.45);
    background: var(--a24-accent-soft);
    font-weight: 600;
}

.oui-preset-chip[aria-pressed='true'] {
    color: var(--a24-house);
    background: var(--a24-screen);
    border-color: var(--a24-screen);
    font-weight: 600;
}

/* ── 现代无障碍 <details> 手风琴（图标紧贴标题左侧） ── */
:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) details.nsfw-setup {
    margin-top: 10px;
    border-top: 1px solid var(--a24-rule);
}

:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) details.nsfw-setup > summary {
    cursor: pointer;
    list-style: none;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 9px 0 4px;
    font-family: var(--a24-mono);
    font-size: 10.5px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--a24-i2);
    user-select: none;
}

:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) details.nsfw-setup > summary::-webkit-details-marker {
    display: none;
}

:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) details.nsfw-setup > summary::before {
    content: "▸";
    display: inline-block;
    font-size: 11px;
    color: var(--a24-i3);
    transition: transform 180ms ease;
}

:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) details.nsfw-setup[open] > summary::before {
    transform: rotate(90deg);
    color: var(--a24-accent);
}

@media (prefers-reduced-motion: no-preference) {
    :where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) details.nsfw-setup::details-content {
        interpolate-size: allow-keywords;
        overflow: clip;
        contain: layout;
        transition: block-size 220ms ease-out, content-visibility 220ms ease-out;
        transition-behavior: allow-discrete;
    }
    :where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) details.nsfw-setup:not([open])::details-content {
        block-size: 0;
    }
}

.nsfw-setup-count {
    margin-left: auto;
    font-size: 10px;
    color: var(--a24-i3);
}

.nsfw-setup-body {
    display: grid;
    gap: 8px;
    padding: 8px 0 6px;
}

.nsfw-setup-body > label {
    display: grid;
    grid-template-columns: 72px 1fr;
    align-items: center;
    gap: 8px;
    font-size: 11.5px;
    color: var(--a24-i2);
}

.nsfw-setup-body > label.wide {
    grid-template-columns: 72px 1fr auto;
}

.nsfw-setup-body > label.nsfw-textarea-row {
    align-items: start;
}

.nsfw-setup-body > label.nsfw-check {
    display: flex;
    grid-template-columns: none;
    align-items: center;
    gap: 8px;
    cursor: pointer;
}

.nsfw-mini {
    font-size: 10px;
    color: var(--a24-i2);
    background: var(--a24-elev1);
    border: 1px solid var(--a24-rule);
    border-radius: 3px;
    padding: 4px 8px;
    cursor: pointer;
    white-space: nowrap;
}

.nsfw-mini:hover:not(:disabled) {
    color: var(--a24-screen);
    border-color: var(--a24-rule-strong);
    background: var(--a24-elev2);
}

.nsfw-mini.is-active,
.nsfw-mini.solid-mini {
    color: var(--a24-house);
    background: var(--a24-screen);
    border-color: var(--a24-screen);
    font-weight: 600;
}

/* ── 模块双列自适应网格 ─────────────────────────── */
.nsfw-field-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 2px 0;
}

.nsfw-mod-groups {
    display: grid;
    gap: 10px;
    max-height: 270px;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding-right: 4px;
}

.nsfw-field-group-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 10px;
    color: var(--a24-i3);
    padding-bottom: 4px;
    border-bottom: 1px solid var(--a24-rule);
    margin-bottom: 4px;
}

.nsfw-field-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 3px 10px;
}

@media (min-width: 520px) {
    #nsfw_gen_studio_dialog .nsfw-field-grid {
        grid-template-columns: 1fr 1fr;
    }
}

@supports (container-type: inline-size) {
    @container nsfw-drawer (min-width: 340px) {
        .nsfw-field-grid {
            grid-template-columns: 1fr 1fr;
        }
    }
}

.nsfw-field-row {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 4px 5px;
    border-radius: 3px;
    font-size: 12px;
    color: var(--a24-i2);
    cursor: pointer;
}

.nsfw-field-row:hover {
    background: var(--a24-elev1);
    color: var(--a24-screen);
}

.nsfw-field-row input[type='checkbox'] {
    accent-color: var(--a24-accent);
    margin: 0;
}

.nsfw-field-row span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

/* ── 文本域 / 原文 / 状态栏 / 黏底操作坞 ─────────── */
.nsfw-sec {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 12px;
    padding-bottom: 5px;
    border-bottom: 1px solid var(--a24-rule);
    font-size: 10px;
    color: var(--a24-i2);
    text-transform: uppercase;
}

.nsfw-prompt {
    width: 100%;
    min-height: 150px;
    margin-top: 6px;
    padding: 10px;
    font-family: var(--a24-sans);
    font-size: 12px;
    line-height: 1.68;
    color: var(--a24-screen);
    background: var(--a24-elev1);
    border: 1px solid var(--a24-rule);
    border-radius: 4px;
    resize: vertical;
}

.nsfw-orig {
    max-height: 210px;
    overflow-y: auto;
    white-space: pre-wrap;
    word-break: break-word;
    font-size: 12px;
    line-height: 1.68;
    color: var(--a24-i2);
    background: var(--a24-elev1);
    border-left: 2px solid var(--a24-rule-strong);
    padding: 8px 10px;
}

.nsfw-status {
    margin-top: 8px;
    font-size: 11.5px;
    line-height: 1.5;
    color: var(--a24-i2);
    min-height: 1.3em;
    word-break: break-word;
}

.nsfw-status[data-tone='error'] { color: var(--a24-danger); }
.nsfw-status[data-tone='warn']  { color: var(--a24-amber); }
.nsfw-status[data-tone='ok']    { color: var(--a24-sage); }
.nsfw-status[data-tone='busy']  { color: var(--a24-accent); }

.nsfw-write-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 10px;
    padding-top: 8px;
    border-top: 1px solid var(--a24-rule);
    font-size: 11px;
    color: var(--a24-i2);
}

.nsfw-write-bar select {
    flex: 1;
}

#nsfw_gen_panel .nsfw-foot {
    display: flex;
    align-items: stretch;
    margin-top: 8px;
    border-top: 1px solid var(--a24-rule);
    position: sticky;
    bottom: 0;
    background: var(--a24-house);
    z-index: 3;
}

#nsfw_gen_panel .nsfw-foot button {
    flex: 1;
    font-size: 11.5px;
    padding: 12px 6px;
    background: transparent;
    color: var(--a24-screen);
    border: none;
    cursor: pointer;
}

#nsfw_gen_panel .nsfw-foot button + button {
    border-left: 1px solid var(--a24-rule);
}

#nsfw_gen_panel .nsfw-foot button.ghost {
    color: var(--a24-i2);
    flex: 0.7;
}

#nsfw_gen_panel .nsfw-foot button.solid {
    background: var(--a24-screen);
    color: var(--a24-house);
    font-weight: 700;
}

#nsfw_gen_panel .nsfw-foot button.nsfw-danger {
    color: #FFF;
    background: var(--a24-danger);
}

#nsfw_gen_panel .nsfw-foot button:disabled {
    opacity: 0.35;
    cursor: not-allowed;
}

/* ═══════════════════════════════════════════════════════════════════════════
   2. 原生 Top-Layer 全屏剧场工作台 (<dialog id="nsfw_gen_studio_dialog">)
      严格遵循 Modern Web Guidance <dialog> 规范：不覆写默认 display，防背景滚动穿透
   ═══════════════════════════════════════════════════════════════════════════ */

#nsfw_gen_studio_dialog {
    padding: 0;
    border: 1px solid var(--a24-rule-strong);
    border-radius: 10px;
    background: var(--a24-house);
    color: var(--a24-screen);
    width: min(1480px, 96vw);
    height: min(920px, 93vh);
    max-width: 96vw;
    max-height: 93vh;
    box-shadow: 0 28px 90px rgba(0, 0, 0, 0.72);
    overflow: hidden;
}

#nsfw_gen_studio_dialog:modal {
    overscroll-behavior: contain;
}

#nsfw_gen_studio_dialog::backdrop {
    background: rgba(5, 5, 4, 0.76);
    backdrop-filter: blur(5px);
    overflow: hidden;
    overscroll-behavior: contain;
}

#nsfw_gen_studio_dialog[open] {
    display: flex;
    flex-direction: column;
}

.oui-studio-shell {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    overflow: hidden;
}

/* ── Studio 顶栏 ─────────────────────────────────── */
.oui-studio-topbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 10px 18px;
    border-bottom: 1px solid var(--a24-rule);
    background: var(--a24-elev1);
    flex-shrink: 0;
}

.oui-studio-brand {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
}

.oui-studio-title {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: -0.01em;
    white-space: nowrap;
}

.oui-studio-sub {
    font-size: 11px;
    color: var(--a24-i2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.oui-studio-top-right {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
}

/* 手机端视图切换栏：桌面端默认隐藏 */
.oui-mobile-pane-bar {
    display: none;
}

.oui-mobile-director-btn {
    display: none;
}

.oui-director-chips {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
}

/* ── Studio 主体双栏分割 ─────────────────────────── */
.oui-studio-body {
    display: grid;
    grid-template-columns: 380px minmax(0, 1fr);
    flex: 1;
    min-height: 0;
    overflow: hidden;
}

@media (max-width: 1120px) and (min-width: 861px) {
    .oui-studio-body {
        grid-template-columns: 320px minmax(0, 1fr);
    }
}

/* ── 左栏：选角、配菜、人称笔触、批量队列 ───────── */
.oui-left-rail {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 16px 18px;
    border-right: 1px solid var(--a24-rule);
    overflow-y: auto;
    overscroll-behavior: contain;
    background: var(--a24-house);
}

.oui-rail-card {
    border: 1px solid var(--a24-rule);
    background: var(--a24-elev1);
    border-radius: 6px;
    padding: 11px 12px;
}

.oui-rail-label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 10px;
    color: var(--a24-i3);
    text-transform: uppercase;
    margin-bottom: 8px;
}

.oui-entry-list {
    max-height: 168px;
    overflow-y: auto;
    overscroll-behavior: contain;
    border: 1px solid var(--a24-rule);
    border-radius: 4px;
    background: var(--a24-house);
    margin-top: 6px;
}

.oui-entry-item {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 6px 8px;
    border-bottom: 1px solid var(--a24-rule);
    font-size: 12px;
    cursor: pointer;
}

.oui-entry-item:last-child {
    border-bottom: none;
}

.oui-entry-item:hover {
    background: var(--a24-elev2);
}

.oui-entry-item.is-selected {
    background: var(--a24-accent-soft);
    border-left: 3px solid var(--a24-accent);
}

.oui-entry-item-main {
    flex: 1;
    min-width: 0;
}

.oui-entry-item-name {
    font-weight: 600;
    color: var(--a24-screen);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.oui-entry-item-meta {
    font-size: 10px;
    color: var(--a24-i3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.oui-seg-group {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
}

.oui-seg-btn {
    padding: 6px 4px;
    font-size: 11px;
    color: var(--a24-i2);
    background: var(--a24-house);
    border: 1px solid var(--a24-rule);
    border-radius: 3px;
    cursor: pointer;
    text-align: center;
}

.oui-seg-btn[aria-pressed='true'] {
    color: var(--a24-house);
    background: var(--a24-screen);
    border-color: var(--a24-screen);
    font-weight: 600;
}

.oui-lens-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 7px;
}

.oui-smart-reason {
    margin-top: 7px;
    padding: 7px 9px;
    font-size: 11px;
    line-height: 1.5;
    color: var(--a24-amber);
    background: var(--a24-amber-soft);
    border-left: 2px solid var(--a24-amber);
    border-radius: 2px;
}

/* ── 右栏主舞台：版本时间轴 + 无障碍多标签画布 + 导演返修坞 ── */
.oui-main-stage {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: var(--a24-house);
}

/* W&B OpenUI 风格版本时间轴条 */
.oui-version-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 16px;
    border-bottom: 1px solid var(--a24-rule);
    background: var(--a24-elev1);
    flex-shrink: 0;
}

.oui-version-track {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
}

.oui-ver-pill {
    flex: 0 0 auto;
    padding: 3px 9px;
    font-size: 10.5px;
    color: var(--a24-i2);
    background: var(--a24-house);
    border: 1px solid var(--a24-rule);
    border-radius: 3px;
    cursor: pointer;
}

.oui-ver-pill[aria-current='true'] {
    color: var(--a24-accent);
    border-color: var(--a24-accent);
    background: var(--a24-accent-soft);
    font-weight: 600;
}

/* ── Modern Web Guidance 标准无障碍 Tablist ────────── */
.oui-tablist {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 0 16px;
    border-bottom: 1px solid var(--a24-rule);
    background: var(--a24-house);
    overflow-x: auto;
    scroll-snap-type: inline proximity;
    scrollbar-width: none;
    flex-shrink: 0;
}

.oui-tablist [role='tab'] {
    position: relative;
    flex: 0 0 auto;
    scroll-snap-align: start;
    padding: 10px 13px;
    font-size: 12px;
    color: var(--a24-i2);
    background: transparent;
    border: none;
    cursor: pointer;
    white-space: nowrap;
}

.oui-tablist [role='tab']:hover {
    color: var(--a24-screen);
}

/* 不改变字重或盒尺寸，采用伪元素底边线确保高对比度模式可见 */
.oui-tablist [role='tab'][aria-selected='true'] {
    color: var(--a24-screen);
}

.oui-tablist [role='tab'][aria-selected='true']::after {
    content: "";
    position: absolute;
    inset: auto 8px 0;
    border-block-end: 2.5px solid var(--a24-accent);
}

/* Tabpanel 容器：同一网格槽位避免 hidden="until-found" 撑开空白 */
.oui-tabpanels {
    display: grid;
    flex: 1;
    min-height: 0;
    overflow: hidden;
}

.oui-tabpanels > [role='tabpanel'] {
    grid-area: 1 / 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    z-index: 1;
}

.oui-tabpanels > [role='tabpanel'][hidden] {
    pointer-events: none;
    overflow: hidden;
    z-index: 0;
}

.oui-tabpanel-inner {
    padding: 14px 18px 24px;
}

/* ═══════════════════════════════════════════════════════════════════════════
   3. OPENUI GENERATIVE DOSSIER 交互卡片画布样式
   ═══════════════════════════════════════════════════════════════════════════ */

.oui-empty-state {
    padding: 46px 24px;
    text-align: center;
    border: 1px dashed var(--a24-rule-strong);
    border-radius: 8px;
    background: var(--a24-elev1);
}

.oui-empty-kicker {
    font-size: 10px;
    color: var(--a24-accent);
    letter-spacing: 0.14em;
}

.oui-empty-title {
    margin: 8px 0 6px;
    font-size: 18px;
    font-weight: 700;
}

.oui-empty-sub {
    margin: 0 auto;
    max-width: 500px;
    font-size: 12.5px;
    color: var(--a24-i2);
    line-height: 1.65;
}

.oui-dossier {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.oui-hero {
    padding: 16px 18px;
    border: 1px solid var(--a24-rule);
    border-left: 3px solid var(--a24-accent);
    border-radius: 6px;
    background: var(--a24-elev1);
}

.oui-hero-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 10px;
    color: var(--a24-i3);
}

.oui-archetype-tag {
    padding: 2px 8px;
    border: 1px solid var(--a24-rule-strong);
    color: var(--a24-amber);
    background: var(--a24-amber-soft);
}

.oui-hero-title-row {
    display: flex;
    align-items: baseline;
    gap: 12px;
    margin-top: 6px;
}

.oui-hero-name {
    margin: 0;
    font-size: 28px;
    font-weight: 700;
    letter-spacing: -0.03em;
}

.oui-stream-badge {
    font-size: 10px;
    color: var(--a24-accent);
    padding: 2px 7px;
    border: 1px solid var(--a24-accent);
    background: var(--a24-accent-soft);
}

.oui-hero-epithet {
    margin-top: 4px;
    font-size: 13px;
    color: var(--a24-i2);
}

.oui-hero-confession {
    margin: 10px 0 0;
    padding: 8px 12px;
    font-family: var(--a24-serif);
    font-size: 13.5px;
    font-style: italic;
    color: var(--a24-screen);
    background: var(--a24-house);
    border-left: 2px solid var(--a24-rule-strong);
}

.oui-dossier-stack {
    display: flex;
    flex-direction: column;
    gap: 14px;
}

.oui-block {
    border: 1px solid var(--a24-rule);
    border-radius: 6px;
    background: var(--a24-elev1);
    padding: 13px 15px;
}

.oui-block-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 10px;
    color: var(--a24-i3);
    padding-bottom: 9px;
    margin-bottom: 11px;
    border-bottom: 1px solid var(--a24-rule);
}

/* ── 六维张力 SVG 雷达图 + 进度账本 ─────────────── */
.oui-psych-grid {
    display: grid;
    grid-template-columns: 260px minmax(0, 1fr);
    gap: 16px;
    align-items: center;
}

@media (max-width: 720px) {
    .oui-psych-grid {
        grid-template-columns: 1fr;
    }
}

.oui-radar-svg {
    width: 100%;
    max-width: 260px;
    height: auto;
    display: block;
    margin: 0 auto;
}

.oui-radar-ring {
    fill: none;
    stroke: var(--a24-rule-strong);
    stroke-width: 0.9;
    stroke-dasharray: 2 2;
}

.oui-radar-spoke {
    stroke: var(--a24-rule);
    stroke-width: 0.9;
}

.oui-radar-area {
    fill: rgba(212, 101, 76, 0.24);
    stroke: var(--a24-accent);
    stroke-width: 1.8;
}

.oui-radar-dot {
    fill: var(--a24-screen);
    stroke: var(--a24-accent);
    stroke-width: 1.5;
}

.oui-radar-label {
    fill: var(--a24-i2);
    font-size: 9.5px;
    font-family: var(--a24-sans);
}

.oui-axes-list {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 10px 14px;
}

.oui-axis-top {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    font-weight: 600;
}

.oui-axis-val {
    color: var(--a24-accent);
}

.oui-axis-track {
    height: 4px;
    background: var(--a24-house);
    border-radius: 2px;
    margin: 4px 0;
    overflow: hidden;
}

.oui-axis-fill {
    height: 100%;
    background: var(--a24-accent);
}

.oui-axis-note {
    font-size: 11px;
    color: var(--a24-i2);
    line-height: 1.45;
}

/* ── 敏感带与开关交互图谱 ───────────────────────── */
.oui-zone-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
    gap: 10px;
}

.oui-zone-card {
    border: 1px solid var(--a24-rule);
    border-radius: 5px;
    background: var(--a24-house);
    padding: 11px 12px;
    display: flex;
    flex-direction: column;
    gap: 7px;
}

.oui-zone-card[data-heat-tier='high'] {
    border-top: 2px solid var(--a24-accent);
}

.oui-zone-head {
    display: flex;
    align-items: baseline;
    gap: 7px;
}

.oui-zone-idx {
    font-size: 10px;
    color: var(--a24-i3);
}

.oui-zone-part {
    font-size: 13.5px;
    color: var(--a24-screen);
}

.oui-zone-heat {
    margin-left: auto;
    font-size: 10.5px;
    color: var(--a24-accent);
}

.oui-zone-meter {
    height: 3px;
    background: var(--a24-elev2);
    overflow: hidden;
}

.oui-zone-meter span {
    display: block;
    height: 100%;
    background: var(--a24-accent);
}

.oui-zone-dl {
    margin: 0;
    display: grid;
    gap: 5px;
    font-size: 11.5px;
}

.oui-zone-dl > div {
    display: grid;
    grid-template-columns: 36px 1fr;
    gap: 6px;
}

.oui-zone-dl dt {
    font-size: 10px;
    color: var(--a24-i3);
}

.oui-zone-dl dd {
    margin: 0;
    color: var(--a24-i2);
    line-height: 1.5;
}

.oui-zone-actions {
    margin-top: auto;
    padding-top: 4px;
}

/* ── 心理防线崩塌三阶梯 ─────────────────────────── */
.oui-stage-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 10px;
}

.oui-stage-card {
    border: 1px solid var(--a24-rule);
    border-radius: 5px;
    background: var(--a24-house);
    padding: 11px 12px;
}

.oui-stage-num {
    font-size: 9.5px;
    color: var(--a24-amber);
}

.oui-stage-title {
    font-size: 13.5px;
    font-weight: 700;
    margin: 3px 0 7px;
}

.oui-stage-row {
    margin: 4px 0;
    font-size: 11.5px;
    color: var(--a24-i2);
    line-height: 1.55;
}

.oui-stage-row .mono {
    display: inline-block;
    font-size: 9.5px;
    color: var(--a24-i3);
    margin-right: 6px;
    padding: 1px 4px;
    border: 1px solid var(--a24-rule);
}

.oui-stage-quote {
    margin: 8px 0 0;
    padding: 6px 9px;
    font-family: var(--a24-serif);
    font-size: 12px;
    color: var(--a24-screen);
    background: var(--a24-elev1);
    border-left: 2px solid var(--a24-amber);
}

/* ── 模块正文卡片 + 单块重骰/锁定/调温工具条 ────── */
.oui-prose-card {
    border: 1px solid var(--a24-rule);
    border-radius: 6px;
    background: var(--a24-elev1);
    padding: 13px 15px;
}

.oui-prose-card.is-pinned {
    border-color: var(--a24-amber);
}

.oui-prose-card.is-streaming {
    border-color: var(--a24-accent);
}

.oui-prose-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--a24-rule);
}

.oui-prose-title-wrap {
    display: flex;
    align-items: center;
    gap: 8px;
}

.oui-mod-prefix,
.oui-sec-tag {
    font-size: 10.5px;
    padding: 2px 6px;
    background: var(--a24-accent-soft);
    color: var(--a24-accent);
    border: 1px solid rgba(212, 101, 76, 0.35);
}

.oui-prose-title {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
}

.oui-mod-len {
    font-size: 10px;
    color: var(--a24-i3);
}

.oui-card-tools {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    opacity: 0.72;
    transition: opacity 140ms ease;
}

.oui-prose-card:hover .oui-card-tools,
.oui-prose-card:focus-within .oui-card-tools {
    opacity: 1;
}

@media (hover: none) {
    .oui-card-tools { opacity: 1; }
}

.oui-trigger-pill {
    margin-top: 8px;
    font-size: 11px;
    color: var(--a24-i2);
    background: var(--a24-house);
    padding: 4px 8px;
    border-radius: 3px;
}

.oui-trigger-pill .mono {
    color: var(--a24-amber);
    font-size: 9.5px;
    margin-right: 5px;
}

.oui-prose-body {
    margin-top: 10px;
    font-size: 13.5px;
    line-height: 1.82;
    color: var(--a24-screen);
}

.oui-prose-body p {
    margin: 0 0 10px;
}

.oui-prose-body p:last-child {
    margin-bottom: 0;
}

/* ── 触发状态机表格（带容器查询窄屏卡片化变形） ─────── */
.oui-table-wrap {
    overflow-x: auto;
    container-type: inline-size;
}

.oui-matrix-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
    --label-body: "生理破绽";
    --label-mind: "心理与口癖";
}

.oui-matrix-table th,
.oui-matrix-table td {
    text-align: left;
    padding: 8px 10px;
    border-bottom: 1px solid var(--a24-rule);
    vertical-align: top;
    line-height: 1.55;
}

.oui-matrix-table thead th {
    font-family: var(--a24-mono);
    font-size: 10px;
    color: var(--a24-i3);
    text-transform: uppercase;
    background: var(--a24-house);
}

.oui-matrix-table tbody th[scope='row'] {
    font-weight: 600;
    color: var(--a24-screen);
    font-family: var(--a24-sans);
    font-size: 12px;
    text-transform: none;
    background: transparent;
}

.oui-td-act {
    white-space: nowrap;
    width: 1%;
}

@container (max-width: 560px) {
    .oui-matrix-table,
    .oui-matrix-table tbody,
    .oui-matrix-table tr,
    .oui-matrix-table th,
    .oui-matrix-table td {
        display: block;
        width: 100%;
    }
    .oui-matrix-table thead {
        display: none;
    }
    .oui-matrix-table tbody tr {
        border: 1px solid var(--a24-rule);
        border-radius: 5px;
        background: var(--a24-house);
        margin-bottom: 9px;
        padding: 9px 11px;
    }
    .oui-matrix-table tbody tr:last-child {
        margin-bottom: 0;
    }
    .oui-matrix-table tbody th[scope='row'],
    .oui-matrix-table tbody td {
        padding: 4px 0;
        border-bottom: none;
    }
    .oui-matrix-table tbody th[scope='row'] {
        color: var(--a24-accent);
        padding-bottom: 6px;
        margin-bottom: 4px;
        border-bottom: 1px solid var(--a24-rule);
    }
    .oui-matrix-table tbody td:nth-child(2)::before {
        content: var(--label-body) " · ";
        font-family: var(--a24-mono);
        font-size: 10px;
        color: var(--a24-i3);
    }
    .oui-matrix-table tbody td:nth-child(3)::before {
        content: var(--label-mind) " · ";
        font-family: var(--a24-mono);
        font-size: 10px;
        color: var(--a24-i3);
    }
    .oui-matrix-table .oui-td-act {
        padding-top: 7px;
        text-align: right;
    }
}

/* ── 合体预览 & 单独角色世界书拆分结构预览 ───────── */
.oui-merged-preview {
    display: grid;
    gap: 16px;
}

.oui-base-preview-card {
    border: 1px solid var(--a24-rule);
    border-radius: 6px;
    padding: 13px 15px;
    background: var(--a24-elev1);
}

.oui-cont-preview-card {
    border: 1px solid var(--a24-accent);
    border-radius: 6px;
    padding: 14px 16px;
    background: var(--a24-elev1);
}

.oui-book-blueprint {
    border: 1px solid var(--a24-rule-strong);
    border-radius: 6px;
    padding: 14px 16px;
    background: var(--a24-elev1);
}

.oui-blueprint-list {
    display: grid;
    gap: 8px;
    margin-top: 10px;
}

.oui-blueprint-entry {
    padding: 9px 11px;
    border: 1px solid var(--a24-rule);
    border-radius: 4px;
    background: var(--a24-house);
    font-size: 12px;
}

/* ── Diff 对比器样式 ───────────────────────────── */
.oui-diff-preserved {
    margin-bottom: 12px;
    padding: 10px 12px;
    border: 1px solid var(--a24-sage);
    background: var(--a24-sage-soft);
    border-radius: 5px;
}

.oui-diff-preserved-head {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 4px;
    font-size: 10.5px;
    color: var(--a24-sage);
    font-weight: 600;
}

.oui-diff-preserved-preview {
    margin-top: 5px;
    font-size: 11.5px;
    color: var(--a24-i2);
    line-height: 1.5;
}

.oui-diff-box {
    border: 1px solid var(--a24-rule);
    border-radius: 5px;
    background: var(--a24-elev1);
    font-size: 12.5px;
    line-height: 1.72;
    overflow: hidden;
}

.oui-diff-line {
    display: grid;
    grid-template-columns: 24px 1fr;
    padding: 3px 10px;
    border-bottom: 1px solid rgba(128, 128, 120, 0.08);
}

.oui-diff-sign {
    color: var(--a24-i3);
    user-select: none;
}

.oui-pre-wrap {
    white-space: pre-wrap;
    word-break: break-word;
}

.oui-diff-line.is-add {
    background: rgba(125, 168, 123, 0.13);
}
.oui-diff-line.is-add .oui-diff-sign { color: var(--a24-sage); }

.oui-diff-line.is-del {
    background: rgba(224, 107, 90, 0.13);
    color: var(--a24-i2);
}
.oui-diff-line.is-del .oui-diff-sign { color: var(--a24-danger); }

.oui-diff-line.is-mod {
    background: rgba(214, 161, 66, 0.09);
}

.oui-w-add {
    background: rgba(125, 168, 123, 0.32);
    text-decoration: none;
    padding: 0 2px;
    border-radius: 2px;
}

.oui-w-del {
    background: rgba(224, 107, 90, 0.3);
    text-decoration: line-through;
    padding: 0 2px;
    border-radius: 2px;
}

/* ── 品控体检报告与试戏沙盒 ─────────────────────── */
.oui-audit-score-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    padding: 14px 16px;
    border: 1px solid var(--a24-rule);
    border-radius: 6px;
    background: var(--a24-elev1);
    margin-bottom: 12px;
}

.oui-audit-big {
    font-size: 28px;
    font-weight: 700;
    color: var(--a24-screen);
}

.oui-audit-list {
    display: grid;
    gap: 8px;
}

.oui-audit-item {
    padding: 10px 12px;
    border-radius: 5px;
    border: 1px solid var(--a24-rule);
    background: var(--a24-elev1);
}

.oui-audit-item[data-tone='ok']    { border-left: 3px solid var(--a24-sage); }
.oui-audit-item[data-tone='warn']  { border-left: 3px solid var(--a24-amber); }
.oui-audit-item[data-tone='error'] { border-left: 3px solid var(--a24-danger); }

.oui-sim-stage {
    border: 1px solid var(--a24-rule);
    border-radius: 6px;
    padding: 15px;
    background: var(--a24-elev1);
    min-height: 150px;
    white-space: pre-wrap;
    font-size: 13.5px;
    line-height: 1.85;
}

/* ── Studio 底部：导演对话返修栏 + 写入落盘操作坞 ── */
.oui-studio-dock {
    border-top: 1px solid var(--a24-rule);
    background: var(--a24-elev1);
    padding: 8px 16px 9px;
    display: grid;
    gap: 6px;
    flex-shrink: 0;
}

.oui-director-row {
    display: flex;
    gap: 8px;
    align-items: center;
}

.oui-director-row input {
    flex: 1;
    padding: 8px 11px;
    background: var(--a24-house);
}

.oui-commit-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
}

.oui-commit-left {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 11.5px;
    color: var(--a24-i2);
}

.oui-commit-right {
    display: flex;
    align-items: center;
    gap: 8px;
}

.oui-btn-primary {
    padding: 8px 18px;
    font-size: 12px;
    font-weight: 700;
    color: var(--a24-house);
    background: var(--a24-screen);
    border: 1px solid var(--a24-screen);
    border-radius: 4px;
    cursor: pointer;
}

.oui-btn-primary:hover:not(:disabled) {
    background: var(--a24-accent);
    border-color: var(--a24-accent);
    color: #FFF;
}

.oui-btn-accent {
    padding: 8px 16px;
    font-size: 12px;
    font-weight: 700;
    color: #FFF;
    background: var(--a24-accent);
    border: 1px solid var(--a24-accent);
    border-radius: 4px;
    cursor: pointer;
}

.oui-btn-accent:disabled,
.oui-btn-primary:disabled {
    opacity: 0.35;
    cursor: not-allowed;
}

.oui-muted {
    color: var(--a24-i3);
}

/* ═══════════════════════════════════════════════════════════════════════════
   4. 手机端与触控设备深度适配 (Form-Factor & Mobile Touch Ergonomics)
      - 触屏热区放大 (WCAG >= 40-44px) & touch-action: manipulation 免 300ms 延迟
      - 防 iOS Safari 聚焦输入框自动放大 (16px 字号)
      - 全屏 Studio 沉浸式 100dvh 边缘贴合 + 刘海/底部手势安全区避让
      - 「选角与配菜 ↔ 档案与精修画布」双视图一键切换 + 折叠式导演返修抽屉
   ═══════════════════════════════════════════════════════════════════════════ */

:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) :where(h1, h2, h3) {
    text-wrap: balance;
}

:where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) :where(button, select, input, textarea, summary, label) {
    touch-action: manipulation;
}

/* 触屏设备热区放大 */
@media (pointer: coarse) {
    :where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) :where(
        button:not(.nsfw-mini),
        select,
        input:not([type='checkbox'], [type='radio'], [type='range']),
        details.nsfw-setup > summary
    ) {
        min-block-size: 42px;
    }

    :where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) .nsfw-mini,
    :where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) .oui-preset-chip,
    :where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) .oui-seg-btn {
        min-block-size: 36px;
        padding-inline: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
    }

    :where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) .nsfw-field-row {
        min-block-size: 38px;
        padding: 6px 6px;
    }

    :where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) input[type='checkbox'] {
        inline-size: 18px;
        block-size: 18px;
        flex-shrink: 0;
    }
}

/* 窄容器下的内嵌抽屉表单自适应防挤压 */
@supports (container-type: inline-size) {
    @container nsfw-drawer (max-width: 380px) {
        #nsfw_gen_panel .nsfw-top {
            flex-wrap: wrap;
            row-gap: 6px;
        }
        #nsfw_gen_panel .nsfw-name {
            font-size: 22px;
        }
        #nsfw_gen_panel .nsfw-setup-body > label,
        #nsfw_gen_panel .nsfw-setup-body > label.wide {
            grid-template-columns: 1fr;
            gap: 5px;
        }
        #nsfw_gen_panel .nsfw-field-grid {
            grid-template-columns: 1fr 1fr;
        }
    }
}

/* ── 手机与平板竖屏全屏剧场工作台 (<= 860px) ─────────── */
@media (max-width: 860px) {
    #nsfw_gen_studio_dialog {
        width: 100vw;
        width: 100dvw;
        max-width: 100vw;
        height: 100vh;
        height: 100dvh;
        max-height: 100dvh;
        margin: 0;
        border: none;
        border-radius: 0;
    }

    .oui-hide-xs {
        display: none !important;
    }

    .oui-studio-topbar {
        padding: max(8px, env(safe-area-inset-top, 0px)) max(12px, env(safe-area-inset-right, 0px)) 8px max(12px, env(safe-area-inset-left, 0px));
        gap: 8px;
    }

    .oui-studio-brand {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
    }

    .oui-studio-title {
        font-size: 12px;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .oui-studio-sub {
        font-size: 10.5px;
        max-width: 100%;
    }

    @media (max-width: 480px) {
        #oui_telemetry_audit {
            display: none;
        }
    }

    /* 手机端顶部分栏切换器 */
    .oui-mobile-pane-bar {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        padding: 6px 12px;
        background: var(--a24-house);
        border-bottom: 1px solid var(--a24-rule);
        flex-shrink: 0;
    }

    .oui-mobile-pane-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-block-size: 38px;
        padding: 6px 10px;
        font-size: 11.5px;
        color: var(--a24-i2);
        background: var(--a24-elev1);
        border: 1px solid var(--a24-rule);
        border-radius: 4px;
        cursor: pointer;
    }

    .oui-mobile-pane-btn[aria-pressed='true'] {
        color: var(--a24-house);
        background: var(--a24-screen);
        border-color: var(--a24-screen);
        font-weight: 700;
    }

    .oui-mobile-dot {
        inline-size: 7px;
        block-size: 7px;
        border-radius: 50%;
        background: var(--a24-accent);
        flex-shrink: 0;
    }

    .oui-studio-body {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-height: 0;
        overflow: hidden;
    }

    /* 视图 A：选角与配菜（保留底部固定生成/落盘坞！） */
    #nsfw_gen_studio_dialog[data-mobile-pane='rail'] .oui-left-rail {
        flex: 1;
        min-height: 0;
        border-right: none;
        padding: 12px 12px 20px;
        overflow-y: auto;
    }

    #nsfw_gen_studio_dialog[data-mobile-pane='rail'] .oui-main-stage {
        flex: 0 0 auto;
    }

    #nsfw_gen_studio_dialog[data-mobile-pane='rail'] .oui-main-stage > :not(.oui-studio-dock) {
        display: none !important;
    }

    /* 视图 B：档案与精修画布 */
    #nsfw_gen_studio_dialog[data-mobile-pane='stage'] .oui-left-rail {
        display: none !important;
    }

    #nsfw_gen_studio_dialog[data-mobile-pane='stage'] .oui-main-stage {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
    }

    .oui-version-bar {
        padding: 6px 12px;
        gap: 6px;
    }

    #oui_backup_select {
        max-width: 132px !important;
    }

    .oui-tablist {
        padding: 0 10px;
    }

    .oui-tablist [role='tab'] {
        padding: 10px 11px;
        font-size: 12px;
    }

    .oui-tabpanel-inner {
        padding: 12px 12px 22px;
    }

    /* 折叠式导演返修栏：手机端按需展开，不挤占画布阅读面积 */
    .oui-mobile-director-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
    }

    .oui-mobile-director-btn[aria-expanded='true'] {
        color: var(--a24-house);
        background: var(--a24-screen);
        border-color: var(--a24-screen);
        font-weight: 600;
    }

    .oui-director-row[data-mobile-open='false'] {
        display: none;
    }

    .oui-director-row[data-mobile-open='true'] {
        display: grid;
        grid-template-columns: 1fr;
        gap: 6px;
        padding-bottom: 4px;
        border-bottom: 1px solid var(--a24-rule);
    }

    .oui-director-chips {
        display: flex;
        gap: 6px;
        overflow-x: auto;
    }

    .oui-director-chips #oui_director_send {
        margin-left: auto;
    }

    .oui-studio-dock {
        padding: 8px max(12px, env(safe-area-inset-right, 0px)) max(10px, env(safe-area-inset-bottom, 0px)) max(12px, env(safe-area-inset-left, 0px));
        gap: 7px;
    }

    .oui-commit-row {
        display: grid;
        grid-template-columns: 1fr;
        gap: 7px;
    }

    .oui-commit-left {
        display: flex;
        align-items: center;
        gap: 6px;
        width: 100%;
    }

    .oui-commit-left select {
        flex: 1;
        min-width: 0;
    }

    .oui-commit-left .nsfw-status {
        flex-basis: 100%;
        font-size: 11px;
    }

    .oui-commit-right {
        display: grid;
        grid-template-columns: 1fr 1.15fr;
        gap: 8px;
        width: 100%;
    }

    .oui-commit-right button {
        min-block-size: 44px;
        font-size: 13px;
        width: 100%;
    }
}

/* ── 小屏手机专项排版 (<= 640px) ───────────────────── */
@media (max-width: 640px) {
    /* 阻止 iOS Safari 点击输入框时强制放大整个视口 */
    :where(#nsfw_gen_panel, #nsfw_gen_studio_dialog) :where(
        select,
        input[type='text'],
        input[type='password'],
        input[type='number'],
        input[type='search'],
        textarea
    ) {
        font-size: 16px;
    }

    #nsfw_gen_panel {
        padding: 12px 11px 0;
        max-height: 85dvh;
    }

    #nsfw_gen_panel .nsfw-foot {
        padding-bottom: env(safe-area-inset-bottom, 0px);
    }

    #nsfw_gen_panel .nsfw-foot button {
        min-block-size: 46px;
        font-size: 12.5px;
    }

    .oui-hero {
        padding: 12px 13px;
    }

    .oui-hero-top {
        flex-wrap: wrap;
        gap: 5px;
    }

    .oui-hero-name {
        font-size: 22px;
    }

    .oui-prose-card,
    .oui-block {
        padding: 11px 12px;
    }

    .oui-prose-head {
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
    }

    .oui-card-tools {
        opacity: 1;
        width: 100%;
        overflow-x: auto;
        flex-wrap: nowrap;
        padding-bottom: 2px;
        scrollbar-width: none;
    }

    .oui-card-tools .nsfw-mini {
        flex: 0 0 auto;
        min-block-size: 34px;
        padding: 5px 10px;
    }

    .oui-zone-grid,
    .oui-stage-grid,
    .oui-axes-list {
        grid-template-columns: 1fr;
    }

    .oui-setup-stack .nsfw-setup-body > label,
    #nsfw_gen_studio_dialog .nsfw-setup-body > label,
    #nsfw_gen_studio_dialog .nsfw-setup-body > label.wide {
        grid-template-columns: 1fr;
        gap: 5px;
    }

    .oui-audit-score-bar {
        padding: 11px 12px;
    }
}

`;
