/**
 * 智能人设嗅探配菜、续写衔接品控体检仪（人称衔接 / 反解剖套话 / 古风穿帮雷达 / 常驻 Token 预算）与高精度 Diff 引擎。
 */

import { diffLines, diffWordsWithSpace } from './vendor/openui-runtime.js';
import { estimateTokens } from './llm.js';
import { MODULE_INDEX, orderedModules } from './modules.js';

/** 一键流派配菜预设包 */
export const MODULE_PRESETS = [
    {
        id: 'core4',
        label: '核心四件套',
        tag: '轻量必选',
        desc: '最能立住床第辨识度的四块（肉体 + 敏感带 + 心理防线 + 前戏语癖），省 Token 首选。',
        modules: ['body_detail', 'erogenous', 'psychology', 'foreplay_talk'],
    },
    {
        id: 'icequeen',
        label: '高岭之花破防',
        tag: '高傲/清冷',
        desc: '专攻端架子、高自尊、师尊/长官/大小姐从死撑体面到步步失守的反差。',
        modules: ['erogenous', 'psychology', 'limits', 'asking', 'kinks', 'aftercare'],
    },
    {
        id: 'temptress',
        label: '主动撩拨掌控',
        tag: '钓系/占有',
        desc: '突出主动试探微动作、勾人借口、前戏奉仕主导权与吃醋讨债。',
        modules: ['body_detail', 'libido', 'initiative', 'foreplay_talk', 'positions', 'jealousy'],
    },
    {
        id: 'innocent',
        label: '青涩初开反差',
        tag: '纯情/规训',
        desc: '刻画严苛规训或经验空白下的私密想象、隐忍破绽与事后关系患得患失。',
        modules: ['body_detail', 'privates', 'libido', 'history', 'psychology', 'relationship'],
    },
    {
        id: 'private_ledger',
        label: '独处私密底账',
        tag: '起居/暗涌',
        desc: '不依赖对手戏也能成立的个人身体隐私、自慰防人生态与隐秘癖好。',
        modules: ['body_detail', 'privates', 'libido', 'masturbation', 'kinks', 'aftercare'],
    },
    {
        id: 'full16',
        label: '16 块全量深渊',
        tag: '单独角色书推荐',
        desc: '全切面高密补全，最适合搭配「生成单独角色世界书」按五大分组自动拆成独立绿灯条目！',
        modules: Array.from(MODULE_INDEX.keys()),
    },
];

const PERSONA_RULES = [
    {
        pattern: /冷|傲|威严|自持|端庄|规矩|体面|清高|师尊|家主|长官|舰长|大小姐|高傲|克制|禁欲|严肃/,
        picks: ['psychology', 'asking', 'limits', 'aftercare'],
        reason: '原条目呈现自持/高自尊特质 → 重点补【心理防线】【索要与拒绝】【事后遮掩】拉满破防反差',
    },
    {
        pattern: /医|剑|武|刀|枪|工匠|疤|伤|茧|常年|练|战|猎|骑士|机甲|劳作/,
        picks: ['body_detail', 'erogenous', 'positions'],
        reason: '原条目含职业体魄/伤痕起居细节 → 推荐【肉体特征】【敏感带与开关】从发力与留痕处推演反差敏感点',
    },
    {
        pattern: /羞|怯|纯|未婚|闺秀|少女|拘谨|脸红|胆小|单纯|保守|清白|懵懂/,
        picks: ['history', 'libido', 'psychology', 'relationship'],
        reason: '原条目偏青涩/保守规训 → 推荐【性爱履历】【性欲底色】【事后关系变化】刻画懵懂期待与羞耻忍耐',
    },
    {
        pattern: /媚|撩|主动|风流|妖|狐|魅|游刃有余|调戏|笑意|勾|姐姐|熟稔/,
        picks: ['initiative', 'foreplay_talk', 'positions', 'jealousy'],
        reason: '原条目具撩拨/掌控气质 → 推荐【勾引与主动】【前戏与语癖】【体位与玩法】',
    },
    {
        pattern: /独占|嫉妒|吃醋|偏执|护短|执念|唯一|背叛|占有|孤僻|安全感/,
        picks: ['jealousy', 'limits', 'relationship', 'kinks'],
        reason: '原条目暗含强烈情感执念/防御 → 推荐【独占与嫉妒】【界限与雷区】【隐秘性癖】',
    },
    {
        pattern: /独居|夜深|压抑|寡|孤|锁门|暗自|秘密|寝室|厢房/,
        picks: ['libido', 'masturbation', 'kinks'],
        reason: '原条目有独处压抑语境 → 推荐【性欲底色】【自慰生态】【隐秘性癖】补齐私下排解细节',
    },
];

/**
 * 毫秒级本地人设灵魂嗅探：分析所选角色条目文本，智能推荐 5-6 个最出彩的续写模块并给出理由。
 */
export function recommendModulesForEntry({ baseText = '', cardText = '' }) {
    const corpus = `${baseText}\n${cardText}`.trim();
    const scores = new Map();
    const reasons = [];

    const bump = (id, weight) => {
        scores.set(id, (scores.get(id) ?? 0) + weight);
    };

    // 基础保底权重
    bump('body_detail', 2);
    bump('erogenous', 2.5);
    bump('psychology', 2.5);
    bump('foreplay_talk', 2);

    for (const rule of PERSONA_RULES) {
        const hits = (corpus.match(new RegExp(rule.pattern.source, 'g')) || []).length;
        if (hits > 0) {
            const boost = Math.min(6, 2 + hits);
            for (const id of rule.picks) bump(id, boost);
            reasons.push(rule.reason);
        }
    }

    const ranked = [...scores.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([id]) => id);

    const ordered = orderedModules(ranked).map(m => m.id);
    return {
        moduleIds: ordered,
        reasons: reasons.length > 0
            ? reasons.slice(0, 3)
            : ['未检出极端标签，已按黄金四维（肉体 + 敏感带 + 心理防线 + 前戏语癖）均衡配菜'],
    };
}

const BANNED_CLINICAL_WORDS = [
    '生殖器', '阴道分泌物', '性交', '交配', '荷尔蒙', '多巴胺', '性器官', '阴部解剖', '妇科',
];

const BANNED_CLICHE_WORDS = [
    '白幼瘦', '馒头型', '蝴蝶型', '母狗', '很性感', '非常性感', '很舒服', '非常舒服',
    '欲罢不能', '销魂蚀骨', '那一天', '有一次他', '记得那次',
];

const ANCIENT_WORLD_SIGNALS = /银针|药庐|师尊|仙门|灵力|真气|王府|镖局|掌柜|道袍|剑修|圣女|皇宫|古琴|烛火|木闩|厢房|医馆|少侠|公子|小姐|丫鬟|灵兽|魔尊/;
const MODERN_ANACHRONISM_WORDS = [
    '蕾丝', '尼龙', '丝袜', '胸罩', '文胸', '安全套', '避孕套', '手机', '微信', '电脑',
    '沙发', '空调', '电灯', '马桶', '淋浴喷头', '内衣扣', '衬衫纽扣', '高跟鞋', '西装',
];

/**
 * 续写成果全方位品控体检仪：
 * 1. 人称衔接一致性（第三人称原文续写是否漏出第一人称叙述，反之亦然）
 * 2. 解剖教科书腔 & 空洞网文套话雷达
 * 3. 古风/仙侠条目现代词穿帮雷达（独创！）
 * 4. 一次性故事化违规检测
 * 5. 跑团触发式结构（「当……时」）密度评估
 * 6. 蓝灯常驻条目 Token 膨胀预警
 */
export function auditContinuation({
    entryBaseText = '',
    resultText = '',
    expectedPerson = 'third', // 'first' | 'third'
    isFullRewrite = false,
    isConstantEntry = false,
}) {
    const text = String(resultText ?? '').trim();
    if (!text) {
        return { score: 0, grade: '—', checks: [], fixPrompts: [], stats: { chars: 0, tokens: 0, combinedTokens: 0 } };
    }

    const checks = [];
    const fixPrompts = [];
    let score = 100;

    // 剥离对白引号内容后检查叙述人称
    const outsideQuotes = text.replace(/[「『“"][^」』”"]*[」』”"]/g, '');

    if (expectedPerson === 'third') {
        const firstLeaks = (outsideQuotes.match(/(?:^|[，。；\n\s])我(?:是|的|在|会|常|最|平时|身上|心底)/g) || []).length;
        if (firstLeaks >= 3) {
            score -= 16;
            checks.push({
                tone: 'warn',
                title: `人称衔接跳戏（检出 ${firstLeaks} 处第一人称「我」）`,
                detail: '原条目是第三人称，但续写段落里出现了旁白「我」（非台词），拼在一起会有人称割裂感。',
            });
            fixPrompts.push('把续写正文中所有非台词引号内的第一人称「我」统一改为顺应原条目的第三人称叙述，保留台词引号内的「我」。');
        } else {
            checks.push({
                tone: 'ok',
                title: '第三人称续写衔接自然',
                detail: '叙述主语与原条目保持一致，无突兀人称跳变。',
            });
        }
    } else {
        const thirdLeaks = (outsideQuotes.match(/她(?:是|的|在|会|常|身上|心底)|这位角色|该角色/g) || []).length;
        if (thirdLeaks >= 2) {
            score -= 16;
            checks.push({
                tone: 'warn',
                title: `第一人称纯度警告（检出 ${thirdLeaks} 处「她/该角色」旁白）`,
                detail: '当前设定为第一人称「我」自述，但混入了第三人称旁白词。',
            });
            fixPrompts.push('彻底清除所有「她」「该角色」等第三人称旁白，通篇统一改为角色本人「我」的口吻自述。');
        } else {
            checks.push({
                tone: 'ok',
                title: '第一人称「我」口吻纯粹',
                detail: '通篇保持角色本人自述视角，无旁白跳戏。',
            });
        }
    }

    // 解剖学与网文套话检测
    const clinicalHits = BANNED_CLINICAL_WORDS.filter(w => text.includes(w));
    const clicheHits = BANNED_CLICHE_WORDS.filter(w => text.includes(w));
    if (clinicalHits.length > 0 || clicheHits.length > 0) {
        const allHits = [...clinicalHits, ...clicheHits];
        score -= Math.min(24, allHits.length * 6);
        checks.push({
            tone: 'error',
            title: `检出解剖腔或网文套话（${allHits.join('、')}）`,
            detail: '违反「感官替代解剖学 / 禁空洞套话」铁律，建议用温度、气味、肌肉微动作替换。',
        });
        fixPrompts.push(`删改并替换掉文中的套话/解剖词（${allHits.join('、')}），改用具体的体温、湿度、呼吸节奏与肌肉微动作白描，绝不写成单次回忆故事。`);
    } else {
        checks.push({
            tone: 'ok',
            title: '零教科书解剖腔 · 零低俗套话',
            detail: '未检出禁用医学术语或空洞网文标签。',
        });
    }

    // 古风/仙侠防现代词穿帮雷达
    if (ANCIENT_WORLD_SIGNALS.test(entryBaseText)) {
        const modernHits = MODERN_ANACHRONISM_WORDS.filter(w => text.includes(w));
        if (modernHits.length > 0) {
            score -= Math.min(20, modernHits.length * 7);
            checks.push({
                tone: 'error',
                title: `古风/奇幻穿帮预警（检出现代词：${modernHits.join('、')}）`,
                detail: '原条目具有古风/仙侠/架空特征，续写中混入了现代器物或织物词汇！',
            });
            fixPrompts.push(`原设定为古风/架空世界观，请把穿帮的现代词汇（${modernHits.join('、')}）全部替换为符合时代背景的古典衣料（如小衣、亵裤、罗袜、丝绦）与器物。`);
        } else {
            checks.push({
                tone: 'ok',
                title: '古风/架空语境零穿帮',
                detail: '自动识别原条目为古典/奇幻语境，未检出现代工业词汇穿帮。',
            });
        }
    }

    // 整篇重铸模式下检查原文关键数字/专有名词锚点是否丢失
    if (isFullRewrite && entryBaseText.trim()) {
        const anchors = extractFactAnchors(entryBaseText);
        const missing = anchors.filter(a => !text.includes(a));
        if (missing.length > 0) {
            score -= Math.min(25, missing.length * 5);
            checks.push({
                tone: 'warn',
                title: `整篇重铸疑似遗漏 ${missing.length} 个原文锚点`,
                detail: `未在重铸稿中直接找到：${missing.slice(0, 8).join('、')}`,
            });
            fixPrompts.push(`补回原条目中被遗漏的事实细节：${missing.slice(0, 8).join('、')}，确保原设定事实零丢失。`);
        } else if (anchors.length > 0) {
            checks.push({
                tone: 'ok',
                title: `原文事实锚点全数保留（${anchors.length}/${anchors.length}）`,
                detail: `已核验保留：${anchors.slice(0, 6).join('、')}`,
            });
        }
    }

    // 触发式结构密度检测
    const triggerPatterns = (text.match(/当[^，。\n]{2,20}时|一旦[^，。\n]{2,18}|若是[^，。\n]{2,18}|每逢[^，。\n]{2,18}|被[^，。\n]{2,16}时/g) || []).length;
    if (triggerPatterns >= 3) {
        checks.push({
            tone: 'ok',
            title: `跑团触发结构充沛（${triggerPatterns} 处条件反射锚点）`,
            detail: '具备清晰的「刺激 → 反应」因果链，跑团模型极易对号入座调用。',
        });
    } else {
        score -= 8;
        checks.push({
            tone: 'warn',
            title: `条件触发句式偏少（仅 ${triggerPatterns} 处）`,
            detail: '建议增加「当伴侣[具体动作]时，会[生理破绽]，继而[语癖反应]」结构以提升跑团表现。',
        });
        fixPrompts.push('在各模块中强化「当伴侣[具体动作]时 → 生理反应 → 心理/语言反应」的条件触发句式，让跑团模型更容易调用。');
    }

    // 上下文 Token 预算与蓝灯常驻提醒
    const baseTokens = estimateTokens(entryBaseText);
    const addTokens = estimateTokens(text);
    const combinedTokens = isFullRewrite ? addTokens : baseTokens + addTokens;

    if (isConstantEntry && combinedTokens > 950) {
        checks.push({
            tone: 'warn',
            title: `蓝灯常驻条目体积提醒（合体约 ${combinedTokens} Tokens）`,
            detail: '目标条目为「常驻 (Constant)」，每轮日常聊天都会消耗上下文。强烈建议下方落盘模式改选「生成单独角色世界书」或「同书独立绿灯子条目」！',
        });
    } else {
        checks.push({
            tone: 'ok',
            title: `上下文预算健康（续写约 +${addTokens} Tokens，合体约 ${combinedTokens} Tokens）`,
            detail: '字数密度适中，不会挤占正常剧情记忆窗口。',
        });
    }

    score = Math.max(0, Math.min(100, score));
    const grade = score >= 92 ? 'S · 典藏级' : score >= 82 ? 'A · 优良' : score >= 68 ? 'B · 可微调' : 'C · 建议返修';

    return {
        score,
        grade,
        checks,
        fixPrompts,
        stats: {
            chars: text.length,
            tokens: addTokens,
            baseTokens,
            combinedTokens,
        },
    };
}

/** 提取原文中的关键事实锚点（书名号/引号专名、年龄数字量词等） */
export function extractFactAnchors(text) {
    const src = String(text ?? '');
    const set = new Set();
    for (const m of src.matchAll(/[「『《“"]([^」』》”"\n]{2,10})[」』》”"]/g)) {
        set.add(m[1].trim());
    }
    for (const m of src.matchAll(/(?:[一二三四五六七八九十百两\d]{1,4})(?:岁|年|寸|尺|两|成|道|处)/g)) {
        if (m[0].length >= 2) set.add(m[0]);
    }
    return [...set].slice(0, 14);
}

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

/**
 * 渲染可视化 Diff 对比视图：
 * - 在默认「原条目续写模式」下：顶部展示带锁保护的「原条目上文（100% 零改动保留）」，下方对比「旧续写段 vs 新续写段」（若首次续写则高亮全部新增模块）；
 * - 在「多版本对比 (vA vs vB)」或「整篇重铸模式」下：展示词级红绿增删对比！
 */
export function renderDiffViewHtml({
    baseText = '',
    beforeText = '',
    afterText = '',
    modeLabel = '原条目无缝续写预览',
    preserveBaseBanner = true,
}) {
    if (!afterText.trim()) {
        return '<div class="oui-empty-state"><p class="oui-empty-sub">生成续写内容后，此处展示与原条目或历史版本的逐词差异对比。</p></div>';
    }

    const baseChars = baseText.trim().length;
    const banner = preserveBaseBanner && baseChars > 0
        ? `
        <div class="oui-diff-preserved">
            <div class="oui-diff-preserved-head mono">
                <span>🔒 原角色条目上文 · 100% 原封不动（${baseChars} 字零删改）</span>
                <span>UNTOUCHED BASE</span>
            </div>
            <div class="oui-diff-preserved-preview">${escapeHtml(baseText.slice(0, 260))}${baseText.length > 260 ? ' ……（上文完整保留）' : ''}</div>
        </div>`
        : '';

    let diffBody = '';
    if (!beforeText.trim()) {
        // 首次纯新增续写
        const lines = afterText.split(/\r?\n/).map(line => (
            line.trim() === ''
                ? '<div class="oui-diff-line is-ctx">&nbsp;</div>'
                : `<div class="oui-diff-line is-add"><span class="oui-diff-sign mono">+</span><span>${escapeHtml(line)}</span></div>`
        )).join('');
        diffBody = lines;
    } else {
        // 词级/行级混合高精度对比
        const parts = diffLines(beforeText.trim(), afterText.trim());
        const chunks = [];
        for (let i = 0; i < parts.length; i += 1) {
            const cur = parts[i];
            const next = parts[i + 1];
            if (cur.removed && next && next.added) {
                // 相邻删改块做词级精细高亮
                const wordDiff = diffWordsWithSpace(cur.value, next.value);
                const inlineHtml = wordDiff.map(w => {
                    if (w.added) return `<ins class="oui-w-add">${escapeHtml(w.value)}</ins>`;
                    if (w.removed) return `<del class="oui-w-del">${escapeHtml(w.value)}</del>`;
                    return escapeHtml(w.value);
                }).join('');
                chunks.push(`<div class="oui-diff-line is-mod"><span class="oui-diff-sign mono">±</span><span class="oui-pre-wrap">${inlineHtml}</span></div>`);
                i += 1;
            } else if (cur.added) {
                chunks.push(`<div class="oui-diff-line is-add"><span class="oui-diff-sign mono">+</span><span class="oui-pre-wrap">${escapeHtml(cur.value.replace(/\n$/, ''))}</span></div>`);
            } else if (cur.removed) {
                chunks.push(`<div class="oui-diff-line is-del"><span class="oui-diff-sign mono">−</span><span class="oui-pre-wrap">${escapeHtml(cur.value.replace(/\n$/, ''))}</span></div>`);
            } else {
                chunks.push(`<div class="oui-diff-line is-ctx"><span class="oui-diff-sign mono">·</span><span class="oui-pre-wrap">${escapeHtml(cur.value.replace(/\n$/, ''))}</span></div>`);
            }
        }
        diffBody = chunks.join('');
    }

    return `
    <div class="oui-diff-wrap">
        <div class="oui-block-head mono">
            <span>DIFF INSPECTOR · ${escapeHtml(modeLabel)}</span>
            <span>+${afterText.length} CHARS</span>
        </div>
        ${banner}
        <div class="oui-diff-box">${diffBody}</div>
    </div>`;
}
