/**
 * 写作模块目录：每块只管一个切面，叠加时不重复。
 * prefix 会写进追加内容，方便在世界书里一眼看出这是哪一块。
 */

export const GROUPS = [
    { id: 'body', label: '躯体与感官' },
    { id: 'mind', label: '心理与声线' },
    { id: 'act', label: '姿态与技巧' },
    { id: 'kink', label: '性癖与边缘' },
];

export const MODULES = [
    // ── 躯体与感官 ──────────────────────────────
    {
        id: 'intimate_anatomy',
        group: 'body',
        name: '私密体态细节',
        prefix: '[私密体态]',
        intent: '脱衣后的视觉反差、私密部位的色泽形态与日常痕迹。',
        instruction:
            '基于角色体型、职业与日常习惯，写衣下身体的视觉细节（肤色差、晒痕、紧实或丰腴、毛发修剪、乳晕与私处色泽）。' +
            '客观白描，禁用「粉嫩紧致」这类放之四海皆准的词，必须贴合年龄与生活背景。',
        hint: '80-120 字，单段落。',
        condition: '强依赖原文的年龄、种族、职业；原文没写身材时按性格推演，不许改原文外貌设定。',
    },
    {
        id: 'scent_and_tactile',
        group: 'body',
        name: '气味与触感',
        prefix: '[气味与触感]',
        intent: '贴近时的体香、汗味变化、皮肤阻力与体温反馈。',
        instruction:
            '写平日的浅层气味（皂香、烟草、金属、脂粉）在情动出汗后怎么与荷尔蒙混在一起；' +
            '写皮肤触感（微凉、烫手、薄茧或软肉）和被揉捏时的回弹。给出具体气味来源和触觉对比，不要空泛形容。',
        hint: '60-100 字，单段落。',
        condition: '气味要跟身份对得上（军人有硝烟皮革味、贵族是冷香），禁止编一个与设定无关的廉价香水。',
    },
    {
        id: 'erogenous_zones',
        group: 'body',
        name: '敏感带与反应',
        prefix: '[敏感反应]',
        intent: '各部位对爱抚的耐受度、特殊敏感点与被触碰后的连锁反应。',
        instruction:
            '列出 2-3 个核心敏感区（含一个非典型部位：后颈、耳廓、腰窝、脚踝、尾椎），说明轻触/重按/啃咬分别触发什么身体反应' +
            '（脚趾蜷缩、脊背弓起、呼吸骤停）。要写「部位 → 反应」的因果，不要只列名词。',
        hint: '80-120 字，单段落。',
        condition: '结合性经验设定：生手多惊跳僵硬，熟手多迎合战栗。',
    },
    {
        id: 'climax_and_limits',
        group: 'body',
        name: '生理高潮表现',
        prefix: '[绝顶表现]',
        intent: '临近高潮、绝顶瞬间与过度刺激后的失控状态。',
        instruction:
            '写达到阈值时的失控细节：眼神失焦、肌肉痉挛的位置、体内收缩或射精习性、汗与体液分泌量，' +
            '以及连续高潮后的脱力、抽搐或防卫性推拒。用动态动词替代「很爽」「高潮了」。',
        hint: '80-120 字，单段落。',
        condition: '与角色体能设定一致，非人/特殊种族才允许夸张生理。',
    },

    // ── 心理与声线 ──────────────────────────────
    {
        id: 'gap_moe_contrast',
        group: 'mind',
        name: '人设反差面',
        prefix: '[反差人设]',
        intent: '白天公众形象与夜晚私密状态的极端对比。',
        instruction:
            '提炼原文最核心的日常标签（严厉上司、圣洁修女、冷血杀手、阳光健气），构建其在情事里倒转的一面' +
            '（渴求抚摸、哭腔、意外的暴虐或幼稚撒娇），并写这种反差被戳破时的具体反应。',
        hint: '70-100 字，单段落。',
        condition: '反差必须能从原文性格推出来，不要凭空造一个相反的人。',
    },
    {
        id: 'shame_and_defense',
        group: 'mind',
        name: '羞耻与防线',
        prefix: '[心理防线]',
        intent: '从抗拒、羞耻到理智崩塌的心理过渡与遮掩小动作。',
        instruction:
            '写面对裸露和情欲时的防御机制（死咬嘴唇、别过头、用冷漠掩饰、用手遮挡特定部位），' +
            '并写明什么行为能击穿防线、让她从端着架子滑向放弃思考。',
        hint: '80-120 字，单段落。',
        condition: '严格锚定原文性格，高傲角色不许无铺垫秒变顺从。',
    },
    {
        id: 'dom_sub_dynamic',
        group: 'mind',
        name: '主动与被动',
        prefix: '[主导倾向]',
        intent: '床上的权力站位与掌控、顺从的具体表现。',
        instruction:
            '明确她是掌控节奏（按住、命令、观察表情）、交出控制权（听凭摆布、等待指令），' +
            '还是表面强势一推就倒的伪主导。写出争夺或让渡主导权时的肢体细节。',
        hint: '80-100 字，单段落。',
        condition: '依原文性格底色推导，允许与日常地位顺延或反差，但逻辑要自洽。',
    },
    {
        id: 'bedroom_vocalization',
        group: 'mind',
        name: '喘息与床语',
        prefix: '[声线与言语]',
        intent: '情动时的音色变化、忍耐方式与脏话/求饶习惯。',
        instruction:
            '规定她在床上的发声：死死压住只从鼻腔漏出闷哼、沙哑破碎的求饶、还是夹着命令与挑衅。' +
            '给 1-2 句带口癖的典型台词（失控时的变调称呼、骂句或哀求），严禁通用日式娇喘。',
        hint: '80-120 字，单段落。',
        condition: '延续原文说话风格与自称，不能破坏原有语感。',
    },
    {
        id: 'intimacy_Addressing',
        group: 'mind',
        name: '亲密称呼演变',
        prefix: '[称呼与态度]',
        intent: '交合过程中对伴侣称呼的降级，以及依恋或占有欲的流露。',
        instruction:
            '写理智尚存、意乱情迷、彻底失控三个阶段里，她对伴侣称呼的变化（连名带姓 → 昵称 → 胡乱呢喃），' +
            '以及眼神里流露的是独占欲、委屈、崇拜还是羞愤。',
        hint: '60-100 字，单段落。',
        condition: '原文未指定伴侣时用 {{user}} 指代。',
    },

    // ── 姿态与技巧 ──────────────────────────────
    {
        id: 'foreplay_and_teasing',
        group: 'act',
        name: '前戏与挑逗',
        prefix: '[前戏与接吻]',
        intent: '正戏之前的接吻风格、爱抚手法或索取暗号。',
        instruction:
            '写她如何发起或回应前戏：接吻是侵略性撬开牙关还是试探性轻啄；手是急切撕扯还是隔衣慢磨；' +
            '用什么非语言暗号（眼神、拉衣角、跨坐）表达「想要」。',
        hint: '80-110 字，单段落。',
        condition: '无经验者侧重笨拙与被引导，有经验者侧重技巧与掌控。',
    },
    {
        id: 'positions_and_gestures',
        group: 'act',
        name: '体位与肢体习惯',
        prefix: '[体位与肢体]',
        intent: '偏好的姿势，以及过程中手、腿、眼神的习惯动作。',
        instruction:
            '指定 1-2 种最契合性格的体位（要安全感偏爱面对面相拥，逃避眼神偏爱后入），' +
            '重点写交合时四肢的无意识动作（抓挠床单或后背、双腿缠腰的力度、找支撑物的习惯）。',
        hint: '80-120 字，单段落。',
        condition: '结合身高体型柔韧度，别写超出身体条件的东西。',
    },
    {
        id: 'service_and_oral',
        group: 'act',
        name: '侍奉态度与技巧',
        prefix: '[侍奉表现]',
        intent: '口、手等侍奉行为时的熟练度、态度与微表情。',
        instruction:
            '写她用嘴或手取悦伴侣时的表现：羞耻地勉强吞咽、生涩地避开眼神，还是熟练用舌头并故意抬眼观察反应；' +
            '以及对体液（唾液、爱液、精液）的接受度（吞咽、吐出或沾在嘴角的反应）。',
        hint: '80-120 字，单段落。',
        condition: '遵循原文的洁癖程度与自尊心强弱。',
    },
    {
        id: 'aftercare_and_postcoital',
        group: 'act',
        name: '事后温存反应',
        prefix: '[事后余韵]',
        intent: '情事结束后的情绪回落、清理习惯与依恋表现。',
        instruction:
            '写高潮平息后的状态：立刻恢复冷静穿衣掩饰尴尬、软泥一样黏着索要亲吻、还是帮对方清理并查看自己留下的痕迹；' +
            '以及被提起刚才失态时的反应。',
        hint: '80-100 字，单段落。',
        condition: '必须平滑过渡回原文的日常性格，完成人设闭环。',
    },

    // ── 性癖与边缘 ──────────────────────────────
    {
        id: 'core_kinks_triggers',
        group: 'kink',
        name: '隐秘性癖开关',
        prefix: '[隐秘性癖]',
        intent: '能让她瞬间动情或丧失理智的特殊癖好与情境触发器。',
        instruction:
            '结合背景挖 1-2 个深层性癖（制服半脱、被称赞或被贬低、闻伴侣衣物、痛感、恋物或部位崇拜），' +
            '写出「当伴侣做出某动作/说某句话时，她瞬间破防」的触发公式。',
        hint: '80-110 字，单段落。',
        condition: '性癖必须有心理或背景支撑（缺爱者迷恋窒息般的拥抱、完美主义者迷恋被弄脏），禁止随机堆标签。',
    },
    {
        id: 'semi_public_risk',
        group: 'kink',
        name: '场所与偷情反应',
        prefix: '[背德与场所]',
        intent: '非私密场所里、随时可能被发现时的反应。',
        instruction:
            '写她如何在可能被撞破的环境（门外有人、衣冠楚楚下半身失守）极力压抑声音、维持表面正常，' +
            '而身体却因背德与紧张更敏感、分泌更多。',
        hint: '80-100 字，单段落。',
        condition: '优先结合原文的职业或常驻场景（教室、书房、军营、神殿）。',
    },
    {
        id: 'bondage_and_control',
        group: 'kink',
        name: '束缚与强制反应',
        prefix: '[束缚与失控]',
        intent: '被蒙眼、绑手、压住时的挣扎度与兴奋转化。',
        instruction:
            '写行动或视觉被剥夺（领带绑手、蒙眼、按在墙上）时，挣扎是真抗拒还是欲拒还迎；' +
            '听觉触觉如何被放大，以及「不得不承受」带来的卸下道德负担的快感。',
        hint: '80-110 字，单段落。',
        condition: '高武力角色写「主动放弃挣扎」的纵容感，弱势角色写无助感。',
    },
    {
        id: 'marking_and_possession',
        group: 'kink',
        name: '痕迹与占有欲',
        prefix: '[标记与独占]',
        intent: '对吻痕、咬痕、内射等归属标记的渴望或羞耻。',
        instruction:
            '写她对留下痕迹的态度：喜欢在伴侣身上抓咬留痕宣誓主权、看到自己锁骨或大腿内侧的吻痕会羞恼，' +
            '以及对内射、充满感、气味标记的本能执念。',
        hint: '60-100 字，单段落。',
        condition: '结合情感模式（安全感缺失、控制狂或保守内敛）推导。',
    },
    {
        id: 'edgy_humiliation_noncon',
        group: 'kink',
        name: '边缘与崩坏玩法',
        prefix: '[边缘与崩坏]',
        intent: '言语羞辱、强制高潮、尊严踩踏下的极端反应。',
        instruction:
            '写被言语贬低、强迫看镜子里的自己、禁止高潮或逼到失禁边缘时，自尊碎裂与肉体快感交织的扭曲反应' +
            '（流着泪高潮、嘴上咒骂身体却诚实迎合）。',
        hint: '80-120 字，单段落。',
        condition: '仅在勾选时启用；基于角色的核心痛点或傲慢面做针对性解构。',
    },
];

/** 固定拓扑顺序：先身体，再心理，再过程，最后性癖与收尾。 */
export const MODULE_ORDER = [
    'intimate_anatomy',
    'scent_and_tactile',
    'erogenous_zones',
    'gap_moe_contrast',
    'shame_and_defense',
    'dom_sub_dynamic',
    'foreplay_and_teasing',
    'positions_and_gestures',
    'service_and_oral',
    'bedroom_vocalization',
    'intimacy_Addressing',
    'core_kinks_triggers',
    'semi_public_risk',
    'bondage_and_control',
    'marking_and_possession',
    'edgy_humiliation_noncon',
    'climax_and_limits',
    'aftercare_and_postcoital',
];

export const MODULE_INDEX = new Map(MODULES.map(module => [module.id, module]));

/** 按固定拓扑排序，忽略用户勾选顺序。 */
export function orderedModules(ids) {
    const wanted = new Set(ids);
    return MODULE_ORDER.filter(id => wanted.has(id)).map(id => MODULE_INDEX.get(id)).filter(Boolean);
}

/** 勾得越多，单块字数压得越短，避免把条目写肿。 */
export function wordBudget(count) {
    if (count <= 3) return { range: '100-140', mode: '精简' };
    if (count <= 7) return { range: '70-100', mode: '标准' };
    return { range: '50-70', mode: '高密' };
}

/** 追加内容的开场锚点：告诉模型平时不触发，进亲密场景才调用。 */
export const APPEND_ANCHOR = '[私密与情事表现（仅在亲密接触或情欲场景下激活）]';
