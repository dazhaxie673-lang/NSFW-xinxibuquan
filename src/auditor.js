/**
 * 原文与新稿对比视图（精简纯净版：已彻底移除一切生硬的流派预设标签与冰冷评分表）。
 */

import { diffLines, diffWordsWithSpace } from './vendor/openui-runtime.js';

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

/**
 * 渲染干净直观的原文对比视图：
 * - 续写模式：顶部展示保留不动的原条目上文，下方高亮本次新增或修改的部位小节；
 * - 全篇复写模式：对比原第三人称/旧格式条目与新第一人称 Markdown 自述。
 */
export function renderDiffViewHtml({
    baseText = '',
    beforeText = '',
    afterText = '',
    isRewrite = true,
}) {
    if (!afterText.trim()) {
        return '<div class="oui-empty"><p class="oui-empty-desc">生成自述后，可在这里对照原文查看改动。</p></div>';
    }

    const baseChars = baseText.trim().length;
    const banner = !isRewrite && baseChars > 0
        ? `
        <div class="oui-diff-banner">
            <div class="oui-diff-banner-title">原文已有部分（${baseChars} 字原封不动保留）</div>
            <div class="oui-diff-banner-body">${escapeHtml(baseText.slice(0, 220))}${baseText.length > 220 ? '……' : ''}</div>
        </div>`
        : '';

    let diffBody = '';
    if (!beforeText.trim()) {
        diffBody = afterText.split(/\r?\n/).map(line => (
            line.trim() === ''
                ? '<div class="oui-diff-line is-ctx">&nbsp;</div>'
                : `<div class="oui-diff-line is-add"><span class="oui-diff-sign">+</span><span class="oui-pre-wrap">${escapeHtml(line)}</span></div>`
        )).join('');
    } else {
        const parts = diffLines(beforeText.trim(), afterText.trim());
        const chunks = [];
        for (let i = 0; i < parts.length; i += 1) {
            const cur = parts[i];
            const next = parts[i + 1];
            if (cur.removed && next && next.added) {
                const wordDiff = diffWordsWithSpace(cur.value, next.value);
                const inlineHtml = wordDiff.map(w => {
                    if (w.added) return `<ins class="oui-w-add">${escapeHtml(w.value)}</ins>`;
                    if (w.removed) return `<del class="oui-w-del">${escapeHtml(w.value)}</del>`;
                    return escapeHtml(w.value);
                }).join('');
                chunks.push(`<div class="oui-diff-line is-mod"><span class="oui-diff-sign">改</span><span class="oui-pre-wrap">${inlineHtml}</span></div>`);
                i += 1;
            } else if (cur.added) {
                chunks.push(`<div class="oui-diff-line is-add"><span class="oui-diff-sign">+</span><span class="oui-pre-wrap">${escapeHtml(cur.value.replace(/\n$/, ''))}</span></div>`);
            } else if (cur.removed) {
                chunks.push(`<div class="oui-diff-line is-del"><span class="oui-diff-sign">删</span><span class="oui-pre-wrap">${escapeHtml(cur.value.replace(/\n$/, ''))}</span></div>`);
            } else {
                chunks.push(`<div class="oui-diff-line is-ctx"><span class="oui-diff-sign">·</span><span class="oui-pre-wrap">${escapeHtml(cur.value.replace(/\n$/, ''))}</span></div>`);
            }
        }
        diffBody = chunks.join('');
    }

    const subtitle = isRewrite
        ? '借鉴原文全部事实 · 整篇复写为第一人称 Markdown 自述'
        : '保留第一人称原文 · 末尾无缝续写身体部位';

    return `
    <div class="oui-diff-wrap">
        <div class="oui-diff-head">
            <span>${subtitle}</span>
            <span>共 ${afterText.length} 字</span>
        </div>
        ${banner}
        <div class="oui-diff-box">${diffBody}</div>
    </div>`;
}
