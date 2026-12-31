/**
 * 正反双面交互式 SVG 人体敏感热区图 & 死穴梯度拓扑器 (v3.0)：
 * - 告别枯燥的 18 项填表式勾选，直接在「正面轮廓 / 背面与声息轮廓」上点选全身 18 处细腻部位；
 * - 支持为任意已选部位一键赋予梯度等级：「常规敏感 · / 🔥致命死穴 / ⚡嘴硬破绽 / 🔒羞耻禁区」；
 * - 窄屏 (360px) 自适应双列紧凑排布 + 键盘与无障碍焦点完整可达。
 */

import { MODULE_INDEX, MODULES } from './modules.js';
import { SENSITIVITY_TIER_INDEX } from './narrative-lenses.js';

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/**
 * 18 个精细部位在双面剪影画布 (viewBox="0 0 320 340") 上的空间坐标锚点
 * 左半画布 (x: 16..154) = 正面躯体剪影；右半画布 (x: 166..304) = 背面与声息余韵剪影
 */
export const BODY_MAP_HOTSPOTS = [
    // ── 左半：正面剪影 (center x = 86) ──
    { id: 'eyes_gaze', side: 'front', x: 77, y: 40, r: 8, labelX: 20, labelY: 36, align: 'start' },
    { id: 'ears_breath', side: 'front', x: 103, y: 44, r: 7, labelX: 148, labelY: 36, align: 'end' },
    { id: 'lips_tongue', side: 'front', x: 86, y: 55, r: 7, labelX: 20, labelY: 56, align: 'start' },
    { id: 'neck_collar', side: 'front', x: 86, y: 76, r: 9, labelX: 148, labelY: 74, align: 'end' },
    { id: 'breasts_nipples', side: 'front', x: 86, y: 112, r: 13, labelX: 20, labelY: 110, align: 'start' },
    { id: 'wrists_fingers', side: 'front', x: 46, y: 174, r: 8, labelX: 14, labelY: 174, align: 'start' },
    { id: 'waist_belly', side: 'front', x: 86, y: 148, r: 11, labelX: 148, labelY: 144, align: 'end' },
    { id: 'vulva_scent', side: 'front', x: 86, y: 184, r: 10, labelX: 148, labelY: 176, align: 'end' },
    { id: 'clit_switch', side: 'front', x: 76, y: 193, r: 7, labelX: 14, labelY: 198, align: 'start' },
    { id: 'inner_depth', side: 'front', x: 96, y: 195, r: 7, labelX: 148, labelY: 198, align: 'end' },
    { id: 'thighs_inner', side: 'front', x: 86, y: 232, r: 11, labelX: 20, labelY: 234, align: 'start' },
    { id: 'calves_feet', side: 'front', x: 86, y: 300, r: 11, labelX: 20, labelY: 302, align: 'start' },

    // ── 右半：背面剪影与声息余韵 (center x = 234) ──
    { id: 'shoulders_back', side: 'back', x: 234, y: 104, r: 13, labelX: 298, labelY: 100, align: 'end' },
    { id: 'hips_glutes', side: 'back', x: 234, y: 182, r: 14, labelX: 298, labelY: 178, align: 'end' },
    { id: 'backdoor', side: 'back', x: 234, y: 198, r: 8, labelX: 176, labelY: 202, align: 'start' },
    // 声息与余韵三枚环绕氛围锚点
    { id: 'moans_dirtytalk', side: 'vibe', x: 204, y: 52, r: 9, labelX: 174, labelY: 36, align: 'start' },
    { id: 'posture_habit', side: 'vibe', x: 274, y: 142, r: 9, labelX: 306, labelY: 142, align: 'end' },
    { id: 'climax_afterglow', side: 'vibe', x: 234, y: 266, r: 11, labelX: 298, labelY: 270, align: 'end' },
];

/**
 * 渲染正反双面女性人体艺术剪影 + 18 处触感热区 + 已选部位死穴分级条
 */
export function renderSensualBodyMapHtml({
    selectedIds = [],
    zoneRatings = {},
    activeFocusId = '',
} = {}) {
    const selectedSet = new Set(selectedIds);

    const hotspotNodes = BODY_MAP_HOTSPOTS.map(spot => {
        const mod = MODULE_INDEX.get(spot.id);
        if (!mod) return '';
        const isSelected = selectedSet.has(spot.id);
        const tier = isSelected ? (zoneRatings[spot.id] || 'normal') : 'off';
        const isFocused = activeFocusId === spot.id;
        const tierMeta = SENSITIVITY_TIER_INDEX.get(tier);
        const badgeIcon = isSelected && tier !== 'normal' && tierMeta ? tierMeta.icon : '';

        return `
        <g
            class="nsfw-bmap-spot ${isSelected ? 'is-on' : ''} tier-${escapeHtml(tier)} ${isFocused ? 'is-focused' : ''}"
            data-bmap-spot="${escapeHtml(spot.id)}"
            role="button"
            tabindex="0"
            aria-pressed="${isSelected}"
            aria-label="${escapeHtml(mod.name)}${isSelected ? `（已选·${tierMeta?.label || '常规敏感'}）` : '（未选）'}"
        >
            <line
                class="nsfw-bmap-leader"
                x1="${spot.x}"
                y1="${spot.y}"
                x2="${spot.align === 'start' ? spot.labelX + 26 : spot.labelX - 26}"
                y2="${spot.labelY - 2}"
            />
            <circle class="nsfw-bmap-halo" cx="${spot.x}" cy="${spot.y}" r="${spot.r + 4}" />
            <circle class="nsfw-bmap-core" cx="${spot.x}" cy="${spot.y}" r="${spot.r}" />
            <text
                class="nsfw-bmap-label"
                x="${spot.labelX}"
                y="${spot.labelY}"
                text-anchor="${spot.align}"
            >${badgeIcon}${escapeHtml(mod.short)}</text>
        </g>`;
    }).join('');

    // 下方「已选部位 · 一键标记致命死穴/嘴硬破绽/羞耻禁区」条
    const orderedSelected = MODULES.filter(m => selectedSet.has(m.id));
    const ratingRows = orderedSelected.length === 0
        ? '<div class="nsfw-help-note">点选上方人体剪影上的发光锚点即可选中部位；选中后可在下方一键标定她的「🔥致命死穴 / ⚡嘴硬破绽 / 🔒羞耻禁区」。</div>'
        : orderedSelected.map(mod => {
            const curTier = zoneRatings[mod.id] || 'normal';
            const tierMeta = SENSITIVITY_TIER_INDEX.get(curTier) || SENSITIVITY_TIER_INDEX.get('normal');
            return `
            <div class="nsfw-tier-chip tier-${escapeHtml(curTier)}">
                <button
                    type="button"
                    class="nsfw-tier-cycle-btn"
                    data-tier-cycle="${escapeHtml(mod.id)}"
                    title="点击切换该部位敏感梯度：常规敏感 → 🔥致命死穴 → ⚡嘴硬破绽 → 🔒羞耻禁区"
                >
                    <span class="nsfw-tier-part">${escapeHtml(mod.short)}</span>
                    <span class="nsfw-tier-badge">${escapeHtml(tierMeta.short)}</span>
                </button>
                <button
                    type="button"
                    class="nsfw-tier-remove"
                    data-part-toggle="${escapeHtml(mod.id)}"
                    aria-label="取消选择 ${escapeHtml(mod.name)}"
                    title="移除该部位"
                >×</button>
            </div>`;
        }).join('');

    return `
    <div class="nsfw-bmap-shell">
        <div class="nsfw-bmap-legend">
            <span>点圆点启闭部位 · 点下方已选胶囊切换梯度：</span>
            <span class="nsfw-bmap-key is-fatal">🔥致命死穴</span>
            <span class="nsfw-bmap-key is-denial">⚡嘴硬破绽</span>
            <span class="nsfw-bmap-key is-taboo">🔒羞耻禁区</span>
        </div>

        <div class="nsfw-bmap-canvas-wrap">
            <svg class="nsfw-bmap-svg" viewBox="0 0 320 332" role="group" aria-label="正反双面人体敏感热区点选图">
                <defs>
                    <radialGradient id="nsfwSpotGlowFatal" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stop-color="#ff5e74" stop-opacity="0.72" />
                        <stop offset="100%" stop-color="#ff5e74" stop-opacity="0" />
                    </radialGradient>
                    <radialGradient id="nsfwSpotGlowOn" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stop-color="#dfb892" stop-opacity="0.52" />
                        <stop offset="100%" stop-color="#d4666f" stop-opacity="0" />
                    </radialGradient>
                </defs>

                <!-- 分区标题与中轴分隔线 -->
                <text class="nsfw-bmap-caption" x="86" y="16" text-anchor="middle">正面躯体热区</text>
                <text class="nsfw-bmap-caption" x="234" y="16" text-anchor="middle">背面与声息余韵</text>
                <line class="nsfw-bmap-divider" x1="160" y1="12" x2="160" y2="320" stroke-dasharray="3 4" />

                <!-- 左：正面柔美人体线条剪影 (center x=86) -->
                <g class="nsfw-bmap-silhouette" aria-hidden="true">
                    <!-- 头颈 -->
                    <ellipse cx="86" cy="43" rx="15" ry="19" />
                    <path d="M79,61 C79,69 77,74 62,81 C51,86 48,96 47,114 L43,168 L51,172 L58,118 C60,110 63,124 66,136 C69,149 63,166 60,182 C58,197 64,228 69,262 L73,304 L81,313 L83,262 L86,198 L89,262 L91,313 L99,304 L103,262 C108,228 114,197 112,182 C109,166 103,149 106,136 C109,124 112,110 114,118 L121,172 L129,168 L125,114 C124,96 121,86 110,81 C95,74 93,69 93,61" />
                    <!-- 锁骨与胸线柔光细描 -->
                    <path class="nsfw-bmap-contour" d="M71,79 Q86,85 101,79" />
                    <path class="nsfw-bmap-contour" d="M67,108 Q76,125 85,114 M87,114 Q96,125 105,108" />
                    <path class="nsfw-bmap-contour" d="M72,178 Q86,194 100,178" />
                </g>

                <!-- 右：背面腰臀与脊沟线条剪影 (center x=234) -->
                <g class="nsfw-bmap-silhouette" aria-hidden="true">
                    <ellipse cx="234" cy="43" rx="15" ry="19" />
                    <path d="M227,61 C227,69 225,74 210,81 C199,86 196,96 195,114 L191,168 L199,172 L206,118 C209,128 214,144 214,154 C214,166 206,176 207,192 C208,209 214,235 218,264 L221,304 L229,313 L231,262 L234,204 L237,262 L239,313 L247,304 L250,264 C254,235 260,209 261,192 C262,176 254,166 254,154 C254,144 259,128 262,118 L269,172 L277,168 L273,114 C272,96 269,86 258,81 C243,74 241,69 241,61" />
                    <!-- 脊柱沟与臀线细描 -->
                    <line class="nsfw-bmap-contour" x1="234" y1="74" x2="234" y2="164" />
                    <path class="nsfw-bmap-contour" d="M210,184 Q222,204 234,191 Q246,204 258,184" />
                </g>

                ${hotspotNodes}
            </svg>
        </div>

        <div class="nsfw-tier-strip" aria-label="已选部位敏感梯度调节">
            ${ratingRows}
        </div>
    </div>`;
}
