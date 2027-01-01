/**
 * 原文对比视图 & 成稿「去古风串味 / 去AI八股 / 伴侣边界」实时体检雷达 (v2.4)
 */

import { diffLines, diffWordsWithSpace } from './vendor/openui-runtime.js';

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

const ARCHAIC_EROTIC_TOKENS = [
    '亵裤', '小衣', '肚兜', '罗裙', '卧榻', '榻上', '铜镜',
    '男女之事', '未经人事', '云雨', '巫山', '床第',
    '花唇', '花心', '花径', '花核', '春水', '玉液', '琼浆',
    '茱萸', '菊穴', '甬道', '物什', '甚是', '偏生', '羞煞', '那厮', '一炷香',
];

const AI_CLICHE_PATTERNS = [
    { label: '不是…而是…', re: /不是[^，。；\n]{1,16}而是/ },
    { label: '与其说…不如说…', re: /与其说[^，。；\n]{1,16}不如说/ },
    { label: '嘴角勾起', re: /嘴角勾起/ },
    { label: '眼底闪过一丝', re: /眼底闪过一丝/ },
    { label: '泛起涟漪', re: /石子投入|泛起(?:层层)?涟漪/ },
    { label: '空气/时间凝固', re: /(?:空气|时间)仿佛(?:凝固|静止)/ },
    { label: '身体比大脑先一步', re: /身体比大脑先一步/ },
    { label: '指节泛白', re: /指节泛白/ },
    { label: '喉结滚动', re: /喉结(?:微)?滚/ },
    { label: '眸色暗沉', re: /眸色(?:一沉|暗沉)/ },
    { label: '几不可察', re: /几不可察/ },
    { label: '不容置疑', re: /不容置疑/ },
    { label: '小兽比喻', re: /(?:像|宛如|如同)[^，。；\n]{0,6}小兽/ },
    { label: '防线崩塌/溃不成军', re: /防线崩塌|溃不成军|理智断了弦/ },
    { label: '恰到好处/艺术品', re: /恰到好处|宛如艺术品/ },
    { label: '生硬医学/激素词', re: /阴道分泌物|生殖器官|多巴胺|荷尔蒙|肾上腺素/ },
];

const PARTNER_LEAK_TOKENS = [
    '被他', '他的手', '他的舌', '他的指', '他的唇', '他的肉棒', '他的鸡巴', '求他', '和他做', '每次他',
];

const WORLDBOOK_POLLUTION_PATTERNS = [
    { label: '删除线涂改符号(~~)', re: /~~[^~\n]+~~/ },
    { label: '锁死凌晨即时时间点', re: /凌晨三点|03:\d\d|刚醒过来不到五分钟/ },
];

/**
 * 毫秒级本地扫描世界书成稿中是否混入了时代错位古风词、AI 八股陈词、越界伴侣词或会污染酒馆正文的特殊排版/单时间点外壳
 */
export function auditProseHygiene(text = '', {
    allowArchaic = false,
    allowClinical = false,
    hasExplicitPartner = false,
    entryBaseText = '',
} = {}) {
    const sample = String(text ?? '').trim();
    if (!sample) {
        return { clean: true, totalHits: 0, archaicHits: [], clicheHits: [], partnerHits: [], pollutionHits: [], allHits: [], summaryForPrompt: '' };
    }

    const sourceCanon = String(entryBaseText ?? '');
    const archaicHits = [];
    if (!allowArchaic) {
        for (const token of ARCHAIC_EROTIC_TOKENS) {
            if (sample.includes(token) && !sourceCanon.includes(token)) {
                archaicHits.push(token);
            }
        }
    }

    const clicheHits = [];
    for (const item of AI_CLICHE_PATTERNS) {
        if (allowClinical && item.label === '生硬医学/激素词') continue;
        if (item.re.test(sample)) {
            clicheHits.push(item.label);
        }
    }

    const partnerHits = [];
    if (!hasExplicitPartner) {
        for (const token of PARTNER_LEAK_TOKENS) {
            if (sample.includes(token)) {
                partnerHits.push(token);
            }
        }
    }

    const pollutionHits = [];
    for (const item of WORLDBOOK_POLLUTION_PATTERNS) {
        if (item.re.test(sample)) {
            pollutionHits.push(item.label);
        }
    }

    const allHits = [...pollutionHits, ...archaicHits, ...clicheHits, ...partnerHits];
    const summaryLines = [];
    if (pollutionHits.length > 0) {
        summaryLines.push(`- 混入了不适合写进世界书的小剧场符号或锁死时间点：${pollutionHits.join('、')}（必须洗为干净、无删除线、全时间线通用的常态准确自述）`);
    }
    if (archaicHits.length > 0) {
        summaryLines.push(`- 混入了时代错位的古风/旧话本词：${archaicHits.join('、')}`);
    }
    if (clicheHits.length > 0) {
        summaryLines.push(`- 混入了 AI 网文八股或医学套词：${clicheHits.join('、')}`);
    }
    if (partnerHits.length > 0) {
        summaryLines.push(`- 原设未写明伴侣却出现了疑似既定伴侣字眼：${partnerHits.join('、')}`);
    }

    return {
        clean: allHits.length === 0,
        totalHits: allHits.length,
        archaicHits,
        clicheHits,
        partnerHits,
        pollutionHits,
        allHits,
        summaryForPrompt: summaryLines.join('\n'),
    };
}

/**
 * 渲染成稿顶部的轻量文风体检与一键改风/洗稿操作条
 */
export function renderHygieneStripHtml(audit, { interactive = true } = {}) {
    if (!audit) return '';

    if (audit.clean) {
        return `
        <div class="oui-hygiene-bar is-clean">
            <span class="oui-hygiene-status">✓ 时代用词干净 · 零八股零串味</span>
            ${interactive ? `
            <div class="oui-hygiene-actions">
                <button type="button" class="oui-hygiene-btn" data-action="restyle-current-draft" title="保留全部部位与事实，按当前选定的文风重新润色整篇语感">按当前文风改写</button>
            </div>` : ''}
        </div>`;
    }

    const previewChips = audit.allHits.slice(0, 5).map(w => `<span class="oui-hit-tag">${escapeHtml(w)}</span>`).join('');
    const more = audit.allHits.length > 5 ? `<span class="oui-hit-more">+${audit.allHits.length - 5}</span>` : '';

    return `
    <div class="oui-hygiene-bar is-warn">
        <div class="oui-hygiene-findings">
            <span class="oui-hygiene-warn-label">检出 ${audit.totalHits} 处串味/八股：</span>
            ${previewChips}${more}
        </div>
        ${interactive ? `
        <div class="oui-hygiene-actions">
            <button type="button" class="oui-hygiene-btn is-fix" data-action="polish-hygiene-now">一键洗去古风/AI味</button>
            <button type="button" class="oui-hygiene-btn" data-action="restyle-current-draft">按当前文风改写</button>
        </div>` : ''}
    </div>`;
}

/**
 * 渲染干净直观的原文对比视图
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
