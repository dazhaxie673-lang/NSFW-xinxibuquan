/** a24.css 的内联副本：宿主有时会静默丢掉扩展的 <link rel=stylesheet>，
 * 直接注入 <style> 就不依赖网络/内容类型/缓存。改样式请同时改 a24.css。 */
export const PANEL_CSS = `/* A24 · 黑场 + 片名巨字 + 等宽元数据。只在扩展面板内部生效，不污染宿主。 */

#nsfw_gen_panel {
    --a24-house: #0A0A0A;
    --a24-screen: #F2F0EA;
    --a24-i2: #8C8A85;
    --a24-i3: #4A4946;
    --a24-rule: #262624;
    --a24-mono: ui-monospace, "SF Mono", "Courier New", monospace;

    background: var(--a24-house);
    color: var(--a24-screen);
    border-radius: 10px;
    padding: 14px 14px 0;
    margin-bottom: 12px;
    display: block;
    /* 面板必须自己收住高度：字段列表很长时，内容溢出会盖到宿主后面的扩展行上 */
    max-height: 78vh;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
}

#nsfw_gen_panel * {
    box-sizing: border-box;
}

#nsfw_gen_panel .mono {
    font-family: var(--a24-mono);
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

/* ── 片头 ───────────────────────────────── */

#nsfw_gen_panel .nsfw-top {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-family: var(--a24-mono);
    font-size: 9.5px;
    letter-spacing: 1px;
    color: var(--a24-i3);
    text-transform: uppercase;
}

#nsfw_gen_panel .nsfw-name {
    margin: 18px 0 0;
    font-size: 34px;
    font-weight: 700;
    letter-spacing: -1.2px;
    line-height: 1.06;
    color: var(--a24-screen);
    word-break: break-word;
}

#nsfw_gen_panel .nsfw-name small {
    display: block;
    margin-top: 6px;
    font-size: 13px;
    font-weight: 400;
    letter-spacing: 0;
    color: var(--a24-i2);
    line-height: 1.5;
}

#nsfw_gen_panel .nsfw-name small.empty {
    color: var(--a24-i3);
}

#nsfw_gen_panel .nsfw-sub {
    margin-top: 8px;
}

#nsfw_gen_panel .nsfw-sub small {
    font-size: 13px;
    color: var(--a24-i2);
    line-height: 1.5;
}

#nsfw_gen_panel .nsfw-sub small.empty {
    color: var(--a24-i3);
}

/* ── 门厅：世界书 + 档位 ─────────────────── */

#nsfw_gen_panel .nsfw-door {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
    padding-top: 10px;
    border-top: 1px solid var(--a24-rule);
    font-size: 11px;
    color: var(--a24-i2);
    flex-wrap: wrap;
}

#nsfw_gen_panel .nsfw-door select,
#nsfw_gen_panel .nsfw-door .nsfw-tier-btn {
    font: inherit;
    color: var(--a24-screen);
    background: transparent;
    border: 1px solid var(--a24-rule);
    border-radius: 0;
    padding: 4px 8px;
    min-width: 0;
}

#nsfw_gen_panel .nsfw-door select {
    flex: 1;
    min-width: 90px;
    max-width: 190px;
}

#nsfw_gen_panel .nsfw-tier-group {
    display: flex;
    gap: 4px;
    margin-left: auto;
}

#nsfw_gen_panel .nsfw-tier-btn {
    cursor: pointer;
    color: var(--a24-i3);
    padding: 4px 9px;
    line-height: 1.4;
}

#nsfw_gen_panel .nsfw-tier-btn[data-on='true'] {
    color: var(--a24-house);
    background: var(--a24-screen);
    border-color: var(--a24-screen);
    font-weight: 600;
}

/* ── 接口设置（折叠，默认收起）──────────── */

#nsfw_gen_panel .nsfw-setup {
    margin-top: 14px;
    border-top: 1px solid var(--a24-rule);
}

#nsfw_gen_panel .nsfw-setup > summary {
    cursor: pointer;
    list-style: none;
    padding: 9px 0 0;
    font-family: var(--a24-mono);
    font-size: 9.5px;
    letter-spacing: 1.4px;
    text-transform: uppercase;
    color: var(--a24-i3);
}

#nsfw_gen_panel .nsfw-setup > summary::-webkit-details-marker {
    display: none;
}

#nsfw_gen_panel .nsfw-setup > summary::before {
    content: '+ ';
}

#nsfw_gen_panel .nsfw-setup[open] > summary::before {
    content: '− ';
}

#nsfw_gen_panel .nsfw-setup-body {
    display: grid;
    gap: 6px;
    padding: 10px 0 4px;
}

#nsfw_gen_panel .nsfw-setup-body > label {
    display: grid;
    grid-template-columns: 74px 1fr;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    color: var(--a24-i2);
}

#nsfw_gen_panel .nsfw-setup-body > label.wide {
    grid-template-columns: 74px 1fr auto;
}

#nsfw_gen_panel .nsfw-setup-body input,
#nsfw_gen_panel .nsfw-setup-body textarea {
    font: inherit;
    font-size: 12px;
    color: var(--a24-screen);
    background: transparent;
    border: none;
    border-bottom: 1px solid var(--a24-rule);
    border-radius: 0;
    padding: 5px 0;
    width: 100%;
}

#nsfw_gen_panel .nsfw-setup-body input:focus,
#nsfw_gen_panel .nsfw-setup-body textarea:focus {
    outline: none;
    border-bottom-color: var(--a24-screen);
}

#nsfw_gen_panel .nsfw-setup-body .nsfw-mini {
    font-family: var(--a24-mono);
    font-size: 9px;
    letter-spacing: 1px;
    color: var(--a24-i2);
    background: transparent;
    border: 1px solid var(--a24-rule);
    border-radius: 0;
    padding: 5px 8px;
    cursor: pointer;
}

#nsfw_gen_panel .nsfw-setup-body .nsfw-check {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 11px;
    color: var(--a24-i2);
}

#nsfw_gen_panel .nsfw-setup-body > label.nsfw-textarea-row {
    align-items: start;
}

#nsfw_gen_panel .nsfw-setup-body > label.nsfw-check {
    display: flex;
    grid-template-columns: none;
    align-items: center;
    gap: 8px;
}

#nsfw_gen_panel .nsfw-setup-body > label.nsfw-check input {
    flex: none;
    width: auto;
}

#nsfw_gen_panel .nsfw-setup-body textarea#nsfw_gen_headers {
    font-family: ui-monospace, "SF Mono", "Courier New", monospace;
    font-size: 10.5px;
    line-height: 1.5;
    border: 1px solid var(--a24-rule);
    border-radius: 0;
    padding: 6px 8px;
    min-height: 86px;
    width: 100%;
    resize: vertical;
}

#nsfw_gen_panel .nsfw-setup-body input[type='range'] {
    border-bottom: none;
    padding: 0;
}

/* ── PREVIEW 区 ─────────────────────────── */

#nsfw_gen_panel .nsfw-sec {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-top: 16px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--a24-rule);
    font-family: var(--a24-mono);
    font-size: 9.5px;
    letter-spacing: 1.3px;
    text-transform: uppercase;
    color: var(--a24-i2);
}

#nsfw_gen_panel .nsfw-status {
    margin-top: 9px;
    font-size: 11.5px;
    line-height: 1.6;
    color: var(--a24-i2);
    min-height: 1.2em;
    word-break: break-word;
}

#nsfw_gen_panel .nsfw-status[data-tone='error'] { color: #E06B5A; }
#nsfw_gen_panel .nsfw-status[data-tone='warn']  { color: #D9A63C; }
#nsfw_gen_panel .nsfw-status[data-tone='ok']    { color: #8FB08A; }

#nsfw_gen_panel .nsfw-preview {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 12px 0 0;
}

#nsfw_gen_panel .nsfw-empty {
    color: var(--a24-i3);
    font-size: 11.5px;
    padding: 4px 0 10px;
}

#nsfw_gen_panel .nsfw-scene {
    display: grid;
    grid-template-columns: 18px 1fr;
    gap: 0 8px;
}

#nsfw_gen_panel .nsfw-scene > input[type='checkbox'] {
    align-self: start;
    margin-top: 6px;
    accent-color: var(--a24-screen);
}

#nsfw_gen_panel .nsfw-scene-meta {
    font-family: var(--a24-mono);
    font-size: 9.5px;
    letter-spacing: 0.8px;
    color: var(--a24-i3);
    text-transform: uppercase;
}

#nsfw_gen_panel .nsfw-scene-meta b {
    color: var(--a24-i2);
    font-weight: 400;
}

#nsfw_gen_panel .nsfw-scene h3 {
    margin: 3px 0 0;
}

#nsfw_gen_panel .nsfw-scene h3 input {
    font: inherit;
    font-size: 19px;
    font-weight: 700;
    letter-spacing: -0.4px;
    color: var(--a24-screen);
    background: transparent;
    border: none;
    border-bottom: 1px solid transparent;
    width: 100%;
    padding: 0 0 2px;
}

#nsfw_gen_panel .nsfw-scene h3 input:focus {
    outline: none;
    border-bottom-color: var(--a24-rule);
}

#nsfw_gen_panel .nsfw-scene textarea {
    font: inherit;
    font-size: 13px;
    line-height: 1.8;
    color: var(--a24-i2);
    background: transparent;
    border: none;
    border-left: 2px solid var(--a24-rule);
    padding: 4px 0 4px 10px;
    width: 100%;
    margin-top: 6px;
    resize: vertical;
    min-height: 96px;
}

#nsfw_gen_panel .nsfw-scene textarea:focus {
    outline: none;
    border-left-color: var(--a24-screen);
    color: var(--a24-screen);
}

#nsfw_gen_panel .nsfw-scene-foot {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin-top: 7px;
    font-family: var(--a24-mono);
    font-size: 9px;
    letter-spacing: 0.8px;
    color: var(--a24-i3);
    text-transform: uppercase;
}

#nsfw_gen_panel .nsfw-scene-foot input[type='text'] {
    font: inherit;
    letter-spacing: 0.8px;
    font-size: 9.5px;
    color: var(--a24-i2);
    background: transparent;
    border: none;
    border-bottom: 1px solid var(--a24-rule);
    flex: 1;
    min-width: 80px;
    padding: 2px 0;
}

#nsfw_gen_panel .nsfw-scene-foot input[type='number'] {
    font: inherit;
    letter-spacing: 0.8px;
    font-size: 9.5px;
    color: var(--a24-i2);
    background: transparent;
    border: none;
    border-bottom: 1px solid var(--a24-rule);
    width: 34px;
    padding: 2px 0;
    text-align: center;
}

#nsfw_gen_panel .nsfw-scene-foot label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
}

/* ── 片尾：操作 ─────────────────────────── */

#nsfw_gen_panel .nsfw-foot {
    display: flex;
    align-items: stretch;
    gap: 0;
    margin-top: 12px;
    border-top: 1px solid var(--a24-rule);
    /* 面板自己滚动时，操作条钉在底部 */
    position: sticky;
    bottom: 0;
    background: var(--a24-house);
    z-index: 2;
}

#nsfw_gen_panel .nsfw-foot button {
    flex: 1;
    font: inherit;
    font-family: var(--a24-mono);
    font-size: 11px;
    letter-spacing: 0.6px;
    padding: 15px 0;
    background: transparent;
    color: var(--a24-screen);
    border: none;
    cursor: pointer;
}

#nsfw_gen_panel .nsfw-foot button.ghost {
    color: var(--a24-i2);
}

#nsfw_gen_panel .nsfw-foot button.solid {
    background: var(--a24-screen);
    color: var(--a24-house);
    font-weight: 600;
}

#nsfw_gen_panel .nsfw-foot button:disabled {
    opacity: 0.35;
    cursor: default;
}

#nsfw_gen_panel .nsfw-foot button.nsfw-danger {
    color: #E06B5A;
}

#nsfw_gen_panel .nsfw-foot button + button {
    border-left: 1px solid var(--a24-rule);
}

@media (max-width: 600px) {
    #nsfw_gen_panel {
        padding: 12px 12px 0;
    }
    #nsfw_gen_panel .nsfw-name { font-size: 30px; }
    #nsfw_gen_panel .nsfw-door select { max-width: 140px; }
}

/* ── 字段选择 / 提示词 ───────────────────── */

#nsfw_gen_panel .nsfw-setup-count {
    float: right;
    font-size: 9px;
    letter-spacing: 0.8px;
    color: var(--a24-i3);
}

#nsfw_gen_panel .nsfw-field-actions {
    display: flex;
    gap: 6px;
    margin: 8px 0 4px;
}

#nsfw_gen_panel .nsfw-field-group {
    margin-top: 10px;
}

#nsfw_gen_panel .nsfw-field-group-head {
    font-size: 9px;
    letter-spacing: 1.2px;
    color: var(--a24-i3);
    text-transform: uppercase;
    padding-bottom: 4px;
    border-bottom: 1px solid var(--a24-rule);
}

#nsfw_gen_panel .nsfw-field-row {
    display: grid;
    grid-template-columns: 16px 1fr;
    align-items: center;
    gap: 7px;
    padding: 4px 0;
    font-size: 11.5px;
    color: var(--a24-i2);
    line-height: 1.4;
    cursor: pointer;
}

#nsfw_gen_panel .nsfw-field-row input {
    accent-color: var(--a24-screen);
}

#nsfw_gen_panel .nsfw-field-row span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

#nsfw_gen_panel .nsfw-setup-body > label.nsfw-autopick {
    display: flex;
    grid-template-columns: none;
    align-items: flex-start;
    gap: 8px;
    line-height: 1.5;
    padding: 2px 0 6px;
}

#nsfw_gen_panel .nsfw-setup-body > label.nsfw-autopick input {
    flex: none;
    width: auto;
    margin-top: 2px;
}

#nsfw_gen_panel .nsfw-setup-body > label.nsfw-autopick span {
    flex: 1;
    min-width: 0;
}

#nsfw_gen_panel #nsfw_gen_fields[data-dim='true'] .nsfw-field-group,
#nsfw_gen_panel #nsfw_gen_fields[data-dim='true'] .nsfw-field-actions {
    opacity: 0.35;
    pointer-events: none;
}

#nsfw_gen_panel .nsfw-scene-reason {
    margin-top: 4px;
    font-size: 10.5px;
    line-height: 1.5;
    color: var(--a24-i3);
    border-left: 2px solid var(--a24-rule);
    padding-left: 8px;
}

/* ── 条目选择 / 提示词 / 原文 ─────────────── */

#nsfw_gen_panel .nsfw-door-entry {
    margin-top: 6px;
    padding-top: 0;
    border-top: none;
}

#nsfw_gen_panel .nsfw-door-entry select {
    flex: 1;
    max-width: none;
}

#nsfw_gen_panel #nsfw_gen_mods .nsfw-setup-body {
    /* 16 个模块摊开会把大输入栏顶出屏幕，这里自己滚 */
    max-height: 280px;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding-right: 2px;
}

#nsfw_gen_panel .nsfw-prompt {
    width: 100%;
    min-height: 190px;
    margin-top: 8px;
    padding: 10px 10px;
    font-family: inherit;
    font-size: 11.5px;
    line-height: 1.7;
    color: var(--a24-i2);
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid var(--a24-rule);
    border-radius: 0;
    resize: vertical;
}

#nsfw_gen_panel .nsfw-prompt:focus {
    outline: none;
    border-color: rgba(242, 240, 234, 0.35);
    color: var(--a24-screen);
}

#nsfw_gen_panel .nsfw-result {
    min-height: 240px;
    margin-top: 0;
}

#nsfw_gen_panel .nsfw-orig {
    max-height: 260px;
    overflow-y: auto;
    white-space: pre-wrap;
    word-break: break-word;
    font-size: 11.5px;
    line-height: 1.7;
    color: var(--a24-i2);
    padding: 10px 0 4px;
}

#nsfw_gen_panel .nsfw-orig[data-empty='true'] {
    color: var(--a24-i3);
}
`;
