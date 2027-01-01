/**
 * v3.3.0 全球情欲与反差偏好库 (`src/kink-presets.js`)
 * 汇集跨语区高口碑成年人向创作母题（strictly consenting adults）：
 * - EN（AO3 / r/RomanceBooks / r/FanFiction）：Praise Kink、Competence Kink、Hand/Glove Kink、Brat Taming、Edging、Overstimulation、Aftercare
 * - JP（Pixiv R-18 / TL / 官能辞典）：焦らし、敬語崩れ、言葉責め、衣袜丝织、事後ピロートーク
 * - KR（Ridibooks / Rofan 19+）：몸정>맘정（身先沦陷于心）、경어체 붕괴（敬语体面崩坏）
 * - FR（敏锐触感与贴身衣物温差张力）：雾镜凝视、冰热温差、隔墙憋声、颈侧气味依恋
 */

export const FETISH_GROUPS = [
    { id: 'classic', label: '常规心头好（高人气细腻向 · 12项）' },
    { id: 'niche', label: '非常规 / 全球反差癖（小众强张力 · 12项）' },
];

export const FETISH_TAGS = [
    // ── 常规心头好（12项） ──────────────────────────────
    {
        id: 'praise_melt',
        group: 'classic',
        label: '夸奖就腿软',
        desc: 'AO3 Praise Kink：越是被温柔又笃定地夸「乖」「好看」「反应真诚实」，理智越快化掉、身体越容易失控发潮。',
        prompt: '【性癖：夸奖失控 / Praise Kink】平日里自己其实极容易心虚或死撑体面，偏偏最受不住贴在耳边、带着笃定温度的肯定与赞美（「真乖」「这里好烫」「一点都没忍住」）；越是被耐心夸奖，胸口和小腹就越像被温水泡软，眼尾泛红、防线比挨训时垮得快十倍。',
    },
    {
        id: 'socks_stockings',
        group: 'classic',
        label: '衣袜丝织恋',
        desc: '日系衣袜特写：迷恋丝袜、过膝袜或棉袜裹紧腿脚时的滑腻勒感、脚趾缝温热与脱袜 0~3 分钟留下的浅粉压印。',
        prompt: '【性癖：衣袜与丝织勒痕恋】对贴身布料包裹肌肉的细腻质感极为敏感——袜口勒在大腿根的浅粉软印、丝面绷紧脚背的微光、被体温捂热的织物贴肤摩擦感，甚至不愿立刻把袜子全部褪光，留着半褪织物在腿间或脚踝处最能勾起羞耻与酥麻。',
    },
    {
        id: 'half_clothed',
        group: 'classic',
        label: '半脱制服控',
        desc: '比起一丝不挂，更痴迷日常正经外衣只解开两颗扣子、裙摆掀高或内衣单侧拨开的凌乱阻隔反差。',
        prompt: '【性癖：半脱遮掩反差】完全光着反而只剩尴尬，最让人心跳骤停、腿心发热的是「体面外衣还穿在身上却已经失守」的错位状态——领扣松开半截、上衣推卡在胸口上缘、裙摆撩在腰际或贴身底裤只拨开一侧边缝，布料的阻隔与摩擦把羞耻感放大到顶格。',
    },
    {
        id: 'biting_marks',
        group: 'classic',
        label: '啃咬留印记',
        desc: '偏爱在锁骨、肩头、耳垂或衣领盖住处留下微痛吻痕与浅牙印，事后照镜子时余韵翻倍。',
        prompt: '【性癖：轻咬与私密留痕】带着细微痛感的犬齿轻磨、吮吻出的淡红吻痕，尤其落在衣领和发丝刚好遮住的锁骨窝、后颈或腰侧；那种「穿好衣服像什么都没发生，低头却能摸到自己皮肤上还留着印子」的隐秘占有感最让人发颤。',
    },
    {
        id: 'dirty_talk_ear',
        group: 'classic',
        label: '贴耳声控羞话',
        desc: 'JP 言葉責め / Voice Kink：极度吃低沉微哑的耳语与精准拆穿生理反应的话术，光听声音就腿根发酸。',
        prompt: '【性癖：声控与贴耳低语 / 言葉責め】听觉阈值极低，平时只要有人压低嗓音贴近耳廓说话、把呼吸喷在耳后软肉上，整条脊椎就会窜过电流；若再用平静克制的声线把当下的湿热反应直白说破，根本不用动手，羞耻与快感就能直接让人腿软。',
    },
    {
        id: 'mirror_gaze',
        group: 'classic',
        label: '雾镜凝视羞耻',
        desc: 'French/EN Mirror Play：平时不敢多看自己的失态，被雾气弥漫的镜面映出泛红眼尾与喘息反而格外催情。',
        prompt: '【性癖：镜面凝视与自羞反差】日常面对浴室水雾镜或穿衣镜时总爱别扭移开视线，可偏偏「被迫看清自己平时端庄的脸此刻染上潮红、咬唇发喘、衣袜凌乱」的视觉冲击最致命，羞得想捂脸逃避，目光却忍不住偷偷往镜子里瞥。',
    },
    {
        id: 'slow_tease',
        group: 'classic',
        label: '慢磨吊胃口',
        desc: 'JP 焦らし：抗拒直冲终点的粗暴节奏，最吃似碰非碰、隔着薄布慢绕外围的耐心煎熬，越拖越主动发潮。',
        prompt: '【性癖：慢热研磨与耐心吊胃口 / 焦らし】直奔主题反而让人发怵缩紧，真正让人崩溃溃堤的是克制到磨人的试探——指尖只沿着最敏感处边缘一寸寸打转、热气扫过却迟迟不落吻、隔着湿布慢慢施压；拖得越久，身体里空落落发痒发酸的焦渴就越烧越旺。',
    },
    {
        id: 'size_height_wrap',
        group: 'classic',
        label: '体型差坐怀感',
        desc: 'AO3 Size Difference & Lap Sitting：痴迷整个人被拢进怀里、手腕被单手轻松握住或被按坐在膝头的失重包裹感。',
        prompt: '【性癖：体型差包裹与坐怀依附】容易被「完全被笼罩进更大轮廓与体温里」的失重安全感击溃——比如手腕轻轻一拢就被整个扣住、背脊贴上宽阔温热胸膛、或者被抱坐到膝头面对面失了立足点，一旦脚尖悬空无处借力，嘴上那点硬撑很快就会塌成发颤依赖。',
    },
    {
        id: 'neck_collar_breath',
        group: 'classic',
        label: '埋颈气味依恋',
        desc: 'Scent Kink：对干净洗护味混着体温汗气的近距气息毫无招架力，动情时下意识想往颈窝和领口里钻。',
        prompt: '【性癖：颈窝气味与贴肤依恋】嗅觉记忆极深，平日里克制清淡的皂香、木质或柔顺剂味一旦被升高的体温与薄汗烘暖，就成了极强的催情开关；越是羞耻失措、脑子发热时，越本能想把发烫的鼻尖埋进颈窝或贴身布料里深深呼吸。',
    },
    {
        id: 'aftercare_cling',
        group: 'classic',
        label: '事后枕边黏人',
        desc: 'Aftercare / JP 事後ピロートーク：高潮退潮后防备彻底归零，极度贪恋被毛巾细擦、拢被拥抱与贴耳安抚。',
        prompt: '【性癖：退潮安抚与枕边软糯依恋 / Aftercare】高潮散去后的三到十分钟是一天里防线最薄弱的时刻——浑身汗湿发软、声线哑得不像自己，既羞得想钻被窝不认账，又格外渴望被耐心擦净汗液与湿痕、拢进暖被里轻拍后背哄着回神。',
    },
    {
        id: 'competence_crush',
        group: 'classic',
        label: '专业专注杀',
        desc: 'EN Competence Kink：最容易被专注冷静、游刃有余地处理棘手事务（修东西、诊脉、指挥、作画）的模样暗中撩到腿软。',
        prompt: '【性癖：专注掌控与游刃有余吸引 / Competence Kink】比起浮夸油腻的调情，反而极易在对方神情专注、手法沉稳利落地解决难题或照料细节时突然走神心动——那种「平时如此冷静克制，唯独转向自己时慢半拍暗含侵略感」的反差最让人暗自呼吸发乱。',
    },
    {
        id: 'glove_hand_focus',
        group: 'classic',
        label: '指节与手套控',
        desc: 'AO3 Hand / Glove Kink：执迷于修长指节解扣子、抚平衣褶，或隔着薄皮/棉布手套贴上滚烫裸肤时的异材质摩擦感。',
        prompt: '【性癖：手部指节与手套异材质触感 / Hand & Glove Kink】目光总不自觉被修长手指、手背青筋与指节弧度勾住；无论是慢条斯理挑开扣子、按住手腕脉搏，还是手套微凉顺滑的表面直接贴过发烫裸肤或敏感处，那种克制又带着禁欲感的异材质温差极易让人头皮发麻。',
    },

    // ── 非常规 / 全球反差癖（12项） ────────────────────
    {
        id: 'honorific_break',
        group: 'niche',
        label: '敬语体面崩坏',
        desc: 'JP 敬語崩れ / KR 경어체 붕괴：越到阈值越拼命想保持礼貌敬称与端正措辞，却在攀顶那秒彻底破音崩成狼狈直呼或语无伦次。',
        prompt: '【非常规性癖：敬语与体面措辞崩坏 / 敬語崩れ】平日里把礼数、分寸或职业口吻刻进骨子里，就算身子已经发热湿透也还强迫自己维持端正客气的句式；最炸裂的色气点就在「努力维持敬称与理智语法 → 话尾被喘息打断 → 最终防线崩溃破音成狼狈碎片」的坠落瞬间。',
    },
    {
        id: 'edging_denial',
        group: 'niche',
        label: '寸止悬停折磨',
        desc: 'Orgasm Edging / Denial：每次都差最后临门一脚被自己或假想情境强行叫停悬停在 85%，空虚酸胀越积越疯。',
        prompt: '【非常规性癖：寸止悬停与延迟释放 / Edging】比起痛快泄出来，偏偏对「快到顶峰那两秒陡然停住、让小腹吊在半空发酸发颤」的状态又恨又上瘾——无论是独处试探时故意按停憋着、还是假想被吊在悬崖边迟迟不给痛快，反复积攒后的每一次再碰触都会成倍炸开。',
    },
    {
        id: 'overstimulation',
        group: 'niche',
        label: '高潮后过载连击',
        desc: 'Overstimulation：刚攀顶退潮、浑身敏感到几乎受不住触碰的瞬间，再被轻轻擦过都会激起过电般的酸麻啜泣。',
        prompt: '【非常规性癖：绝顶后高敏过载 / Overstimulation】高潮刚落下的那十几秒，身体皮肤和私密处像剥掉了保护壳一样敏感到失控——平时觉得刚刚好的轻抚此刻都像细小电流扎得人腰窝弹起、脚趾死蜷，嘴里发抖求缓一缓，泪花与余湿却止不住往外溢。',
    },
    {
        id: 'light_restraint',
        group: 'niche',
        label: '丝带领带轻缚',
        desc: 'Consensual Restraint：双方知情同意下，用软领带、丝带或发带把双腕轻束在身前或床头，剥夺手部遮挡本能。',
        prompt: '【非常规性癖：软物腕间轻缚 / 轻度拘束】并非追求剧痛，而是迷恋「被领带、丝带或衣带轻柔拢住双腕、终于没法再去捂脸遮胸」的失控解脱感；一旦平时负责防御掩饰的双手被腾空固定，羞耻感与心安缴械感会同时涌上来，连自己呼吸都会变急。',
    },
    {
        id: 'sensory_blindfold',
        group: 'niche',
        label: '蒙眼感官剥夺',
        desc: 'Blindfold / Sensory Deprivation：遮住双眼或置身伸手不见五指的暗处，未知下一秒落点的等待让听觉和触觉飙升数倍。',
        prompt: '【非常规性癖：暗处/蒙眼感官剥夺】一旦视觉被软布眼罩或彻底熄灯隔断，脑子会瞬间失去掌控感，只能靠皮肤和耳朵盲猜下一秒哪处会被触碰；衣料摩擦、逼近的温热呼吸与突如其来的凉意都会在黑暗里放大数倍，一点轻微试探就能让人整个人猛地弓起来。',
    },
    {
        id: 'brat_taming',
        group: 'niche',
        label: '嘴硬炸毛求压',
        desc: 'AO3 Brat Taming：越心虚发慌越忍不住顶嘴挑衅、故意装不在乎，骨子里其实等着被更沉稳强势的态度按住收服。',
        prompt: '【非常规性癖：嘴硬顶嘴与被稳稳按住收服 / Brat Taming】羞到极点反而容易变成带刺的反呛与倔强嘴硬（越不敢直视越要撂两句硬话）；可偏偏真有人不吃这一套、沉稳从容地把乱晃的双手按住并拆穿那点色厉内荏时，倔强外壳反而塌得最快最彻底。',
    },
    {
        id: 'thin_wall_thrill',
        group: 'niche',
        label: '隔墙偷感憋声',
        desc: 'Thin Walls / Quiet Play：哪怕只是独居怕邻居听见、或怕一墙之隔有人走动，咬紧袖口/手背死憋喘息反而刺激翻倍。',
        prompt: '【非常规性癖：隔墙禁声与偷感背德】越是绝对安静、隔音偏弱、或门外隐约有动静的环境，心理压力越容易歪曲成滚烫的刺激；哪怕在独自锁好门的屋里也总习惯咬住衣袖或手背把湿软鼻音压进喉咙深处，越死命屏气忍声，小腹和内壁就收得越紧。',
    },
    {
        id: 'temp_contrast',
        group: 'niche',
        label: '冰热温差过电',
        desc: 'Temperature Play：偏爱微凉金属饰品、刚洗手后的凉指尖、冰水滴或冷雨微潮贴上发烫充血皮肤的强烈温差战栗。',
        prompt: '【非常规性癖：冰热温差刺激】对冷暖反差有着异常敏锐的神经反应——发烫泛红的锁骨、腰窝或腿根突然撞上微凉指尖、冷瓷杯壁、金属挂坠或雨后湿冷布料时，瞬间激起的战栗和收缩比单纯温热抚摸更有穿透力。',
    },
    {
        id: 'praise_degrade_mix',
        group: 'niche',
        label: '又夸又逗拆穿',
        desc: 'AO3 Praise + Playful Teasing：先用坏心眼又精准的话把人逗得羞耻无地自容，紧接着低声安抚宠夸，情绪坐过山车。',
        prompt: '【非常规性癖：温柔拆穿与夸哄拉锯】最怕被人一边坏笑着点破「刚才不是嘴硬说没事吗，怎么湿成这样」，一边又立刻轻抚发丝低声哄夸「真招人疼」——这种羞恼与被珍视宠爱并存的拉锯最容易把平时高傲克制的心理防线搅成一滩温水。',
    },
    {
        id: 'service_devotion',
        group: 'niche',
        label: '主动侍奉讨夸',
        desc: 'Consensual Service Sub：表面矜持自尊强，私下却潜藏着把对方伺候舒坦后仰头等一句认可与摸头的隐秘满足感。',
        prompt: '【非常规性癖：讨好倾注与认可满足 / Service Devotion】看似独立规矩、凡事不求人，私密底色里却藏着「想要毫无保留照顾好心上人、认真做到让对方失神叹气后被摸头夸一句」的隐秘悸动；付出的过程本身就带着微烫的羞耻与饱满快感。',
    },
    {
        id: 'reverse_dom',
        group: 'niche',
        label: '乖巧反客为主',
        desc: 'Soft Femdom / Switch：人前温顺乖巧或安静守礼，真卸下包袱越过界时却意外享受把节奏抓在手里、看对方反被撩到失控。',
        prompt: '【非常规性癖：柔和反客为主 / Switch】大多数时候看似安静配合或好说话，心里却偷偷藏着一丝想掌握主动权的狡黠——一旦鼓起勇气踩过边界，反过来盯着对方的眼睛慢吞吞掌控节奏、看平时沉稳的人被撩到呼吸乱拍，反而能激发出最强烈的兴奋与湿热。',
    },
    {
        id: 'body_before_heart',
        group: 'niche',
        label: '身先沦陷于心',
        desc: 'KR 몸정>맘정：理智和傲气依旧警惕慢热，偏偏身体先一步诚实记住气味、体温与软肋节奏，出现令人着迷的身心撕裂。',
        prompt: '【非常规性癖：身先沦陷于心 / 몸정>맘정】理智与自尊始终慢半拍、不肯轻率交付信任，可偏偏诚实的肉体已经先一步记住那些让她战栗发潮的触感、气息与频率——越是想用冷静把情绪拉开距离，身体越是不争气地自己凑近找温度，写出极致的身心拉扯。',
    },
];

export const FETISH_TAG_INDEX = new Map(FETISH_TAGS.map(t => [t.id, t]));

/**
 * 构建注入世界书生成、单部位重写或试戏沙盒的性癖与偏好指令块
 */
export function buildFetishPromptBlock(fetishIds = [], { hasExplicitPartner = false } = {}) {
    if (!Array.isArray(fetishIds) || fetishIds.length === 0) return '';
    const picked = fetishIds
        .map(id => FETISH_TAG_INDEX.get(id))
        .filter(Boolean);
    if (picked.length === 0) return '';

    const boundaryLine = hasExplicitPartner
        ? '- 结合原设写明的真实伴侣关系，将这些偏好自然揉进平时互动与私密规律里，避免干巴巴报标签名。'
        : '- **无伴侣边界锁**：原设尚未写明已有伴侣，以上癖好必须通过「日常衣物/环境触发 + 独处自我试探 + 春梦惊醒余韵 + 倘若将来被喜欢的人触碰时的未然假想」来自然体现，严禁凭空编造既成双人经历或前任！';

    return [
        '## 角色隐秘性癖与情欲偏好（必须融入常态身体反应与心理拉扯，拒绝硬贴标签！）',
        ...picked.map(t => `- ${t.prompt}`),
        boundaryLine,
    ].join('\n');
}

/**
 * 一键抽取反差癖好组合（优先 1 项常规心头好 + 1 项非常规/全球反差癖）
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
