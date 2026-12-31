/**
 * SillyTavern / 酒馆助手 (TavernHelper) / MVU 实战生态工具箱 (`src/st-ecosystem.js`, v3.0)：
 * 深度吸收 GitHub 顶流酒馆写卡工程 (`sora887/sillytavern`, `worldbook-skill`, `LoreBook Creator`, `40-mvu-regex-ejs`)：
 * 1. 🩺 世界书机械隐患体检与一键无损修复器 (`auditWorldBookMechanics` / `autoFixWorldBookMechanics`)：
 *    - 专治关键词全角逗号/分号导致整串永远不触发、绿灯未设 `scanDepth=2` 导致扫全量历史常驻锁死、漏开双递归导致链式 Token 爆炸、空关键词死条目、常驻预算超载；
 * 2. 🎭 酒馆正则脚本一键生成器 (`buildStRegexScriptsJson`)：
 *    - 生成可直接导入 SillyTavern「正则 (Regex)」扩展的 `.json` 脚本，把聊天与世界书中的 `~~嘴硬划掉的真心话~~` 渲染为绯红微光半透批注气泡；
 * 3. 📊 MVU + EJS 动态破防阶段世界书导出器 (`buildMvuEjsDynamicWorldBookData`)：
 *    - 严格遵守 `ST-Prompt-Template` 与 `MagVarUpdate` 铁律（禁用态 `[initvar]` 保底 YAML + `typeof/var` 防重声明 + 无重叠区间 `< 25 / < 60 / < 85 / else` + `@D0` 变量列表与更新规则），按「破防度 / 羞耻松动度」动态解锁四阶身体私密档案！
 */

import { GROUPS, MODULE_INDEX } from './modules.js';
import { GROUP_TRIGGER_KEYWORDS } from './const.js';
import { buildAntiSpeedrunDirectorEntryText } from './narrative-lenses.js';

const FULLWIDTH_SEP_RE = /[，；、]/;

/**
 * 扫描整本 SillyTavern 世界书原始 data 的机械触发隐患（0 LLM 消耗，毫秒级出结果）
 */
export function auditWorldBookMechanics(bookData) {
    const entriesObj = bookData?.entries ?? {};
    const rawEntries = Object.values(entriesObj).filter(e => e && typeof e === 'object');
    if (rawEntries.length === 0) {
        return {
            healthy: true,
            totalEntries: 0,
            constantChars: 0,
            totalChars: 0,
            constantRatio: 0,
            issues: [],
            fixableCount: 0,
        };
    }

    const issues = [];
    let fixableCount = 0;
    let constantChars = 0;
    let totalChars = 0;

    for (const entry of rawEntries) {
        const uid = entry.uid;
        const title = String(entry.comment || (Array.isArray(entry.key) ? entry.key[0] : '') || `条目#${uid}`).trim();
        const content = String(entry.content ?? '');
        const isDisabled = Boolean(entry.disable);
        const isConstant = Boolean(entry.constant);
        const isInitVar = /\[initvar\]/i.test(title);

        if (!isDisabled) {
            totalChars += content.length;
            if (isConstant) constantChars += content.length;
        }

        // 1. [initvar] 条目未禁用（MVU 红线：启用会把初始 YAML 直接发给 AI 污染提示词）
        if (isInitVar && !isDisabled) {
            issues.push({
                uid,
                severity: 'error',
                code: 'initvar_enabled',
                title,
                detail: '`[initvar]` 变量初始化条目处于启用状态（应设为禁用，MVU 仍会自动读取）',
                fixable: true,
            });
            fixableCount += 1;
        }

        if (isDisabled) continue;

        // 2. 关键词中混入中文全角逗号/顿号/分号 → 酒馆把整串当成一个词，永远触发不到！
        const allKeys = [
            ...(Array.isArray(entry.key) ? entry.key : []),
            ...(Array.isArray(entry.keysecondary) ? entry.keysecondary : []),
        ];
        if (allKeys.some(k => FULLWIDTH_SEP_RE.test(String(k)))) {
            issues.push({
                uid,
                severity: 'error',
                code: 'fullwidth_key_sep',
                title,
                detail: '触发词内含中文全角逗号/顿号/分号，酒馆会整串当作单字面量导致永远无法触发',
                fixable: true,
            });
            fixableCount += 1;
        }

        // 3. 绿灯非常驻条目没有任何触发关键词（死条目）
        const primaryKeys = (Array.isArray(entry.key) ? entry.key : []).map(k => String(k).trim()).filter(Boolean);
        if (!isConstant && primaryKeys.length === 0 && !content.includes('@@preprocessing')) {
            issues.push({
                uid,
                severity: 'error',
                code: 'green_no_keys',
                title,
                detail: '绿灯（非常驻）条目未填任何主触发词，游玩时永远不会被激活',
                fixable: Boolean(entry.comment && String(entry.comment).trim()),
            });
            if (entry.comment && String(entry.comment).trim()) fixableCount += 1;
        }

        // 4. 绿灯条目 scanDepth 为空 (null) → 默认扫全量历史，提及一次后 20 轮退不出上下文
        if (!isConstant && primaryKeys.length > 0 && (entry.scanDepth === null || entry.scanDepth === undefined)) {
            issues.push({
                uid,
                severity: 'warn',
                code: 'null_scan_depth',
                title,
                detail: '绿灯未设扫描深度 (`scanDepth=null` 会扫全量历史导致提及一次后常驻不退场，建议设为 2~4)',
                fixable: true,
            });
            fixableCount += 1;
        }

        // 5. 未开启双递归防护（preventRecursion / excludeRecursion）
        if (!isConstant && (!entry.preventRecursion || !entry.excludeRecursion)) {
            issues.push({
                uid,
                severity: 'warn',
                code: 'recursion_open',
                title,
                detail: '未同时开启双递归隔离 (`preventRecursion` + `excludeRecursion`)，易引发条目间链式误触发',
                fixable: true,
            });
            fixableCount += 1;
        }
    }

    const constantRatio = totalChars > 0 ? Math.round((constantChars / totalChars) * 100) : 0;
    if (totalChars > 1500 && constantRatio > 68) {
        issues.push({
            uid: -1,
            severity: 'info',
            code: 'high_constant_budget',
            title: '全书常驻字符占比偏高',
            detail: `蓝灯常驻内容占全书有效字数的 ${constantRatio}%（共 ${constantChars} 字），长聊易挤占记忆预算；建议将私密部位存为「分层破防递进绿灯组」`,
            fixable: false,
        });
    }

    return {
        healthy: issues.filter(i => i.severity !== 'info').length === 0,
        totalEntries: rawEntries.length,
        constantChars,
        totalChars,
        constantRatio,
        issues,
        fixableCount,
    };
}

function splitFullwidthKeys(arr) {
    if (!Array.isArray(arr)) return [];
    const out = [];
    const seen = new Set();
    for (const raw of arr) {
        const parts = String(raw ?? '').split(/[,，;；、]+/).map(s => s.trim()).filter(Boolean);
        for (const p of parts) {
            if (!seen.has(p)) {
                seen.add(p);
                out.push(p);
            }
        }
    }
    return out;
}

/**
 * 一键无损修复世界书的机械触发缺陷（全角分隔符切分、绿灯 scanDepth=3、双递归防护、`[initvar]` 自动禁用、空 key 补标题名）
 */
export function autoFixWorldBookMechanics(bookData) {
    const cloned = structuredClone(bookData ?? { entries: {} });
    const entries = cloned.entries ?? {};
    let fixedItems = 0;

    for (const key of Object.keys(entries)) {
        const entry = entries[key];
        if (!entry || typeof entry !== 'object') continue;
        let touched = false;
        const title = String(entry.comment ?? '').trim();

        if (/\[initvar\]/i.test(title) && !entry.disable) {
            entry.disable = true;
            touched = true;
        }

        if (Array.isArray(entry.key) && entry.key.some(k => FULLWIDTH_SEP_RE.test(String(k)))) {
            entry.key = splitFullwidthKeys(entry.key);
            touched = true;
        }
        if (Array.isArray(entry.keysecondary) && entry.keysecondary.some(k => FULLWIDTH_SEP_RE.test(String(k)))) {
            entry.keysecondary = splitFullwidthKeys(entry.keysecondary);
            touched = true;
        }

        if (!entry.disable && !entry.constant) {
            const pKeys = Array.isArray(entry.key) ? entry.key.map(k => String(k).trim()).filter(Boolean) : [];
            if (pKeys.length === 0 && title && !String(entry.content ?? '').includes('@@preprocessing')) {
                const cleanName = title.replace(/^(?:角色|人物|NPC)[:：\-—·\s]*/i, '').trim();
                if (cleanName) {
                    entry.key = [cleanName];
                    touched = true;
                }
            }
            if (entry.scanDepth === null || entry.scanDepth === undefined) {
                entry.scanDepth = 3;
                touched = true;
            }
            if (!entry.preventRecursion || !entry.excludeRecursion) {
                entry.preventRecursion = true;
                entry.excludeRecursion = true;
                touched = true;
            }
        }

        if (touched) fixedItems += 1;
    }

    return { data: cloned, fixedItems };
}

/**
 * 生成可直接导入 SillyTavern 正则扩展 (`Regex` -> Import) 的美化脚本数组 JSON：
 * 让聊天正文中出现的 `~~嘴硬划掉的漏嘴真心话~~` 在消息气泡里渲染成带「漏嘴真话」角标的绯红微光半透样式！
 */
export function buildStRegexScriptsJson(characterName = '角色') {
    const uid1 = `f30a1b2c-${Date.now().toString(16).slice(-4)}-4a9e-8c11-7d6e5f4a3b21`;
    return [
        {
            id: uid1,
            scriptName: `[私密美化]${characterName}·嘴硬划掉真话微光显影`,
            findRegex: '/~~([^~\\n]{2,140})~~/g',
            replaceString: '<span style="text-decoration:line-through;text-decoration-color:rgba(212,102,111,0.75);color:#e08b93;background:rgba(212,102,111,0.12);padding:1px 6px;border-radius:5px;font-size:0.94em;" title="嘴硬划掉的漏嘴真话">$1</span>',
            trimStrings: [],
            placement: [2],
            disabled: false,
            markdownOnly: true,
            promptOnly: false,
            runOnEdit: true,
            substituteRegex: 0,
            minDepth: null,
            maxDepth: null,
        },
    ];
}

function escapeYamlSingleQuoted(val) {
    return `'${String(val ?? '').replace(/'/g, "''")}'`;
}

/**
 * 生成符合 `MagVarUpdate (MVU)` + `ST-Prompt-Template (EJS)` 规范的动态破防阶段世界书 JSON：
 * - `[initvar]角色名_破防变量初始化勿开`（严格 `disable: true`！防止 YAML 发给 AI）
 * - `角色名 · 变量状态快照`（蓝灯 `@D0`，含 `{{format_message_variable::stat_data}}`）
 * - `[mvu_update]角色名_破防度更新规则`（蓝灯 `@D0`，单次涨落护栏）
 * - `角色名 · EJS动态破防阶段档案`（蓝灯 `@D0`，`typeof` + `var` + 无重叠四段 `< 25 / < 60 / < 85 / else` 动态按当前破防度解锁浅层/中层/深层私密部位！）
 */
export function buildMvuEjsDynamicWorldBookData({
    characterName = '角色',
    whisper = '',
    baseBioText = '',
    bioSections = [],
    collapseSteps = [],
    partBlocks = [],
    zoneRatings = {},
}) {
    const cleanName = String(characterName || '角色').trim().replace(/[\s.'"`\\/:*?<>|]/g, '_');
    const entries = {};
    let uid = 0;

    const mk = ({
        comment,
        content,
        keys = [],
        constant = true,
        disable = false,
        position = 1,
        depth = 0,
        order = 100,
    }) => {
        const id = uid;
        uid += 1;
        entries[String(id)] = {
            uid: id,
            key: keys,
            keysecondary: [],
            comment,
            content,
            constant,
            vectorized: false,
            selective: false,
            selectiveLogic: 0,
            addMemo: true,
            order,
            position,
            disable,
            excludeRecursion: true,
            preventRecursion: true,
            delayUntilRecursion: false,
            probability: 100,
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
            sticky: 0,
            cooldown: 0,
            delay: 0,
        };
    };

    // 1. 基础日常人设常驻条目 (position = 1, after_char)
    const baseMd = bioSections.length > 0
        ? [
            `# ${cleanName}`,
            whisper ? `> ${whisper.replace(/\n+/g, ' ')}` : '',
            ...bioSections.map(s => `## ${s.heading}\n${s.prose}`),
        ].filter(Boolean).join('\n\n')
        : baseBioText.trim();

    if (baseMd) {
        mk({
            comment: `${cleanName} · 日常第一人称自述`,
            content: baseMd,
            constant: true,
            position: 1,
            order: 95,
        });
    }

    // 2. [initvar] 初始变量保底条目（铁律：必须 disable: true！）
    const initYaml = [
        `${cleanName}:`,
        `  破防度: 0`,
        `  羞耻防线: ${escapeYamlSingleQuoted('第一阶·人前伪装态')}`,
        `  最近敏感触发: ${escapeYamlSingleQuoted('尚未触及')}`,
    ].join('\n');

    mk({
        comment: `[initvar]${cleanName}_私密破防变量初始化勿开`,
        content: initYaml,
        constant: true,
        disable: true,
        position: 4,
        depth: 4,
        order: 200,
    });

    // 3. 变量列表快照 (@D0 蓝灯，绝不加 [mvu_update] 前缀)
    mk({
        comment: `${cleanName} · 当前破防变量列表`,
        content: `---\n<status_current_variable>\n{{format_message_variable::stat_data}}\n</status_current_variable>`,
        constant: true,
        position: 4,
        depth: 0,
        order: 195,
    });

    // 4. [mvu_update] 更新规则 (@D0 蓝灯)
    const updateRuleYaml = [
        '---',
        '变量更新规则:',
        `  ${cleanName}:`,
        '    破防度:',
        '      type: number',
        '      range: 0~100',
        '      check:',
        '        - 随近距离暧昧试探、擦边触碰与贴身衣物剥离渐进上升，普通单轮互动 +(3~8)',
        '        - 精准触及致命死穴或抓包嘴硬破绽时 +(8~15)；单次常规互动不超过 +15（严禁一回合直接拉满100！）',
        '        - 场景脱离或平复整理衣物后回落 -(5~15)',
        '    羞耻防线:',
        '      check:',
        '        - 破防度 0~24 为 "第一阶·人前伪装态"；25~59 为 "第二阶·生理拆台态"；60~84 为 "第三阶·半推半就态"；85~100 为 "第四阶·灭顶失守与事后反扑"',
    ].join('\n');

    mk({
        comment: `[mvu_update]${cleanName}_破防度更新规则`,
        content: updateRuleYaml,
        constant: true,
        position: 4,
        depth: 0,
        order: 196,
    });

    // 5. EJS 动态阶段解锁条目（按破防度 0~24 / 25~59 / 60~84 / 85+ 分层注入身体部位，省 Token 且彻底根治首回合秒发情！）
    const stage1Parts = partBlocks.filter(b => ['upper'].includes(MODULE_INDEX.get(b.moduleId)?.group));
    const stage2Parts = partBlocks.filter(b => ['torso', 'lower'].includes(MODULE_INDEX.get(b.moduleId)?.group));
    const stage3Parts = partBlocks.filter(b => ['secret', 'vibe'].includes(MODULE_INDEX.get(b.moduleId)?.group) || !MODULE_INDEX.has(b.moduleId));

    const step0 = collapseSteps[0] ? `${collapseSteps[0].phase}（${collapseSteps[0].trigger}）：${collapseSteps[0].reaction}` : '维持日常体面与保护色，遇擦边靠近先拿规矩或借口挡回去。';
    const step1 = collapseSteps[1] ? `${collapseSteps[1].phase}（${collapseSteps[1].trigger}）：${collapseSteps[1].reaction}` : '嘴上仍在硬撑找补，但耳根、呼吸与颈侧细微颤抖开始拆台。';
    const step2 = collapseSteps[2] ? `${collapseSteps[2].phase}（${collapseSteps[2].trigger}）：${collapseSteps[2].reaction}` : '防线出现溃口，在心里找自欺借口半推半就默许越界。';
    const step3 = collapseSteps[3] ? `${collapseSteps[3].phase}（${collapseSteps[3].trigger}）：${collapseSteps[3].reaction}` : '彻底失守攀顶，退潮回神后触发强烈的羞耻反扑。';

    const fmtBlocks = list => list.map(b => `### ${b.partName}\n${b.prose}`).join('\n\n');

    const ejsContent = [
        '<%_',
        `if (typeof __pofang === 'undefined') var __pofang = Number(getvar('stat_data.${cleanName}.破防度', { defaults: 0 })) || 0;`,
        '_%>',
        '<%_ if (__pofang < 25) { _%>',
        `【当前防线阶段（破防度 < 25）：第一阶 · 人前伪装壳（严禁提前发情泄底！）】`,
        step0,
        stage1Parts.length > 0 ? `\n## 表层近距反应备忘\n${fmtBlocks(stage1Parts)}` : '',
        '<%_ } else if (__pofang < 60) { _%>',
        `【当前防线阶段（25 ≤ 破防度 < 60）：第二阶 · 生理拆台与浅层试探】`,
        step1,
        [stage1Parts, stage2Parts].flat().length > 0 ? `\n## 已解锁的躯干与肢体敏感反应\n${fmtBlocks([...stage1Parts, ...stage2Parts])}` : '',
        '<%_ } else if (__pofang < 85) { _%>',
        `【当前防线阶段（60 ≤ 破防度 < 85）：第三阶 · 半推半就与贴身溃口】`,
        step2,
        `\n## 已全面松动的身体与私密深处\n${fmtBlocks([...stage1Parts, ...stage2Parts, ...stage3Parts])}`,
        '<%_ } else { _%>',
        `【当前防线阶段（破防度 ≥ 85）：第四阶 · 灭顶失控与事后羞耻反扑】`,
        step3,
        `\n## 全量失守状态下的私密自述\n${fmtBlocks(partBlocks)}`,
        '<%_ } _%>',
    ].filter(Boolean).join('\n');

    mk({
        comment: `${cleanName} · EJS动态破防阶段控制器`,
        content: ejsContent,
        constant: true,
        position: 4,
        depth: 0,
        order: 190,
    });

    // 6. @D0 防速通现实感限制器
    mk({
        comment: `${cleanName} · 现实感限制器与防速通导演术`,
        content: buildAntiSpeedrunDirectorEntryText({ characterName: cleanName, zoneRatings, collapseSteps }),
        constant: true,
        position: 4,
        depth: 0,
        order: 198,
    });

    return { entries };
}

/**
 * 构建 V2 角色卡内嵌 `character_book` 标准结构导出包（可直接塞入 SillyTavern V2/V3 角色卡 JSON 的 `data.character_book`）
 */
export function buildCharacterBookV2Export({
    characterName = '角色',
    entriesData = { entries: {} },
    regexScripts = [],
}) {
    const entryArray = Object.values(entriesData.entries ?? {}).map((e, idx) => ({
        id: Number(e.uid ?? idx),
        keys: Array.isArray(e.key) ? e.key : [],
        secondary_keys: Array.isArray(e.keysecondary) ? e.keysecondary : [],
        comment: String(e.comment ?? ''),
        content: String(e.content ?? ''),
        constant: Boolean(e.constant),
        selective: Boolean(e.selective),
        insertion_order: Number(e.order ?? 100),
        enabled: !e.disable,
        position: e.position === 0 ? 'before_char' : 'after_char',
        use_regex: false,
        extensions: {
            position: Number(e.position ?? 1),
            exclude_recursion: Boolean(e.excludeRecursion ?? true),
            display_index: idx,
            probability: Number(e.probability ?? 100),
            useProbability: true,
            depth: Number(e.depth ?? 4),
            selectiveLogic: Number(e.selectiveLogic ?? 0),
            group: '',
            group_override: false,
            group_weight: 100,
            prevent_recursion: Boolean(e.preventRecursion ?? true),
            delay_until_recursion: false,
            scan_depth: e.scanDepth ?? (e.constant ? null : 2),
            match_whole_words: null,
            use_group_scoring: false,
            case_sensitive: null,
            automation_id: '',
            role: e.role ?? 0,
            vectorized: false,
            sticky: Number(e.sticky ?? 0),
            cooldown: Number(e.cooldown ?? 0),
            delay: Number(e.delay ?? 0),
        },
    }));

    return {
        spec: 'chara_card_v2_lore_bundle',
        character_name: characterName,
        character_book: {
            name: `${characterName}_私密破防世界书`,
            description: `由「私密自述补全 v3.0」生成的渐进破防第一人称角色书`,
            scan_depth: 2,
            token_budget: 2048,
            recursive_scanning: false,
            extensions: {},
            entries: entryArray,
        },
        extensions: {
            regex_scripts: regexScripts,
        },
    };
}
