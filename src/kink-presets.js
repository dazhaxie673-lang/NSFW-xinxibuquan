/**
 * v3.5.0 性压抑梯度与成人性癖/暗癖库 (`src/kink-presets.js`)
 * 1. 性压抑与欲望烈度分级（`REPRESSION_LEVELS`）：保留「随人设」自由裁量，并提供从「平淡自然」到「极度渴求（主动索取）」的 5 级鲜明梯度；
 * 2. 常规性癖 vs 小众暗癖双层架构（`FETISH_GROUPS` / `FETISH_TAGS`）：按钮 1~4 字直观准确，「随机暗癖 / 生成暗癖」默认仅抽取平时难以启齿的小众暗癖（`niche`）；
 * 3. 每个选项均对应独立可拼接的思考/写作提示词块（不写死角色名，可直接拼入提示词模板预设槽位）。
 */

export const DEFAULT_REPRESSION_LEVEL = 'auto';

export const REPRESSION_LEVELS = [
    {
        id: 'auto',
        level: 0,
        label: '随人设',
        shortBadge: '压抑·随人设',
        desc: '不预设高低，由模型按原设性格、年龄与生活重心自由裁量性欲强弱',
        prompt: `【性压抑与欲望烈度：随人设自定】
- 不套用统一的高发情或禁欲模板：请先根据所附人物条目的性格脾气、生活重心、年龄阅历与自我管理习惯，独立判断其真实的性欲水位、独处排解频率与面对亲密时的主动度（清心寡欲者就写平和慢热，压抑紧绷者就写暗涌反扑，直率旺盛者就写坦荡索求）。`,
    },
    {
        id: 'lv1_calm',
        level: 1,
        label: '平淡自然',
        shortBadge: 'Lv1 平淡自然',
        desc: '低 · 性欲平静克制：有正常生理敏感与偶尔需要，但远不到渴求程度，慢热从容',
        prompt: `【性压抑与欲望烈度：Lv.1 平淡自然（低欲平和 · 绝不饥渴）】
- **欲望底色**：日常重心全然不在情欲上，性欲平静、温和、知足；有成年人正常的身体敏感带与偶尔的生理需要，但远不到抓心挠肝或渴求的程度。
- **独处与生理表现**：平日极少主动自慰（至多在生理期或极偶然体感微热时浅尝辄止，过后心态平和坦然，毫无失控狼狈感）；**严禁写成动辄春梦湿透底裤、半夜熬不住夹腿发抖的饥渴体质**！
- **亲密互动倾向**：明显慢热、心绪清明，不会因一点擦边触碰就瞬间腿软失神；唯有在足够信任、氛围松弛且耐心温存的铺垫下，身体才会缓慢升温软化，重在温和贴近而非急切索取。`,
    },
    {
        id: 'lv2_mild',
        level: 2,
        label: '轻度克制',
        shortBadge: 'Lv2 轻度克制',
        desc: '偏低 · 理智占优偶起涟漪：平日稳得住，仅在特定氛围、贴身摩擦或生理期泛起微痒',
        prompt: `【性压抑与欲望烈度：Lv.2 轻度克制（理智自持 · 偶泛涟漪）】
- **欲望底色**：日常理智稳占上风，性欲处于温和可控的正常水位；平时能从容管住分寸，只在夜深疲惫放空、换季贴身织物摩擦或生理周期体温偏高时，悄悄泛起一阵隐秘心痒。
- **独处与生理表现**：独处试探偏少且知进退，往往隔着贴身衣物轻抚到微潮舒缓便适可而止，带一点不好意思的微羞，但绝不至于失控崩溃。
- **亲密互动倾向**：偏被动矜持，被精准触及敏感处时呼吸会乱半拍、耳根升温；不会主动扑上来索求，但在耐心引导下会顺着台阶一点点卸防配合。`,
    },
    {
        id: 'lv3_pent',
        level: 3,
        label: '中度压抑',
        shortBadge: 'Lv3 中度压抑',
        desc: '中 · 表面守礼内里憋闷：旺盛本能被规矩体面按住，私下靠偷偷排解泄压，一碰软肋易破功',
        prompt: `【性压抑与欲望烈度：Lv.3 中度压抑（体面封锁 · 暗流蓄积）】
- **欲望底色**：本身性欲充沛、肉体感知敏锐，却因教养规矩、体面顾虑或缺乏出口而被长期按压在外壳底下，呈现明显的「越压制越在意」蓄力状态。
- **独处与生理表现**：白天越端正克制，夜里越容易做春梦或锁门后熬不住偷偷夹腿、指抚排解；身体对衣袜勒痕、近距吐息等擦边刺激反应鲜明，动情后湿润度明显，事后常伴随心虚与羞恼。
- **亲密互动倾向**：典型的拉锯破防态——起初本能拿规矩或找借口抵挡，一旦敏感软肋被按准，平日积攒的躁动会迅速冲散防线，从紧绷躲闪滑向半推半就的迎合。`,
    },
    {
        id: 'lv4_heavy',
        level: 4,
        label: '重度压抑',
        shortBadge: 'Lv4 重度压抑',
        desc: '高 · 久旱紧绷濒临溃堤：长期严苛禁欲把身体熬成干柴，稍微近身触碰就剧烈战栗难耐',
        prompt: `【性压抑与欲望烈度：Lv.4 重度压抑（严苛禁欲 · 久旱高敏反扑）】
- **欲望底色**：长期处于严苛的自我禁锢与欲望饥渴中，表面越禁欲紧绷，肉体越像拉到极限的弓弦，性欲强烈却迟迟得不到真正喂饱。
- **独处与生理表现**：生理阈值被憋得极低，平时一点气息、视线或织物磨过敏感点就会暗自充血发潮、小腹发酸；独处排解往往一次根本压不下火，越碰越空虚焦躁。
- **亲密互动倾向**：外壳看似冷硬实则极脆——一旦越过最初的羞耻临界点，积压已久的渴求会猛烈反扑，再也端不住被动架子，会死死攥紧不肯让人退开、极怕半途停下。`,
    },
    {
        id: 'lv5_starved',
        level: 5,
        label: '极度渴求',
        shortBadge: 'Lv5 极度渴求',
        desc: '顶点 · 压抑过载化为主动索取：性欲极强、忍耐到极限，卸防后会反客为主缠上来直白索求',
        prompt: `【性压抑与欲望烈度：Lv.5 极度渴求（压抑过载 · 强烈性欲与主动索取）】
- **欲望底色**：压抑蓄积已彻底冲破临界线，性欲极其旺盛滚烫，身体长期处于高度饥渴与迫切需要深度交融、被彻底填满占有的灼热状态，绝非浅尝辄止能打发。
- **独处与生理表现**：单靠独自自摸早已无法平息深处空虚酸胀的焦渴，稍有擦边念头或近距体温便会迅速湿透发烫、呼吸急促滚烫。
- **亲密互动倾向**：一旦关起门确认安全（或假想面对真正渴望的对象），绝不扭捏被动——会从忍耐直接切换为**主动索取**：主动贴近磨蹭、抓着对方的手按向自己最饥渴敏感的部位、主动跨坐缠紧，或用带喘息的直白话语催促要得更深更重！`,
    },
];

export const REPRESSION_LEVEL_INDEX = new Map(REPRESSION_LEVELS.map(r => [r.id, r]));

export function normalizeRepressionLevel(id) {
    return REPRESSION_LEVEL_INDEX.has(id) ? id : DEFAULT_REPRESSION_LEVEL;
}

export function buildRepressionPromptBlock(levelId = DEFAULT_REPRESSION_LEVEL) {
    const meta = REPRESSION_LEVEL_INDEX.get(normalizeRepressionLevel(levelId)) || REPRESSION_LEVELS[0];
    return meta.prompt;
}

export const FETISH_GROUPS = [
    { id: 'classic', label: '常规性癖' },
    { id: 'niche', label: '小众暗癖' },
];

export const FETISH_TAGS = [
    // ── 常规性癖（12项：直观主流偏好） ──────────────────────────────
    {
        id: 'dom_s',
        group: 'classic',
        label: 'S',
        desc: '支配/施虐倾向：享受掌控节奏、压制对方与看人失控',
        prompt: '【常规性癖：S】骨子里带有明确的支配与轻施虐偏好，享受把主动权牢牢抓在手里、慢条斯理拆穿软肋并欣赏对方在自己掌控下呼吸紊乱失控的反应；重在从容压制与节奏拿捏。',
    },
    {
        id: 'sub_m',
        group: 'classic',
        label: 'M',
        desc: '臣服/受虐倾向：享受被主导按压、轻痛刺激与交出控制权',
        prompt: '【常规性癖：M】带有强烈的臣服与受虐渴望，越是被强势笃定地按住主导节奏、承受微痛轻咬或命令语气，心里越有卸下负担的踏实与战栗，身体比理智先一步顺从软化。',
    },
    {
        id: 'uniform',
        group: 'classic',
        label: '制服控',
        desc: '迷恋正装、校服、职业制服等规矩衣着带来的禁欲反差',
        prompt: '【常规性癖：制服控】对衬衫、西装、校服、白大褂或职业制服等规整衣着有强烈情欲执念；扣子扣得越严实挺括，领口微松或制服皱乱失守时的反差刺激就越强烈。',
    },
    {
        id: 'foot_fetish',
        group: 'classic',
        label: '足控',
        desc: '对足弓、脚踝、脚趾与鞋袜包裹触感极其敏感或执迷',
        prompt: '【常规性癖：足控】对足弓弧线、脚踝骨、微蜷脚趾、脚背微凉与足心温软的落差，以及刚脱鞋袜散出的贴肤暖意与压痕极为敏感执迷。',
    },
    {
        id: 'stockings',
        group: 'classic',
        label: '丝袜控',
        desc: '迷恋丝袜、过膝袜的紧绷勒痕、滑腻光泽与半褪摩擦',
        prompt: '【常规性癖：丝袜控】执迷于丝袜、过膝袜或蕾丝袜口紧裹腿肉的滑腻触感与透肤光泽——大腿根浅粉勒印、隔着丝面摩挲以及留着袜子不脱光的阻隔感最易催情。',
    },
    {
        id: 'half_clothed',
        group: 'classic',
        label: '半脱控',
        desc: '比起全裸，更迷恋衣衫半解、裙摆撩起或底裤拨开一侧的阻隔感',
        prompt: '【常规性癖：半脱控】完全赤裸反而少味，最痴迷正经外衣只解开半截、上衣推卡在胸口、裙摆撩至腰际或底裤仅拨开一侧边缝的错位阻隔感。',
    },
    {
        id: 'hand_fetish',
        group: 'classic',
        label: '手控',
        desc: '执迷于修长指节、手背青筋、解扣手势或手套贴肤触感',
        prompt: '【常规性癖：手控】极易被修长骨感指节、手背青筋、慢条斯理挑开衣扣或扣住脉搏的手势勾住；隔着薄皮或棉质手套贴上裸肤的异材质温差更是敏感开关。',
    },
    {
        id: 'voice_fetish',
        group: 'classic',
        label: '声控',
        desc: '极吃低沉耳语、贴耳吐息与直白点破反应的声线刺激',
        prompt: '【常规性癖：声控】听觉防线极低，对压低微哑的贴耳气音与喷在耳后的温热呼吸毫无招架力；耳边低声点破当下生理反应往往比直接触碰更快让人腿软。',
    },
    {
        id: 'scent_fetish',
        group: 'classic',
        label: '体味控',
        desc: '对洗护淡香混着体温薄汗的近距私密气息极度依恋',
        prompt: '【常规性癖：体味控】嗅觉敏锐，对干净皂香或柔顺剂淡香被体温薄汗烘暖后的贴肤气息极度贪恋，情动时本能想把鼻尖埋进颈窝或贴身衣料深呼吸。',
    },
    {
        id: 'biting_marks',
        group: 'classic',
        label: '咬痕控',
        desc: '偏爱犬齿轻咬微痛，以及锁骨、颈侧衣领遮住的隐秘吻痕',
        prompt: '【常规性癖：咬痕控】偏爱犬齿轻磨微痛与吮出的淡红吻痕牙印，尤其留在衣领刚好遮住的锁骨窝、后颈或腰侧，穿好衣服仍能摸见印记的隐秘感最勾人。',
    },
    {
        id: 'size_diff',
        group: 'classic',
        label: '体型差',
        desc: '迷恋力量悬殊、单手扣腕或整个人被拢进怀里的失重包裹感',
        prompt: '【常规性癖：体型差】极吃力量与轮廓悬殊带来的包裹压制感——双腕被单手轻松拢住、背贴宽阔胸膛或被抱坐膝头脚尖悬空时，硬撑防线极快融化。',
    },
    {
        id: 'praise_kink',
        group: 'classic',
        label: '夸奖癖',
        desc: '越被温柔笃定地夸「乖」「好看」，防线垮得越快',
        prompt: '【常规性癖：夸奖癖】平时越克制要强，越扛不住贴耳笃定的赞美与肯定（「真乖」「好看」「反应很诚实」），一被耐心哄夸就像被温水泡软般迅速缴械。',
    },

    // ── 小众暗癖（14项：平时难以启齿、没那么拿得出手的隐秘癖好） ──
    {
        id: 'bondage',
        group: 'niche',
        label: '捆绑',
        desc: '暗癖 · 丝带/领带/软绳束缚腕踝，剥夺捂脸遮挡本能',
        prompt: '【小众暗癖：捆绑】平时绝不好意思承认——在知情同意前提下，迷恋被领带、丝带或软绳束住双腕脚踝、彻底没法伸手捂脸遮胸的受限感；越动弹不得，心里反而越涌起无需再装体面的羞耻快感。',
    },
    {
        id: 'blindfold',
        group: 'niche',
        label: '蒙眼',
        desc: '暗癖 · 眼罩或黑屋剥夺视线，未知落点让触觉听觉暴涨',
        prompt: '【小众暗癖：蒙眼】暗自痴迷被眼罩、布条或彻底熄灯剥夺视觉后的失控等待——看不见下一秒触碰落在哪儿时，耳朵与皮肤敏感度飙升数倍，一点轻擦就能激起剧烈轻颤。',
    },
    {
        id: 'edging',
        group: 'niche',
        label: '寸止',
        desc: '暗癖 · 临门一脚被强行叫停悬在半空，越憋越上瘾',
        prompt: '【小众暗癖：寸止】私下对「快攀顶那两秒陡然按停、卡在八九成悬空发酸」的折磨又恨又上瘾；无论是独处故意停手憋着还是假想被吊着不给痛快，反复悬停后的溃堤感都远超寻常。',
    },
    {
        id: 'neglect_wait',
        group: 'niche',
        label: '放置',
        desc: '暗癖 · 情欲挑起、衣衫半乱时被晾在一旁空等煎熬',
        prompt: '【小众暗癖：放置】难以启齿的隐秘癖好：在情欲已被挑起、衣袜半乱或身体湿热发空时被刻意晾在一旁等待，安静中被迫听着自己的呼吸与空虚酸胀一点点发酵放大。',
    },
    {
        id: 'overstim',
        group: 'niche',
        label: '高潮过载',
        desc: '暗癖 · 刚攀顶退潮最敏感脆弱时继续受激，酸麻失控啜泣',
        prompt: '【小众暗癖：高潮过载】暗中贪恋高潮刚落下那十几秒浑身敏感到极致时再被继续轻触摩挲的过载感——像细密电流扎得腰窝弹起、脚趾死蜷，边发抖讨饶边止不住涌出余湿。',
    },
    {
        id: 'verbal_degrade',
        group: 'niche',
        label: '语言羞辱',
        desc: '暗癖 · 被直白拆穿失态与湿热反应，越羞臊越起反应',
        prompt: '【小众暗癖：语言羞辱】嘴上绝不肯认，骨子里却极吃被坏心眼又精准的话语当面拆穿狼狈反应（「嘴上装正经，怎么湿成这样」），自尊羞臊到无地自容时反而直接转化成强烈生理快感。',
    },
    {
        id: 'spanking_pain',
        group: 'niche',
        label: '拍打痛感',
        desc: '暗癖 · 臀肉或软肉被拍红发烫的微痛羞耻快感',
        prompt: '【小众暗癖：拍打痛感】藏在心底不好意思见人的暗癖——对臀肉或大腿软肉被掌心拍击震颤、泛起火辣微痛与浅红掌印的羞耻惩罚感异常敏感，痛意与热意交织最易冲垮理智。',
    },
    {
        id: 'mirror_play',
        group: 'niche',
        label: '镜前羞耻',
        desc: '暗癖 · 在镜中看清自己潮红失态、衣袜凌乱的淫靡反差',
        prompt: '【小众暗癖：镜前羞耻】平时照镜子一本正经，私下却极易被「镜面清晰映出自己眼尾泛红、衣袜半褪、咬唇失态」的视觉画面激起强烈羞耻与自我兴奋，越不敢看越忍不住偷瞄。',
    },
    {
        id: 'quiet_thrill',
        group: 'niche',
        label: '隔墙憋声',
        desc: '暗癖 · 隔墙有人或怕被听见，死咬衣袖憋喘反而刺激翻倍',
        prompt: '【小众暗癖：隔墙憋声】越是隔音差、门外可能有人走动、绝对不能发出声音的紧绷处境，越能把紧张感催化成滚烫的背德刺激；咬住袖口手背死命憋住鼻音时，小腹与内里反而绞得更紧。',
    },
    {
        id: 'risk_exposure',
        group: 'niche',
        label: '露出边缘',
        desc: '暗癖 · 窗帘半掩、试衣间或外套下真空险些走光的背德感',
        prompt: '【小众暗癖：露出边缘】羞于启齿的偷感暗癖——并非真想大庭广众暴露，而是对「窗帘没拉严的一线缝隙、狭小试衣间、或规矩长裙外套底下偷偷真空」这种差半步就走光穿帮的悬崖感异常着迷。',
    },
    {
        id: 'object_grind',
        group: 'niche',
        label: '借物磨蹭',
        desc: '暗癖 · 羞于直接用手，偷偷夹紧枕角、桌沿或衣物磨蹭排解',
        prompt: '【小众暗癖：借物磨蹭】拿不出手的小动作暗癖——拉不下脸直接伸手自摸时，会偷偷用双腿死死夹紧叠起的枕角、被卷、椅沿或沾有熟悉气息的衣物隔布加压慢磨，边磨边心虚自己像做贼。',
    },
    {
        id: 'temp_play',
        group: 'niche',
        label: '冰火温差',
        desc: '暗癖 · 微凉金属、冰水或凉指尖贴上发烫充血皮肤的过电感',
        prompt: '【小众暗癖：冰火温差】对冷热剧烈碰撞有隐秘执念——滚烫充血的乳尖、腰窝或大腿内侧突然贴上冰凉金属、冷指尖或冰水珠时激起的骤然收缩与战栗，远比寻常温抚更抓人。',
    },
    {
        id: 'service_sub',
        group: 'niche',
        label: '卑微侍奉',
        desc: '暗癖 · 人前体面自持，私下迷恋放下身段伺候讨好的满足感',
        prompt: '【小众暗癖：卑微侍奉】与白日里的体面自尊截然相反，私密心底藏着放下架子、俯身细致伺候心上人直至对方失神叹息再换一句摸头认可的隐秘悸动，越觉得不该如此越兴奋。',
    },
    {
        id: 'honorific_break',
        group: 'niche',
        label: '敬语崩坏',
        desc: '暗癖 · 越濒临失控越死撑礼貌敬称与端正措辞，直至破音崩塌',
        prompt: '【小众暗癖：敬语崩坏】越是身子发软失守，越强迫自己死守平时的礼貌敬语、端正称呼或职业口吻，直到攀顶那秒话尾彻底被哭腔喘息撞碎破音，反差感拉到极致。',
    },
];

export const FETISH_TAG_INDEX = new Map(FETISH_TAGS.map(t => [t.id, t]));

/** 旧版 ID → v3.5.0 规范 ID 平滑迁移映射 */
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
    reverse_dom: 'dom_s',
};

/**
 * 归一化并去重性癖/暗癖标签 ID（自动兼容旧存档）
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
 * 构建性癖与小众暗癖提示词拼接块
 * - `templateMode: true` 时生成不含特定角色状态锁的通用思考模板段落，可直接拼入提示词模板预设位置；
 * - `templateMode: false` 时针对具体单卡重写/沙盒试戏附加明确的伴侣有无边界。
 */
export function buildFetishPromptBlock(fetishIds = [], { hasExplicitPartner = false, templateMode = false } = {}) {
    const normalized = normalizeFetishIds(fetishIds);
    if (normalized.length === 0) return '';
    const picked = normalized.map(id => FETISH_TAG_INDEX.get(id)).filter(Boolean);
    if (picked.length === 0) return '';

    const boundaryLine = templateMode
        ? '- **落笔融合准则**：将以上选定的性癖/暗癖自然化入人物的日常体感、羞耻破绽与欲望规律中（严禁生硬报标签名；若原条目未写明既定伴侣，一律通过贴身衣物/环境触发、独处自我试探、春梦与「倘若将来…」的未然假想呈现，严禁凭空编造前任或双人性史）。'
        : hasExplicitPartner
            ? '- 结合原设写明的真实伴侣关系，将这些性癖/暗癖自然揉进平时互动与私密规律里，避免干巴巴报标签名。'
            : '- **无伴侣边界锁**：原设尚未写明已有伴侣，以上性癖/暗癖必须通过「日常衣物/环境触发 + 独处自我试探 + 春梦余韵 + 倘若将来被心上人触碰时的未然假想」自然体现，严禁凭空编造既成双人经历或前任！';

    return [
        ...picked.map(t => `- ${t.prompt}`),
        boundaryLine,
    ].join('\n');
}

/**
 * 随机抽取暗癖（默认仅从「小众暗癖 `niche`」池抽取平时没那么拿得出手的暗癖！）
 */
export function pickRandomFetishIds(count = 2, { pool = 'niche' } = {}) {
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

    if (pool === 'niche') {
        return shuffle(niches).slice(0, target).map(t => t.id);
    }
    if (pool === 'classic') {
        return shuffle(classics).slice(0, target).map(t => t.id);
    }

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
