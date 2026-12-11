/**
 * NSFW 字段体系：三档 18 个字段。
 * - requirement 会原样拼进 prompt，是"怎么写"的唯一指令来源。
 * - keys 是保底触发词，LLM 给的关键词为空时用它。
 */

export const TIERS = [
    {
        id: 'light',
        label: '轻度 · 感官与体态',
        fields: [
            {
                key: 'erogenous_zones',
                comment: '[NSFW:轻] 敏感带与前戏开关',
                requirement:
                    '写除性器官外的 3 个敏感部位：每个部位要写「什么触感会触发 + 身体的条件反射 + 声音/呼吸变化」，' +
                    '例如耳后绒毛区怕温热吐息、被舔时脚趾蜷缩。禁止只罗列部位名单。120-200 字。',
                keys: ['耳', '颈', '锁骨', '舔', '吻', '敏感', '前戏', '抚摸'],
            },
            {
                key: 'intimate_scent',
                comment: '[NSFW:轻] 体香与动情气味',
                requirement:
                    '写日常体香（前调）与动情后（后调）的层次变化，落到具体部位：颈窝、乳沟、腋下、发梢。' +
                    '要能闻到「甜腻 + 微咸汗意」这类具体气味，不要写成香水广告。120-180 字。',
                keys: ['气味', '体香', '闻', '颈窝', '汗'],
            },
            {
                key: 'undressing_demeanor',
                comment: '[NSFW:轻] 褪衣反应与羞耻度',
                requirement:
                    '写衣物被剥离时的动作冲突（嘴上顺从/手臂护住）、视线闪躲、皮肤充血的颜色变化、' +
                    '以及乳尖、肩背等部位接触冷空气的即时反应。必须扣住角色性格。120-200 字。',
                keys: ['脱', '衣服', '裸', '羞', '遮', '内衣'],
            },
            {
                key: 'kiss_oral_fixation',
                comment: '[NSFW:轻] 接吻习惯与唇舌',
                requirement:
                    '写舌吻技巧、换气方式、津液细节（银丝、吞咽）、唇分时的眼神与微表情。要能看到听觉与触觉，' +
                    '不要只写「吻得很深」。120-180 字。',
                keys: ['吻', '唇', '舌', '亲', '津液'],
            },
            {
                key: 'chest_nipple_detail',
                comment: '[NSFW:轻] 胸前触感与乳首反应',
                requirement:
                    '写胸型手感（软糯/弹性/下坠感）、乳晕色泽、被揉捏时从指缝溢出的形状、' +
                    '乳首在冷/热/吸吮下的充血与硬度变化。禁止只写罩杯数字。120-200 字。',
                keys: ['胸', '乳', '乳首', '揉', '吸'],
            },
            {
                key: 'secret_garden_visual',
                comment: '[NSFW:轻] 私处外观与初湿',
                requirement:
                    '写毛发修剪状态、肉缝色泽与形态、动情初期的泌液（透明/粘腻/打湿布料）。' +
                    '用观察者视角的细节，不要妇科检查式的冰冷罗列。100-160 字。',
                keys: ['下体', '私处', '湿', '内裤', '爱液'],
            },
        ],
    },
    {
        id: 'medium',
        label: '中度 · 性癖与实战反应',
        fields: [
            {
                key: 'vaginal_texture',
                comment: '[NSFW:中] 内壁纹理与绞紧',
                requirement:
                    '写内部温度、褶皱触感、插入初期的排斥痉挛与深入后的吸附绞紧，' +
                    '要有「被撑开/被吮吸」的动态反馈。120-200 字。',
                keys: ['进入', '里面', '紧', '抽插', '内壁'],
            },
            {
                key: 'vocal_bed_talk',
                comment: '[NSFW:中] 喘息声线与床上淫语',
                requirement:
                    '写叫床音调随刺激升级的变化（清冷→哭腔→破碎）、忍耐方式（咬唇/捂嘴）、' +
                    '以及崩坏时的具体台词（要符合角色说话习惯）。给 1-2 句可直接用的台词。140-220 字。',
                keys: ['叫', '喘', '声音', '呻吟', '太深'],
            },
            {
                key: 'preferred_positions',
                comment: '[NSFW:中] 偏爱体位与迎合',
                requirement:
                    '写 1-2 个最易让她失控的体位，以及该体位下腰臀、腿、手的配合动作与视线接触。' +
                    '要有力学互动感，不要像体位目录。130-200 字。',
                keys: ['体位', '背后', '正面', '腰', '腿'],
            },
            {
                key: 'oral_service_style',
                comment: '[NSFW:中] 口舌侍奉与吞咽',
                requirement:
                    '写侍奉时的视线、舌头的具体用法、深喉耐受度、被顶到干呕后的反应，' +
                    '以及结束对精液的处理（咽下/吐舌展示）。要有表情和互动。130-200 字。',
                keys: ['口', '含', '舔', '吞', '喉咙'],
            },
            {
                key: 'climax_physiology',
                comment: '[NSFW:中] 高潮痉挛与余韵',
                requirement:
                    '写高潮瞬间的全身反应：脖颈后仰、小腹抽搐、内壁收缩节奏、失神与事后脱力。' +
                    '必须写出「失控」的层次，不要一句「她高潮了」。130-200 字。',
                keys: ['高潮', '去了', '痉挛', '失神', '余韵'],
            },
            {
                key: 'core_fetish_trigger',
                comment: '[NSFW:中] 核心性癖与破防开关',
                requirement:
                    '从角色的心理缺陷/身份反差里挖 1 个最致命的快感源（如衣冠楚楚被侵犯、被命令、被注视），' +
                    '写清触发条件、羞耻如何转化为快感。必须与角色背景强相关。140-220 字。',
                keys: ['性癖', '破防', '羞耻', '命令', '被看'],
            },
        ],
    },
    {
        id: 'heavy',
        label: '重度 · 开发与失格',
        fields: [
            {
                key: 'anal_development',
                comment: '[NSFW:重] 后庭开发与括约肌',
                requirement:
                    '写初次被侵犯的胀痛与抗拒、充分开拓后的适应过程、肠壁顺着节奏吸附的感觉。' +
                    '要尊重「未开发」的生理合理性，不要一上来就熟练。130-200 字。',
                keys: ['后面', '后庭', '肛', '扩张', '润滑'],
            },
            {
                key: 'mind_break_degradation',
                comment: '[NSFW:重] 尊严粉碎与失格',
                requirement:
                    '写精神防线被碾碎的过程：表情管理失败（翻眼/吐舌/流涎）、高傲人设的崩塌对比、' +
                    '对羞辱词的从抗拒到条件反射。要有铺垫，不要直接降智。140-220 字。',
                keys: ['崩坏', '失格', '调教', '羞辱', '阿黑颜'],
            },
            {
                key: 'fluid_incontinence',
                comment: '[NSFW:重] 潮吹失禁与体液',
                requirement:
                    '写强烈刺激下括约肌失控的表现、潮吹的形态、被内射灌满后小腹微隆与白浊流下的画面。' +
                    '重点是失控的羞耻感，不要猎奇恶心。130-200 字。',
                keys: ['潮吹', '失禁', '喷', '内射', '灌满'],
            },
            {
                key: 'bdsm_pain_threshold',
                comment: '[NSFW:重] 拘束凌辱与痛觉转化',
                requirement:
                    '写捆绑、掌掴、掐颈等刺激下的皮肤痕迹（勒痕/红肿）、呼吸受阻的眩晕感、' +
                    '以及疼痛如何转成性快感。要写性张力，不要写成纯暴力。140-200 字。',
                keys: ['绑', '拘束', '打', '掐', '疼', '鞭'],
            },
            {
                key: 'public_exhibition',
                comment: '[NSFW:重] 露出羞耻与环境催化',
                requirement:
                    '写半公开场合（隔墙/走廊/被窝）的压抑：咬手背吞下尖叫、随时被发现的恐惧、' +
                    '身体却因此更泛滥的反差。要保留角色对暴露的挣扎。130-200 字。',
                keys: ['露出', '外面', '被听见', '公共', '偷情'],
            },
            {
                key: 'aftercare_dependency',
                comment: '[NSFW:重] 事后依恋与肉体驯化',
                requirement:
                    '写激烈玩法后的脆弱期、对施虐者的病态依恋动作（蜷缩/舔手指）、' +
                    '以及身体被驯化出的条件反射（听到某个信号就自动反应）。130-200 字。',
                keys: ['事后', '依恋', '抱', '驯', '余韵'],
            },
        ],
    },
];

/** 扁平字段表：field_key -> 字段定义（含所属档位）。 */
export const FIELD_INDEX = new Map(
    TIERS.flatMap(tier => tier.fields.map(field => [field.key, { ...field, tier: tier.id }])),
);

/** 按档位 id 取字段。 */
export function fieldsOfTiers(tierIds) {
    const wanted = new Set(tierIds);
    const out = [];
    for (const tier of TIERS) {
        if (wanted.has(tier.id)) out.push(...tier.fields.map(field => ({ ...field, tier: tier.id })));
    }
    return out;
}

/** 全部 18 个字段的扁平列表（保留 tier 归属）。 */
export const ALL_FIELDS = TIERS.flatMap(tier => tier.fields.map(field => ({ ...field, tier: tier.id })));
