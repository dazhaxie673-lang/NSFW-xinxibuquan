/** a24.css 的自动同步内联副本：宿主有时会静默丢掉扩展样式表，运行时注入 <style> 兜底。 */
export const PANEL_CSS = `/**
 * 私密自述补全 · 绯夜暗香 / 暖玉信笺 样式表
 * 移动端优先设计：呼吸感留白、触控胶囊部位选择、零工程杂讯、单手顺滑操作。
 */

.nsfw-root,
.nsfw-root[data-nsfw-theme="darkroom"] {
    --nsfw-bg: #140E11;
    --nsfw-bg-elev: #1C1418;
    --nsfw-surface: #23191E;
    --nsfw-surface-hover: #2C1F25;
    --nsfw-border: #38282F;
    --nsfw-border-strong: #9E4F59;
    --nsfw-ink: #F6ECE9;
    --nsfw-ink-soft: #DFCECA;
    --nsfw-muted: #A99197;
    --nsfw-accent: #D4666F;
    --nsfw-accent-hover: #E0757E;
    --nsfw-accent-soft: rgba(212, 102, 111, 0.17);
    --nsfw-accent-glow: rgba(212, 102, 111, 0.28);
    --nsfw-accent-ink: #FFF8F7;
    --nsfw-gold: #DFB892;
    --nsfw-gold-soft: rgba(223, 184, 146, 0.14);
    --nsfw-ok: #7BC49A;
    --nsfw-danger: #E06C75;
    --nsfw-shadow: 0 18px 48px rgba(0, 0, 0, 0.52);
    color-scheme: dark;
}

.nsfw-root[data-nsfw-theme="manuscript"] {
    --nsfw-bg: #FAF5F1;
    --nsfw-bg-elev: #FFFFFF;
    --nsfw-surface: #F3EAE4;
    --nsfw-surface-hover: #EADDD5;
    --nsfw-border: #E3D3CA;
    --nsfw-border-strong: #B94E58;
    --nsfw-ink: #271B1E;
    --nsfw-ink-soft: #463338;
    --nsfw-muted: #826A70;
    --nsfw-accent: #C04B56;
    --nsfw-accent-hover: #AC3E48;
    --nsfw-accent-soft: rgba(192, 75, 86, 0.12);
    --nsfw-accent-glow: rgba(192, 75, 86, 0.22);
    --nsfw-accent-ink: #FFFFFF;
    --nsfw-gold: #8E6036;
    --nsfw-gold-soft: rgba(142, 96, 54, 0.11);
    --nsfw-ok: #2E7D56;
    --nsfw-danger: #C53D49;
    --nsfw-shadow: 0 18px 48px rgba(45, 24, 30, 0.16);
    color-scheme: light;
}

.nsfw-root,
.nsfw-root *,
.nsfw-root *::before,
.nsfw-root *::after {
    box-sizing: border-box;
}

.nsfw-root [hidden] {
    display: none !important;
}

body:has(dialog.nsfw-studio-dialog[open]) {
    overflow: hidden;
}

.nsfw-root {
    font-family: "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
    color: var(--nsfw-ink);
    line-height: 1.55;
    min-width: 0;
    max-width: 100%;
    -webkit-tap-highlight-color: transparent;
}

/* ── 宿主内联扩展抽屉 ───────────────────────── */
#nsfw_gen_panel {
    min-width: 0;
    max-width: 100%;
}

#nsfw_gen_panel .nsfw-drawer-body {
    background: var(--nsfw-bg);
    border: 1px solid var(--nsfw-border);
    border-radius: 14px;
    padding: 12px;
    margin-top: 6px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    max-width: 100%;
    overflow-x: hidden;
}

.nsfw-top-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 2px 2px 4px;
}

.nsfw-top-tagline {
    font-size: 12.5px;
    color: var(--nsfw-muted);
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.nsfw-top-btns {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
}

/* ── 三步卡片 ───────────────────────────────── */
.nsfw-step-card {
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 13px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    max-width: 100%;
}

.nsfw-step-head {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
}

.nsfw-step-num {
    width: 21px;
    height: 21px;
    border-radius: 999px;
    background: var(--nsfw-accent-soft);
    color: var(--nsfw-accent);
    font-size: 12px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.nsfw-step-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--nsfw-ink);
    flex: 1;
    min-width: 0;
}

.nsfw-head-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
}

.nsfw-count-tag {
    font-size: 12px;
    color: var(--nsfw-accent);
    background: var(--nsfw-accent-soft);
    padding: 2px 8px;
    border-radius: 999px;
    font-weight: 500;
}

/* ── 表单与下拉选择 ─────────────────────────── */
.nsfw-select-stack {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
}

.nsfw-field-row {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    max-width: 100%;
}

.nsfw-field-row > .nsfw-field-label {
    width: 44px;
    flex-shrink: 0;
    font-size: 13px;
    color: var(--nsfw-muted);
}

.nsfw-field-row > .nsfw-select {
    flex: 1 1 0%;
    width: 0;
}

.nsfw-field-label {
    font-size: 12.5px;
    color: var(--nsfw-muted);
}

.nsfw-select,
.nsfw-input,
.nsfw-textarea {
    width: 100%;
    max-width: 100%;
    min-width: 0;
    background: var(--nsfw-surface);
    color: var(--nsfw-ink);
    border: 1px solid var(--nsfw-border);
    border-radius: 10px;
    font-family: inherit;
    font-size: 13.5px;
    transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.nsfw-select {
    text-overflow: ellipsis;
}

.nsfw-select,
.nsfw-input {
    min-height: 38px;
    padding: 7px 11px;
}

.nsfw-textarea {
    padding: 9px 11px;
    line-height: 1.62;
    resize: vertical;
}

.nsfw-tendency-ta {
    min-height: 64px;
}

.nsfw-select:focus,
.nsfw-input:focus,
.nsfw-textarea:focus {
    outline: none;
    border-color: var(--nsfw-border-strong);
    box-shadow: 0 0 0 2px var(--nsfw-accent-soft);
}

.nsfw-textarea::placeholder,
.nsfw-input::placeholder {
    color: var(--nsfw-muted);
    opacity: 0.78;
}

.nsfw-mini-select {
    background: var(--nsfw-surface);
    color: var(--nsfw-ink-soft);
    border: 1px solid var(--nsfw-border);
    border-radius: 8px;
    padding: 4px 10px;
    font-family: inherit;
    font-size: 12px;
    min-height: 30px;
    max-width: 220px;
    min-width: 0;
    text-overflow: ellipsis;
}

/* ── 第一人称 MD 智能判定条 ─────────────────── */
.nsfw-format-box {
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    border-radius: 10px;
    padding: 9px 11px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.nsfw-format-main {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-size: 12.5px;
    color: var(--nsfw-ink-soft);
    line-height: 1.5;
}

.nsfw-format-dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    margin-top: 5px;
    flex-shrink: 0;
    background: var(--nsfw-muted);
}

.nsfw-format-dot[data-mode="rewrite"] {
    background: var(--nsfw-accent);
    box-shadow: 0 0 8px var(--nsfw-accent-glow);
}

.nsfw-format-dot[data-mode="continue"] {
    background: var(--nsfw-ok);
}

.nsfw-format-sub {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
}

.nsfw-original-box {
    background: var(--nsfw-bg);
    border: 1px solid var(--nsfw-border);
    border-radius: 9px;
    padding: 9px 11px;
    max-height: 180px;
    overflow-y: auto;
}

.nsfw-original-pre {
    margin: 0;
    white-space: pre-wrap;
    word-break: break-word;
    font-family: inherit;
    font-size: 12.5px;
    line-height: 1.65;
    color: var(--nsfw-ink-soft);
}

/* ── 细腻身体部位胶囊选择器 ─────────────────── */
.nsfw-parts-container {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.nsfw-part-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.nsfw-group-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 2px;
}

.nsfw-group-title {
    font-size: 12px;
    color: var(--nsfw-muted);
    font-weight: 500;
}

.nsfw-pill-wrap {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
}

.nsfw-part-pill {
    appearance: none;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-surface);
    color: var(--nsfw-ink-soft);
    border-radius: 999px;
    padding: 6px 13px;
    min-height: 35px;
    font-family: inherit;
    font-size: 13px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.1s ease;
    user-select: none;
}

.nsfw-part-pill:hover {
    background: var(--nsfw-surface-hover);
}

.nsfw-part-pill:active {
    transform: scale(0.97);
}

.nsfw-pill-dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: var(--nsfw-muted);
    opacity: 0.45;
    transition: background 0.15s ease, opacity 0.15s ease, transform 0.15s ease;
}

.nsfw-part-pill.is-selected {
    background: var(--nsfw-accent-soft);
    border-color: var(--nsfw-border-strong);
    color: var(--nsfw-ink);
    font-weight: 600;
}

.nsfw-part-pill.is-selected .nsfw-pill-dot {
    background: var(--nsfw-accent);
    opacity: 1;
    transform: scale(1.2);
}

.nsfw-custom-part-row {
    margin-top: 2px;
}

/* ── 按钮体系 ───────────────────────────────── */
.nsfw-btn {
    appearance: none;
    border-radius: 11px;
    padding: 10px 16px;
    min-height: 44px;
    font-family: inherit;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    border: 1px solid transparent;
    transition: background 0.16s ease, border-color 0.16s ease, opacity 0.16s ease, transform 0.1s ease;
    white-space: nowrap;
}

.nsfw-btn:active:not(:disabled) {
    transform: scale(0.985);
}

.nsfw-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
}

.nsfw-btn-primary {
    background: var(--nsfw-accent);
    color: var(--nsfw-accent-ink);
    border-color: var(--nsfw-accent);
    box-shadow: 0 6px 18px var(--nsfw-accent-soft);
}

.nsfw-btn-primary:hover:not(:disabled) {
    background: var(--nsfw-accent-hover);
}

.nsfw-btn-ghost {
    background: var(--nsfw-surface);
    color: var(--nsfw-ink);
    border-color: var(--nsfw-border);
}

.nsfw-btn-ghost:hover:not(:disabled) {
    background: var(--nsfw-surface-hover);
}

.nsfw-btn-danger {
    background: rgba(224, 108, 117, 0.16);
    color: var(--nsfw-danger);
    border-color: rgba(224, 108, 117, 0.45);
}

.nsfw-btn-compact {
    min-height: 38px;
    padding: 7px 14px;
    font-size: 13px;
}

.nsfw-chip-btn,
.oui-chip-btn {
    appearance: none;
    background: var(--nsfw-surface);
    color: var(--nsfw-ink-soft);
    border: 1px solid var(--nsfw-border);
    border-radius: 999px;
    padding: 5px 12px;
    min-height: 32px;
    font-family: inherit;
    font-size: 12.5px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    white-space: nowrap;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.nsfw-chip-btn:hover,
.oui-chip-btn:hover {
    background: var(--nsfw-surface-hover);
    color: var(--nsfw-ink);
}

.nsfw-chip-btn.is-blush,
.oui-chip-btn.is-blush {
    background: var(--nsfw-accent-soft);
    border-color: var(--nsfw-border-strong);
    color: var(--nsfw-ink);
    font-weight: 500;
}

.oui-chip-btn.is-primary {
    background: var(--nsfw-accent);
    border-color: var(--nsfw-accent);
    color: var(--nsfw-accent-ink);
}

.nsfw-text-btn {
    appearance: none;
    background: none;
    border: none;
    padding: 4px 6px;
    color: var(--nsfw-muted);
    font-family: inherit;
    font-size: 12px;
    cursor: pointer;
    border-radius: 6px;
    white-space: nowrap;
}

.nsfw-text-btn:hover {
    color: var(--nsfw-accent);
    background: var(--nsfw-accent-soft);
}

.nsfw-close-btn {
    appearance: none;
    width: 34px;
    height: 34px;
    border-radius: 999px;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-surface);
    color: var(--nsfw-ink-soft);
    font-size: 15px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.nsfw-close-btn:hover {
    background: var(--nsfw-surface-hover);
    color: var(--nsfw-ink);
}

.nsfw-generate-row {
    display: flex;
    gap: 8px;
}

.nsfw-generate-btn {
    flex: 1;
    min-width: 0;
}

/* ── 状态提示条 ─────────────────────────────── */
.nsfw-status {
    font-size: 12.5px;
    padding: 8px 12px;
    border-radius: 10px;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    color: var(--nsfw-ink-soft);
    line-height: 1.45;
}

.nsfw-status[data-tone="busy"] {
    border-color: var(--nsfw-border-strong);
    background: var(--nsfw-accent-soft);
    color: var(--nsfw-ink);
}

.nsfw-status[data-tone="ok"] {
    border-color: rgba(123, 196, 154, 0.45);
    color: var(--nsfw-ok);
}

.nsfw-status[data-tone="error"] {
    border-color: rgba(224, 108, 117, 0.55);
    color: var(--nsfw-danger);
}

/* ── 折叠高级设置 ───────────────────────────── */
.nsfw-adv-details {
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 13px;
    overflow: hidden;
}

.nsfw-adv-summary {
    list-style: none;
    cursor: pointer;
    padding: 11px 13px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 13px;
    color: var(--nsfw-ink-soft);
    user-select: none;
}

.nsfw-adv-summary::-webkit-details-marker {
    display: none;
}

.nsfw-adv-hint {
    font-size: 11.5px;
    color: var(--nsfw-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 52%;
}

.nsfw-adv-body {
    padding: 4px 13px 14px;
    border-top: 1px solid var(--nsfw-border);
    display: flex;
    flex-direction: column;
    gap: 11px;
}

.nsfw-stack-field {
    display: flex;
    flex-direction: column;
    gap: 5px;
}

.nsfw-check-line {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--nsfw-ink-soft);
    cursor: pointer;
    padding: 2px 0;
}

.nsfw-check-line input[type="checkbox"] {
    width: 17px;
    height: 17px;
    accent-color: var(--nsfw-accent);
    flex-shrink: 0;
}

.nsfw-inline-row,
.nsfw-profile-bar {
    display: flex;
    align-items: center;
    gap: 6px;
}

.nsfw-inline-row > .nsfw-input,
.nsfw-profile-bar > .nsfw-select {
    flex: 1;
    min-width: 0;
}

.nsfw-two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
}

.nsfw-between-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

.nsfw-help-note {
    font-size: 12px;
    color: var(--nsfw-muted);
    line-height: 1.45;
}

.nsfw-divider {
    height: 1px;
    background: var(--nsfw-border);
    margin: 2px 0;
}

.nsfw-api-fields {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.nsfw-sub-details {
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    border-radius: 10px;
    padding: 8px 10px;
}

.nsfw-sub-details > summary {
    cursor: pointer;
    font-size: 12.5px;
    color: var(--nsfw-ink-soft);
}

.nsfw-sub-body {
    margin-top: 8px;
    display: flex;
    flex-direction: column;
    gap: 6px;
}

/* ── 结果阅读与微调舞台 ─────────────────────── */
.nsfw-result-shell {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-height: 0;
}

.nsfw-inline-result-wrap {
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 13px;
    padding: 11px;
}

.nsfw-view-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
}

.nsfw-seg-tabs {
    display: inline-flex;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    border-radius: 999px;
    padding: 3px;
    gap: 2px;
    max-width: 100%;
    overflow-x: auto;
}

.nsfw-seg-tab {
    appearance: none;
    border: none;
    background: transparent;
    color: var(--nsfw-muted);
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 500;
    padding: 5px 12px;
    min-height: 30px;
    border-radius: 999px;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.15s ease, color 0.15s ease;
}

.nsfw-seg-tab.is-active {
    background: var(--nsfw-bg-elev);
    color: var(--nsfw-ink);
    font-weight: 600;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.22);
}

.nsfw-stage-panels {
    min-height: 0;
    flex: 1;
}

.nsfw-md-box,
.nsfw-sim-box {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.nsfw-md-editor {
    min-height: 340px;
    font-size: 14px;
    line-height: 1.76;
}

.nsfw-sim-presets {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.nsfw-sim-chip {
    appearance: none;
    text-align: left;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    color: var(--nsfw-ink-soft);
    border-radius: 10px;
    padding: 6px 10px;
    font-family: inherit;
    font-size: 12.5px;
    line-height: 1.45;
    cursor: pointer;
}

.nsfw-sim-chip:hover {
    border-color: var(--nsfw-border-strong);
    background: var(--nsfw-accent-soft);
}

.nsfw-sim-output {
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 12px;
    padding: 14px;
    font-size: 14.5px;
    line-height: 1.78;
    color: var(--nsfw-ink);
}

.nsfw-sim-output p {
    margin: 0 0 10px;
}

.nsfw-sim-output p:last-child {
    margin-bottom: 0;
}

.nsfw-refine-bar {
    display: flex;
    align-items: center;
    gap: 7px;
}

.nsfw-refine-bar > .nsfw-input {
    flex: 1;
    min-width: 0;
}

.nsfw-write-bar {
    display: flex;
    align-items: center;
    gap: 8px;
}

.nsfw-write-main {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
}

.nsfw-more-menu {
    position: relative;
    flex-shrink: 0;
}

.nsfw-more-trigger {
    list-style: none;
    user-select: none;
    padding: 10px 14px;
}

.nsfw-more-trigger::-webkit-details-marker {
    display: none;
}

.nsfw-more-popover {
    position: absolute;
    right: 0;
    bottom: calc(100% + 8px);
    min-width: 210px;
    max-width: calc(100vw - 28px);
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 13px;
    padding: 6px;
    box-shadow: var(--nsfw-shadow);
    display: flex;
    flex-direction: column;
    gap: 2px;
    z-index: 40;
}

.nsfw-menu-item {
    appearance: none;
    border: none;
    background: transparent;
    color: var(--nsfw-ink);
    text-align: left;
    padding: 9px 12px;
    min-height: 38px;
    border-radius: 9px;
    font-family: inherit;
    font-size: 13px;
    cursor: pointer;
}

.nsfw-menu-item:hover {
    background: var(--nsfw-surface);
}

.nsfw-menu-item.is-danger {
    color: var(--nsfw-danger);
}

/* ── 私房手札角色自述卡片 (openui-renderer) ── */
.oui-empty {
    padding: 36px 18px;
    text-align: center;
    border: 1px dashed var(--nsfw-border);
    border-radius: 14px;
    background: var(--nsfw-bg-elev);
}

.oui-empty-title {
    margin: 0 0 8px;
    font-size: 15px;
    font-weight: 600;
    color: var(--nsfw-ink);
}

.oui-empty-desc {
    margin: 0 auto;
    max-width: 440px;
    font-size: 13px;
    line-height: 1.65;
    color: var(--nsfw-muted);
}

.oui-muted {
    color: var(--nsfw-muted);
    font-size: 13.5px;
}

.oui-dossier {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.oui-dossier-hero {
    background: linear-gradient(155deg, var(--nsfw-accent-soft), transparent 72%), var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 15px;
    padding: 16px 18px;
}

.oui-hero-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
}

.oui-hero-name {
    margin: 0;
    font-family: "Songti SC", "Noto Serif SC", "STSong", Georgia, serif;
    font-size: 21px;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: var(--nsfw-ink);
}

.oui-mode-pill {
    font-size: 12px;
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--nsfw-gold-soft);
    color: var(--nsfw-gold);
    font-weight: 500;
}

.oui-hero-whisper {
    margin: 10px 0 0;
    padding: 0;
    border: none;
    font-size: 14px;
    line-height: 1.68;
    color: var(--nsfw-gold);
    font-style: normal;
}

.oui-section-group {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.oui-group-divider {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 12px;
    color: var(--nsfw-muted);
    padding: 0 2px;
}

.oui-group-divider::after {
    content: "";
    flex: 1;
    height: 1px;
    background: var(--nsfw-border);
}

.oui-card-stack {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.oui-card {
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 14px;
    padding: 15px 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.oui-part-card.is-pinned {
    border-color: var(--nsfw-gold);
}

.oui-card.is-streaming {
    border-color: var(--nsfw-border-strong);
}

.oui-card-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
}

.oui-card-titles {
    min-width: 0;
    flex: 1;
}

.oui-card-kicker {
    display: inline-block;
    font-size: 11px;
    color: var(--nsfw-muted);
    margin-bottom: 2px;
}

.oui-card-title {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--nsfw-ink);
}

.oui-card-tease {
    margin: 3px 0 0;
    font-size: 12.5px;
    color: var(--nsfw-accent);
    line-height: 1.45;
}

.oui-pin-btn {
    appearance: none;
    background: transparent;
    border: 1px solid var(--nsfw-border);
    color: var(--nsfw-muted);
    border-radius: 999px;
    padding: 3px 10px;
    font-family: inherit;
    font-size: 11.5px;
    cursor: pointer;
    flex-shrink: 0;
}

.oui-pin-btn.is-active {
    border-color: var(--nsfw-gold);
    background: var(--nsfw-gold-soft);
    color: var(--nsfw-gold);
}

.oui-prose {
    font-size: 14.5px;
    line-height: 1.82;
    color: var(--nsfw-ink-soft);
}

.oui-prose p {
    margin: 0 0 11px;
}

.oui-prose p:last-child {
    margin-bottom: 0;
}

.oui-card-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding-top: 6px;
    border-top: 1px solid var(--nsfw-border);
}

.oui-inline-editor {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.oui-editor-bar {
    display: flex;
    gap: 8px;
}

/* ── 原文对比视图 (auditor.js) ──────────────── */
.oui-diff-wrap {
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 14px;
    overflow: hidden;
}

.oui-diff-head {
    padding: 10px 14px;
    border-bottom: 1px solid var(--nsfw-border);
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: 12.5px;
    color: var(--nsfw-muted);
}

.oui-diff-banner {
    margin: 12px;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
}

.oui-diff-banner-title {
    font-size: 12px;
    font-weight: 600;
    color: var(--nsfw-ok);
    margin-bottom: 4px;
}

.oui-diff-banner-body {
    font-size: 12.5px;
    color: var(--nsfw-muted);
    line-height: 1.6;
}

.oui-diff-box {
    padding: 10px 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 13.5px;
    line-height: 1.7;
}

.oui-diff-line {
    display: flex;
    gap: 8px;
    padding: 3px 8px;
    border-radius: 6px;
}

.oui-diff-sign {
    width: 18px;
    flex-shrink: 0;
    color: var(--nsfw-muted);
    font-size: 12px;
    user-select: none;
}

.oui-pre-wrap {
    white-space: pre-wrap;
    word-break: break-word;
    min-width: 0;
}

.oui-diff-line.is-add {
    background: rgba(123, 196, 154, 0.11);
}

.oui-diff-line.is-del {
    background: rgba(224, 108, 117, 0.12);
    opacity: 0.78;
}

.oui-diff-line.is-mod {
    background: var(--nsfw-accent-soft);
}

.oui-w-add {
    text-decoration: none;
    background: rgba(123, 196, 154, 0.25);
    border-radius: 3px;
    padding: 0 2px;
}

.oui-w-del {
    background: rgba(224, 108, 117, 0.25);
    border-radius: 3px;
    padding: 0 2px;
}

/* ── 全屏沉浸手札工作台 (<dialog>) ──────────── */
.nsfw-studio-dialog {
    padding: 0;
    border: 1px solid var(--nsfw-border);
    border-radius: 18px;
    background: var(--nsfw-bg);
    color: var(--nsfw-ink);
    width: min(1240px, 95vw);
    height: min(880px, 92dvh);
    max-width: 96vw;
    max-height: 94dvh;
    box-shadow: var(--nsfw-shadow);
    overflow: hidden;
}

.nsfw-studio-dialog::backdrop,
.nsfw-tendency-dialog::backdrop {
    background: rgba(8, 5, 6, 0.74);
    backdrop-filter: blur(5px);
}

.nsfw-studio-frame {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
}

.nsfw-studio-header {
    height: 52px;
    padding: 0 16px;
    border-bottom: 1px solid var(--nsfw-border);
    background: var(--nsfw-bg-elev);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-shrink: 0;
}

.nsfw-studio-left-nav,
.nsfw-studio-right-nav {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
}

.nsfw-studio-left-nav {
    flex: 1;
}

.nsfw-studio-brand {
    font-size: 15px;
    font-weight: 600;
    color: var(--nsfw-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.nsfw-nav-back {
    appearance: none;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    color: var(--nsfw-ink);
    border-radius: 999px;
    padding: 5px 12px;
    min-height: 32px;
    font-family: inherit;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    flex-shrink: 0;
}

.nsfw-studio-grid {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 390px minmax(0, 1fr);
}

.nsfw-studio-sidebar {
    border-right: 1px solid var(--nsfw-border);
    background: var(--nsfw-bg);
    display: flex;
    flex-direction: column;
    min-height: 0;
}

.nsfw-sidebar-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.nsfw-sidebar-footer {
    padding: 11px 14px;
    border-top: 1px solid var(--nsfw-border);
    background: var(--nsfw-bg-elev);
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.nsfw-studio-main {
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding: 16px 20px;
    background: var(--nsfw-bg);
}

.nsfw-studio-main > .nsfw-result-shell {
    flex: 1;
    min-height: 0;
}

.nsfw-studio-main .nsfw-stage-panels {
    flex: 1;
    overflow-y: auto;
    padding-right: 2px;
}

@media (min-width: 861px) {
    .nsfw-mobile-only,
    .nsfw-nav-back {
        display: none !important;
    }
}

/* ── 生成前「本次倾向」询问弹窗 ─────────────── */
.nsfw-tendency-dialog {
    padding: 0;
    border: 1px solid var(--nsfw-border);
    border-radius: 18px;
    background: var(--nsfw-bg-elev);
    color: var(--nsfw-ink);
    width: min(470px, 92vw);
    box-shadow: var(--nsfw-shadow);
}

.nsfw-tendency-sheet {
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.nsfw-sheet-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

.nsfw-sheet-title {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--nsfw-ink);
}

.nsfw-sheet-desc {
    margin: 0;
    font-size: 13px;
    line-height: 1.58;
    color: var(--nsfw-muted);
}

.nsfw-sheet-actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    flex-wrap: wrap;
}

/* ── 手机端深度适配 (<= 860px) ──────────────── */
@media (max-width: 860px) {
    /* 16px 字号防止 iOS Safari 聚焦输入框自动放大视口 */
    .nsfw-root .nsfw-select,
    .nsfw-root .nsfw-input,
    .nsfw-root .nsfw-textarea {
        font-size: 16px;
    }

    .nsfw-root .nsfw-select,
    .nsfw-root .nsfw-input {
        min-height: 42px;
    }

    .nsfw-part-pill {
        min-height: 38px;
        padding: 7px 14px;
        font-size: 13.5px;
    }

    .nsfw-studio-dialog {
        width: 100%;
        max-width: 100%;
        height: 100dvh;
        max-height: 100dvh;
        inset: 0;
        margin: 0;
        border: none;
        border-radius: 0;
    }

    .nsfw-studio-header {
        height: 48px;
        padding: 0 12px;
    }

    .nsfw-studio-grid {
        grid-template-columns: minmax(0, 1fr);
    }

    /* 手机全屏下清爽两页切换：选部位页 vs 读文稿页，绝不上下挤压 */
    .nsfw-studio-dialog[data-mobile-view="setup"] .nsfw-studio-main {
        display: none !important;
    }

    .nsfw-studio-dialog[data-mobile-view="result"] .nsfw-studio-sidebar {
        display: none !important;
    }

    .nsfw-studio-sidebar {
        border-right: none;
        min-width: 0;
    }

    .nsfw-sidebar-scroll {
        padding: 12px;
        gap: 10px;
        overflow-x: hidden;
    }

    .nsfw-sidebar-footer {
        padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px));
    }

    .nsfw-studio-main {
        padding: 10px 12px calc(12px + env(safe-area-inset-bottom, 0px));
        gap: 8px;
        min-width: 0;
    }

    .oui-card {
        padding: 13px 14px;
    }

    .oui-prose {
        font-size: 15px;
        line-height: 1.8;
    }

    /* 手机端倾向询问弹窗采用贴底抽屉式 Bottom Sheet，单手拇指直接够到 */
    .nsfw-tendency-dialog {
        width: 100%;
        max-width: 100%;
        margin: auto 0 0 0;
        border-radius: 20px 20px 0 0;
        border-left: none;
        border-right: none;
        border-bottom: none;
    }

    .nsfw-tendency-sheet {
        padding: 18px 16px calc(18px + env(safe-area-inset-bottom, 0px));
    }

    .nsfw-sheet-actions {
        flex-direction: column-reverse;
    }

    .nsfw-sheet-actions > .nsfw-btn {
        width: 100%;
    }

    .nsfw-two-col {
        grid-template-columns: 1fr;
    }
}
`;
