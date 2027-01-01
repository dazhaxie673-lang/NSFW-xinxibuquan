/**
 * v3.4.0 成人向性癖偏好库 (`src/kink-presets.js`)
 * 设计原则：按钮字少（1~4字）、语义精准、一看即懂、不与性格/心理反差标签重叠；
 * 内含丰富且严守同意与无伴侣边界锁的创作指令，以及 v3.3.0 旧 ID 自动平滑迁移映射。
 */

export const FETISH_GROUPS = [
    { id: 'classic', label: '常规' },
    { id: 'niche', label: '进阶 / 小众' },
];

export const FETISH_TAGS = [
    // ── 常规（12项） ──────────────────────────────
    {
        id: 'dom_s',
        group: 'classic',
        label: 'S',
        desc: '支配/施虐倾向：享受掌控节奏、压制对方与看人失控',
        prompt: '【性癖：S】骨子里带有明确的支配与轻施虐偏好，享受把主动权牢牢抓在手里、慢条斯理拆穿对方软肋并欣赏对方在自己掌控下呼吸紊乱、失控发抖的反应；落笔重在从容压制与节奏拿捏，而非无脑粗暴。',
    },
    {
        id: 'sub_m',
        group: 'classic',
        label: 'M',
        desc: '臣服/受虐倾向：享受被主导按压、轻痛刺激与交出控制权',
        prompt: '【性癖：M】私下带有强烈的臣服与受虐渴望，越是被强势笃定地按住手腕主导节奏、或承受带着微痛的轻捏轻咬与命令语气，心里反而越有卸下防备的踏实与战栗，身体比理智先一步软下来顺从。',
    },
    {
        id: 'uniform',
        group: 'classic',
        label: '制服控',
        desc: '迷恋正装、校服、职业制服等规矩衣着带来的反差张力',
        prompt: '【性癖：制服控】对衬衫、西装、校服、白大褂或职业制服等规整端庄的衣着有着强烈情欲执念；风纪扣扣得越严实、剪裁越利落挺括，领口微松或制服皱乱失守时的禁欲反差感就越让人心跳加速、腿心发热。',
    },
    {
        id: 'foot_fetish',
        group: 'classic',
        label: '足控',
        desc: '对足弓、脚踝、脚趾与鞋袜包裹触感极其敏感或执迷',
        prompt: '【性癖：足控】对足部线条与触感极为敏感或执迷——足弓弧度、脚踝骨、微微蜷紧的圆润脚趾、脚背微凉与足心温软的落差，以及脱鞋 0~3 分钟散出的贴肤暖意与鞋袜压痕，都会直接挑动最强烈的羞耻与快感。',
    },
    {
        id: 'stockings',
        group: 'classic',
        label: '丝袜控',
        desc: '迷恋丝袜、过膝袜的紧绷勒痕、滑腻光泽与半褪摩擦',
        prompt: '【性癖：丝袜控】执迷于丝袜、过膝袜或蕾丝袜口紧裹腿肉的触感与视觉张力——绷紧透肤的光泽、大腿根勒出的浅粉软印、隔着滑腻丝面摩擦的酥麻，以及保留袜子不全部脱光的半褪阻隔感最能点燃情欲。',
    },
    {
        id: 'half_clothed',
        group: 'classic',
        label: '半脱控',
        desc: '比起全裸，更迷恋衣衫半解、裙摆撩起或底裤拨开一侧的阻隔感',
        prompt: '【性癖：半脱控】比起一丝不挂，更痴迷「体面衣服还穿在身上却已经失守」的错位状态——纽扣只解开两颗、上衣推卡在胸口上缘、裙摆掀至腰际或贴身底裤只拨开一侧边缝，布料卡顿与摩擦让羞耻翻倍。',
    },
    {
        id: 'hand_fetish',
        group: 'classic',
        label: '手控',
        desc: '执迷于修长指节、手背青筋、解扣手势或手套贴肤的触感',
        prompt: '【性癖：手控】目光与神经极容易被修长指节、分明骨感、手背淡淡青筋以及慢条斯理挑开衣扣或按住脉搏的手势勾住；若隔着薄皮或棉质手套贴上滚烫裸肤，那种克制又异材质摩擦的触感更是致命开关。',
    },
    {
        id: 'voice_fetish',
        group: 'classic',
        label: '声控',
        desc: '极吃低沉耳语、贴耳吐息与直白点破生理反应的声线刺激',
        prompt: '【性癖：声控】听觉阈值极低，对低沉克制的声线、略带沙哑的贴耳气音与喷在耳后软肉上的呼吸毫无招架力；用平静从容的语气在耳边直白点破当下身体反应，往往比直接动手更快让人脊椎发麻、双腿发软。',
    },
    {
        id: 'scent_fetish',
        group: 'classic',
        label: '体味控',
        desc: '对贴身洗护淡香混着体温汗气的近距私密气息极度依恋',
        prompt: '【性癖：体味控】嗅觉记忆与敏感度极高，对干净洗护淡香（皂香、木质或柔顺剂）被升高的体温与薄汗烘暖后的近距气息极度贪恋；动情心慌时常下意识想把发烫的鼻尖埋进颈窝、领口或贴身织物里深吸回神。',
    },
    {
        id: 'biting_marks',
        group: 'classic',
        label: '咬痕控',
        desc: '偏爱犬齿轻咬微痛，以及锁骨、颈侧衣领遮住的隐秘吻痕',
        prompt: '【性癖：咬痕控】偏爱带着细微刺痛感的犬齿轻咬、吮吸留下的浅红吻痕与牙印，尤其落在衣领或发丝刚好盖住的锁骨窝、后颈与腰侧；那种「人前衣着完好、低头却能摸见私密印记」的隐秘占有感最让人发颤。',
    },
    {
        id: 'size_diff',
        group: 'classic',
        label: '体型差',
        desc: '迷恋力量悬殊、单手扣腕或整个人被拢进怀里的失重压制感',
        prompt: '【性癖：体型差】对力量与轮廓悬殊带来的包裹和失重感极易溃堤——双腕被单手轻松拢住、背脊贴进宽阔温热胸膛或被抱坐到膝头无处借力时，那点硬撑很快会融化成发颤的依赖与失控顺从。',
    },
    {
        id: 'praise_kink',
        group: 'classic',
        label: '夸奖癖',
        desc: '越被温柔笃定地夸「乖」「好看」，心理防线垮得越快',
        prompt: '【性癖：夸奖癖】平日里习惯克制体面或暗自心虚，偏偏最扛不住贴在耳边、带着笃定温度的赞美与肯定（「真乖」「好看」「反应好诚实」）；越是被耐心夸奖，胸口和小腹越像被温水泡软，防线比挨训垮得快十倍。',
    },

    // ── 进阶 / 小众（12项） ────────────────────────────
    {
        id: 'bondage',
        group: 'niche',
        label: '捆绑',
        desc: '用丝带、领带或软绳轻度拘束双腕/脚踝，剥夺遮挡自由',
        prompt: '【进阶性癖：捆绑】在成年人知情同意前提下，迷恋用丝带、领带、发带或软绳轻度束缚双腕与脚踝的受限感；一旦平时负责捂脸遮掩与防御的双手被固定腾空，羞耻感与彻底缴械的解脱兴奋会同时涌上来。',
    },
    {
        id: 'blindfold',
        group: 'niche',
        label: '蒙眼',
        desc: '眼罩或暗处遮蔽视觉，让听觉、触觉与未知等待倍增',
        prompt: '【进阶性癖：蒙眼】用眼罩、布带或彻底关灯隔断视线后，失去视觉预判的未知等待会让听觉与皮肤敏感度飙升数倍；衣料摩擦、逼近的热气与突如其来的轻触都会在黑暗中被无限放大，瞬间激起紧绷战栗。',
    },
    {
        id: 'edging',
        group: 'niche',
        label: '寸止',
        desc: '快到顶峰前强行叫停悬停，反复吊胃口积攒空虚酸胀',
        prompt: '【进阶性癖：寸止】比起痛快释放，更对「临门一脚被骤然按停、卡在 85% 悬空发酸」的煎熬又恨又上瘾；无论是独处试探时故意停住忍着，还是假想被反复吊到悬崖边迟迟不给痛快，积攒后的崩盘都会成倍炸开。',
    },
    {
        id: 'overstim',
        group: 'niche',
        label: '高潮过载',
        desc: '高潮刚落最敏感的几秒内继续轻触，引发酸麻过电啜泣',
        prompt: '【进阶性癖：高潮过载】绝顶刚落下的十几秒内，皮肤与敏感处像卸掉了保护壳般敏感到失控——平时恰到好处的轻抚此刻都像细小电流扎得人腰窝弹起、脚趾死蜷，嘴上发抖求停，泪花与余湿却止不住往外溢。',
    },
    {
        id: 'verbal_degrade',
        group: 'niche',
        label: '语言羞辱',
        desc: '直白拆穿失态与湿热反应，靠语言挑逗和羞耻感破防',
        prompt: '【进阶性癖：语言羞辱】不靠暴力粗鄙，而是偏爱用坏心眼又极其精准的话语当面拆穿失态（「嘴上说不要，这里怎么这么诚实」）；被点破羞耻与卑微念头时自尊摇摇欲坠，强烈的窘迫反而直接转化成发烫快感。',
    },
    {
        id: 'mirror_play',
        group: 'niche',
        label: '镜前羞耻',
        desc: '被迫在镜中直视自己泛红眼尾、凌乱衣袜与失控喘息',
        prompt: '【进阶性癖：镜前羞耻】日常面对穿衣镜或浴室雾镜总爱移开视线，可偏偏「亲眼看清平时端庄的自己染上潮红、咬唇发喘、衣袜凌乱」的视觉冲击最致命；羞得想躲开目光，视线却又忍不住偷偷瞥回镜面。',
    },
    {
        id: 'quiet_thrill',
        group: 'niche',
        label: '隔墙憋声',
        desc: '隔墙有人或怕被听见，咬袖憋喘反而把刺激推到顶格',
        prompt: '【进阶性癖：隔墙憋声】越是隔音偏弱、门外随时可能有人经过或环境绝对安静，心理压力越容易歪曲成滚烫背德感；咬住衣袖或手背死命把湿软喘息压回喉咙深处，越屏气忍声，小腹与内壁收得越紧。',
    },
    {
        id: 'temp_play',
        group: 'niche',
        label: '冰火温差',
        desc: '凉指尖、冰水或冷金属贴上滚烫充血皮肤的强烈战栗',
        prompt: '【进阶性癖：冰火温差】对冷热剧烈交替极为敏感——发烫充血的锁骨、腰窝或腿根突然撞上微凉指尖、冷金属饰品、冰水滴或冷雨潮气时，激起的过电般战栗与肌肉骤缩远比单纯温热触碰更有穿透力。',
    },
    {
        id: 'neglect_wait',
        group: 'niche',
        label: '放置',
        desc: '欲求不满、半解衣衫时被刻意晾着等待，空虚感越烧越旺',
        prompt: '【进阶性癖：放置】在情绪已被彻底挑起、衣衫半解或身体发潮发空的当口被刻意晾在一旁等待，什么都不发生却又无处逃避；寂静中放大自己的呼吸声与空虚酸胀感，越是被晾着越容易在羞恼中彻底沦陷。',
    },
    {
        id: 'honorific_break',
        group: 'niche',
        label: '敬语崩坏',
        desc: '临近阈值仍死守礼貌称呼与端正语气，攀顶那秒彻底破音',
        prompt: '【进阶性癖：敬语崩坏】平日把礼数、敬称或职业措辞刻在骨子里，哪怕身体已经湿热发抖也强迫自己维持端正客气的句式；最勾人的反差就在「竭力维持敬语 → 句尾被喘息撞断 → 攀顶瞬间破音崩成狼狈碎片」。',
    },
    {
        id: 'service_sub',
        group: 'niche',
        label: '侍奉癖',
        desc: '表面矜持，私下暗藏主动伺候、换取认可与摸头的满足感',
        prompt: '【进阶性癖：侍奉癖】看似独立克制不求人，私密底色里却藏着「把在意的人伺候舒坦后仰头等一句认可或轻抚」的隐秘满足感；主动放下架子照料对方的过程本身就带着微烫的羞耻与饱满兴奋。',
    },
    {
        id: 'reverse_dom',
        group: 'niche',
        label: '反差攻',
        desc: '人前乖巧温顺，卸下防备越界后反客为主掌控节奏',
        prompt: '【进阶性癖：反差攻】大多数时候看着温顺配合、好说话不争抢，骨子里却藏着想接管主导权的狡黠；一旦卸下顾忌越过边界，反过来盯着对方的眼睛慢吞吞掌控节奏、看对方被撩乱呼吸时反而兴奋到发潮。',
    },
];

export const FETISH_TAG_INDEX = new Map(FETISH_TAGS.map(t => [t.id, t]));

/** v3.3.0 旧版 ID → v3.4.0 简洁精准 ID 自动迁移映射 */
export const LEGACY_FETISH_ID_MAP = {
    praise_melt: 'praise_kink',
    socks_stockings: 'stockings',
    half_clothed: 'half_clothed',
    biting_marks: 'biting_marks',
    dirty_talk_ear: 'voice_fetish',
    mirror_gaze: 'mirror_play',
    slow_tease: 'edging',
    size_height_wrap: 'size_diff',
    neck_collar_breath: 'scent_fetish',
    glove_hand_focus: 'hand_fetish',
    honorific_break: 'honorific_break',
    edging_denial: 'edging',
    overstimulation: 'overstim',
    light_restraint: 'bondage',
    sensory_blindfold: 'blindfold',
    thin_wall_thrill: 'quiet_thrill',
    temp_contrast: 'temp_play',
    praise_degrade_mix: 'verbal_degrade',
    service_devotion: 'service_sub',
    reverse_dom: 'reverse_dom',
};

/**
 * 归一化并去重性癖标签 ID（自动兼容迁移旧版 localStorage 存档）
 */
export function normalizeFetishIds(ids = []) {
    if (!Array.isArray(ids) || ids.length === 0) return [];
    const seen = new Set();
    const out = [];
    for (const raw of ids) {
        const mapped = FETISH_TAG_INDEX.has(raw) ? raw : LEGACY_FETISH_ID_MAP[raw];
        if (mapped && FETISH_TAG_INDEX.has(mapped) && !seen.has(mapped)) {
            seen.add(mapped);
            out.push(mapped);
        }
    }
    return out;
}

/**
 * 构建注入世界书生成、单部位重写或试戏沙盒的性癖偏好指令块
 */
export function buildFetishPromptBlock(fetishIds = [], { hasExplicitPartner = false } = {}) {
    const normalized = normalizeFetishIds(fetishIds);
    if (normalized.length === 0) return '';
    const picked = normalized.map(id => FETISH_TAG_INDEX.get(id)).filter(Boolean);
    if (picked.length === 0) return '';

    const boundaryLine = hasExplicitPartner
        ? '- 结合原设写明的真实伴侣关系，将这些偏好自然揉进平时互动与私密规律里，避免干巴巴报标签名。'
        : '- **无伴侣边界锁**：原设尚未写明已有伴侣，以上性癖必须通过「日常衣物/环境触发 + 独处自我试探 + 春梦惊醒余韵 + 倘若将来被喜欢的人触碰时的未然假想」来自然体现，严禁凭空编造既成双人经历或前任！';

    return [
        '## 角色隐秘性癖与情欲偏好（必须融入常态身体反应与心理拉扯，拒绝硬贴标签！）',
        ...picked.map(t => `- ${t.prompt}`),
        boundaryLine,
    ].join('\n');
}

/**
 * 随机抽取反差组合（优先 1 项常规 + 1 项进阶/小众）
 */
export function pickRandomFetishIds(count = 2) {
    const classics = FETISH_TAGS.filter(t => t.group === 'classic');
    const niches = FETISH_TAGS.filter(t => t.group === 'niche');
    const target = Math.max(1, Math.min(6, Math.round(Number(count) || 2)));

    const shuffle = arr => {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    };

    const result = [];
    const sc = shuffle(classics);
    const sn = shuffle(niches);
    if (target >= 2 && sc.length > 0 && sn.length > 0) {
        result.push(sc.shift().id, sn.shift().id);
    }
    const rest = shuffle([...sc, ...sn]);
    while (result.length < target && rest.length > 0) {
        result.push(rest.shift().id);
    }
    return result;
}
