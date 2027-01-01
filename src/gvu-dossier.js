/**
 * v3.1 活人体测与 NSFW_v7-GVU 兼容九部位建档引擎 (`src/gvu-dossier.js`)
 * 灵感与字段规范对齐 `NSFW_v7-GVU (全部位 NSFW 及日常向)`：
 * - 将「自我探索（自慰习惯）」与「双人实战经验」双轨解绑，杜绝把零实战角色一律写成无欲木头；
 * - 显式建模「主观意愿五档（抗拒/防备/试探/顺从/主动）」×「意愿表里四态（表里如一/身动心离/心近外敛/隐忍妥协）」；
 * - 留存不对称日常护理与生活肌理（指腹画茧/剑茧、熬夜淡青、鞋袜勒印），拒绝无瑕塑料假人；
 * - 支持一键复制首楼 `<GlobalUpdateVariable_nsfw_body>` 建档补丁（直接点亮 GVU 杂志风状态栏）与导出 GVU 预建档扩展世界书 JSON。
 */

import { WILLPOWER_STATE_INDEX } from './wardrobe-gacha.js';

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function clipStr(str, maxLen = 80) {
    const clean = String(str ?? '').replace(/\s+/g, ' ').trim();
    return clean.length > maxLen ? clean.slice(0, maxLen) : clean;
}

/** 清理 GVU JSONPatch 动态成员名禁止字符 (`.` `[` `]` `/` `~` 或 `$` 开头) */
export function sanitizeGvuMemberName(name = '角色') {
    const cleaned = String(name || '角色')
        .trim()
        .replace(/[.[\]/~]/g, '·')
        .replace(/^\$+/, '');
    return cleaned || '角色';
}

export const GVU_WILL_TIERS = ['抗拒', '防备', '试探', '顺从', '主动'];
export const GVU_SURFACE_INNER_TIERS = ['心近外敛', '表里如一', '身动心离', '隐忍妥协'];
export const GVU_EXP_TIERS = ['零经验', '生涩', '熟练', '老练'];
export const GVU_CYCLE_TIERS = ['卵泡期', '排卵期', '黄体期', '行经期'];

const FOOT_SHAPES = ['希腊脚（二趾略修长）', '埃及脚（大趾圆润微斜）', '罗马脚（前三趾匀称齐平）'];

/**
 * 从角色原条目、已生成的私密自述与当前盲盒抽签中智能推导高活人感 GVU 九部位初始档案
 */
export function synthesizeGvuBodyProfile({
    subjectName = '角色',
    entryBaseText = '',
    resultMarkdown = '',
    wardrobeRoll = null,
    willpowerStateId = 'auto',
    repressionLevelId = 'auto',
    hasExplicitPartner = false,
} = {}) {
    const combined = `${subjectName}\n${entryBaseText}\n${resultMarkdown}`;

    const isPetite = /一米四|14\d|矮小|娇小|稚嫩|萝莉|小学徒/.test(combined);
    const isBusty = /丰满|大罩杯|拢不住|饱满软乳|胸口却发育/.test(combined);
    const isTallAthletic = /剑道|镖局|舰长|上校|修长|高挑|长靴|紧实有力/.test(combined);
    const isVirgin = !hasExplicitPartner && (!/老练|风流|熟稔|床伴|丈夫|前男友/.test(entryBaseText) || /未婚|单身|没谈过恋爱|未经人事|处女/.test(combined));

    let bwh = '84-59-87';
    let cup = 'C';
    let hipCm = 87;
    let shoeSize = 36.5;
    let baseVagCm = 8.5;
    let wombBaseMl = 18;
    let footShape = FOOT_SHAPES[0];

    if (isPetite) {
        bwh = '75-53-79';
        cup = 'A';
        hipCm = 79;
        shoeSize = 34.5;
        baseVagCm = 7.2;
        wombBaseMl = 13;
        footShape = FOOT_SHAPES[1];
    } else if (isBusty) {
        bwh = '91-59-90';
        cup = 'D';
        hipCm = 90;
        shoeSize = 36.5;
        baseVagCm = 8.6;
        wombBaseMl = 21;
        footShape = FOOT_SHAPES[0];
    } else if (isTallAthletic) {
        bwh = '86-60-90';
        cup = 'C';
        hipCm = 90;
        shoeSize = 38;
        baseVagCm = 9.0;
        wombBaseMl = 20;
        footShape = FOOT_SHAPES[2];
    }

    const handCallus = /画|铅笔|插画/.test(combined)
        ? '右手中指留有握画笔薄茧、指腹偶沾洗不净的淡铅灰，指甲修剪短圆干净'
        : /医|针|药/.test(combined)
            ? '指腹常年搭脉捏银针温稳微茧，染着散不去的苦艾药香，裸甲短净'
            : /剑|刀|武|枪/.test(combined)
                ? '虎口与掌根留有常年握柄薄茧，握力稳健，指甲修得齐整利落'
                : '掌面偏软细腻，换季指缘偶见细微干纹，涂护手霜后微润柔滑';

    let soloHabit = '克制偏少·仅在生理期燥热失眠时隔衣轻蹭';
    let willTier = '防备';
    if (repressionLevelId === 'lv1_calm') {
        soloHabit = '极少·性欲平和知足，平日几乎不主动自慰';
        willTier = '防备';
    } else if (repressionLevelId === 'lv2_mild') {
        soloHabit = '偏少克制·仅偶在生理期微热时隔衣浅抚即止';
        willTier = '防备';
    } else if (repressionLevelId === 'lv3_pent') {
        soloHabit = '规律暗涌·夜深锁门后隔着底裤夹腿或指抚泄压';
        willTier = '试探';
    } else if (repressionLevelId === 'lv4_heavy') {
        soloHabit = '高频紧绷·长期压抑致阈值极低，独处排解难压空虚';
        willTier = '试探';
    } else if (repressionLevelId === 'lv5_starved') {
        soloHabit = '难平饥渴·单靠自抚已无法满足，关起门极易主动索求';
        willTier = '主动';
    } else if (/夹腿/.test(combined)) {
        soloHabit = '偶有·深夜锁门隔着棉质底裤夹腿加压磨蹭';
    } else if (/春梦|被窝|揉蹭|排解/.test(combined)) {
        soloHabit = '偶有·春梦醒来躲在被窝咬住枕角指抚阴蒂排解';
    }

    const asymmetricCare = /眼镜|熬夜|赶稿|数位屏/.test(combined)
        ? '贴身衣物柔顺剂与洗发护发极讲究，但熬夜赶事眼下偶带淡青、忙起来常忘涂润唇膏'
        : /洁癖|严谨|军纪|规矩/.test(combined)
            ? '极重贴身洁净与指甲发丝齐整，冷天指尖偏凉，衣领与袜口久穿留浅粉压印'
            : '偏重沐浴清香与护手护足，日常素净省事不爱浓妆';

    let resolvedGvuWill = '心近外敛';
    if (willpowerStateId === 'true_aligned') resolvedGvuWill = '表里如一';
    else if (willpowerStateId === 'body_hot_mind_aloof' || willpowerStateId === 'proud_crumble') resolvedGvuWill = '身动心离';
    else if (willpowerStateId === 'forbearing_yield') resolvedGvuWill = '隐忍妥协';
    else if (willpowerStateId === 'heart_near_shy' || willpowerStateId === 'tease_then_fold' || willpowerStateId === 'clingy_secret') resolvedGvuWill = '心近外敛';
    else {
        // 'auto'：顺着角色原文气质智能推断 GVU 兼容档位
        if (/直球|豪爽|风流|坦率|坦荡|大胆/.test(combined)) resolvedGvuWill = '表里如一';
        else if (/高冷|严苛|控制欲|傲气|清醒|冷艳/.test(combined)) resolvedGvuWill = '身动心离';
        else if (/胆小|顾忌|规矩|怯懦|隐忍/.test(combined)) resolvedGvuWill = '隐忍妥协';
        else resolvedGvuWill = '心近外敛';
    }

    const hosieryText = wardrobeRoll?.hosiery?.tag || (/过膝/.test(combined) ? '黑色密织过膝棉袜配软底单鞋' : '纯棉短袜配日常单鞋');
    const lingerieText = wardrobeRoll?.lingerie?.tag || (isBusty ? '大罩杯无钢圈纯棉文胸，久穿下围留浅红压痕' : '贴身软棉内衣托承');
    const footScentText = wardrobeRoll?.scent?.tag
        ? `刚脱鞋袜带${wardrobeRoll.scent.tag.split('+')[0].trim()}余韵与鞋窝微暖潮气`
        : '穿久刚脱0~3分钟带体温暖气与淡淡洗护余香，趾缝微潮';

    return {
        genderBranch: '女',
        name: subjectName || '角色',
        bwh,
        cup,
        hipCm,
        shoeSize,
        footShape,
        cycle: /排卵|易湿|春梦/.test(combined) ? '排卵期' : '卵泡期',
        partnerExp: isVirgin ? '零经验' : (hasExplicitPartner ? '熟练' : '生涩'),
        isVirgin,
        baseVagCm,
        wombPos: '正位',
        wombBaseMl,
        wombTrait: isVirgin ? '敏感紧闭·深抵宫口易激起小腹酸麻战栗' : '温热吸附·深顶易连带腰骶发软',
        soloHabit,
        willTier,
        willSurfaceInner: GVU_SURFACE_INNER_TIERS.includes(resolvedGvuWill) ? resolvedGvuWill : '心近外敛',
        asymmetricCare,
        handTexture: handCallus,
        lingerieState: lingerieText,
        hosieryState: hosieryText,
        footScentState: footScentText,
        armpitCare: '日常刮净清爽·抬臂凹陷薄皮极怕热气与轻挠',
        backdoorState: '零开发紧闭·极重清洁羞耻门槛极高',
    };
}

/**
 * 构建严格符合 `NSFW_v7-GVU` schema 的角色节点 JSON 对象
 */
export function buildGvuNpcNodeObject(profile) {
    const p = profile || synthesizeGvuBodyProfile();
    return {
        三围: clipStr(p.bwh, 32),
        孕期状态: '未孕',
        生理周期: clipStr(p.cycle || '卵泡期', 16),
        实战经验: GVU_EXP_TIERS.includes(p.partnerExp) ? p.partnerExp : '零经验',
        身体心得: clipStr(p.asymmetricCare || '熟知独处敏点节奏，但面对近身不可控触碰极易紧绷失措', 96),
        有效场次: p.isVirgin ? 0 : 2,
        部位经验: p.isVirgin ? '双人实战全零基础（仅独处自我试探）' : '外围轻抚与浅尝经验',
        自慰习惯: clipStr(p.soloHabit, 48),
        主观意愿: GVU_WILL_TIERS.includes(p.willTier) ? p.willTier : '防备',
        意愿表里: GVU_SURFACE_INNER_TIERS.includes(p.willSurfaceInner) ? p.willSurfaceInner : '心近外敛',
        意愿余痕: clipStr('耳根发热强装镇定，暗自留意对方分寸', 32),
        正在互动: false,
        愉悦值: 0,
        寸止级数: 0,
        状态期: '常态',
        窗内高潮次数: 0,
        小穴: {
            处女: Boolean(p.isVirgin),
            基础穴长cm: Number(p.baseVagCm) || 8.5,
            实时有效穴长cm: Number(p.baseVagCm) || 8.5,
            湿润状态: p.cycle === '排卵期' ? '微潮' : '干涩',
            当前阶段: '未进入',
            外阴与敏点: clipStr('阴唇饱满紧贴，前端阴蒂包皮薄嫩，隔布慢磨极易充血发胀', 80),
            穴口与体感: clipStr(p.isVirgin ? '穴口紧窄羞涩，距入口1.5cm处女膜完好，未经充分湿润放松易涩痛夹紧' : '内壁温热紧致，动情后吸附包裹感鲜明', 80),
            洁净与沾染: clipStr('日常温水洗净干爽，贴身底裤洁净', 80),
        },
        子宫: {
            宫位: p.wombPos === '侧位' ? '侧位' : '正位',
            宫腔基数ml: Number(p.wombBaseMl) || 18,
            宫腔容积ml: Number(p.wombBaseMl) || 18,
            宫内精液ml: 0,
            开宫指数: p.isVirgin ? 5 : 4,
            子宫状态: clipStr('常态闭合安稳', 64),
            子宫特质: clipStr(String(p.wombTrait || '深处高敏').split('·')[0], 64),
            特质表现: clipStr(p.wombTrait || '深处宫口受抵压时小腹酸软绷紧，余韵比表层刺激更绵长', 160),
        },
        口部: {
            口深: '偏浅易呛',
            唇舌与齿感: clipStr('唇瓣温软，紧张或忍声时习惯轻咬下唇留浅白齿印', 96),
            咽喉与敏点: clipStr('耳后至颈侧连带喉头敏感，吞咽急促时气息易乱', 80),
            唇舌与下颌: clipStr('常态自然放松', 80),
            口腔状态: clipStr('温润清爽', 80),
            洁净与沾染: clipStr('洁净无沾染', 80),
        },
        胸部: {
            罩杯: clipStr(p.cup || 'C', 16),
            胸型与肌理: clipStr(`三围 ${p.bwh} 对应匀称软弹胸型，卸下托承后随呼吸姿态自然微晃`, 96),
            乳头与敏点: clipStr('浅樱乳尖对织物接缝刮蹭与温热指腹捻弄极敏感，充血后酸胀立起', 80),
            衣着与托承: clipStr(p.lingerieState, 80),
            充血与反应: clipStr('常态微软，受热气或摩擦易暗自硬挺', 80),
            洁净与沾染: clipStr('干爽带淡洗护香', 80),
        },
        足部: {
            鞋码: Number(p.shoeSize) || 36.5,
            足型与肌理: clipStr(`${p.footShape}，脚背皮薄隐透淡青细筋，踝骨线条清秀`, 96),
            怕痒与敏点: clipStr('足弓内侧与脚趾缝极度怕痒敏感，被握住脚踝即本能蜷趾绷紧', 80),
            鞋袜穿着: clipStr(p.hosieryState, 80),
            温湿与气息: clipStr(p.footScentState, 80),
            洁净与沾染: clipStr('洁净，踝侧留浅粉袜口罗纹印', 80),
        },
        臀部: {
            臀围cm: Number(p.hipCm) || 88,
            臀型与肌理: clipStr('臀线圆润紧致，落坐受压柔顺摊展，臀下折线与尾椎上方皮薄怕痒', 96),
            臀沟与敏点: clipStr('臀腿交界与腰窝对温差与轻抚极敏感，重按易浮浅粉指痕', 80),
            下装与包裹: clipStr('日常裙裤贴合包覆，久坐留轻微压痕', 80),
            红痕与体感: clipStr('常态无红痕', 80),
            洁净与沾染: clipStr('洁净干爽', 80),
        },
        后庭: {
            开发度: '零开发',
            括约肌与肌理: clipStr('入口极紧窄细密，毫无异物扩张经验', 96),
            痛感与敏点: clipStr('异物排斥与羞耻感极强，缺润滑与扩张硬碰必剧痛紧缩抗拒', 80),
            扩张与润滑: clipStr('未扩张无外来润滑', 80),
            清洁与状态: clipStr(p.backdoorState, 80),
            洁净与沾染: clipStr('仅日常外部洗浴清洁', 80),
        },
        手部: {
            掌幅: isNaN(Number(p.shoeSize)) || Number(p.shoeSize) <= 36 ? '纤窄偏小' : '匀称修长',
            手型与肌理: clipStr(p.handTexture, 96),
            握力与敏点: clipStr('手腕内侧脉搏与指缝怕痒，久撑或紧攥衣角易腕酸轻颤', 80),
            甲饰与穿戴: clipStr('短圆干净裸甲，无刮伤薄皮风险', 80),
            温湿与体感: clipStr('平时指尖微凉，害羞紧张时掌心易沁薄汗', 80),
            洁净与沾染: clipStr('洁净，带淡淡护手霜或日常气息', 80),
        },
        腋下: {
            打理状态: '刮净光滑',
            腋窝肌理: clipStr('日常打理干净无青茬，抬臂显柔和浅沟与锁骨肩线', 96),
            怕痒与敏点: clipStr(p.armpitCare, 80),
            衣袖与遮露: clipStr('日常衣袖严实遮护，极少主动举臂外露', 80),
            汗湿与气息: clipStr('静坐微暖带淡洗护香，紧张闷热时微沁薄汗', 80),
            洁净与沾染: clipStr('干爽洁净', 80),
        },
    };
}

/**
 * 生成可直接粘贴到酒馆开场白或第 1 楼末尾的 `<GlobalUpdateVariable_nsfw_body>` 建档补丁块！
 * 严格遵循 `NSFW_v7-GVU` `[44]` 语法：先 `<analysis>` 后 `<GVUJSONPatch>`，仅用 `add`/`replace`，`<` 转义为 `\u003c`。
 */
export function buildGvuTurnOnePatchBlock(profile) {
    const p = profile || synthesizeGvuBodyProfile();
    const safeName = sanitizeGvuMemberName(p.name);
    const branch = p.genderBranch === '扶他' ? '扶他' : '女';
    const npcNode = buildGvuNpcNodeObject(p);
    const patchArray = [
        {
            op: 'add',
            path: `/npc/${branch}/${safeName}`,
            value: npcNode,
        },
    ];
    const jsonPayload = JSON.stringify(patchArray, null, 2).replace(/</g, '\\u003c');
    return [
        '<GlobalUpdateVariable_nsfw_body>',
        '<analysis>',
        `为在场角色 ${safeName} 初始化九部位活人体测、贴身鞋袜香氛与意愿表里基准档案: /npc/${branch}/${safeName}`,
        '</analysis>',
        '<GVUJSONPatch>',
        jsonPayload,
        '</GVUJSONPatch>',
        '</GlobalUpdateVariable_nsfw_body>',
    ].join('\n');
}

/**
 * 渲染杂志风可视化「🧬 NSFW_v7-GVU 活人体测与表里意愿建档卡」
 */
export function renderGvuDossierCardHtml(profile) {
    const p = profile || synthesizeGvuBodyProfile();
    const willOpts = GVU_WILL_TIERS.map(w => `<option value="${w}" ${p.willTier === w ? 'selected' : ''}>${w}</option>`).join('');
    const surfOpts = GVU_SURFACE_INNER_TIERS.map(s => `<option value="${s}" ${p.willSurfaceInner === s ? 'selected' : ''}>${s}</option>`).join('');
    const expOpts = GVU_EXP_TIERS.map(x => `<option value="${x}" ${p.partnerExp === x ? 'selected' : ''}>${x}</option>`).join('');
    const cycOpts = GVU_CYCLE_TIERS.map(c => `<option value="${c}" ${p.cycle === c ? 'selected' : ''}>${c}</option>`).join('');

    return `
    <div class="nsfw-gvu-card">
        <div class="nsfw-gacha-banner">
            <div class="nsfw-gacha-banner-titles">
                <strong>🧬 活人体测 · 表里意愿 · GVU 九部位建档卡</strong>
                <span class="nsfw-help-note">自我探索与双人实战解绑 + 不对称日常护理肌理；可一键复制首楼 <code>&lt;GlobalUpdateVariable_nsfw_body&gt;</code> 建档块直接点亮 <code>NSFW_v7-GVU</code> 状态栏！</span>
            </div>
            <div class="nsfw-gacha-banner-btns">
                <button type="button" class="nsfw-chip-btn" data-action="resync-gvu-profile">重算</button>
                <button type="button" class="nsfw-chip-btn is-blush" data-action="copy-gvu-patch">复制建档块</button>
                <button type="button" class="nsfw-btn nsfw-btn-primary nsfw-btn-compact" data-action="export-gvu-companion-json">导出扩展书</button>
            </div>
        </div>

        <div class="nsfw-gvu-matrix">
            <label class="nsfw-gvu-field">
                <span>三围 (胸-腰-臀)</span>
                <input type="text" class="nsfw-input" data-gvu-field="bwh" value="${escapeAttr(p.bwh)}" />
            </label>
            <label class="nsfw-gvu-field">
                <span>罩杯 / 鞋码</span>
                <div class="nsfw-inline-row">
                    <input type="text" class="nsfw-input" data-gvu-field="cup" value="${escapeAttr(p.cup)}" style="max-width:64px" aria-label="罩杯" />
                    <input type="number" class="nsfw-input" data-gvu-field="shoeSize" value="${Number(p.shoeSize) || 36.5}" step="0.5" min="30" max="46" aria-label="鞋码" />
                </div>
            </label>
            <label class="nsfw-gvu-field">
                <span>主观意愿 × 意愿表里</span>
                <div class="nsfw-inline-row">
                    <select class="nsfw-select" data-gvu-field="willTier" aria-label="主观意愿五档">${willOpts}</select>
                    <select class="nsfw-select" data-gvu-field="willSurfaceInner" aria-label="意愿表里四态">${surfOpts}</select>
                </div>
            </label>
            <label class="nsfw-gvu-field">
                <span>双人实战 × 生理周期</span>
                <div class="nsfw-inline-row">
                    <select class="nsfw-select" data-gvu-field="partnerExp" aria-label="双人实战经验">${expOpts}</select>
                    <select class="nsfw-select" data-gvu-field="cycle" aria-label="生理周期">${cycOpts}</select>
                </div>
            </label>
            <label class="nsfw-gvu-field">
                <span>基础穴长(cm) / 宫腔基数(ml)</span>
                <div class="nsfw-inline-row">
                    <input type="number" class="nsfw-input" data-gvu-field="baseVagCm" value="${Number(p.baseVagCm) || 8.5}" step="0.1" min="5" max="16" aria-label="基础穴长cm" />
                    <input type="number" class="nsfw-input" data-gvu-field="wombBaseMl" value="${Number(p.wombBaseMl) || 18}" step="1" min="8" max="60" aria-label="宫腔基数ml" />
                </div>
            </label>
            <label class="nsfw-gvu-field">
                <span>处女状态与足型</span>
                <div class="nsfw-inline-row">
                    <label class="nsfw-check-line" style="white-space:nowrap">
                        <input type="checkbox" data-gvu-field="isVirgin" ${p.isVirgin ? 'checked' : ''} />
                        <span>处女完好</span>
                    </label>
                    <input type="text" class="nsfw-input" data-gvu-field="footShape" value="${escapeAttr(p.footShape)}" aria-label="足型" />
                </div>
            </label>
        </div>

        <div class="nsfw-gvu-wide-stack">
            <label class="nsfw-gvu-field">
                <span>🌙 私下自我探索习惯（与双人实战解绑）</span>
                <input type="text" class="nsfw-input" data-gvu-field="soloHabit" value="${escapeAttr(p.soloHabit)}" />
            </label>
            <label class="nsfw-gvu-field">
                <span>🧴 不对称日常护理与生活肌理（拒绝塑料无瑕假人）</span>
                <input type="text" class="nsfw-input" data-gvu-field="asymmetricCare" value="${escapeAttr(p.asymmetricCare)}" />
            </label>
            <div class="nsfw-gvu-tags-summary">
                <span class="nsfw-bmap-key is-denial">✋ 手部：${escapeHtml(p.handTexture)}</span>
                <span class="nsfw-bmap-key is-fatal">🧦 鞋袜：${escapeHtml(p.hosieryState)}</span>
                <span class="nsfw-bmap-key is-taboo">🌸 子宫特质：${escapeHtml(p.wombTrait)}</span>
            </div>
        </div>
    </div>`;
}

function escapeAttr(str) {
    return escapeHtml(str);
}

/**
 * 构建「NSFW_v7-GVU 预建档 + {{pick}} 每日贴身盲盒 + 概率暗癖彩蛋 + 三时态微物理护栏」一体式扩展世界书 JSON
 */
export function buildGvuCompanionWorldBookData({
    profile,
    pickEntryText = '',
    physicsGuardrailText = '',
    eggs = [],
}) {
    const p = profile || synthesizeGvuBodyProfile();
    const safeName = sanitizeGvuMemberName(p.name);
    const branch = p.genderBranch === '扶他' ? '扶他' : '女';
    const npcNode = buildGvuNpcNodeObject(p);

    const gvuInitObj = {
        当前模式: '日常待机',
        user: { 男: {}, 女: {}, 扶他: {} },
        npc: {
            男: {},
            女: branch === '女' ? { [safeName]: npcNode } : {},
            扶他: branch === '扶他' ? { [safeName]: npcNode } : {},
        },
    };

    const entries = {};
    let uid = 0;

    const addEntry = ({
        comment,
        content,
        keys = [],
        secondaryKeys = [],
        constant = false,
        disable = false,
        position = 4,
        depth = 2,
        order = 110,
        probability = 100,
        sticky = 0,
    }) => {
        const id = uid;
        uid += 1;
        entries[String(id)] = {
            uid: id,
            key: keys,
            keysecondary: secondaryKeys,
            comment,
            content,
            constant,
            vectorized: false,
            selective: secondaryKeys.length > 0,
            selectiveLogic: 0,
            addMemo: true,
            order,
            position,
            disable,
            excludeRecursion: true,
            preventRecursion: true,
            delayUntilRecursion: false,
            probability,
            useProbability: true,
            depth,
            group: '',
            groupOverride: false,
            groupWeight: 100,
            scanDepth: constant ? null : 2,
            caseSensitive: null,
            matchWholeWords: null,
            useGroupScoring: null,
            automationId: '',
            role: position === 4 ? 0 : null,
            sticky,
            cooldown: 0,
            delay: 0,
        };
    };

    // 1. GVU 预建档初始变量（严格 disable: true，供 GVU 脚本读取而不泄露原始 JSON 给模型）
    addEntry({
        comment: `[GInitVar_nsfw_body] ${safeName}_九部位预建档初始变量（勿手动开启）`,
        content: JSON.stringify(gvuInitObj, null, 2),
        constant: false,
        disable: true,
        position: 4,
        depth: 1,
        order: 99,
    });

    // 2. {{pick::...}} 每日贴身衣橱与香氛微时态抽签池
    if (pickEntryText) {
        addEntry({
            comment: `${safeName} · 每日贴身衣橱与鞋袜香氛 {{pick}} 盲盒`,
            content: pickEntryText,
            keys: [safeName],
            secondaryKeys: ['袜', '鞋', '靴', '裙', '内衣', '文胸', '香', '脱', '脚', '腿', '领口', '靠近', '抱'],
            constant: false,
            disable: false,
            position: 4,
            depth: 2,
            order: 112,
            sticky: 4,
        });
    }

    // 3. @D2 三时态微物理与防透视护栏
    if (physicsGuardrailText) {
        addEntry({
            comment: `${safeName} · 三时态感官微物理与防透视护栏`,
            content: physicsGuardrailText,
            keys: [safeName],
            secondaryKeys: ['脱', '袜', '鞋', '内衣', '底裤', '镜', '汗', '湿', '抱', '吻', '摸'],
            constant: false,
            disable: false,
            position: 4,
            depth: 2,
            order: 115,
            sticky: 3,
        });
    }

    // 4. 概率触发的突发窘境 / 暗癖小彩蛋条目
    for (const [idx, egg] of (eggs || []).filter(e => e && e.enabled !== false).entries()) {
        addEntry({
            comment: `【彩蛋·${egg.probability || 20}%概率撞见】${safeName} · ${egg.title}`,
            content: egg.ruleText,
            keys: [safeName],
            secondaryKeys: Array.isArray(egg.triggers) && egg.triggers.length > 0
                ? egg.triggers
                : ['靠近', '坐下', '裙摆', '脱鞋'],
            constant: false,
            disable: false,
            position: 4,
            depth: 2,
            order: 120 + idx,
            probability: Math.max(5, Math.min(100, Number(egg.probability) || 20)),
            sticky: 4,
        });
    }

    return { entries };
}
