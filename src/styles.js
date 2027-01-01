/** a24.css 的自动同步内联副本：宿主有时会静默丢掉扩展样式表，运行时注入 <style> 兜底。 */
export const PANEL_CSS = `/**
 * 私密自述补全 · 绯夜暗香 / 暖玉信笺 样式表 (v2.1)
 * 专为手机端酒馆深度适配：
 * 1. 插件整体与单卡长度严格受控，超出自动呈底部渐隐遮罩 + 「⌄ 继续向下拉」视觉引导；
 * 2. 底部主动作坞与卡片操作栏常驻固定，任何按钮绝不被长条目顶出或隐藏；
 * 3. 条目名、角色名与按钮文案超长时自动按档位缩小字号并多行折行在框内，零横向溢出；
 * 4. 内置 5 套精选中文美学字体实时切换。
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
    --nsfw-ink-soft: #E3D3CF;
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
    --nsfw-ink-soft: #433035;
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

/* ── 6 套抗系统劫持中文美学字体变量（私有族名优先，彻底绕开手机系统 local() 替换） ── */
.nsfw-root,
.nsfw-root[data-nsfw-font="wenkai"] {
    --nsfw-font-ui: "__NSFW_WenKai__", "LXGW WenKai Screen", "LXGW WenKai", "LXGW WenKai TC", "Kaiti SC", "STKaiti", "DFKai-SB", "KaiTi", "Noto Serif SC", "Noto Serif CJK SC", serif;
    --nsfw-font-title: "__NSFW_WenKai__", "LXGW WenKai Screen", "LXGW WenKai", "LXGW WenKai TC", "Kaiti SC", "STKaiti", "KaiTi", serif;
}

.nsfw-root[data-nsfw-font="notoserif"] {
    --nsfw-font-ui: "__NSFW_NotoSerif__", "Noto Serif SC", "Source Han Serif SC", "Noto Serif CJK SC", "Songti SC", "STSong", Georgia, serif;
    --nsfw-font-title: "__NSFW_NotoSerif__", "Noto Serif SC", "Source Han Serif SC", "Noto Serif CJK SC", "Songti SC", "STSong", serif;
}

.nsfw-root[data-nsfw-font="xiaowei"] {
    --nsfw-font-ui: "__NSFW_NotoSerif__", "__NSFW_WenKai__", "Noto Serif SC", "Noto Serif CJK SC", "Songti SC", serif;
    --nsfw-font-title: "__NSFW_XiaoWei__", "ZCOOL XiaoWei", "__NSFW_WenKai__", "Noto Serif SC", "Noto Serif CJK SC", serif;
}

.nsfw-root[data-nsfw-font="mincho"] {
    --nsfw-font-ui: "__NSFW_Mincho__", "Shippori Mincho", "Noto Serif CJK JP", "Hiragino Mincho ProN", "Yu Mincho", "__NSFW_NotoSerif__", "Noto Serif SC", serif;
    --nsfw-font-title: "__NSFW_Mincho__", "Shippori Mincho", "Noto Serif CJK JP", "Hiragino Mincho ProN", "__NSFW_NotoSerif__", serif;
}

.nsfw-root[data-nsfw-font="yuanrun"] {
    --nsfw-font-ui: "__NSFW_Rounded__", "M PLUS Rounded 1c", "YouYuan", "HarmonyOS Sans SC", "MiSans", "PingFang SC", "Noto Sans SC", "Noto Sans CJK SC", system-ui, sans-serif;
    --nsfw-font-title: "__NSFW_Rounded__", "M PLUS Rounded 1c", "YouYuan", "HarmonyOS Sans SC", "MiSans", "PingFang SC", sans-serif;
}

.nsfw-root[data-nsfw-font="custom"] {
    --nsfw-font-ui: "__NSFW_Custom__", "__NSFW_WenKai__", "LXGW WenKai Screen", "Noto Serif SC", serif;
    --nsfw-font-title: "__NSFW_Custom__", "__NSFW_WenKai__", "LXGW WenKai Screen", "Noto Serif SC", serif;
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

/* 强穿透高优先级规则：压过酒馆全局主题与手机浏览器默认字体覆盖，同时保护 FontAwesome 图标 */
html body #nsfw_gen_panel,
html body #nsfw_gen_panel *:not(.fa):not(.fa-solid):not([class*="fa-"]),
html body #nsfw_gen_studio_dialog,
html body #nsfw_gen_studio_dialog *:not(.fa):not(.fa-solid):not([class*="fa-"]),
html body #nsfw_tendency_dialog,
html body #nsfw_tendency_dialog *:not(.fa):not(.fa-solid):not([class*="fa-"]) {
    font-family: var(--nsfw-font-ui) !important;
}

html body #nsfw_gen_panel .oui-hero-name,
html body #nsfw_gen_panel .oui-card-title,
html body #nsfw_gen_panel .nsfw-step-title,
html body #nsfw_gen_studio_dialog .oui-hero-name,
html body #nsfw_gen_studio_dialog .oui-card-title,
html body #nsfw_gen_studio_dialog .nsfw-step-title,
html body #nsfw_gen_studio_dialog .nsfw-studio-brand,
html body #nsfw_tendency_dialog .nsfw-sheet-title {
    font-family: var(--nsfw-font-title) !important;
}

.nsfw-root {
    color: var(--nsfw-ink);
    line-height: 1.56;
    min-width: 0;
    max-width: 100%;
    -webkit-tap-highlight-color: transparent;
}

/* ── 宿主内联扩展抽屉：严格限高 + 中部渐隐滚动 + 底部固定动作坞 ── */
#nsfw_gen_panel {
    min-width: 0;
    max-width: 100%;
}

#nsfw_gen_panel .nsfw-drawer-body {
    padding: 0 !important;
    margin-top: 6px;
    background: transparent;
    border: none;
    min-width: 0;
    max-width: 100%;
}

#nsfw_gen_panel .nsfw-plugin-frame {
    background: var(--nsfw-bg);
    border: 1px solid var(--nsfw-border);
    border-radius: 14px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    /* 严格限制整个插件框在屏幕内的最大高度，绝不无限拉长把按钮顶走 */
    max-height: min(74dvh, 630px);
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
}

.nsfw-top-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-shrink: 0;
    min-width: 0;
}

.nsfw-top-btns {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
}

.nsfw-font-bar {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
}

.nsfw-font-select {
    background: var(--nsfw-surface);
    color: var(--nsfw-ink-soft);
    border: 1px solid var(--nsfw-border);
    border-radius: 999px;
    padding: 4px 10px;
    min-height: 32px;
    font-size: 12.5px;
    max-width: 162px;
    min-width: 0;
    cursor: pointer;
    text-overflow: ellipsis;
}

/* ── 主滚动区与纯净底部淡出效果（无任何多余文字浮签） ── */
.nsfw-drawer-scroll-shell,
.nsfw-sidebar-scroll-shell,
.nsfw-stage-panels-wrap,
.nsfw-original-wrap {
    position: relative;
    min-width: 0;
    min-height: 0;
}

.nsfw-drawer-scroll-shell,
.nsfw-sidebar-scroll-shell,
.nsfw-stage-panels-wrap {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
}

.nsfw-drawer-scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding-right: 2px;
    padding-bottom: 16px;
    overscroll-behavior: contain;
}

/* 细窄精致滚动条 */
.nsfw-root * {
    scrollbar-width: thin;
    scrollbar-color: var(--nsfw-border) transparent;
}

.nsfw-root *::-webkit-scrollbar {
    width: 4px;
    height: 4px;
}

.nsfw-root *::-webkit-scrollbar-track {
    background: transparent;
}

.nsfw-root *::-webkit-scrollbar-thumb {
    background: var(--nsfw-border);
    border-radius: 999px;
}

/* 当下方还有未露出的内容时，仅对主滚动区边缘施加柔和淡出效果 */
.nsfw-fade-scroller.has-more-bottom {
    -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 calc(100% - 42px), transparent 100%);
    mask-image: linear-gradient(to bottom, #000 0%, #000 calc(100% - 42px), transparent 100%);
}

.nsfw-fade-scroller.has-more-top.has-more-bottom {
    -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 16px, #000 calc(100% - 42px), transparent 100%);
    mask-image: linear-gradient(to bottom, transparent 0%, #000 16px, #000 calc(100% - 42px), transparent 100%);
}

.nsfw-fade-scroller.has-more-top:not(.has-more-bottom) {
    -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 16px, #000 100%);
    mask-image: linear-gradient(to bottom, transparent 0%, #000 16px, #000 100%);
}

/* ── 底部常驻动作坞：确保按钮永远在插件框底部可见，绝不被隐藏 ── */
.nsfw-sticky-dock {
    flex-shrink: 0;
    padding-top: 8px;
    border-top: 1px solid var(--nsfw-border);
    background: var(--nsfw-bg);
    display: flex;
    flex-direction: column;
    gap: 7px;
    min-width: 0;
    z-index: 5;
}

.nsfw-dock-row {
    display: flex;
    align-items: stretch;
    gap: 7px;
    min-width: 0;
}

/* ── 三步卡片 ───────────────────────────────── */
.nsfw-step-card {
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 13px;
    padding: 11px;
    display: flex;
    flex-direction: column;
    gap: 9px;
    min-width: 0;
    max-width: 100%;
    flex-shrink: 0;
}

.nsfw-step-head {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    flex-wrap: wrap;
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
    font-family: var(--nsfw-font-title) !important;
    font-size: 14.5px;
    font-weight: 600;
    color: var(--nsfw-ink);
    flex: 1;
    min-width: 0;
}

.nsfw-head-actions {
    display: flex;
    align-items: center;
    gap: 6px;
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

/* ── 自适应世界书 & 角色名框（超长自动缩小字号 + 多行完整折行在框内） ── */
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

.nsfw-adaptive-select-wrap {
    position: relative;
    flex: 1 1 0%;
    min-width: 0;
    max-width: 100%;
}

.nsfw-adaptive-select-display {
    width: 100%;
    min-height: 40px;
    padding: 7px 10px;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.nsfw-adaptive-select-wrap:focus-within .nsfw-adaptive-select-display {
    border-color: var(--nsfw-border-strong);
    box-shadow: 0 0 0 2px var(--nsfw-accent-soft);
}

.nsfw-adaptive-select-text {
    flex: 1 1 0%;
    min-width: 0;
    color: var(--nsfw-ink);
    white-space: normal;
    word-break: break-word;
    overflow-wrap: anywhere;
    line-height: 1.36;
    font-size: 14px;
}

.nsfw-adaptive-select-text[data-name-tier="mid"] {
    font-size: 13px;
}

.nsfw-adaptive-select-text[data-name-tier="long"] {
    font-size: 12px;
    line-height: 1.34;
}

.nsfw-adaptive-select-text[data-name-tier="xlong"] {
    font-size: 11.4px;
    line-height: 1.32;
}

.nsfw-select-caret {
    flex-shrink: 0;
    font-size: 12px;
    color: var(--nsfw-muted);
}

.nsfw-native-select-overlay {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
    margin: 0;
    border: none;
    font-size: 16px;
}

/* ── 全书人物 vs 世界观智能分拣与一键批量续写面板 ── */
.nsfw-scan-box {
    background: var(--nsfw-bg);
    border: 1px solid var(--nsfw-border-strong);
    border-radius: 12px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
}

.nsfw-scan-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
}

.nsfw-scan-summary {
    font-size: 13px;
    color: var(--nsfw-ink);
    min-width: 0;
}

.nsfw-scan-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    max-height: 195px;
    overflow-y: auto;
    overflow-x: hidden;
    padding-right: 2px;
}

.nsfw-scan-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 5px 8px;
    padding: 7px 9px;
    border-radius: 9px;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    min-width: 0;
}

.nsfw-scan-row.is-checked {
    border-color: var(--nsfw-border-strong);
    background: var(--nsfw-accent-soft);
}

.nsfw-scan-row.is-world {
    opacity: 0.84;
}

.nsfw-scan-check-wrap,
.nsfw-scan-row.is-world > .nsfw-scan-name {
    display: flex;
    align-items: center;
    gap: 7px;
    flex: 1 1 150px;
    min-width: 0;
    cursor: pointer;
}

.nsfw-scan-check-wrap input[type="checkbox"] {
    width: 16px;
    height: 16px;
    accent-color: var(--nsfw-accent);
    flex-shrink: 0;
}

.nsfw-scan-name {
    flex: 1 1 0%;
    min-width: 0;
    color: var(--nsfw-ink);
    font-size: 13.5px;
    line-height: 1.35;
    white-space: normal;
    word-break: break-word;
    overflow-wrap: anywhere;
}

.nsfw-scan-name[data-name-tier="mid"] {
    font-size: 12.6px;
}

.nsfw-scan-name[data-name-tier="long"],
.nsfw-scan-name[data-name-tier="xlong"] {
    font-size: 11.8px;
}

.nsfw-scan-meta {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
    margin-left: auto;
}

.nsfw-scan-tag,
.nsfw-scan-world-tag,
.nsfw-scan-prog {
    font-size: 11px;
    padding: 2px 7px;
    border-radius: 999px;
    white-space: nowrap;
}

.nsfw-scan-tag {
    background: var(--nsfw-gold-soft);
    color: var(--nsfw-gold);
}

.nsfw-scan-world-tag {
    background: var(--nsfw-bg-elev);
    color: var(--nsfw-muted);
    border: 1px solid var(--nsfw-border);
}

.nsfw-scan-prog {
    background: var(--nsfw-surface);
    color: var(--nsfw-ink-soft);
}

.nsfw-scan-prog[data-prog-state="running"] {
    background: var(--nsfw-accent);
    color: var(--nsfw-accent-ink);
}

.nsfw-scan-prog[data-prog-state="done"] {
    background: rgba(123, 196, 154, 0.18);
    color: var(--nsfw-ok);
}

.nsfw-scan-prog[data-prog-state="error"] {
    background: rgba(224, 108, 117, 0.18);
    color: var(--nsfw-danger);
}

.nsfw-scan-actions {
    display: flex;
    gap: 8px;
}

/* ── 常规表单输入 ───────────────────────────── */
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
    line-height: 1.64;
    resize: vertical;
}

.nsfw-tendency-ta {
    min-height: 62px;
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
    font-size: 12px;
    min-height: 30px;
    max-width: 100%;
    min-width: 0;
    text-overflow: ellipsis;
}

/* ── 第一人称 MD 智能判定条 & 限高渐隐原文预览 ─ */
.nsfw-format-box {
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    border-radius: 10px;
    padding: 9px 10px;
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
    padding: 9px 11px 16px;
    max-height: 150px;
    overflow-y: auto;
    overflow-x: hidden;
}

.nsfw-original-pre {
    margin: 0;
    white-space: pre-wrap;
    word-break: break-word;
    overflow-wrap: anywhere;
    font-family: var(--nsfw-font-ui) !important;
    font-size: 12.5px;
    line-height: 1.66;
    color: var(--nsfw-ink-soft);
}

/* ── 细腻身体部位胶囊选择器 ─────────────────── */
.nsfw-parts-container {
    display: flex;
    flex-direction: column;
    gap: 9px;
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
    padding: 6px 12px;
    min-height: 34px;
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

/* ── 按钮体系：彻底允许超长名字缩字号并自动折行在按钮框内！ ── */
.nsfw-root .nsfw-btn {
    appearance: none;
    border-radius: 11px;
    padding: 8px 13px;
    min-height: 44px;
    height: auto !important;
    max-width: 100%;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.34;
    text-align: center;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    border: 1px solid transparent;
    /* 严禁 nowrap 撑破按钮左右边框！长角色名自动温和换行收在框内 */
    white-space: normal !important;
    word-break: break-word;
    overflow-wrap: anywhere;
    transition: background 0.16s ease, border-color 0.16s ease, opacity 0.16s ease, transform 0.1s ease;
}

.nsfw-root .nsfw-btn[data-name-tier="mid"] {
    font-size: 13.2px;
}

.nsfw-root .nsfw-btn[data-name-tier="long"] {
    font-size: 12.2px;
    line-height: 1.3;
    padding: 7px 10px;
}

.nsfw-root .nsfw-btn[data-name-tier="xlong"] {
    font-size: 11.4px;
    line-height: 1.28;
    padding: 7px 9px;
}

.nsfw-btn:active:not(:disabled) {
    transform: scale(0.985);
}

.nsfw-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
}

.nsfw-btn-primary {
    background: var(--nsfw-accent) !important;
    color: var(--nsfw-accent-ink) !important;
    border-color: var(--nsfw-accent) !important;
    box-shadow: 0 5px 16px var(--nsfw-accent-soft);
}

.nsfw-btn-primary:hover:not(:disabled) {
    background: var(--nsfw-accent-hover) !important;
}

.nsfw-btn-ghost {
    background: var(--nsfw-surface) !important;
    color: var(--nsfw-ink) !important;
    border-color: var(--nsfw-border) !important;
}

.nsfw-btn-ghost:hover:not(:disabled) {
    background: var(--nsfw-surface-hover) !important;
}

.nsfw-btn-danger {
    background: rgba(224, 108, 117, 0.16) !important;
    color: var(--nsfw-danger) !important;
    border-color: rgba(224, 108, 117, 0.45) !important;
    flex-shrink: 0;
}

.nsfw-btn-compact {
    min-height: 38px !important;
    padding: 7px 13px !important;
    font-size: 13px !important;
    flex-shrink: 0;
}

.nsfw-chip-btn,
.oui-chip-btn {
    appearance: none;
    background: var(--nsfw-surface);
    color: var(--nsfw-ink-soft);
    border: 1px solid var(--nsfw-border);
    border-radius: 999px;
    padding: 5px 11px;
    min-height: 31px;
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
    width: 33px;
    height: 33px;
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

.nsfw-generate-row {
    display: flex;
    gap: 8px;
    min-width: 0;
}

.nsfw-generate-btn,
.nsfw-write-main {
    flex: 1 1 0%;
    min-width: 0;
}

/* ── 状态提示条 ─────────────────────────────── */
.nsfw-status {
    font-size: 12px;
    padding: 6px 10px;
    border-radius: 9px;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    color: var(--nsfw-ink-soft);
    line-height: 1.42;
    word-break: break-word;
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
    flex-shrink: 0;
}

.nsfw-adv-summary {
    list-style: none;
    cursor: pointer;
    padding: 10px 12px;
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
    max-width: 48%;
}

.nsfw-adv-body {
    padding: 4px 12px 13px;
    border-top: 1px solid var(--nsfw-border);
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.nsfw-stack-field {
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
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
    min-width: 0;
}

.nsfw-inline-row > .nsfw-input,
.nsfw-profile-bar > .nsfw-select {
    flex: 1 1 0%;
    min-width: 0;
}

.nsfw-two-col {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 8px;
}

.nsfw-between-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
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
    gap: 9px;
    min-height: 0;
    min-width: 0;
}

.nsfw-inline-result-wrap {
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 13px;
    padding: 10px;
    flex-shrink: 0;
    min-width: 0;
}

.nsfw-view-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
    flex-shrink: 0;
}

.nsfw-seg-tabs {
    display: flex;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    border-radius: 999px;
    padding: 3px;
    gap: 2px;
    max-width: 100%;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
}

.nsfw-seg-tabs::-webkit-scrollbar {
    display: none;
}

.nsfw-seg-tab {
    position: relative;
    flex: none;
    appearance: none;
    border: none;
    background: transparent;
    color: var(--nsfw-muted);
    font-size: 12.2px;
    font-weight: 500;
    padding: 5px 10px;
    min-height: 30px;
    border-radius: 999px;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.15s ease, color 0.15s ease;
}

.nsfw-seg-tab.is-active,
.nsfw-seg-tab[aria-selected="true"] {
    background: var(--nsfw-bg-elev);
    color: var(--nsfw-ink);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.22);
}

.nsfw-seg-tab[aria-selected="true"]::after {
    content: "";
    position: absolute;
    left: 11px;
    right: 11px;
    bottom: 2px;
    height: 2px;
    border-radius: 2px;
    background: var(--nsfw-accent);
}

.nsfw-stage-panels {
    min-height: 0;
    flex: 1 1 auto;
}

.nsfw-md-box,
.nsfw-sim-box {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.nsfw-md-editor {
    min-height: 240px;
    font-size: 14px;
    line-height: 1.78;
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
    font-size: 12.5px;
    line-height: 1.45;
    cursor: pointer;
}

.nsfw-sim-output {
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 12px;
    padding: 13px;
    font-size: 14.5px;
    line-height: 1.8;
    color: var(--nsfw-ink);
    max-height: 240px;
    overflow-y: auto;
}

.nsfw-refine-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    min-width: 0;
}

.nsfw-refine-bar > .nsfw-input {
    flex: 1 1 0%;
    min-width: 0;
}

.nsfw-write-bar {
    display: flex;
    align-items: stretch;
    gap: 8px;
    flex-shrink: 0;
    min-width: 0;
}

.nsfw-more-menu {
    position: relative;
    flex-shrink: 0;
    display: flex;
}

.nsfw-more-trigger {
    list-style: none;
    user-select: none;
    padding: 8px 13px !important;
    white-space: nowrap !important;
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
    z-index: 50;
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
    font-size: 13px;
    cursor: pointer;
}

.nsfw-menu-item:hover {
    background: var(--nsfw-surface);
}

.nsfw-menu-item.is-danger {
    color: var(--nsfw-danger);
}

/* ── 私房手札角色自述卡片 (限高渐隐 + 按钮永不隐藏 + 长名自动缩字换行) ── */
.oui-empty {
    padding: 28px 16px;
    text-align: center;
    border: 1px dashed var(--nsfw-border);
    border-radius: 14px;
    background: var(--nsfw-bg-elev);
}

.oui-empty-title {
    margin: 0 0 8px;
    font-family: var(--nsfw-font-title) !important;
    font-size: 15.5px;
    font-weight: 600;
    color: var(--nsfw-ink);
}

.oui-empty-desc {
    margin: 0 auto;
    max-width: 440px;
    font-size: 13px;
    line-height: 1.66;
    color: var(--nsfw-muted);
}

.oui-muted {
    color: var(--nsfw-muted);
    font-size: 13.5px;
}

.oui-dossier {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
}

.oui-dossier-hero {
    background: linear-gradient(155deg, var(--nsfw-accent-soft), transparent 72%), var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 14px;
    padding: 14px 15px;
    min-width: 0;
}

.oui-hero-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    min-width: 0;
}

/* 角色名字框：超长自动按档位缩小字号并折行，完整留在框内 */
.oui-hero-name {
    margin: 0;
    font-family: var(--nsfw-font-title) !important;
    font-size: 20px;
    font-weight: 700;
    line-height: 1.32;
    letter-spacing: 0.02em;
    color: var(--nsfw-ink);
    flex: 1 1 160px;
    min-width: 0;
    white-space: normal;
    word-break: break-word;
    overflow-wrap: anywhere;
}

.oui-hero-name[data-name-tier="mid"] {
    font-size: 17.5px;
}

.oui-hero-name[data-name-tier="long"] {
    font-size: 15.2px;
}

.oui-hero-name[data-name-tier="xlong"] {
    font-size: 13.8px;
}

.oui-mode-pill {
    font-size: 11.5px;
    padding: 3px 9px;
    border-radius: 999px;
    background: var(--nsfw-gold-soft);
    color: var(--nsfw-gold);
    font-weight: 500;
    flex-shrink: 0;
    white-space: nowrap;
}

.oui-hero-whisper {
    margin: 9px 0 0;
    padding: 0;
    border: none;
    font-size: 13.8px;
    line-height: 1.68;
    color: var(--nsfw-gold);
    font-style: normal;
    word-break: break-word;
}

.oui-section-group {
    display: flex;
    flex-direction: column;
    gap: 9px;
    min-width: 0;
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
    gap: 11px;
    min-width: 0;
}

.oui-card {
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 14px;
    padding: 13px 14px;
    display: flex;
    flex-direction: column;
    gap: 9px;
    min-width: 0;
    max-width: 100%;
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
    gap: 8px;
    min-width: 0;
    flex-shrink: 0;
}

.oui-card-titles {
    min-width: 0;
    flex: 1 1 0%;
}

.oui-head-btns {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
}

.oui-card-kicker {
    display: inline-block;
    font-size: 11px;
    color: var(--nsfw-muted);
    margin-bottom: 2px;
}

.oui-card-title {
    margin: 0;
    font-family: var(--nsfw-font-title) !important;
    font-size: 16px;
    font-weight: 600;
    line-height: 1.35;
    color: var(--nsfw-ink);
    white-space: normal;
    word-break: break-word;
    overflow-wrap: anywhere;
}

.oui-card-title[data-name-tier="mid"] {
    font-size: 14.8px;
}

.oui-card-title[data-name-tier="long"],
.oui-card-title[data-name-tier="xlong"] {
    font-size: 13.6px;
}

.oui-card-tease {
    margin: 3px 0 0;
    font-size: 12.5px;
    color: var(--nsfw-accent);
    line-height: 1.46;
    word-break: break-word;
}

.oui-pin-btn {
    appearance: none;
    background: transparent;
    border: 1px solid var(--nsfw-border);
    color: var(--nsfw-muted);
    border-radius: 999px;
    padding: 3px 9px;
    font-size: 11.5px;
    cursor: pointer;
    flex-shrink: 0;
    white-space: nowrap;
}

.oui-pin-btn.is-active {
    border-color: var(--nsfw-gold);
    background: var(--nsfw-gold-soft);
    color: var(--nsfw-gold);
}

.oui-prose {
    font-size: 14.6px;
    line-height: 1.84;
    color: var(--nsfw-ink-soft);
    word-break: break-word;
    overflow-wrap: anywhere;
}

.oui-prose p {
    margin: 0 0 10px;
}

.oui-prose p:last-child {
    margin-bottom: 0;
}

.oui-card-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding-top: 7px;
    border-top: 1px solid var(--nsfw-border);
    flex-shrink: 0;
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

/* ── 原文对比视图 ───────────────────────────── */
.oui-diff-wrap {
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 14px;
    overflow: hidden;
}

.oui-diff-head {
    padding: 9px 13px;
    border-bottom: 1px solid var(--nsfw-border);
    display: flex;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 12.5px;
    color: var(--nsfw-muted);
}

.oui-diff-banner {
    margin: 10px;
    padding: 9px 11px;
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
    word-break: break-word;
}

.oui-diff-box {
    padding: 9px 11px 13px;
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 13.5px;
    line-height: 1.7;
    max-height: 320px;
    overflow-y: auto;
}

.oui-diff-line {
    display: flex;
    gap: 8px;
    padding: 3px 7px;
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
    overflow-wrap: anywhere;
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
    min-height: 52px;
    padding: 6px 14px;
    border-bottom: 1px solid var(--nsfw-border);
    background: var(--nsfw-bg-elev);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-shrink: 0;
}

.nsfw-studio-left-nav,
.nsfw-studio-right-nav {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
}

.nsfw-studio-left-nav {
    flex: 1 1 0%;
}

/* 工作台顶栏角色名：超长自动缩字并最多两行折行收在顶栏内 */
.nsfw-studio-brand {
    font-family: var(--nsfw-font-title) !important;
    font-size: 15px;
    font-weight: 600;
    line-height: 1.25;
    color: var(--nsfw-ink);
    min-width: 0;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    white-space: normal;
    word-break: break-word;
    overflow-wrap: anywhere;
}

.nsfw-studio-brand[data-name-tier="mid"] {
    font-size: 13.5px;
}

.nsfw-studio-brand[data-name-tier="long"],
.nsfw-studio-brand[data-name-tier="xlong"] {
    font-size: 12px;
}

.nsfw-nav-back {
    appearance: none;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    color: var(--nsfw-ink);
    border-radius: 999px;
    padding: 5px 10px;
    min-height: 31px;
    font-size: 12.5px;
    font-weight: 500;
    cursor: pointer;
    flex-shrink: 0;
    white-space: nowrap;
}

.nsfw-studio-grid {
    flex: 1 1 auto;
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
    min-width: 0;
}

.nsfw-sidebar-scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 13px 13px 18px;
    display: flex;
    flex-direction: column;
    gap: 11px;
}

.nsfw-sidebar-footer {
    flex-shrink: 0;
    padding: 10px 13px;
    border-top: 1px solid var(--nsfw-border);
    background: var(--nsfw-bg-elev);
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.nsfw-studio-main {
    min-height: 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    padding: 14px 18px;
    background: var(--nsfw-bg);
}

.nsfw-studio-main > .nsfw-result-shell {
    flex: 1 1 auto;
    min-height: 0;
}

.nsfw-studio-main .nsfw-stage-panels {
    flex: 1 1 auto;
    overflow-y: auto;
    overflow-x: hidden;
    padding-right: 2px;
    padding-bottom: 16px;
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
    font-family: var(--nsfw-font-title) !important;
    font-size: 16.5px;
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

/* ── v2.4 整体写作文风引擎 · 感官加料 · 成稿体检雷达 ── */
.nsfw-style-mode-bar {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 5px;
    padding: 4px;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    border-radius: 12px;
    min-width: 0;
}

.nsfw-style-mode-btn {
    appearance: none;
    min-height: 36px;
    padding: 6px 5px;
    border-radius: 9px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--nsfw-muted);
    font-size: 12.6px;
    line-height: 1.25;
    font-weight: 500;
    text-align: center;
    cursor: pointer;
    word-break: break-word;
    transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
}

.nsfw-style-mode-btn:hover {
    color: var(--nsfw-ink);
    background: var(--nsfw-surface-hover);
}

.nsfw-style-mode-btn.is-active {
    background: var(--nsfw-accent-soft);
    border-color: var(--nsfw-border-strong);
    color: var(--nsfw-ink);
    font-weight: 700;
    box-shadow: 0 2px 10px var(--nsfw-accent-glow);
}

.nsfw-style-mode-btn:focus-visible,
.nsfw-sensory-pill:focus-visible,
.oui-hygiene-btn:focus-visible {
    outline: 2px solid var(--nsfw-accent);
    outline-offset: 1px;
}

.nsfw-style-mode-desc {
    padding: 7px 10px;
    border-radius: 10px;
    background: var(--nsfw-surface);
    border: 1px dashed var(--nsfw-border);
    font-size: 12.2px;
    line-height: 1.56;
    color: var(--nsfw-ink-soft);
    word-break: break-word;
}

.nsfw-style-picker-box {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 2px;
    min-width: 0;
}

.nsfw-style-preset-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
}

.nsfw-custom-style-wrap {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.nsfw-sensory-block {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-top: 4px;
}

.nsfw-sensory-label {
    font-size: 11.8px;
    color: var(--nsfw-muted);
}

.nsfw-sensory-wrap {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.nsfw-sensory-pill {
    appearance: none;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-surface);
    color: var(--nsfw-ink-soft);
    border-radius: 999px;
    padding: 5px 11px;
    min-height: 32px;
    font-size: 12.2px;
    line-height: 1.3;
    cursor: pointer;
    word-break: break-word;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.nsfw-sensory-pill:hover {
    background: var(--nsfw-surface-hover);
    color: var(--nsfw-ink);
}

.nsfw-sensory-pill.is-selected {
    background: var(--nsfw-accent-soft);
    border-color: var(--nsfw-border-strong);
    color: var(--nsfw-ink);
    font-weight: 600;
}

.nsfw-sensory-pill.is-selected::before {
    content: "✓ ";
    color: var(--nsfw-accent);
    font-weight: 700;
}

.oui-hero-badges {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    max-width: 100%;
}

.oui-style-pill {
    font-size: 11.4px;
    padding: 3px 9px;
    border-radius: 999px;
    background: var(--nsfw-accent-soft);
    border: 1px solid var(--nsfw-border-strong);
    color: var(--nsfw-ink);
    font-weight: 500;
    max-width: 100%;
    white-space: normal;
    word-break: break-word;
}

.oui-hygiene-bar {
    margin-top: 10px;
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-surface);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    min-width: 0;
}

.oui-hygiene-bar.is-clean {
    border-color: rgba(123, 196, 154, 0.36);
}

.oui-hygiene-bar.is-warn {
    border-color: var(--nsfw-border-strong);
    background: linear-gradient(90deg, var(--nsfw-accent-soft), var(--nsfw-surface));
}

.oui-hygiene-status {
    font-size: 12px;
    color: var(--nsfw-ok);
    font-weight: 600;
}

.oui-hygiene-findings {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
    min-width: 0;
    flex: 1 1 180px;
}

.oui-hygiene-warn-label {
    font-size: 12px;
    color: var(--nsfw-gold);
    font-weight: 600;
}

.oui-hit-tag {
    font-size: 11.2px;
    padding: 2px 7px;
    border-radius: 6px;
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border-strong);
    color: var(--nsfw-ink);
}

.oui-hit-more {
    font-size: 11.2px;
    color: var(--nsfw-muted);
}

.oui-hygiene-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
}

.oui-hygiene-btn {
    appearance: none;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-bg-elev);
    color: var(--nsfw-ink-soft);
    border-radius: 8px;
    padding: 4px 9px;
    min-height: 29px;
    font-size: 11.8px;
    cursor: pointer;
    transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
}

.oui-hygiene-btn:hover {
    border-color: var(--nsfw-border-strong);
    color: var(--nsfw-ink);
}

.oui-hygiene-btn.is-fix {
    background: var(--nsfw-accent);
    border-color: var(--nsfw-accent);
    color: var(--nsfw-accent-ink);
    font-weight: 600;
}

/* ── 手机端深度适配 (<= 860px) ──────────────── */
@media (max-width: 860px) {
    /* 手机抽屉内整个插件高度严格控制在 72dvh 以内，按钮常驻在底框内 */
    #nsfw_gen_panel .nsfw-plugin-frame {
        max-height: min(72dvh, 560px);
        padding: 9px;
    }

    /* 16px 字号防止 iOS Safari 聚焦输入框自动放大视口 */
    .nsfw-root .nsfw-select,
    .nsfw-root .nsfw-input,
    .nsfw-root .nsfw-textarea,
    .nsfw-root .nsfw-native-select-overlay {
        font-size: 16px;
    }

    .nsfw-root .nsfw-select,
    .nsfw-root .nsfw-input {
        min-height: 40px;
    }

    .nsfw-font-select {
        max-width: 134px;
        font-size: 12px;
        padding: 4px 8px;
    }

    .nsfw-style-mode-btn {
        min-height: 38px;
        font-size: 12.4px;
        padding: 6px 4px;
    }

    .nsfw-sensory-pill {
        min-height: 34px;
        padding: 6px 11px;
        font-size: 12.4px;
    }

    .nsfw-part-pill {
        min-height: 36px;
        padding: 6px 13px;
        font-size: 13px;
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
        min-height: 48px;
        padding: 5px 10px;
    }

    .nsfw-studio-grid {
        grid-template-columns: minmax(0, 1fr);
    }

    .nsfw-studio-dialog[data-mobile-view="setup"] .nsfw-studio-main {
        display: none !important;
    }

    .nsfw-studio-dialog[data-mobile-view="result"] .nsfw-studio-sidebar {
        display: none !important;
    }

    .nsfw-studio-sidebar {
        border-right: none;
    }

    .nsfw-sidebar-scroll {
        padding: 10px 10px 18px;
        gap: 10px;
    }

    .nsfw-sidebar-footer {
        padding: 9px 10px calc(9px + env(safe-area-inset-bottom, 0px));
    }

    .nsfw-studio-main {
        padding: 9px 10px calc(10px + env(safe-area-inset-bottom, 0px));
        gap: 8px;
    }

    .oui-card {
        padding: 12px 13px;
    }

    .oui-prose {
        font-size: 15px;
        line-height: 1.82;
    }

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
        grid-template-columns: minmax(0, 1fr);
    }
}

/* ── v3.0 反套路自白透镜 · 双面人体热区图 · 四阶破防因果链 · 灵魂X光 · 破防追击沙盒 ── */
.nsfw-more-popover {
    max-height: min(62dvh, 390px);
    overflow-y: auto;
}

.nsfw-lens-block {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-top: 6px;
    border-top: 1px dashed var(--nsfw-border);
    min-width: 0;
}

.nsfw-lens-wrap {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 5px;
}

.nsfw-lens-pill {
    appearance: none;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-surface);
    color: var(--nsfw-ink-soft);
    border-radius: 10px;
    padding: 6px 6px;
    min-height: 34px;
    font-size: 12px;
    line-height: 1.25;
    text-align: center;
    cursor: pointer;
    word-break: break-word;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.nsfw-lens-pill:hover {
    background: var(--nsfw-surface-hover);
    color: var(--nsfw-ink);
}

.nsfw-lens-pill.is-selected {
    background: var(--nsfw-accent-soft);
    border-color: var(--nsfw-border-strong);
    color: var(--nsfw-ink);
    font-weight: 700;
    box-shadow: 0 2px 8px var(--nsfw-accent-glow);
}

.nsfw-compact-select {
    flex: 1 1 0%;
    min-width: 0;
}

.nsfw-context-link-box > summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

.nsfw-chat-digest-preview {
    padding: 8px 10px;
    border-radius: 9px;
    background: var(--nsfw-bg);
    border: 1px solid var(--nsfw-border);
    white-space: pre-wrap;
    word-break: break-word;
    max-height: 112px;
    overflow-y: auto;
    line-height: 1.52;
}

/* 世界书机械隐患体检卡片 */
.nsfw-mech-card {
    padding: 9px 11px;
    border-radius: 11px;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-bg);
    display: flex;
    flex-direction: column;
    gap: 7px;
    font-size: 12.2px;
}

.nsfw-mech-card.is-ok,
.nsfw-mech-card.is-healthy {
    border-color: rgba(123, 196, 154, 0.36);
    color: var(--nsfw-ok);
}

.nsfw-mech-card.is-warn {
    border-color: var(--nsfw-border-strong);
    background: linear-gradient(145deg, var(--nsfw-accent-soft), var(--nsfw-bg));
}

.nsfw-mech-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
}

.nsfw-mech-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.nsfw-mech-item {
    font-size: 11.8px;
    line-height: 1.48;
    color: var(--nsfw-ink-soft);
    padding: 4px 7px;
    border-radius: 7px;
    background: var(--nsfw-surface);
    word-break: break-word;
}

.nsfw-mech-item.is-error {
    border-left: 3px solid var(--nsfw-danger);
}

.nsfw-mech-item.is-warn {
    border-left: 3px solid var(--nsfw-gold);
}

.nsfw-mech-item.is-info {
    border-left: 3px solid var(--nsfw-muted);
}

/* ⚡ AI 灵魂X光暗癖推演卡片栈 */
.nsfw-xray-tray {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 290px;
    overflow-y: auto;
    padding-right: 2px;
}

.nsfw-xray-loading {
    padding: 12px;
    border-radius: 11px;
    border: 1px dashed var(--nsfw-border-strong);
    background: var(--nsfw-accent-soft);
    font-size: 12.6px;
    color: var(--nsfw-ink);
    line-height: 1.55;
}

.nsfw-xray-card {
    padding: 10px 11px;
    border-radius: 12px;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-bg);
    display: flex;
    flex-direction: column;
    gap: 7px;
    min-width: 0;
}

.nsfw-xray-card.is-applied {
    border-color: var(--nsfw-gold);
    box-shadow: 0 0 0 1px var(--nsfw-gold-soft);
}

.nsfw-xray-top {
    display: flex;
    align-items: center;
    gap: 7px;
    flex-wrap: wrap;
}

.nsfw-xray-angle {
    font-size: 11px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--nsfw-accent-soft);
    color: var(--nsfw-accent);
    flex-shrink: 0;
}

.nsfw-xray-title {
    font-size: 13.2px;
    color: var(--nsfw-ink);
    line-height: 1.35;
    word-break: break-word;
}

.nsfw-xray-desc {
    margin: 0;
    font-size: 12.4px;
    line-height: 1.58;
    color: var(--nsfw-ink-soft);
    word-break: break-word;
}

.nsfw-xray-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    align-items: center;
}

.nsfw-xray-lens {
    font-size: 11px;
    padding: 2px 7px;
    border-radius: 6px;
    background: var(--nsfw-surface);
    color: var(--nsfw-muted);
}

.nsfw-xray-apply-btn {
    width: 100%;
    font-size: 12.4px !important;
    min-height: 34px !important;
}

/* 部位标签 / 正反双面人体图迷你切换器 */
.nsfw-view-mini-switch {
    display: inline-flex;
    padding: 2px;
    border-radius: 999px;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    gap: 2px;
}

.nsfw-mini-view-btn {
    appearance: none;
    border: none;
    background: transparent;
    color: var(--nsfw-muted);
    font-size: 11.4px;
    padding: 3px 9px;
    min-height: 25px;
    border-radius: 999px;
    cursor: pointer;
    white-space: nowrap;
}

.nsfw-mini-view-btn.is-active {
    background: var(--nsfw-accent);
    color: var(--nsfw-accent-ink);
    font-weight: 600;
}

/* 正反双面交互式 SVG 人体敏感热区图 */
.nsfw-bmap-shell {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
}

.nsfw-bmap-legend {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px;
    font-size: 11.5px;
    color: var(--nsfw-muted);
}

.nsfw-bmap-key {
    font-size: 11px;
    padding: 2px 7px;
    border-radius: 999px;
    font-weight: 600;
    border: 1px solid transparent;
}

.nsfw-bmap-key.is-fatal {
    background: rgba(255, 88, 114, 0.16);
    border-color: rgba(255, 88, 114, 0.45);
    color: #ff7e93;
}

.nsfw-bmap-key.is-denial {
    background: rgba(223, 184, 146, 0.16);
    border-color: rgba(223, 184, 146, 0.45);
    color: var(--nsfw-gold);
}

.nsfw-bmap-key.is-taboo {
    background: rgba(182, 128, 224, 0.16);
    border-color: rgba(182, 128, 224, 0.45);
    color: #c89ef0;
}

.nsfw-root[data-nsfw-theme="manuscript"] .nsfw-bmap-key.is-fatal {
    color: #b82e43;
}

.nsfw-root[data-nsfw-theme="manuscript"] .nsfw-bmap-key.is-taboo {
    color: #6f3aa6;
}

.nsfw-bmap-canvas-wrap {
    border-radius: 13px;
    border: 1px solid var(--nsfw-border);
    background: radial-gradient(circle at 50% 42%, var(--nsfw-accent-soft), transparent 72%), var(--nsfw-bg);
    padding: 6px 4px;
    overflow: hidden;
}

.nsfw-bmap-svg {
    display: block;
    width: 100%;
    max-width: 380px;
    height: auto;
    margin: 0 auto;
    user-select: none;
    touch-action: manipulation;
}

.nsfw-bmap-caption {
    font-size: 9.5px;
    fill: var(--nsfw-muted);
    letter-spacing: 0.06em;
}

.nsfw-bmap-divider {
    stroke: var(--nsfw-border);
    stroke-width: 1;
}

.nsfw-bmap-silhouette ellipse,
.nsfw-bmap-silhouette path {
    fill: rgba(212, 102, 111, 0.06);
    stroke: var(--nsfw-border-strong);
    stroke-width: 1.25;
    stroke-linejoin: round;
}

.nsfw-bmap-silhouette .nsfw-bmap-contour {
    fill: none;
    stroke: var(--nsfw-border);
    stroke-width: 0.9;
}

.nsfw-bmap-spot {
    cursor: pointer;
    outline: none;
}

.nsfw-bmap-leader {
    stroke: var(--nsfw-border);
    stroke-width: 0.75;
    opacity: 0.55;
}

.nsfw-bmap-halo {
    fill: transparent;
    transition: fill 0.18s ease, r 0.18s ease;
}

.nsfw-bmap-core {
    fill: var(--nsfw-bg-elev);
    stroke: var(--nsfw-muted);
    stroke-width: 1.3;
    transition: fill 0.16s ease, stroke 0.16s ease;
}

.nsfw-bmap-label {
    font-size: 8.6px;
    fill: var(--nsfw-muted);
    transition: fill 0.16s ease, font-weight 0.16s ease;
}

.nsfw-bmap-spot:hover .nsfw-bmap-label,
.nsfw-bmap-spot:focus-visible .nsfw-bmap-label {
    fill: var(--nsfw-ink);
}

.nsfw-bmap-spot.is-on .nsfw-bmap-halo {
    fill: url(#nsfwSpotGlowOn);
}

.nsfw-bmap-spot.is-on .nsfw-bmap-core {
    fill: var(--nsfw-accent);
    stroke: #fff3f4;
}

.nsfw-bmap-spot.is-on .nsfw-bmap-leader {
    stroke: var(--nsfw-accent);
    opacity: 0.85;
}

.nsfw-bmap-spot.is-on .nsfw-bmap-label {
    fill: var(--nsfw-ink);
    font-weight: 700;
}

.nsfw-bmap-spot.is-on.tier-fatal .nsfw-bmap-halo {
    fill: url(#nsfwSpotGlowFatal);
}

.nsfw-bmap-spot.is-on.tier-fatal .nsfw-bmap-core {
    fill: #ff4d6a;
    stroke: #ffe3e8;
}

.nsfw-bmap-spot.is-on.tier-denial .nsfw-bmap-core {
    fill: var(--nsfw-gold);
}

.nsfw-bmap-spot.is-on.tier-taboo .nsfw-bmap-core {
    fill: #b47ae8;
}

/* 敏感度梯度（死穴/嘴硬/禁区）快切胶囊条 */
.nsfw-tier-strip {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px;
    padding-top: 6px;
    border-top: 1px dashed var(--nsfw-border);
}

.nsfw-tier-strip-lead {
    font-size: 11.4px;
    color: var(--nsfw-muted);
    margin-right: 2px;
}

.nsfw-tier-chip {
    display: inline-flex;
    align-items: center;
    border-radius: 999px;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-surface);
    overflow: hidden;
}

.nsfw-tier-chip.tier-fatal {
    border-color: rgba(255, 88, 114, 0.55);
    background: rgba(255, 88, 114, 0.13);
}

.nsfw-tier-chip.tier-denial {
    border-color: rgba(223, 184, 146, 0.55);
    background: rgba(223, 184, 146, 0.14);
}

.nsfw-tier-chip.tier-taboo {
    border-color: rgba(182, 128, 224, 0.55);
    background: rgba(182, 128, 224, 0.14);
}

.nsfw-tier-cycle-btn {
    appearance: none;
    border: none;
    background: transparent;
    color: var(--nsfw-ink);
    padding: 4px 9px;
    min-height: 28px;
    font-size: 11.6px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
}

.nsfw-tier-part {
    font-weight: 600;
}

.nsfw-tier-badge {
    font-size: 10.8px;
    opacity: 0.92;
}

.nsfw-tier-remove {
    appearance: none;
    border: none;
    border-left: 1px solid var(--nsfw-border);
    background: transparent;
    color: var(--nsfw-muted);
    padding: 4px 7px;
    min-height: 28px;
    font-size: 12px;
    cursor: pointer;
}

.nsfw-part-pill.is-selected.tier-fatal {
    border-color: rgba(255, 88, 114, 0.72);
    box-shadow: 0 0 0 1px rgba(255, 88, 114, 0.28);
}

.nsfw-part-pill.is-selected.tier-denial {
    border-color: var(--nsfw-gold);
}

.nsfw-part-pill.is-selected.tier-taboo {
    border-color: rgba(182, 128, 224, 0.72);
}

.nsfw-collapse-toggle-line {
    padding-top: 6px;
    border-top: 1px dashed var(--nsfw-border);
}

/* ── v3.0 成稿卡片：嘴硬划掉真话 · 四阶破防时间轴 · 死穴徽章 ── */
.oui-lens-pill {
    font-size: 11.4px;
    padding: 3px 9px;
    border-radius: 999px;
    background: rgba(182, 128, 224, 0.16);
    border: 1px solid rgba(182, 128, 224, 0.42);
    color: var(--nsfw-ink);
    font-weight: 500;
}

.oui-crossed-truth {
    text-decoration: line-through;
    text-decoration-color: var(--nsfw-accent);
    text-decoration-thickness: 1.5px;
    background: var(--nsfw-accent-soft);
    color: var(--nsfw-ink);
    opacity: 0.86;
    padding: 1px 6px;
    margin: 0 2px;
    border-radius: 5px;
    border-bottom: 1px dashed var(--nsfw-border-strong);
    transition: opacity 0.16s ease, text-decoration-color 0.16s ease, background 0.16s ease;
    cursor: help;
}

.oui-crossed-truth:hover,
.oui-crossed-truth:active {
    opacity: 1;
    text-decoration-color: transparent;
    background: rgba(212, 102, 111, 0.24);
}

.oui-collapse-timeline {
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 14px;
    padding: 12px 13px;
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.oui-collapse-step {
    display: flex;
    gap: 10px;
    min-width: 0;
}

.oui-step-rail {
    display: flex;
    flex-direction: column;
    align-items: center;
    flex-shrink: 0;
    width: 22px;
}

.oui-step-dot {
    width: 22px;
    height: 22px;
    border-radius: 999px;
    background: var(--nsfw-accent-soft);
    border: 1px solid var(--nsfw-border-strong);
    color: var(--nsfw-accent);
    font-size: 11.5px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.oui-step-line {
    flex: 1 1 auto;
    width: 1.5px;
    background: linear-gradient(180deg, var(--nsfw-border-strong), transparent);
    margin-top: 4px;
}

.oui-collapse-step:last-child .oui-step-line {
    display: none;
}

.oui-step-body {
    flex: 1 1 0%;
    min-width: 0;
    padding-bottom: 4px;
    display: flex;
    flex-direction: column;
    gap: 5px;
}

.oui-step-top,
.oui-step-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
}

.oui-step-meta,
.oui-step-titles {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    min-width: 0;
}

.oui-step-phase {
    font-family: var(--nsfw-font-title) !important;
    font-size: 14.5px;
    font-weight: 700;
    color: var(--nsfw-ink);
}

.oui-step-trigger {
    font-size: 11.4px;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    color: var(--nsfw-gold);
    word-break: break-word;
}

.oui-card-title-line {
    display: flex;
    align-items: center;
    gap: 7px;
    flex-wrap: wrap;
}

.oui-tier-badge {
    font-size: 11px;
    padding: 2px 8px;
    border-radius: 999px;
    font-weight: 600;
}

.oui-tier-badge.tier-fatal {
    background: rgba(255, 88, 114, 0.16);
    border: 1px solid rgba(255, 88, 114, 0.45);
    color: #ff7e93;
}

.oui-tier-badge.tier-denial {
    background: rgba(223, 184, 146, 0.16);
    border: 1px solid rgba(223, 184, 146, 0.45);
    color: var(--nsfw-gold);
}

.oui-tier-badge.tier-taboo {
    background: rgba(182, 128, 224, 0.16);
    border: 1px solid rgba(182, 128, 224, 0.45);
    color: #c89ef0;
}

.oui-part-card.tier-fatal {
    border-color: rgba(255, 88, 114, 0.48);
}

/* ── v3.0 多轮递进式「破防追击」对手戏沙盒双仪表盘 ── */
.nsfw-sim-meters {
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    border-radius: 12px;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.nsfw-sim-meter-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
}

.nsfw-sim-stage-tag {
    font-size: 12px;
    font-weight: 700;
    padding: 3px 9px;
    border-radius: 999px;
    background: var(--nsfw-accent-soft);
    border: 1px solid var(--nsfw-border-strong);
    color: var(--nsfw-ink);
}

.nsfw-sim-bars {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
}

.nsfw-sim-bar-item {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 11.8px;
    color: var(--nsfw-muted);
    min-width: 0;
}

.nsfw-sim-bar-item strong {
    color: var(--nsfw-ink);
    font-size: 12.2px;
}

.nsfw-meter-track {
    height: 7px;
    border-radius: 999px;
    background: var(--nsfw-surface);
    overflow: hidden;
    border: 1px solid var(--nsfw-border);
}

.nsfw-meter-fill {
    height: 100%;
    border-radius: 999px;
    transition: width 0.28s ease;
}

.nsfw-meter-fill.is-defense {
    background: linear-gradient(90deg, #6da8e8, #7bc49a);
}

.nsfw-meter-fill.is-betrayal {
    background: linear-gradient(90deg, var(--nsfw-gold), #ff5270);
}

.nsfw-sim-thread {
    display: flex;
    flex-direction: column;
    gap: 10px;
    max-height: 290px;
}

.nsfw-sim-turn {
    padding: 9px 11px;
    border-radius: 10px;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.nsfw-sim-user-line {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    font-size: 12.2px;
}

.nsfw-sim-round {
    font-size: 10.8px;
    padding: 1px 7px;
    border-radius: 999px;
    background: var(--nsfw-gold-soft);
    color: var(--nsfw-gold);
    font-weight: 600;
}

.nsfw-sim-user-act {
    color: var(--nsfw-ink);
    font-weight: 600;
    word-break: break-word;
}

.nsfw-sim-char-reply {
    font-size: 14.2px;
    line-height: 1.78;
    color: var(--nsfw-ink-soft);
    word-break: break-word;
}

.nsfw-sim-char-reply p {
    margin: 0 0 8px;
}

.nsfw-sim-char-reply p:last-child {
    margin-bottom: 0;
}

.nsfw-sim-turn-foot {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 11.2px;
    color: var(--nsfw-muted);
    padding-top: 4px;
    border-top: 1px dashed var(--nsfw-border);
}

.nsfw-sim-echo {
    color: var(--nsfw-accent);
}

.nsfw-sim-chip.is-pursuit {
    border-color: var(--nsfw-border-strong);
    background: var(--nsfw-accent-soft);
    color: var(--nsfw-ink);
}

/* ── v3.1 意愿表里四态 · 贴身衣袜香氛盲盒拉霸机 · 概率暗癖彩蛋 · GVU九部位体测卡 · 实景物理总账 ── */
.nsfw-will-block {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-top: 6px;
    border-top: 1px dashed var(--nsfw-border);
    min-width: 0;
}

.nsfw-will-wrap {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 5px;
}

.nsfw-will-pill {
    appearance: none;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-surface);
    color: var(--nsfw-ink-soft);
    border-radius: 10px;
    padding: 6px 5px;
    min-height: 33px;
    font-size: 12px;
    line-height: 1.25;
    text-align: center;
    cursor: pointer;
    word-break: break-word;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.nsfw-will-pill:hover {
    background: var(--nsfw-surface-hover);
    color: var(--nsfw-ink);
}

.nsfw-will-pill.is-active {
    background: var(--nsfw-accent-soft);
    border-color: var(--nsfw-border-strong);
    color: var(--nsfw-ink);
    font-weight: 600;
    box-shadow: 0 2px 8px var(--nsfw-accent-glow);
}

.nsfw-mini-gacha-bar {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 9px 10px;
    border-radius: 11px;
    background: linear-gradient(135deg, var(--nsfw-accent-soft), var(--nsfw-surface));
    border: 1px solid var(--nsfw-border-strong);
    min-width: 0;
}

.nsfw-mini-gacha-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
}

.nsfw-mini-gacha-summary {
    font-size: 12.2px;
    line-height: 1.48;
    color: var(--nsfw-ink);
    word-break: break-word;
    padding: 5px 8px;
    border-radius: 8px;
    background: var(--nsfw-bg-elev);
    border: 1px dashed var(--nsfw-border);
}

.nsfw-gacha-viewport {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
}

.nsfw-gacha-section,
.nsfw-egg-section,
.nsfw-gvu-card {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px;
    border-radius: 14px;
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    min-width: 0;
}

.nsfw-gacha-banner {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    min-width: 0;
}

.nsfw-gacha-banner-titles {
    display: flex;
    flex-direction: column;
    gap: 3px;
    flex: 1 1 200px;
    min-width: 0;
}

.nsfw-gacha-banner-titles strong {
    font-size: 13.8px;
    color: var(--nsfw-ink);
    line-height: 1.35;
}

.nsfw-gacha-banner-btns {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
}

.nsfw-gacha-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    min-width: 0;
}

.nsfw-gacha-slot {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 10px 11px;
    border-radius: 12px;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    min-width: 0;
    transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.nsfw-gacha-slot.is-locked {
    border-color: var(--nsfw-gold);
    box-shadow: 0 0 0 1px var(--nsfw-gold-soft);
}

.nsfw-gacha-slot-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
}

.nsfw-gacha-slot-kicker {
    font-size: 11.4px;
    color: var(--nsfw-muted);
    font-weight: 600;
}

.nsfw-gacha-slot-tag {
    font-size: 13.2px;
    color: var(--nsfw-ink);
    line-height: 1.38;
    word-break: break-word;
}

.nsfw-gacha-slot-detail {
    margin: 0;
    font-size: 12.2px;
    line-height: 1.54;
    color: var(--nsfw-ink-soft);
    word-break: break-word;
}

.nsfw-gacha-foot-bar {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 4px;
    border-top: 1px dashed var(--nsfw-border);
}

.nsfw-gacha-inject-btns {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
}

.nsfw-egg-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.nsfw-egg-card {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 9px 11px;
    border-radius: 11px;
    background: var(--nsfw-surface);
    border: 1px solid var(--nsfw-border);
    opacity: 0.72;
    min-width: 0;
    transition: opacity 0.15s ease, border-color 0.15s ease;
}

.nsfw-egg-card.is-on {
    opacity: 1;
    border-color: var(--nsfw-border-strong);
}

.nsfw-egg-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
}

.nsfw-egg-title-check {
    flex: 1 1 160px;
    min-width: 0;
    word-break: break-word;
}

.nsfw-egg-prob-label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 11.8px;
    color: var(--nsfw-muted);
    flex-shrink: 0;
}

.nsfw-egg-prob-input {
    width: 52px;
    min-height: 28px;
    padding: 2px 5px;
    border-radius: 7px;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-bg-elev);
    color: var(--nsfw-ink);
    font-size: 12.5px;
    text-align: center;
}

.nsfw-egg-tease {
    margin: 0;
    font-size: 12.3px;
    line-height: 1.52;
    color: var(--nsfw-ink-soft);
    word-break: break-word;
}

.nsfw-egg-keys {
    font-size: 11.2px;
    color: var(--nsfw-muted);
    word-break: break-word;
}

.nsfw-gvu-matrix {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
    min-width: 0;
}

.nsfw-gvu-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.nsfw-gvu-field > span {
    font-size: 11.6px;
    color: var(--nsfw-muted);
}

.nsfw-gvu-wide-stack {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
}

.nsfw-gvu-tags-summary {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding-top: 2px;
}

.nsfw-sim-scene-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
    padding-bottom: 2px;
    min-width: 0;
}

.nsfw-sim-scene-bar::-webkit-scrollbar {
    display: none;
}

.nsfw-scene-pill {
    flex: none;
    appearance: none;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-surface);
    color: var(--nsfw-ink-soft);
    border-radius: 999px;
    padding: 5px 10px;
    min-height: 30px;
    font-size: 12px;
    white-space: nowrap;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.nsfw-scene-pill.is-active {
    background: var(--nsfw-accent-soft);
    border-color: var(--nsfw-border-strong);
    color: var(--nsfw-ink);
    font-weight: 600;
}

.nsfw-sim-ledger {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding-top: 6px;
    border-top: 1px dashed var(--nsfw-border);
    min-width: 0;
}

.nsfw-ledger-pill {
    font-size: 11.4px;
    line-height: 1.4;
    padding: 3px 8px;
    border-radius: 8px;
    background: var(--nsfw-bg-elev);
    border: 1px solid var(--nsfw-border);
    color: var(--nsfw-ink-soft);
    word-break: break-word;
    max-width: 100%;
}

.nsfw-ledger-pill strong {
    color: var(--nsfw-ink);
    font-weight: 600;
}

/* ── v3.2 物理隔离娱乐面板：「私房手账」信笺纸与涂改印记 ── */
.nsfw-diary-shell {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
}

.nsfw-diary-isolation-note {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    padding: 8px 11px;
    border-radius: 10px;
    border: 1px dashed var(--nsfw-border-strong);
    background: linear-gradient(90deg, var(--nsfw-accent-soft), var(--nsfw-surface));
    color: var(--nsfw-ink-soft);
    font-size: 12px;
    line-height: 1.55;
    word-break: break-word;
}

.nsfw-diary-isolation-note strong {
    color: var(--nsfw-ink);
}

.nsfw-diary-controls {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 11px;
    border-radius: 12px;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-surface);
    min-width: 0;
}

.nsfw-diary-paper {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 15px 16px;
    border-radius: 14px;
    border: 1px solid var(--nsfw-border-strong);
    background:
        repeating-linear-gradient(
            180deg,
            transparent 0px,
            transparent 27px,
            rgba(216, 134, 152, 0.08) 28px
        ),
        var(--nsfw-bg-elev);
    box-shadow: inset 3px 0 0 var(--nsfw-accent-soft);
    min-width: 0;
}

.nsfw-diary-paper-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    padding-bottom: 8px;
    border-bottom: 1px dashed var(--nsfw-border-strong);
}

.nsfw-diary-badge {
    font-size: 11.6px;
    font-weight: 600;
    padding: 2px 9px;
    border-radius: 999px;
    background: var(--nsfw-accent-soft);
    border: 1px solid var(--nsfw-border-strong);
    color: var(--nsfw-ink);
}

.nsfw-diary-owner {
    font-size: 11.5px;
    color: var(--nsfw-muted);
    letter-spacing: 0.03em;
}

.nsfw-diary-paper-body {
    min-width: 0;
    word-break: break-word;
}

.oui-md-subhead {
    margin: 8px 0 4px;
    font-size: 13.5px;
    font-weight: 700;
    color: var(--nsfw-ink);
    letter-spacing: 0.02em;
}

.oui-md-hr {
    border: none;
    border-top: 1px dashed var(--nsfw-border);
    margin: 10px 0;
}

/* ── v3.3 全球性癖偏好区（常规 + 非常规反差）与 16 模板批量随机手账 ── */
.nsfw-kink-block {
    display: flex;
    flex-direction: column;
    gap: 7px;
    padding: 9px 10px;
    border-radius: 12px;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-bg-elev);
    min-width: 0;
}

.nsfw-kink-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
    min-width: 0;
}

.nsfw-kink-head .nsfw-head-actions {
    flex-wrap: wrap;
    min-width: 0;
    max-width: 100%;
}

.nsfw-kink-tools {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
    min-width: 0;
}

.nsfw-kink-tools .nsfw-chip-btn {
    justify-content: center;
    width: 100%;
    min-width: 0;
}

.nsfw-kink-group {
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
}

.nsfw-kink-group-label {
    font-size: 11.2px;
    color: var(--nsfw-muted);
    letter-spacing: 0.02em;
}

.nsfw-kink-wrap {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    min-width: 0;
}

.nsfw-kink-pill {
    appearance: none;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-surface);
    color: var(--nsfw-ink-soft);
    border-radius: 999px;
    padding: 4px 10px;
    min-inline-size: 40px;
    min-block-size: 30px;
    text-align: center;
    font-size: 11.8px;
    font-weight: 500;
    line-height: 1.2;
    cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    max-width: 100%;
    word-break: break-word;
}

.nsfw-kink-pill.is-niche {
    border-style: dashed;
}

.nsfw-kink-pill:hover {
    border-color: var(--nsfw-border-strong);
    color: var(--nsfw-ink);
}

.nsfw-kink-pill.is-active {
    background: var(--nsfw-accent);
    border-style: solid;
    border-color: var(--nsfw-accent);
    color: var(--nsfw-accent-ink);
    font-weight: 600;
}

:where(
    .nsfw-kink-pill,
    .nsfw-will-pill,
    .nsfw-sensory-pill,
    .nsfw-part-pill,
    .nsfw-diary-pin-chip,
    .nsfw-diary-count-btn
):focus-visible {
    outline: 2px solid var(--nsfw-accent);
    outline-offset: 2px;
}

.nsfw-diary-count-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
}

.nsfw-diary-count-pills {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
}

.nsfw-diary-count-btn {
    appearance: none;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-bg-elev);
    color: var(--nsfw-ink-soft);
    border-radius: 999px;
    padding: 3px 9px;
    min-height: 27px;
    font-size: 11.5px;
    cursor: pointer;
}

.nsfw-diary-count-btn.is-active {
    background: var(--nsfw-accent-soft);
    border-color: var(--nsfw-border-strong);
    color: var(--nsfw-ink);
    font-weight: 600;
}

.nsfw-diary-pool-details {
    border-top: 1px dashed var(--nsfw-border);
    padding-top: 7px;
    min-width: 0;
}

.nsfw-diary-pool-summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    font-size: 11.8px;
    color: var(--nsfw-ink-soft);
    cursor: pointer;
    list-style: none;
    flex-wrap: wrap;
}

.nsfw-diary-pool-summary::-webkit-details-marker {
    display: none;
}

.nsfw-diary-pin-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 8px;
    min-width: 0;
}

.nsfw-diary-pin-chip {
    appearance: none;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-bg-elev);
    color: var(--nsfw-ink-soft);
    border-radius: 8px;
    padding: 4px 8px;
    min-height: 29px;
    font-size: 11.5px;
    cursor: pointer;
    max-width: 100%;
    word-break: break-word;
}

.nsfw-diary-pin-chip.is-pinned {
    background: var(--nsfw-accent-soft);
    border-color: var(--nsfw-border-strong);
    color: var(--nsfw-ink);
    font-weight: 600;
}

.nsfw-diary-stack {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
}

.nsfw-diary-card-meta {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
    min-width: 0;
    flex: 1 1 auto;
}

.nsfw-diary-mode-tag {
    font-size: 10.6px;
    padding: 1px 6px;
    border-radius: 999px;
    border: 1px solid var(--nsfw-border);
    color: var(--nsfw-muted);
    background: var(--nsfw-surface);
}

.nsfw-diary-mode-tag.is-pinned {
    border-color: var(--nsfw-border-strong);
    color: var(--nsfw-ink);
    background: var(--nsfw-accent-soft);
}

.nsfw-diary-time-tag {
    font-size: 11px;
    color: var(--nsfw-muted);
}

.nsfw-diary-title {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
    color: var(--nsfw-ink);
    line-height: 1.4;
    word-break: break-word;
}

.nsfw-will-wrap {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 5px;
}

/* ── v3.5 性压抑程度 6 档梯度栏 & 第五步无角色名提示词模板 ── */
.nsfw-repression-block {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 9px 10px;
    border-radius: 12px;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-bg-elev);
    min-width: 0;
}

.nsfw-repression-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
}

.nsfw-repression-wrap {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 5px;
    min-width: 0;
}

.nsfw-repression-pill {
    appearance: none;
    border: 1px solid var(--nsfw-border);
    background: var(--nsfw-surface);
    color: var(--nsfw-ink-soft);
    border-radius: 9px;
    padding: 5px 6px;
    min-block-size: 31px;
    text-align: center;
    font-size: 11.8px;
    font-weight: 500;
    line-height: 1.2;
    cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease, box-shadow 0.14s ease;
    min-width: 0;
    word-break: break-word;
}

.nsfw-repression-pill:hover {
    border-color: var(--nsfw-border-strong);
    color: var(--nsfw-ink);
}

.nsfw-repression-pill.is-active {
    background: var(--nsfw-accent-soft);
    border-color: var(--nsfw-border-strong);
    color: var(--nsfw-ink);
    font-weight: 700;
}

.nsfw-repression-pill[data-rep-lv="1"].is-active,
.nsfw-repression-pill[data-rep-lv="2"].is-active {
    background: rgba(140, 168, 178, 0.18);
    border-color: rgba(140, 168, 178, 0.55);
}

.nsfw-repression-pill[data-rep-lv="4"].is-active,
.nsfw-repression-pill[data-rep-lv="5"].is-active {
    background: var(--nsfw-accent);
    border-color: var(--nsfw-accent);
    color: var(--nsfw-accent-ink);
    box-shadow: 0 2px 10px var(--nsfw-accent-glow);
}

.nsfw-tendency-block {
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
}

.nsfw-template-card {
    padding: 0;
    overflow: hidden;
}

.nsfw-template-summary {
    list-style: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 11px 12px;
    cursor: pointer;
    user-select: none;
    min-width: 0;
}

.nsfw-template-summary::-webkit-details-marker {
    display: none;
}

.nsfw-template-sum-left {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
}

.nsfw-template-sum-left::after {
    content: "▸";
    font-size: 12px;
    color: var(--nsfw-muted);
    display: inline-block;
}

.nsfw-template-card[open] > .nsfw-template-summary .nsfw-template-sum-left::after {
    rotate: 90deg;
}

@media (prefers-reduced-motion: no-preference) {
    .nsfw-template-sum-left::after {
        transition: rotate 0.18s ease;
    }
}

.nsfw-template-body {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 0 12px 12px;
    border-top: 1px dashed var(--nsfw-border);
    padding-top: 9px;
    min-width: 0;
}

.nsfw-template-ta {
    font-size: 12.2px;
    line-height: 1.56;
    min-block-size: 176px;
}

:where(
    .nsfw-repression-pill,
    .nsfw-template-summary
):focus-visible {
    outline: 2px solid var(--nsfw-accent);
    outline-offset: 2px;
}

@media (pointer: coarse) {
    .nsfw-repression-pill,
    .nsfw-kink-pill,
    .nsfw-will-pill,
    .nsfw-sensory-pill,
    .nsfw-part-pill,
    .nsfw-diary-pin-chip,
    .nsfw-diary-count-btn {
        min-block-size: 34px;
    }
}

@media (max-width: 540px) {
    .nsfw-gacha-grid,
    .nsfw-gvu-matrix {
        grid-template-columns: minmax(0, 1fr);
    }
    .nsfw-will-wrap {
        grid-template-columns: repeat(4, minmax(0, 1fr));
    }
}

@media (max-width: 420px) {
    .nsfw-studio-header .nsfw-font-select {
        max-width: 96px;
        padding: 4px 6px;
        font-size: 11.5px;
    }
    .nsfw-studio-header .nsfw-nav-back {
        padding: 4px 8px;
        font-size: 11.8px;
    }
    .nsfw-seg-tab {
        padding: 5px 8px;
        font-size: 11.6px;
    }
    .nsfw-lens-wrap {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .nsfw-repression-wrap {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 4px;
    }
    .nsfw-repression-pill {
        padding: 5px 4px;
        font-size: 11.4px;
    }
    .nsfw-will-wrap {
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 4px;
    }
    .nsfw-will-pill {
        padding: 5px 4px;
        font-size: 11.4px;
    }
    .nsfw-sim-bars {
        grid-template-columns: minmax(0, 1fr);
        gap: 7px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .nsfw-root *,
    .nsfw-root *::before,
    .nsfw-root *::after {
        transition-duration: 0.01ms !important;
        animation-duration: 0.01ms !important;
    }
}
`;
